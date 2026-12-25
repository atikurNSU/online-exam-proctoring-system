const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const SESSION_DAYS = 7;
const COOKIE = 'session';

const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

async function checkPassword(password, stored) {
  const [salt, key] = String(stored).split(':').map((part) => Buffer.from(part, 'hex'));
  const candidate = await scrypt(password, salt, 64);
  return key !== undefined && key.length === candidate.length && crypto.timingSafeEqual(key, candidate);
}

// Teacher accounts need the code from the TEACHER_CODE setting. No setting, no new teachers.
function isTeacherCode(code) {
  const expected = process.env.TEACHER_CODE;
  if (!expected || typeof code !== 'string') return false;
  return crypto.timingSafeEqual(Buffer.from(sha256(code.trim())), Buffer.from(sha256(expected.trim())));
}

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production',
  path: '/api',
});

function readToken(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  return cookie ? cookie.slice(COOKIE.length + 1) : null;
}

async function startSession(db, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const maxAge = SESSION_DAYS * 24 * 60 * 60 * 1000;
  // Only the hash is stored, so the database alone cannot be used to sign in.
  await db.sessions.insertOne({ _id: sha256(token), userId, expiresAt: new Date(Date.now() + maxAge) });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge });
}

async function endSession(db, req, res) {
  const token = readToken(req);
  if (token) await db.sessions.deleteOne({ _id: sha256(token) });
  res.clearCookie(COOKIE, cookieOptions());
}

async function findUser(db, req) {
  const token = readToken(req);
  if (!token) return null;
  const session = await db.sessions.findOne({ _id: sha256(token), expiresAt: { $gt: new Date() } });
  return session ? db.users.findOne({ _id: session.userId }) : null;
}

module.exports = {
  hashPassword, checkPassword, isTeacherCode, startSession, endSession, findUser,
};

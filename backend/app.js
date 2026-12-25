const express = require('express');
const { ObjectId } = require('mongodb');
const getDb = require('./db');
const {
  hashPassword, checkPassword, isTeacherCode, startSession, endSession, findUser,
} = require('./auth');

const FACE_TOLERANCE = 0.4;
const DESCRIPTOR_LENGTH = 128;

const app = express();
app.disable('x-powered-by');
app.use(express.json());

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- Checking input ----------

function text(value, label, max = 200) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `${label} is required`);
  if (value.trim().length > max) throw new HttpError(400, `${label} is too long`);
  return value.trim();
}

function link(value, label, required = false) {
  if (!required && (value === undefined || value === null || value === '')) return null;
  const url = text(value, label, 2000);
  if (!/^https:\/\//i.test(url) || !URL.canParse(url)) {
    throw new HttpError(400, `${label} must be a link that starts with https://`);
  }
  return url;
}

function emailAddress(value) {
  const email = text(value, 'Email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Email is not valid');
  return email;
}

function faceDescriptor(value) {
  if (!Array.isArray(value) || value.length !== DESCRIPTOR_LENGTH || !value.every(Number.isFinite)) {
    throw new HttpError(400, 'Face data is not valid');
  }
  return value;
}

function list(value, label, max) {
  if (!Array.isArray(value) || value.length === 0) throw new HttpError(400, `Add at least one ${label}`);
  if (value.length > max) throw new HttpError(400, `Too many: at most ${max} of ${label}`);
  return value;
}

function objectId(value) {
  if (!/^[0-9a-f]{24}$/i.test(value)) throw new HttpError(400, 'Course id is not valid');
  return new ObjectId(value);
}

function faceDistance(a, b) {
  return Math.sqrt(a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0));
}

// ---------- Shared steps ----------

app.use('/api', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  req.db = await getDb();
  next();
});

async function requireUser(req, res, next) {
  req.user = await findUser(req.db, req);
  if (!req.user) throw new HttpError(401, 'Please sign in first');
  next();
}

async function findCourse(req) {
  const course = await req.db.courses.findOne({ _id: objectId(req.params.id) });
  if (!course) throw new HttpError(404, 'Course not found');
  return course;
}

const isOwner = (course, user) => course.ownerId.equals(user._id);

async function requireOwnCourse(req) {
  const course = await findCourse(req);
  if (!isOwner(course, req.user)) {
    throw new HttpError(403, 'Only the teacher who made this course can change it');
  }
  return course;
}

// Counts tries per key, so passwords and the teacher code cannot be guessed quickly.
async function limitAttempts(req, action, max) {
  const ip = req.headers['x-real-ip'] || req.socket.remoteAddress;
  const window = Math.floor(Date.now() / (15 * 60 * 1000));
  const attempt = await req.db.attempts.findOneAndUpdate(
    { _id: `${action}:${ip}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 30 * 60 * 1000) } },
    { upsert: true, returnDocument: 'after' },
  );
  if (attempt.count > max) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
}

// The password hash and the face data never leave the server.
const publicUser = (user) => ({ name: user.name, email: user.email, studentId: user.Id, role: user.role });

const publicCourse = ({ ownerId, ...course }) => course;

// ---------- Accounts ----------

app.post('/api/signup', async (req, res) => {
  const body = req.body || {};
  await limitAttempts(req, 'signup', 60);

  if (body.consent !== true) {
    throw new HttpError(400, 'You need to agree to the use of your face data');
  }
  const role = body.role === 'teacher' ? 'teacher' : 'student';
  if (role === 'teacher') {
    await limitAttempts(req, 'teacher-code', 10);
    if (!isTeacherCode(body.teacherCode)) throw new HttpError(403, 'The teacher code is not correct');
  }
  if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 200) {
    throw new HttpError(400, 'Password must have at least 8 characters');
  }

  const user = {
    name: text(body.name, 'Name'),
    Id: text(body.studentId, 'ID', 50),
    email: emailAddress(body.email),
    descriptor: faceDescriptor(body.descriptor),
    role,
    consentAt: new Date(),
  };

  if (await req.db.users.findOne({ email: user.email }, { projection: { _id: 1 } })) {
    throw new HttpError(409, 'User already exists');
  }

  const faces = req.db.users.find({}, { projection: { descriptor: 1 } });
  for await (const other of faces) {
    if (faceDistance(other.descriptor, user.descriptor) < FACE_TOLERANCE) {
      throw new HttpError(409, 'You are previously registered');
    }
  }

  user.password = await hashPassword(body.password);
  try {
    const { insertedId } = await req.db.users.insertOne(user);
    await startSession(req.db, res, insertedId);
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'User already exists');
    throw error;
  }
  res.status(201).json({ user: publicUser(user) });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Email and password are required');
  }
  const address = email.trim().toLowerCase();
  await limitAttempts(req, `login:${address.slice(0, 200)}`, 10);

  const user = await req.db.users.findOne({ email: address });
  if (!user || !(await checkPassword(password, user.password))) {
    throw new HttpError(401, 'Invalid login credentials');
  }
  await startSession(req.db, res, user._id);
  res.json({ user: publicUser(user) });
});

app.post('/api/logout', async (req, res) => {
  await endSession(req.db, req, res);
  res.json({ message: 'Signed out' });
});

app.get('/api/me', async (req, res) => {
  const user = await findUser(req.db, req);
  res.json({ user: user && publicUser(user) });
});

// Removes everything that belongs to the person: face data, results, sessions and own courses.
app.delete('/api/me', requireUser, async (req, res) => {
  const { db, user } = req;
  const courses = await db.courses.find({ ownerId: user._id }, { projection: { _id: 1 } }).toArray();
  const courseIds = courses.map((course) => String(course._id));

  await db.results.deleteMany({ $or: [{ email: user.email }, { courseId: { $in: courseIds } }] });
  await db.contents.deleteMany({ courseId: { $in: courseIds } });
  await db.courses.deleteMany({ ownerId: user._id });
  await db.sessions.deleteMany({ userId: user._id });
  await db.users.deleteOne({ _id: user._id });
  await endSession(db, req, res);
  res.json({ message: 'Your account and face data are deleted' });
});

// ---------- Courses ----------

app.get('/api/stats', async (req, res) => {
  const [courses, students, teachers] = await Promise.all([
    req.db.courses.countDocuments(),
    req.db.users.countDocuments({ role: 'student' }),
    req.db.users.countDocuments({ role: 'teacher' }),
  ]);
  res.json({ courses, students, teachers });
});

app.get('/api/getAllCourses', async (req, res) => {
  const courses = await req.db.courses.find().toArray();
  res.json(courses.map(publicCourse));
});

app.get('/api/getCourseDetails/:id', requireUser, async (req, res) => {
  const course = await findCourse(req);
  res.json({ ...publicCourse(course), isOwner: isOwner(course, req.user) });
});

app.post('/api/addCourse', requireUser, async (req, res) => {
  if (req.user.role !== 'teacher') throw new HttpError(403, 'Only teachers can add a course');
  const body = req.body || {};
  const { insertedId } = await req.db.courses.insertOne({
    ownerId: req.user._id,
    courseCode: text(body.courseCode, 'Course code', 50),
    courseName: text(body.courseName, 'Course name'),
    deptName: text(body.deptName, 'Department'),
    instructorName: text(body.instructorName, 'Instructor name'),
    creditCount: text(body.creditCount, 'Credit', 10),
    courseDescription: text(body.courseDescription, 'Description', 5000),
    learningOutcome: text(body.learningOutcome, 'Learning outcome', 5000),
    courseImageURL: link(body.courseImageURL, 'Course image'),
    courseOutlineFileURL: link(body.courseOutlineFileURL, 'Course outline'),
  });
  res.status(201).json({ insertedId });
});

app.get('/api/getCourseContents/:id', requireUser, async (req, res) => {
  const course = await findCourse(req);
  const content = await req.db.contents.findOne({ courseId: req.params.id });
  const quizes = (content?.quizes || []).map((quiz) => ({
    ...quiz,
    // Students must not be able to read the answers in the browser.
    quizQuestions: isOwner(course, req.user)
      ? quiz.quizQuestions
      : quiz.quizQuestions.map(({ correctAnswer, ...question }) => question),
  }));
  res.json({ lectures: content?.lectures || [], quizes });
});

app.post('/api/addCourseContent/:id', requireUser, async (req, res) => {
  await requireOwnCourse(req);
  const lectures = list(req.body?.lectures, 'lecture', 50).map((lecture) => ({
    lectureName: text(lecture?.lectureName, 'Lecture name'),
    fileUrl: link(lecture?.fileUrl, 'Lecture file', true),
  }));
  await req.db.contents.updateOne(
    { courseId: req.params.id },
    { $push: { lectures: { $each: lectures } } },
    { upsert: true },
  );
  res.status(201).json({ message: 'Content added successfully' });
});

app.post('/api/createQuiz/:id', requireUser, async (req, res) => {
  await requireOwnCourse(req);
  const quizName = text(req.body?.quizName, 'Quiz name');
  const quizQuestions = list(req.body?.quizQuestions, 'question', 100).map((item, index) => {
    const label = `Question ${index + 1}`;
    const question = {
      type: 'mcq',
      question: text(item?.question, label, 2000),
      options: list(item?.options, 'option', 6).map((option) => text(option, `Every option of question ${index + 1}`, 500)),
      correctAnswer: text(item?.correctAnswer, `The correct answer of question ${index + 1}`, 500),
    };
    if (!question.options.includes(question.correctAnswer)) {
      throw new HttpError(400, `${label}: the correct answer must be the same as one of the options`);
    }
    return question;
  });

  const existing = await req.db.contents.findOne({ courseId: req.params.id, 'quizes.quizName': quizName });
  if (existing) throw new HttpError(409, 'This course already has a quiz with that name');

  await req.db.contents.updateOne(
    { courseId: req.params.id },
    { $push: { quizes: { quizName, quizQuestions } } },
    { upsert: true },
  );
  res.status(201).json({ message: 'Quiz added successfully' });
});

// ---------- Exams ----------

app.post('/api/verifyFace', requireUser, async (req, res) => {
  const distance = faceDistance(req.user.descriptor, faceDescriptor(req.body?.descriptor));
  const match = distance < FACE_TOLERANCE;
  res.json({ match, message: match ? 'Student is attending exam' : 'Wrong person attending exam' });
});

app.post('/api/addSubmission', requireUser, async (req, res) => {
  const body = req.body || {};
  const courseId = text(body.courseId, 'Course');
  const quizName = text(body.quizName, 'Quiz');
  const content = await req.db.contents.findOne({ courseId });
  const quiz = content?.quizes?.find((item) => item.quizName === quizName);
  if (!quiz) throw new HttpError(404, 'Quiz not found');

  // The score is worked out here, because the browser does not get the answers.
  const answers = quiz.quizQuestions.map((_, index) => {
    const answer = body.answers?.[index];
    return typeof answer === 'string' ? answer.slice(0, 500) : null;
  });
  const score = quiz.quizQuestions.filter((question, i) => question.correctAnswer === answers[i]).length;
  const cheatingDetected = body.cheatingDetected === true;

  await req.db.results.updateOne(
    { courseId, quizName, email: req.user.email },
    {
      $set: {
        answers,
        score,
        cheatingDetected,
        examStatus: cheatingDetected ? 'cheating_detected' : 'completed',
        submittedAt: new Date(),
      },
    },
    { upsert: true },
  );
  res.json({ message: 'Result submitted successfully', score, total: quiz.quizQuestions.length });
});

// ---------- Everything else ----------

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? 'Server error. Please try again.' : error.message });
});

module.exports = app;

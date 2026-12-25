const { MongoClient, ServerApiVersion } = require('mongodb');

let ready;

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. See backend/.env.example.');
  }

  const client = new MongoClient(uri, {
    serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true },
  });
  await client.connect();

  const db = client.db('OnlineExam');
  const collections = {
    users: db.collection('users'),
    sessions: db.collection('sessions'),
    attempts: db.collection('attempts'),
    courses: db.collection('Courses'),
    contents: db.collection('courseContent'),
    results: db.collection('resultCollection'),
  };

  await Promise.all([
    collections.users.createIndex({ email: 1 }, { unique: true }),
    collections.contents.createIndex({ courseId: 1 }, { unique: true }),
    collections.results.createIndex({ courseId: 1, quizName: 1, email: 1 }, { unique: true }),
    // MongoDB deletes these documents by itself once expiresAt has passed.
    collections.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    collections.attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  return collections;
}

// One connection is shared by all requests that this server instance handles.
function getDb() {
  if (!ready) {
    ready = connect().catch((error) => {
      ready = undefined; // let the next request try again
      throw error;
    });
  }
  return ready;
}

module.exports = getDb;

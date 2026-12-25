# Online Exam Proctoring System

> Online quizzes that check the right student is in front of the camera

**[Open the live site](https://online-exam-proctoring-system-tau.vercel.app)**

Teachers add courses, lectures and quizzes. While a student takes a quiz, the browser compares the face on the webcam with the one saved for that student, and ends the quiz if something is wrong.

![A quiz page with a timer and the camera box, using sample questions](docs/quiz.webp)

## Highlights

- Checks the student's face about every three seconds during a quiz
- Ends and flags the quiz if the face does not match, no face is visible or the student switches tabs
- Ten-minute timer and automatic scoring
- Finds faces in the browser, and sends the server a list of numbers that describes the face, not the video
- Stops the same face from signing up twice

## Run it

You need [Node.js](https://nodejs.org) 20 or newer, a [MongoDB](https://www.mongodb.com) database and a webcam.

```sh
git clone https://github.com/atikurNSU/online-exam-proctoring-system.git
cd online-exam-proctoring-system
```

Copy `backend/.env.example` to `backend/.env`. Add your MongoDB connection string, and choose a `TEACHER_CODE`: people need it to sign up as a teacher. File uploads are optional, see `frontend/.env.example`. Without them, teachers paste links.

Start the backend:

```sh
cd backend
npm install
npm run dev
```

Start the frontend in a second terminal, from the project folder:

```sh
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173 and allow the camera.

## Put it online

The site and the API run together as one [Vercel](https://vercel.com) project, set up in `vercel.json`. Import the repository, keep the root directory as it is, and add two environment variables: `MONGODB_URI` and `TEACHER_CODE`.

## Privacy

- Sign-up asks for consent before any face data is saved
- The server keeps 128 numbers that describe the face. It never gets a photo or a video, and never sends the numbers back
- The camera turns off when a quiz ends or the page closes
- Anyone can delete their account, face data and results from the profile page
- Passwords are hashed, and quiz answers stay on the server until the quiz is scored

## Limits

This is a learning project. Do not use it for real exams. The checks run in the student's own browser, so a skilled student can get around them, and a photo of a face can pass. Face matching can also be wrong, so a person should review every flagged quiz.

## Built with

React, Vite, Tailwind CSS and [face-api.js](https://github.com/justadudewhohacks/face-api.js) on the frontend. Node.js, Express and MongoDB on the backend.

## License

The project code is under the [MIT License](LICENSE). The face models in `frontend/public/models` come from face-api.js and keep [their own license](frontend/public/models/LICENSE.txt).

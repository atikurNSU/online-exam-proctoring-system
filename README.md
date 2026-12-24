# Online Exam Proctoring System

> Online quizzes that check the right student is in front of the camera

Teachers add courses, lectures and quizzes. While a student takes a quiz, the browser compares the face on the webcam with the one saved for that student, and ends the quiz if something is wrong.

![A quiz page with a timer and the camera box, using sample questions](docs/quiz.webp)

## Highlights

- Checks the student's face about every three seconds during a quiz
- Ends and flags the quiz if the face does not match, no face is visible or the student switches tabs
- Ten-minute timer and automatic scoring
- Finds faces in the browser, and sends the server a list of numbers that describes the face, not the video
- Stops the same face from signing up twice

## Run it

You need [Node.js](https://nodejs.org) 18 or newer, a [MongoDB](https://www.mongodb.com) database, a free [imgbb](https://api.imgbb.com) API key for profile photos, and a webcam.

```sh
git clone https://github.com/atikurNSU/online-exam-proctoring-system.git
cd online-exam-proctoring-system
```

Copy `backend/.env.example` to `backend/.env` and add your MongoDB connection string. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_imageHostingKey` to your imgbb key, because sign-up needs a photo. The Firebase values can stay empty, since sign-in uses MongoDB.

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

## Limits

This is a learning project. Do not use it for real exams or with real passwords: sign-in is basic, and the API does not check who is calling it. Face matching can also be wrong, so a person should review every flagged quiz.

## Built with

React, Vite, Tailwind CSS and [face-api.js](https://github.com/justadudewhohacks/face-api.js) on the frontend. Node.js, Express and MongoDB on the backend.

## License

The project code is under the [MIT License](LICENSE). The face models in `frontend/public/models` come from face-api.js and keep [their own license](frontend/public/models/LICENSE.txt).

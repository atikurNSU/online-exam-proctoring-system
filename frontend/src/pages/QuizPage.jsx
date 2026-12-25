import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useCourseContent from "../hooks/useCourseContent";
import useAxiosPublic from "../hooks/useAxiosPublic";
import useFaceCamera from "../hooks/useFaceCamera";
import toast, { Toaster } from "react-hot-toast";
import { errorMessage } from "../lib/errorMessage";

const REASONS = {
  face: "The face on the camera does not match your account.",
  noFace: "No face was visible on the camera.",
  tab: "You left the quiz tab.",
};

const QuizPage = () => {
  const { courseId, quizName } = useParams();
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(600);
  // intro -> running -> saving -> done, or failed when the result could not be saved
  const [stage, setStage] = useState("intro");
  const [flagReason, setFlagReason] = useState(null);
  const [showCheatingPopup, setShowCheatingPopup] = useState(false);
  const [result, setResult] = useState(null);
  const [isLoading, courseContents] = useCourseContent(courseId);
  const axiosPublic = useAxiosPublic();
  const navigate = useNavigate();

  const examStarted = stage === "running";
  const selectedQuiz = courseContents?.quizes?.find((q) => q.quizName === quizName);
  const { videoRef, detect, stopCamera, cameraError } = useFaceCamera(examStarted);

  // The camera and tab checks run outside of rendering, so they read the newest answers from here.
  const answersRef = useRef(answers);
  const finishedRef = useRef(false);

  const saveResult = useCallback(async (reason) => {
    setStage("saving");
    try {
      const { data } = await axiosPublic.post("/addSubmission", {
        courseId,
        quizName,
        answers: answersRef.current,
        cheatingDetected: Boolean(reason),
      });
      setResult(data);
      setStage("done");
    } catch (error) {
      toast.error(errorMessage(error));
      setStage("failed");
    }
  }, [axiosPublic, courseId, quizName]);

  // Ends the exam once, no matter how many checks fail at the same moment.
  const finish = useCallback((reason = null) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    stopCamera();
    setFlagReason(reason);
    setShowCheatingPopup(Boolean(reason));
    saveResult(reason);
  }, [saveResult, stopCamera]);

  // Check the face about every three seconds
  useEffect(() => {
    if (!examStarted) return undefined;
    let timer;
    let cancelled = false;
    const check = async () => {
      try {
        const descriptor = await detect();
        if (cancelled) return;
        if (descriptor === null) {
          finish("noFace");
        } else if (descriptor) {
          const { data } = await axiosPublic.post("/verifyFace", { descriptor });
          if (!cancelled && !data.match) finish("face");
        }
      } catch {
        // A network or server problem is not cheating, so only try again.
        if (!cancelled) toast.error("The face check could not run. Trying again.");
      }
      if (!cancelled) timer = setTimeout(check, 3000);
    };
    timer = setTimeout(check, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [examStarted, detect, finish, axiosPublic]);

  useEffect(() => {
    if (!examStarted) return undefined;
    if (timeLeft === 0) {
      finish();
      return undefined;
    }
    const timer = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, examStarted, finish]);

  useEffect(() => {
    if (!examStarted) return undefined;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") finish("tab");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [examStarted, finish]);

  const handleOptionClick = (questionIndex, option) => {
    answersRef.current = { ...answersRef.current, [questionIndex]: option };
    setAnswers(answersRef.current);
  };

  const modalText = {
    intro: "Quizzes are sensitive assessments. Your camera must remain on, and any browser tab switches or external actions will result in termination.",
    saving: "Saving your answers...",
    failed: "Your answers are not saved yet. Check your internet connection and try again.",
    done: result && `${flagReason ? `Your exam was ended and flagged for review. ${REASONS[flagReason]}` : "Your answers have been successfully submitted."} Your score is: ${result.score}/${result.total}`,
  }[stage];

  const handleModalButton = () => {
    if (stage === "intro") setStage("running");
    else if (stage === "failed") saveResult(flagReason);
    else navigate(`/courseContent/${courseId}`);
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="min-h-screen bg-[#E0E0E0] p-5 relative">
      {/* Cheating Detected Popup */}
      {showCheatingPopup && (
        <div className="fixed inset-0 bg-red-900 bg-opacity-90 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg shadow-2xl w-96 text-center border-4 border-red-600">
            <div className="mb-4">
              <svg className="mx-auto h-16 w-16 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-red-600 mb-4">CHEATING DETECTED!</h2>
            <p className="text-lg text-gray-700 mb-2">
              {REASONS[flagReason]}
            </p>
            <p className="text-md text-gray-600 mb-6">
              Your exam has been terminated and flagged for review.
            </p>
            <button
              onClick={() => setShowCheatingPopup(false)}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {examStarted && (
        <div>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="transform scale-x-[-1] border-4 border-[#212121] fixed bottom-4 left-4 w-40 h-30"
          />
          {cameraError && <p role="alert" className="mb-4 bg-red-100 text-red-800 p-3 rounded">{cameraError}</p>}
        </div>
      )}

      {modalText && selectedQuiz && !showCheatingPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded shadow-lg w-96 text-center">
            <p className="text-[#616161]">
              {modalText}
            </p>
            {stage !== "saving" && (
              <button
                onClick={handleModalButton}
                className="mt-4 bg-[#424242] hover:bg-[#607D8B] text-white px-4 py-2 rounded"
              >
                {{ intro: "Okay", failed: "Try again", done: "Close" }[stage]}
              </button>
            )}
          </div>
        </div>
      )}

      {examStarted && selectedQuiz && !cameraError && (
        <>
          <div className="flex justify-between items-center mb-5">
            <h1 className="text-2xl font-bold text-[#616161]">{selectedQuiz.quizName}</h1>
            <p className="text-lg text-red-500 font-semibold">Time Left: {formatTime(timeLeft)}</p>
          </div>

          <div className="space-y-8">
            {selectedQuiz.quizQuestions.map((question, idx) => (
              <div key={idx} className="bg-white border border-[#212121] p-5 rounded shadow-md">
                <h2 className="font-semibold text-lg mb-3 text-[#616161]">
                  {idx + 1}. {question.question}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {question.options.map((option, optIdx) => (
                    <div
                      key={optIdx}
                      onClick={() => handleOptionClick(idx, option)}
                      className={`cursor-pointer border p-3 rounded ${
                        answers[idx] === option
                          ? "bg-green-200"
                          : "bg-[#E0E0E0] hover:bg-[#78909C]"
                      }`}
                    >
                      {option}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => finish()}
            className="bg-[#424242] hover:bg-[#607D8B] text-white px-6 py-2 mt-5 rounded block ml-auto"
          >
            Submit Quiz
          </button>
        </>
      )}

      {!selectedQuiz && !isLoading && (
        <p className="text-center text-[#9E9E9E]">No quiz found with the given name.</p>
      )}

      <Toaster />
    </div>
  );
};

export default QuizPage;
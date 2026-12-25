import { useNavigate, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import useAxiosPublic from '../hooks/useAxiosPublic';
import useFaceCamera from '../hooks/useFaceCamera';
import useFaceVisible from '../hooks/useFaceVisible';
import { errorMessage } from '../lib/errorMessage';

const TestQuizPage = () => {
  const axiosPublic = useAxiosPublic();
  const navigate = useNavigate();
  const { courseId, quizName } = useParams();
  const { videoRef, detect, cameraError } = useFaceCamera();
  const loading = !useFaceVisible(detect);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const descriptor = await detect();
      if (!descriptor) {
        toast.error('No face is visible. Look at the camera and try again.');
        return;
      }
      const { data } = await axiosPublic.post('/verifyFace', { descriptor });
      if (data.match) {
        navigate(`/quizTest/${courseId}/${encodeURIComponent(quizName)}`);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-center justify-center bg-[#E0E0E0] text-[#424242] p-4 lg:p-0">
      <div className="text-center bg-white p-8 rounded-xl shadow-lg">
        <h3 className="text-2xl font-bold mb-2 text-[#616161]">Please Wait</h3>
        <p className="text-[#9E9E9E] mb-4">To attend the Quiz, First Verify Yourself</p>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="transform scale-x-[-1] border-4 border-[#212121] rounded-md"
          width="400"
          height="300"
        />

        {cameraError && <p role="alert" className="text-red-700 mt-4">{cameraError}</p>}
        {loading && !cameraError && (
          <p className="text-[#607D8B] text-lg mt-4">
            Please stay still and look at the screen
          </p>
        )}

        <form className="space-y-4 mt-4" onSubmit={handleFormSubmit}>
          {loading ? !cameraError && (
            <p className="text-[#424242] text-xl">Detecting person...</p>
          ) : (
            <button
              type="submit"
              className="w-full bg-[#424242] hover:bg-[#607D8B] text-white px-4 py-2 rounded-md transition duration-200"
            >
              Enter Exam
            </button>
          )}
        </form>
      </div>
      <Toaster />
    </div>
  );
};

export default TestQuizPage;

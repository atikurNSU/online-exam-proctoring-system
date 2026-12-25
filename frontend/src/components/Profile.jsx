import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AuthContext } from '../providers/AuthProvider';
import useAxiosPublic from '../hooks/useAxiosPublic';
import { errorMessage } from '../lib/errorMessage';

const Profile = () => {
  const { user, setUser } = useContext(AuthContext);
  const axiosPublic = useAxiosPublic();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axiosPublic.delete('/me');
      toast.success('Your account and face data are deleted');
      navigate('/');
      setUser(null);
    } catch (error) {
      toast.error(errorMessage(error));
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-600 p-8 flex items-center justify-center">
      <div className="bg-white text-gray-800 rounded-lg shadow-lg p-8 max-w-md w-full space-y-3">
        <h2 className="font-bold text-2xl">Profile</h2>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>ID:</strong> {user.studentId}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>

        <div className="border-t pt-4 space-y-3">
          <h3 className="font-semibold">Your face data</h3>
          <p className="text-sm text-gray-600">
            We keep 128 numbers that describe your face, not a photo or a video. Deleting your account
            removes them, together with your quiz results{user.role === 'teacher' && ', your courses and their quizzes'}.
          </p>
          {confirming ? (
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg"
              >
                {deleting ? 'Deleting...' : 'Yes, delete everything'}
              </button>
              <button onClick={() => setConfirming(false)} disabled={deleting} className="px-4 py-2 rounded-lg border">
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="text-red-700 border border-red-700 hover:bg-red-50 px-4 py-2 rounded-lg"
            >
              Delete my account and face data
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;

import { Link, useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import { AuthContext } from '../providers/AuthProvider';
import toast, { Toaster } from 'react-hot-toast';
import useAxiosPublic from '../hooks/useAxiosPublic';
import useFaceCamera from '../hooks/useFaceCamera';
import useFaceVisible from '../hooks/useFaceVisible';
import { errorMessage } from '../lib/errorMessage';

const SignUp = () => {
    const axiosPublic = useAxiosPublic();
    const navigate = useNavigate();
    const { setUser } = useContext(AuthContext);
    const [name, setName] = useState('');
    const [studentId, setStudentId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student');
    const [teacherCode, setTeacherCode] = useState('');
    const [consent, setConsent] = useState(false);
    const [saving, setSaving] = useState(false);
    const { videoRef, detect, cameraError } = useFaceCamera();
    const loading = !useFaceVisible(detect);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const descriptor = await detect();
            if (!descriptor) {
                toast.error('No face is visible. Look at the camera and try again.');
                return;
            }
            const { data } = await axiosPublic.post('/signup', {
                name, studentId, email, password, role, teacherCode, consent, descriptor,
            });
            setUser(data.user);
            toast.success('Successfully Registered');
            navigate('/allCourses');
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row items-center justify-center bg-gray-600 p-8">
            {/* Left Side: Video Stream */}
            <div className="lg:w-3/5 w-full h-full lg:h-[800px] bg-cover bg-center text-white p-8 lg:rounded-lg shadow-lg flex flex-col items-center justify-center">
                <div className="text-center">
                    <h3 className="text-2xl font-bold mb-2">Welcome!</h3>
                    <p className="text-gray-200">Please sign up to create an account.</p>
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="transform scale-x-[-1] border-2 w-96 h-72 mx-auto mb-4"
                        width="400"
                        height="300"
                    />
                    {cameraError && <p role="alert" className="text-red-200 text-xl">{cameraError}</p>}
                    {loading && !cameraError && <div>
                        <p className='text-white text-xl'>Please stay still and look at the camera properly. Detecting...</p>
                    </div>}
                </div>
            </div>

            {/* Right Side: Form Section */}
            <div className="lg:w-2/5 w-full bg-white p-8 rounded-lg shadow-lg mt-8 lg:mt-0 flex flex-col justify-center">
                <form className="space-y-4" onSubmit={handleFormSubmit}>
                    <h3 className="text-xl text-center font-bold text-gray-800 mb-4">Sign Up</h3>
                    <input
                        type="text"
                        name="name"
                        placeholder="Full Name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                        type="text"
                        name="studentId"
                        placeholder="Your Unique ID"
                        required
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                        type="email"
                        name="email"
                        placeholder="Email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                        type="password"
                        name="password"
                        placeholder="Password (at least 8 characters)"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                        aria-label="Role"
                        required
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                    </select>

                    {role === 'teacher' && (
                        <input
                            type="password"
                            name="teacherCode"
                            placeholder="Teacher code"
                            autoComplete="off"
                            required
                            value={teacherCode}
                            onChange={(e) => setTeacherCode(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    )}

                    <label className="flex gap-3 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            required
                            checked={consent}
                            onChange={(e) => setConsent(e.target.checked)}
                            className="mt-1"
                        />
                        <span>
                            I agree that this site saves 128 numbers that describe my face. They are used to check that
                            each face has one account and that I am the one taking a quiz. No photo or video is
                            saved or sent. I can delete my face data at any time from my profile.
                        </span>
                    </label>
                    <p className="text-sm text-gray-500">
                        This is a student project for demonstration. Do not use it for real exams.
                    </p>

                    {loading ? (
                        <p className='text-black text-xl'>{cameraError ? 'The camera is needed to sign up.' : 'Detecting person...'}</p>
                    ) : (
                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full py-2 rounded-lg bg-green-700 text-white hover:bg-green-800 disabled:opacity-50 focus:ring-4 focus:outline-none focus:ring-green-300"
                        >
                            {saving ? "Signing up..." : "Sign Up"}
                        </button>
                    )}
                    <p className="text-center text-gray-700">
                        Already have an account?{" "}
                        <Link to="/login" className="text-blue-500 hover:underline">Log In</Link>
                    </p>
                </form>
            </div>

            <Toaster />
        </div>
    );
};

export default SignUp;

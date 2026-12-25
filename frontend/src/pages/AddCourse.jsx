import { useState } from 'react';
import useAxiosPublic from '../hooks/useAxiosPublic';
import FileOrLink from '../components/FileOrLink';
import { errorMessage } from '../lib/errorMessage';
import { uploadFile, uploadImage } from '../lib/uploads';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const AddCourse = () => {
    const axiosPublic = useAxiosPublic();
    const navigate = useNavigate();
    const [courseImageURL, setCourseImageURL] = useState('');
    const [courseOutlineFileURL, setCourseOutlineFileURL] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        const courseData = {
            courseCode: e.target.courseCode.value,
            courseName: e.target.courseName.value,
            deptName: e.target.deptName.value,
            instructorName: e.target.instructorName.value,
            creditCount: e.target.creditCount.value,
            courseDescription: e.target.courseDescription.value,
            learningOutcome: e.target.learningOutcome.value,
            courseImageURL,
            courseOutlineFileURL
        };

        axiosPublic.post('/addCourse', courseData)
            .then((result) => {
                if (result.data.insertedId) {
                    toast.success('Successfully added course');
                    navigate('/allCourses');
                }
            })
            .catch((error) => {
                toast.error(errorMessage(error));
            });
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-[#E0E0E0]">
            <div className="w-full max-w-5xl px-6 py-10 bg-white shadow-lg rounded-lg">
                <p className="text-center text-2xl font-bold p-4 text-[#424242] border-b border-[#212121]">Add New Course</p>

                <form onSubmit={handleSubmit} className="py-8">
                    <div className="flex flex-col md:flex-row gap-8 justify-center">
                        <div className="w-full md:w-1/2">
                            <InputField label="Enter Course Code" id="courseCode" type="text" />
                            <InputField label="Course Name" id="courseName" type="text" />
                            <InputField label="Department Name" id="deptName" type="text" />
                            <InputField label="Instructor Name" id="instructorName" type="text" />
                        </div>
                        <div className="w-full md:w-1/2">
                            <InputField label="Enter Course Credit" id="creditCount" type="number" />
                            <InputField label="Enter Course Description" id="courseDescription" type="text" />
                            <InputField label="Enter Learning Outcome" id="learningOutcome" type="text" />

                            <FileOrLink
                                label="Course Image (optional)"
                                id="courseImage"
                                value={courseImageURL}
                                onChange={setCourseImageURL}
                                upload={uploadImage}
                            />

                            <FileOrLink
                                label="Course Outline (optional)"
                                id="courseOutline"
                                value={courseOutlineFileURL}
                                onChange={setCourseOutlineFileURL}
                                upload={uploadFile}
                            />
                        </div>
                    </div>

                    <div className="flex justify-center mt-6">
                        <button
                            type="submit"
                            className="bg-[#424242] hover:bg-[#607D8B] text-white font-semibold py-2 px-6 rounded-lg transition duration-200"
                        >
                            Submit
                        </button>
                    </div>
                </form>
            </div>
            <Toaster />
        </div>
    );
};

const InputField = ({ label, id, type }) => (
    <div className="mb-5">
        <label htmlFor={id} className="block mb-2 text-sm font-medium text-[#616161]">{label}</label>
        <input
            type={type}
            id={id}
            className="shadow-sm bg-[#F5F5F5] border border-[#BDBDBD] text-[#424242] text-sm rounded-lg focus:ring-[#78909C] focus:border-[#78909C] block w-full p-2.5"
            required
        />
    </div>
);

export default AddCourse;
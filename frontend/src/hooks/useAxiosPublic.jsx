import axios from "axios";

// The API has the same address as the site, so the sign-in cookie is sent by itself.
const axiosPublic = axios.create({
    baseURL: '/api'
})
const useAxiosPublic = () => {
    return axiosPublic;
};

export default useAxiosPublic;

import axios from 'axios';

const imageKey = import.meta.env.VITE_imageHostingKey;
const cloudName = import.meta.env.VITE_cloudinaryCloudName;
const uploadPreset = import.meta.env.VITE_cloudinaryUploadPreset;

const send = async (url, field, file, extra = {}) => {
    const form = new FormData();
    form.append(field, file);
    Object.entries(extra).forEach(([key, value]) => form.append(key, value));
    const { data } = await axios.post(url, form);
    return data;
};

// Each of these is null when its service is not set up. The page then asks for a link only.
export const uploadImage = imageKey
    ? async (file) => (await send(`https://api.imgbb.com/1/upload?key=${imageKey}`, 'image', file)).data.display_url
    : null;

export const uploadFile = cloudName && uploadPreset
    ? async (file) =>
        (await send(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, 'file', file, { upload_preset: uploadPreset })).secure_url
    : null;

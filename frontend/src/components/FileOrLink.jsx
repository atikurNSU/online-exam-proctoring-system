import { useState } from 'react';
import toast from 'react-hot-toast';

// A link field, plus a file picker when an upload service is set up (see lib/uploads.js).
const FileOrLink = ({ label, id, value, onChange, upload, required = false }) => {
    const [uploading, setUploading] = useState(false);

    const handleFile = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            onChange(await upload(file));
        } catch (error) {
            console.error('Upload failed:', error.message);
            toast.error('Upload failed. You can paste a link instead.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="mb-5">
            <label htmlFor={id} className="block mb-2 text-sm font-medium text-[#616161]">{label}</label>
            <input
                type="url"
                id={id}
                value={value}
                required={required}
                pattern="https://.+"
                title="A link that starts with https://"
                placeholder="https://..."
                onChange={(e) => onChange(e.target.value)}
                className="shadow-sm bg-[#F5F5F5] border border-[#BDBDBD] text-[#424242] text-sm rounded-lg focus:ring-[#78909C] focus:border-[#78909C] block w-full p-2.5"
            />
            {upload && (
                <input
                    type="file"
                    aria-label={`${label}: upload a file`}
                    onChange={handleFile}
                    disabled={uploading}
                    className="mt-2 block w-full text-sm text-[#424242] border border-[#BDBDBD] rounded-lg cursor-pointer bg-[#F5F5F5] focus:outline-none"
                />
            )}
            {uploading && <p className="text-sm text-[#616161]">Uploading...</p>}
        </div>
    );
};

export default FileOrLink;

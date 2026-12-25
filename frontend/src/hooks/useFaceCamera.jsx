import { useCallback, useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

const MODEL_URL = '/models';

const loadModels = () => Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
]);

/**
 * Opens the camera while `active` is true and always turns it off afterwards.
 * The video stays in the browser. Only the 128 numbers from `detect` are ever sent.
 */
const useFaceCamera = (active = true) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const modelsReady = useRef(false);
    const [cameraError, setCameraError] = useState('');

    const stopCamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
    }, []);

    useEffect(() => {
        if (!active) return undefined;
        let cancelled = false;
        setCameraError('');

        loadModels()
            .then(() => { modelsReady.current = true; })
            .catch(() => !cancelled && setCameraError('The face check could not load. Please refresh the page.'));

        // The camera API is missing altogether when the page is not on https.
        Promise.resolve()
            .then(() => navigator.mediaDevices.getUserMedia({ video: true }))
            .then((stream) => {
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                streamRef.current = stream;
                if (videoRef.current) videoRef.current.srcObject = stream;
            })
            .catch(() => !cancelled && setCameraError('The camera is not available. Allow camera access and refresh the page.'));

        return () => {
            cancelled = true;
            stopCamera();
        };
    }, [active, stopCamera]);

    /** The face as 128 numbers, null when no face is visible, undefined when the camera is not ready. */
    const detect = useCallback(async () => {
        const video = videoRef.current;
        if (!modelsReady.current || !streamRef.current || !video || video.readyState < 2) return undefined;
        const face = await faceapi
            .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();
        // The camera may have been turned off while the check was running.
        if (!streamRef.current) return undefined;
        return face ? Array.from(face.descriptor) : null;
    }, []);

    return { videoRef, detect, stopCamera, cameraError };
};

export default useFaceCamera;

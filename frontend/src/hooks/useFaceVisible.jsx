import { useEffect, useState } from 'react';

// Turns true once a face has been seen, so the form can be shown.
const useFaceVisible = (detect) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (visible) return undefined;
        let timer;
        let cancelled = false;
        const look = async () => {
            const face = await detect().catch(() => undefined);
            if (cancelled) return;
            if (face) setVisible(true);
            else timer = setTimeout(look, 500);
        };
        look();
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [detect, visible]);

    return visible;
};

export default useFaceVisible;

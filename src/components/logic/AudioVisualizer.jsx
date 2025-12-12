import { useRef, useEffect } from 'react';
import * as THREE from 'three';

// A simple hook to analyze audio from an HTML media element
export const useAudioAnalyzer = (audioElementRef, fftSize = 64) => {
    const analyzerRef = useRef(null);
    const dataArrayRef = useRef(null);
    const contextRef = useRef(null);
    const sourceRef = useRef(null);

    useEffect(() => {
        if (!audioElementRef.current) return;

        // Initialize Audio Context once user interact has happened (usually)
        // But we rely on the fact that audio is already playing or ready to play
        if (!contextRef.current) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            contextRef.current = new AudioContext();
            analyzerRef.current = contextRef.current.createAnalyser();
            analyzerRef.current.fftSize = fftSize;

            // Connect to source
            // Note: MediaElementSource can only be connected once. 
            // If the audio element is reused elsewhere this might throw, but standard usage is fine.
            try {
                sourceRef.current = contextRef.current.createMediaElementSource(audioElementRef.current);
                sourceRef.current.connect(analyzerRef.current);
                analyzerRef.current.connect(contextRef.current.destination);

                const bufferLength = analyzerRef.current.frequencyBinCount;
                dataArrayRef.current = new Uint8Array(bufferLength);
            } catch (e) {
                console.warn("Audio Context connection error (might be already connected):", e);
            }
        }

        // Resume context if suspended (browser autoplay policy)
        if (contextRef.current && contextRef.current.state === 'suspended') {
            contextRef.current.resume();
        }

    }, [audioElementRef, fftSize]);

    const getFrequencyData = () => {
        if (analyzerRef.current && dataArrayRef.current) {
            analyzerRef.current.getByteFrequencyData(dataArrayRef.current);
            // Calculate average for a simple "energy" value
            let sum = 0;
            for (let i = 0; i < dataArrayRef.current.length; i++) {
                sum += dataArrayRef.current[i];
            }
            return {
                average: sum / dataArrayRef.current.length,
                data: dataArrayRef.current
            };
        }
        return { average: 0, data: [] };
    };

    return { getFrequencyData };
};

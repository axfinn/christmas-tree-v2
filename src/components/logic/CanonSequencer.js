import { useEffect, useRef, useState, useCallback } from 'react';

// Canon in D - Full 8-Bar Cycle (Simplified Melody)
// D - A - Bm - F#m - G - D - G - A
// BPM = 75
const BPM = 75;
const BEAT_TIME = 60 / BPM;
const N = BEAT_TIME;

// Note to Frequency Map
const NOTES = {
    'D3': 146.83, 'E3': 164.81, 'F#3': 185.00, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94, 'C#4': 277.18,
    'D4': 293.66, 'E4': 329.63, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C#5': 554.37,
    'D5': 587.33, 'E5': 659.25, 'F#5': 739.99, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77
};

// Full 8-Bar Melody
const MELODY = [
    // Bar 1 (D Major): F#5 - E5 - D5 - C#5
    { note: 'F#5', time: 0 }, { note: 'E5', time: 1 }, { note: 'D5', time: 2 }, { note: 'C#5', time: 3 },
    // Bar 2 (A Major): B4 - A4 - B4 - C#5 (Transition)
    { note: 'B4', time: 4 }, { note: 'A4', time: 5 }, { note: 'B4', time: 6 }, { note: 'C#5', time: 7 },
    // Bar 3 (B Minor): D5 - C#5 - B4 - A4
    { note: 'D5', time: 8 }, { note: 'C#5', time: 9 }, { note: 'B4', time: 10 }, { note: 'A4', time: 11 },
    // Bar 4 (F# Minor): G4 - F#4 - G4 - A4
    { note: 'G4', time: 12 }, { note: 'F#4', time: 13 }, { note: 'G4', time: 14 }, { note: 'A4', time: 15 },
    // Bar 5 (G Major): G4 - F#4 - E4 - D4
    { note: 'G4', time: 16 }, { note: 'F#4', time: 17 }, { note: 'E4', time: 18 }, { note: 'D4', time: 19 },
    // Bar 6 (D Major): F#4 - E4 - D4 - E4
    { note: 'F#4', time: 20 }, { note: 'E4', time: 21 }, { note: 'D4', time: 22 }, { note: 'E4', time: 23 }, // Ending on E leads back or to G?
    // Bar 7 (G Major): D4 - C#4 - B3 - C#4 (Lower range for variety)
    // Let's keep it high for the bell sound.
    { note: 'G4', time: 24 }, { note: 'A4', time: 25 }, { note: 'B4', time: 26 }, { note: 'C#5', time: 27 },
    // Bar 8 (A Major): D5 - C#5 - B4 - A4 (Resolving to D)
    { note: 'D5', time: 28 }, { note: 'C#5', time: 29 }, { note: 'E5', time: 30 }, { note: 'C#5', time: 31 }
];

export const useCanonSequencer = () => {
    const [audioContext, setAudioContext] = useState(null);
    const masterGainRef = useRef(null);
    const hasInitialized = useRef(false);

    // Initialize Audio Engine
    useEffect(() => {
        if (hasInitialized.current) return;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();

        const masterGain = ctx.createGain();
        masterGain.gain.value = 0.4;
        masterGain.connect(ctx.destination);

        // Add subtle Delay for "Space"
        const delay = ctx.createDelay();
        delay.delayTime.value = 0.3;
        const delayGain = ctx.createGain();
        delayGain.gain.value = 0.2; // Wet Mix

        masterGain.connect(delay);
        delay.connect(delayGain);
        delayGain.connect(ctx.destination);
        // Feedback
        const feedback = ctx.createGain();
        feedback.gain.value = 0.3;
        delay.connect(feedback);
        feedback.connect(delay);

        setTimeout(() => setAudioContext(ctx), 0);
        masterGainRef.current = masterGain;
        hasInitialized.current = true;

        return () => {
            // Cleanup if needed, but AudioContext usually persists
            if (ctx.state !== 'closed') ctx.close();
        };
    }, []);

    // Play Note Logic (Visualizer Driven)
    const playNote = useCallback((noteName) => {
        if (!audioContext) return;
        const ctx = audioContext;
        const freq = NOTES[noteName];
        if (!freq) return;

        const now = ctx.currentTime;

        // 1. Main Oscillator (Triangle - Body)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        // Envelope: Fast Attack, Decay
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.4, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);

        osc.connect(gain);
        gain.connect(masterGainRef.current);
        osc.start(now);
        osc.stop(now + 2.0);

        // 2. Harmonic Oscillator (Sine - Bell Tone) - One Octave Up
        // Adds "sparkle"
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, now); // Octave

        gain2.gain.setValueAtTime(0, now);
        gain2.gain.linearRampToValueAtTime(0.2, now + 0.05); // Softer attack
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 1.0);

        osc2.connect(gain2);
        gain2.connect(masterGainRef.current);
        osc2.start(now);
        osc2.stop(now + 2.0);

    }, [audioContext]);

    return {
        audioContext, // Now using state, safe to render/return
        melody: MELODY,
        beatTime: N,
        loopDuration: MELODY.length * N,
        playNote
    };
};

import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const WebcamController = ({ gestureRef, onToggleWishes, onToggleMusic }) => {
    const videoRef = useRef(null);
    const requestRef = useRef(null);
    const handLandmarkerRef = useRef(null);
    const lastVideoTime = useRef(-1);

    // Visual Feedback State
    const [currentGesture, setCurrentGesture] = useState("None");

    // Timer/State for Gestures
    const holdTimer = useRef(0);
    const hasTriggered = useRef(false);
    const lastGesture = useRef("None");

    useEffect(() => {
        const setup = async () => {
            const vision = await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
            );
            handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                    delegate: "GPU"
                },
                runningMode: "VIDEO",
                numHands: 1
            });

            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: 320, height: 240,
                        facingMode: "user"
                    }
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.addEventListener("loadeddata", predictWebcam);
                }
            }
        };

        const detectGesture = (landmarks) => {
            const indexTip = landmarks[8];
            const thumbTip = landmarks[4];
            const middleTip = landmarks[12];
            const ringTip = landmarks[16];
            const pinkyTip = landmarks[20];
            const wrist = landmarks[0];

            // Distance Helper
            const dist = (p1, p2) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

            // 1. PINCH (Grab)
            // Index & Thumb close, others ignored
            const pinchDist = dist(indexTip, thumbTip);

            // 2. OK Gesture
            // Index & Thumb close (circle), Middle/Ring/Pinky extended
            const middleExtended = dist(middleTip, wrist) > 0.3;
            const ringExtended = dist(ringTip, wrist) > 0.3;
            const pinkyExtended = dist(pinkyTip, wrist) > 0.3;

            // Prioritize OK over Pinch
            if (pinchDist < 0.08 && middleExtended && ringExtended && pinkyExtended) {
                return "OK";
            }

            if (pinchDist < 0.05) return "Pinch";

            // 3. OPEN PALM (5 Fingers)
            // All tips far from wrist
            const indexExt = dist(indexTip, wrist) > 0.3;
            const thumbExt = dist(thumbTip, wrist) > 0.3;

            if (indexExt && middleExtended && ringExtended && pinkyExtended && thumbExt) {
                return "Open_Palm";
            }

            return "None";
        };

        const predictWebcam = () => {
            if (!videoRef.current || !handLandmarkerRef.current) return;

            let now = performance.now();

            // Run at 15 FPS (approx 66ms)
            if (now - lastVideoTime.current >= 66) {
                lastVideoTime.current = now;

                try {
                    const startTimeMs = performance.now();
                    const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

                    if (results.landmarks && results.landmarks.length > 0) {
                        const landmarks = results.landmarks[0];
                        const indexTip = landmarks[8];

                        // Classify Gesture
                        const gesture = detectGesture(landmarks);
                        setCurrentGesture(gesture);

                        // Update shared Ref
                        if (gestureRef.current) {
                            gestureRef.current.x = 1.0 - indexTip.x;
                            gestureRef.current.y = indexTip.y;
                            gestureRef.current.isPinching = (gesture === "Pinch");
                            gestureRef.current.active = true;
                        }

                        // LOGIC: OK / Open Palm Triggers
                        // Detect Change
                        if (gesture !== lastGesture.current) {
                            holdTimer.current = 0;
                            hasTriggered.current = false;
                            lastGesture.current = gesture;
                        }

                        if (gesture === "OK" || gesture === "Open_Palm") {
                            holdTimer.current += 66;

                            // Trigger after 1s
                            if (holdTimer.current > 1000 && !hasTriggered.current) {
                                if (gesture === "OK") {
                                    console.log("OK Triggered - Music!");
                                    if (onToggleMusic) onToggleMusic();
                                }
                                if (gesture === "Open_Palm") {
                                    console.log("Palm Triggered - Wishes!");
                                    if (onToggleWishes) onToggleWishes();
                                }
                                hasTriggered.current = true;
                            }
                        } else {
                            holdTimer.current = 0;
                            hasTriggered.current = false;
                        }

                    } else {
                        // Hand lost
                        if (gestureRef.current) gestureRef.current.active = false;
                        setCurrentGesture("None");
                        holdTimer.current = 0;
                        hasTriggered.current = false;
                    }
                } catch (e) {
                    console.error(e);
                }
            }

            requestRef.current = requestAnimationFrame(predictWebcam);
        };

        setup();
        return () => cancelAnimationFrame(requestRef.current);
    }, [gestureRef, onToggleWishes, onToggleMusic]);


    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 pointer-events-none">
            {/* Gesture Debug Label */}
            <div className="bg-black/50 text-[#FFD700] px-3 py-1 rounded text-xs font-mono border border-white/10 backdrop-blur">
                Gesture: {currentGesture}
            </div>

            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-48 h-36 object-cover rounded-lg border-2 border-white/20 opacity-30 z-50 transform -scale-x-100"
            />
        </div>
    );
};

export default WebcamController;

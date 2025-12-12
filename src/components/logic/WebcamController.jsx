import React, { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const WebcamController = ({ gestureRef, onToggleWishes }) => {
    const videoRef = useRef(null);
    const requestRef = useRef(null);
    const handLandmarkerRef = useRef(null);
    const lastVideoTime = useRef(-1);

    // Timer for "Open Palm" gesture
    const palmHoldTimer = useRef(0);
    const lastTime = useRef(0); // Initialize with 0 to remain pure
    const hasTriggered = useRef(false); // Prevent multiple triggers in one hold

    useEffect(() => {
        const setup = async () => {
            // ... existing setup ...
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
                        width: 320, height: 240, // Low res is fine for this
                        facingMode: "user"
                    }
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.addEventListener("loadeddata", predictWebcam);
                }
            }
        };

        const predictWebcam = () => {
            if (!videoRef.current || !handLandmarkerRef.current) return;

            let now = performance.now();
            // delta was unused
            lastTime.current = now;

            // Optimize: throttle to 10 FPS
            if (now - lastVideoTime.current >= 100) {
                lastVideoTime.current = now;

                try {
                    const startTimeMs = performance.now();
                    const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

                    if (results.landmarks && results.landmarks.length > 0) {
                        const landmarks = results.landmarks[0];
                        const indexTip = landmarks[8];
                        const thumbTip = landmarks[4];
                        const pinkyTip = landmarks[20];
                        const wrist = landmarks[0];

                        // 1. Pinch Detection for "Grab"
                        const pinchDist = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);
                        const isPinching = pinchDist < 0.1;

                        // 2. Open Palm Detection for "Toggle Wishes"
                        // Heuristic: Tips are far from wrist
                        const indexDist = Math.hypot(indexTip.x - wrist.x, indexTip.y - wrist.y);
                        const pinkyDist = Math.hypot(pinkyTip.x - wrist.x, pinkyTip.y - wrist.y);
                        // Also spread: Pinky far from thumb
                        const spreadDist = Math.hypot(pinkyTip.x - thumbTip.x, pinkyTip.y - thumbTip.y);

                        const isOpenPalm = !isPinching && indexDist > 0.3 && pinkyDist > 0.3 && spreadDist > 0.3;

                        // Update Gesture Ref
                        if (gestureRef.current) {
                            gestureRef.current.x = 1.0 - indexTip.x;
                            gestureRef.current.y = indexTip.y;
                            gestureRef.current.isPinching = isPinching;
                            gestureRef.current.active = true;
                        }

                        // Handle Hold Timer
                        if (isOpenPalm) {
                            palmHoldTimer.current += 100; // Add ~100ms (since we run at 10FPS)

                            if (palmHoldTimer.current > 2000 && !hasTriggered.current) {
                                // Trigger Toggle!
                                if (onToggleWishes) onToggleWishes();
                                hasTriggered.current = true; // Wait for release
                                console.log("Toggle Triggered!");
                            }
                        } else {
                            palmHoldTimer.current = 0;
                            hasTriggered.current = false;
                        }

                    } else {
                        if (gestureRef.current) {
                            gestureRef.current.active = false;
                        }
                        palmHoldTimer.current = 0;
                        hasTriggered.current = false;
                    }
                } catch {
                    // ignore
                }
            }

            requestRef.current = requestAnimationFrame(predictWebcam);
        };

        setup();
        return () => cancelAnimationFrame(requestRef.current);
    }, [gestureRef, onToggleWishes]);


    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="fixed bottom-4 right-4 w-48 h-36 object-cover rounded-lg border-2 border-white/20 opacity-30 hover:opacity-100 transition-opacity z-50 transform -scale-x-100 pointer-events-none"
        />
    );
};

export default WebcamController;

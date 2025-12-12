import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import WebcamController from '../logic/WebcamController';
import PetToggle from './PetToggle';

import { Canvas } from '@react-three/fiber';
import BeatBounce from '../Scene/BeatBounce';

const InterfaceLayer = ({ showWishes, setShowWishes, gestureRef }) => {
    // Music State
    const [isMusicPaused, setIsMusicPaused] = useState(false);

    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
            <AnimatePresence mode="wait">
                <motion.div
                    key="hud"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: 1.5, delay: 0.5 } }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-40 pointer-events-none"
                >
                    {/* HUD Logic */}
                    <WebcamController
                        gestureRef={gestureRef}
                        onToggleWishes={() => setShowWishes(prev => !prev)}
                        onToggleMusic={() => setIsMusicPaused(prev => !prev)}
                    />

                    {/* Pet Toggle for Wishes */}
                    <PetToggle showWishes={showWishes} onToggle={() => setShowWishes(!showWishes)} />

                    {/* Title & Instructions */}
                    <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center pt-24 pointer-events-none">
                        <h1 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-[#FFF8E7] via-[#FFD700] to-[#B8860B] mb-2 drop-shadow-[0_0_25px_rgba(255,215,0,0.6)] tracking-widest uppercase origin-center animate-pulse" style={{ fontFamily: '"Cinzel", serif' }}>
                            Luminous
                        </h1>
                        <h2 className="text-2xl md:text-3xl text-[#FFD700] tracking-[0.5em] font-light opacity-90 mb-12 drop-shadow-[0_0_10px_rgba(255,215,0,0.3)]" style={{ fontFamily: '"Cinzel", serif' }}>
                            Christmas
                        </h2>
                        {/* Tips */}
                        <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 max-w-lg text-center shadow-[0_0_50px_rgba(0,0,0,0.5)] transform hover:scale-105 transition-transform duration-500 pointer-events-auto">
                            <p className="text-gray-200 text-sm md:text-base leading-relaxed tracking-wide font-light" style={{ fontFamily: '"Playfair Display", serif' }}>
                                <span className="block mb-3 text-[#FFD700] text-lg">✨ Magic Interaction ✨</span>
                                Drag to Rotate • Wave to Reveal • OK to Pause
                            </p>
                        </div>
                    </div>

                    {/* Mini Music Visualizer (Bottom Right Corner) */}
                    <div className="fixed bottom-8 right-8 z-50 pointer-events-auto">
                        <div className="w-48 h-36 rounded-xl overflow-hidden border border-white/30 shadow-[0_0_20px_rgba(255,215,0,0.2)] bg-black/40 backdrop-blur-sm transition-transform hover:scale-105">
                            <Canvas gl={{ alpha: true }}>
                                <BeatBounce isPaused={isMusicPaused} setIsPaused={setIsMusicPaused} />
                            </Canvas>
                            {/* Overlay Label */}
                            <div className="absolute bottom-2 left-2 text-[10px] text-white/50 font-mono pointer-events-none">
                                CANON IN D
                            </div>
                            {/* Click Hint */}
                            <div className="absolute top-2 right-2 text-white/40 text-[8px]">
                                {isMusicPaused ? "PAUSED" : "PLAYING"}
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="absolute bottom-6 w-full text-center pointer-events-none opacity-40">
                        <p className="text-[#FFD700] text-xs tracking-widest" style={{ fontFamily: '"Cinzel", serif' }}>
                            DESIGNED BY ANTIGRAVITY
                        </p>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default InterfaceLayer;


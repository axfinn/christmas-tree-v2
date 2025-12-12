import React, { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, useAnimation } from 'framer-motion';
// Import the image to ensure Vite bundles it correctly and we get the fresh version
import animeDeerImg from '../../assets/anime_deer.png';

const PetToggle = ({ showWishes, onToggle }) => {
    const [isHovered, setIsHovered] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [direction, setDirection] = useState(1); // 1 = Right, -1 = Left
    const controls = useAnimation();

    // Random Wandering Logic (Orbit around the Tree)
    useEffect(() => {
        if (isHovered || isDragging) {
            controls.stop();
            return;
        }

        let isMounted = true;

        const loop = async () => {
            if (!isMounted) return;
            if (isHovered || isDragging) return;

            // Orbit Logic: Wander around the center (Tree)
            // Center is roughly window center
            const centerX = window.innerWidth / 2;
            const centerY = window.innerHeight / 2;

            // Define an orbit zone: stay between 20% and 40% of standard dimension from center
            // This ensures it circles the tree but doesn't go too far out or too close in
            const minRadius = Math.min(window.innerWidth, window.innerHeight) * 0.25;
            const maxRadius = Math.min(window.innerWidth, window.innerHeight) * 0.40;

            const randomRadius = minRadius + Math.random() * (maxRadius - minRadius);
            const randomAngle = Math.random() * Math.PI * 2;

            // Calculate absolute target position
            // Since we animate absolute 'x' and 'y', we map directly to viewport
            const targetX = centerX + Math.cos(randomAngle) * randomRadius;
            const targetY = centerY + Math.sin(randomAngle) * randomRadius;

            // Determine Direction
            setDirection(targetX > (window.prevX || 0) ? 1 : -1);
            window.prevX = targetX;

            // Move there
            await controls.start({
                x: targetX,
                y: targetY,
                transition: { duration: Math.random() * 4 + 4, ease: "easeInOut" } // Slower, calmer movement
            });

            if (isMounted && !isHovered && !isDragging) {
                // Wait a bit
                await new Promise(r => setTimeout(r, Math.random() * 2000 + 500));
                loop();
            }
        };

        const timeout = setTimeout(loop, 100);
        return () => {
            isMounted = false;
            clearTimeout(timeout);
        };
    }, [isHovered, isDragging, controls]);


    // Variants for the floating animation (bobbing while moving)
    const floatVariants = {
        animate: {
            y: [0, -3, 0], // Subtle bob
            scale: [1, 1.05, 1], // Breathing effect
            rotate: [0, 2, -2, 0], // Slight wiggle
            transition: {
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut"
            }
        },
        hover: {
            scale: 1.2,
            rotate: [0, -5, 5, 0], // Excited wiggle
            y: 0,
            transition: {
                duration: 0.4,
                y: { duration: 0 },
                rotate: { repeat: Infinity, duration: 0.5 }
            }
        },
        tap: {
            scale: 0.8,
            rotate: 0
        }
    };

    // Simple Sound Synthesis for "Chirp"
    const playChirp = () => {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

            gain.gain.setValueAtTime(0.3, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.1);
        } catch {
            // Ignore audio errors (e.g. if user hasn't interacted yet)
        }
    };

    return (
        <motion.div
            // explicit container size
            style={{ width: '50px', height: '50px', maxWidth: '50px', maxHeight: '50px', zIndex: 100 }}
            className="fixed cursor-pointer pointer-events-auto touch-none"
            initial={{ x: window.innerWidth * 0.8, y: window.innerHeight * 0.8 }}
            animate={controls}
            drag
            dragMomentum={false} // Don't slide after release
            onDragStart={() => setIsDragging(true)}
            onDragEnd={() => setIsDragging(false)}
            whileHover="hover"
            whileTap="tap"
            onHoverStart={() => {
                setIsHovered(true);
                playChirp(); // Play sound on hover
            }}
            onHoverEnd={() => setIsHovered(false)}
            onClick={() => {
                if (!isDragging) {
                    playChirp(); // Play sound on click
                    onToggle();
                }
            }}
            title={showWishes ? "Hush..." : "Speak!"}
        >
            <motion.div
                // Inner container
                variants={floatVariants}
                animate={isHovered ? "hover" : "animate"}
                style={{ scaleX: direction, width: '100%', height: '100%' }} // Match parent size
                className="relative"
            >

                {/* Speech Bubble (Tooltip) - Need to counter-flip if parent is flipped */}
                <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: isHovered ? 1 : 0, scale: isHovered ? 1 : 0 }}
                    className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 rounded-xl text-xs text-[#FFD700] whitespace-nowrap"
                    style={{ fontFamily: '"Noto Serif SC", serif', scaleX: direction }} // Counter-flip text
                >
                    {showWishes ? "关闭弹幕" : "开启弹幕"}
                </motion.div>

                {/* Anime Deer Image */}
                <img
                    src={animeDeerImg}
                    alt="Magic Deer"
                    // DIRECTLY enforcing size on the image tag to override EVERYTHING
                    style={{
                        width: '50px',
                        height: '50px',
                        maxWidth: '50px',
                        maxHeight: '50px',
                        minWidth: '50px',
                        minHeight: '50px',
                        objectFit: 'contain'
                    }}
                    className="filter drop-shadow-[0_0_2px_rgba(255,255,255,0.4)]" // Reduced drop shadow significantly
                    draggable={false}
                />
            </motion.div>
        </motion.div>
    );
};

export default PetToggle;

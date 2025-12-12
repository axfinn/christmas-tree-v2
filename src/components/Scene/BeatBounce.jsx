/* eslint-disable react-hooks/refs */
import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Trail, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { useCanonSequencer } from '../logic/CanonSequencer';

const BeatBounce = () => {
    const ballRef = useRef();
    const [isPaused, setIsPaused] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    // Audio Logic
    const { audioContext, melody, playNote } = useCanonSequencer(!isPaused);

    // Physics State
    // Calibrated Drop:
    // We want the ball to land at Z=0 (First Bar) after free-falling.
    // Gravity = 40. Speed = 10.
    // Let's drop from Y=5. Time to fall: t = sqrt(2*h/g) = sqrt(10/40) = sqrt(0.25) = 0.5s.
    // Distance traveled in Z: d = speed * t = 10 * 0.5 = 5.
    // So if we want to land at Z=0, we must start at Z = -5.
    const ballPos = useRef(new THREE.Vector3(0, 5, -5));
    const ballVel = useRef(new THREE.Vector3(0, 0, 10)); // Speed synced to rhythm
    // Rhythm Sync:
    // Beat Time = 0.8s (75 BPM).
    // Bar Spacing = 8. Speed = 10.
    // Jump Duration needs to be 0.8s.
    // Rhythm Check: t_flight = 2*vy / g.
    // 0.8 = 2*vy / 40 => 32 = 2*vy => vy = 16.
    // Previous JUMP_FORCE was calculated as GRAVITY * (beatTime / 2) = 40 * 0.4 = 16.
    // Perfect. Gravity 40, Jump 16 gives exactly 0.8s airtime. 

    const GRAVITY = 40;
    const JUMP_FORCE = 16;
    const SPEED = 10;
    const BAR_SPACING = 8;

    // Bar State
    const [bars, setBars] = useState([]);

    // Generate Bars from Melody (Repeatedly)
    // We just render enough bars for the loop and cycle them visually?
    // Or simpler: Just render the whole loop once, and teleport ball back?
    // "Infinite Runner" feels better. We'll spawn chunks of the melody.
    const loopCount = useRef(0);
    const lastSpawnIndex = useRef(-1);

    // Interaction Refs
    const planeRef = useRef();
    const isDraggingRef = useRef(false);
    const hasDraggedRef = useRef(false); // To distinguish click from drag

    useFrame((state, delta) => {
        if (!ballRef.current || isPaused) return;

        // 1. Ball Movement
        ballPos.current.z += SPEED * delta;

        // 2. Ball Physics (Gravity)
        ballVel.current.y -= GRAVITY * delta;
        ballPos.current.y += ballVel.current.y * delta;

        // 3. Collision & Music Trigger
        const floorHeight = 0;
        if (ballPos.current.y <= floorHeight) {
            // Impact!
            ballPos.current.y = floorHeight;
            ballVel.current.y = JUMP_FORCE;

            // Trigger Logic: Check for nearest bar to play sound
            const hitBar = bars.find(b => Math.abs(b.position[2] - ballPos.current.z) < 2.0);

            if (hitBar && !hitBar.hit) {
                hitBar.hit = true; // Mark handled
                playNote(hitBar.note); // ALWAYS play sound if we are at the right time (Z)

                // Visual Hit Check (X-axis)
                const xDist = Math.abs(ballPos.current.x - hitBar.position[0]);
                if (xDist < 2.5) {
                    hitBar.visualHit = true; // For Flash effect
                }
            }
        }

        ballRef.current.position.copy(ballPos.current);

        // 4. Bar Spawning
        const spawnHorizon = ballPos.current.z + 50;
        const nextNoteIndex = (lastSpawnIndex.current + 1) % melody.length;
        const nextNote = melody[nextNoteIndex];
        const predictedZ = (loopCount.current * melody.length + nextNoteIndex) * BAR_SPACING;

        if (predictedZ < spawnHorizon) {
            // Map Note Pitch to X
            // D3 .. B5. Map to range -5 to 5.
            // Simple hash or explicit map?
            // Let's just alternate or use simple heuristic for now visual variety
            // Or map frequency to X?
            // D3 (146) -> Left(-4). B5 (987) -> Right(4).
            // Note map needed if we want pitch-perfect placement
            // Quick hash for demo
            const pitchVal = nextNote.note.charCodeAt(0) + (nextNote.note.includes('5') ? 10 : 0);
            const xPos = ((pitchVal % 5) - 2) * 2; // -4, -2, 0, 2, 4

            setBars(prev => [
                ...prev.slice(0),
                {
                    id: Math.random(), // unique id
                    position: [xPos, -2, predictedZ],
                    color: new THREE.Color().setHSL((nextNoteIndex / melody.length), 0.8, 0.5),
                    note: nextNote.note,
                    hit: false,
                    visualHit: false // Initialize visualHit
                }
            ].filter(b => b.position[2] > ballPos.current.z - 20));

            lastSpawnIndex.current = nextNoteIndex;
            if (nextNoteIndex === melody.length - 1) {
                loopCount.current++;
            }
        }

        // 5. Auto-Steer (Only if NOT dragging)
        if (!isDraggingRef.current) {
            // Find next target
            const targetBar = bars.find(b => b.position[2] > ballPos.current.z);
            if (targetBar) {
                // Faster Lerp (10 vs 5)
                ballPos.current.x = THREE.MathUtils.lerp(ballPos.current.x, targetBar.position[0], 10 * delta);
            }
        }

        // 6. Update Input Plane Position (CRITICAL FIX)
        if (planeRef.current) {
            planeRef.current.position.z = ballPos.current.z; // Follow ball exactly
        }
    });

    // Camera
    const camRef = useRef();
    useFrame(() => {
        if (camRef.current && ballPos.current) {
            camRef.current.position.set(0, 10, ballPos.current.z - 12);
            camRef.current.lookAt(0, 0, ballPos.current.z + 8);
        }
    });

    // Ensure Audio Context is running
    useEffect(() => {
        const resumeAudio = () => {
            if (audioContext && audioContext.state === 'suspended') {
                audioContext.resume().catch(e => console.log("Audio resume failed, waiting for interaction", e));
            }
        };

        // Try immediately on mount (might work if recent interaction)
        resumeAudio();

        window.addEventListener('click', resumeAudio);
        window.addEventListener('touchstart', resumeAudio);
        return () => {
            window.removeEventListener('click', resumeAudio);
            window.removeEventListener('touchstart', resumeAudio);
        };
    }, [audioContext]);

    // Drag Interaction Logic
    const { viewport } = useThree();
    const handlePointerDown = (e) => {
        isDraggingRef.current = true;
        hasDraggedRef.current = false; // Reset drag flag
        setIsDragging(true); // For visual feedback if needed
        e.stopPropagation(); // Prevent bubbling

        // Resume Audio
        if (audioContext?.state === 'suspended') audioContext.resume();
    };

    const handlePointerUp = (e) => {
        isDraggingRef.current = false;
        setIsDragging(false);
        e.stopPropagation();

        // If we didn't drag much, treat as Click -> Toggle Pause
        if (!hasDraggedRef.current) {
            setIsPaused(p => !p);
        }
    };

    const handlePointerMove = (e) => {
        if (isDraggingRef.current) {
            hasDraggedRef.current = true; // Mark as dragged

            // Map screen X to world X
            const x = (e.pointer.x * viewport.width) / 2;
            ballPos.current.x = Math.max(-6, Math.min(6, x));
        }
    };

    return (
        <group>
            <PerspectiveCamera ref={camRef} makeDefault position={[0, 10, -12]} fov={50} />

            {/* Input Plane: Follows Ball (Updated in useFrame) */}
            <mesh
                ref={planeRef}
                position={[0, 0, 0]}
                rotation={[-Math.PI / 2, 0, 0]} // Horizontal, facing up
                visible={false}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerUp}
            >
                <planeGeometry args={[100, 100]} />
            </mesh>

            {/* The Ball */}
            <Trail width={1.2} length={6} color="#FFD700" attenuation={t => t * t}>
                <mesh ref={ballRef}>
                    <sphereGeometry args={[0.5, 32, 32]} />
                    <meshStandardMaterial
                        color="#FFD700"
                        emissive={isDragging ? "#FFF" : "#FFD700"}
                        emissiveIntensity={isDragging ? 2 : 1}
                        roughness={0.1}
                        metalness={1}
                    />
                </mesh>
            </Trail>

            {/* Bars */}
            {bars.map(bar => (
                <MusicBar key={bar.id} {...bar} />
            ))}

            {/* Lighting */}
            <ambientLight intensity={0.2} />
            <pointLight position={[0, 10, ballPos.current.z]} intensity={2} />
        </group>
    );
};

const MusicBar = ({ position, color, visualHit }) => {
    // Check approximate distance for "Hit" effect
    // Visual flash if hit
    // const dist = Math.abs(position[2] - ballZ);
    // Visual flash if hit

    return (
        <group position={position}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.3, 0.3, 3, 16]} />
                <meshStandardMaterial
                    color={color}
                    emissive={color}
                    emissiveIntensity={visualHit ? 4.0 : 0.5}
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
            <mesh position={[0, -2, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 4, 8]} />
                <meshStandardMaterial color="#333" />
            </mesh>
        </group>
    );
};

export default BeatBounce;

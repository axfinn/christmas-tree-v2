import React, { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Trail, Html } from '@react-three/drei';
import * as THREE from 'three';

const RhythmBall = ({ getAudioData }) => {
    const ballRef = useRef();
    const { clock } = useThree();
    const [lastImpactTime, setLastImpactTime] = useState(0);

    // Physics State
    const position = useRef(new THREE.Vector3(5, 5, 0)); // Start high
    const velocity = useRef(new THREE.Vector3(0, 0, 0));

    useFrame((state, delta) => {
        if (!ballRef.current) return;

        // 1. Get Audio Data (Bass/Kick)
        const audio = getAudioData(); // { average, data }
        const energy = audio.average || 0;

        // Normalize energy (0-255) to 0-1
        const intensity = energy / 255;

        // 2. Physics Update (Gravity)
        velocity.current.y -= 25.0 * delta; // Gravity
        position.current.addScaledVector(velocity.current, delta);

        // 3. Ground Collision (Lattice Impact)
        const groundLevel = -5; // Base level

        if (position.current.y <= groundLevel) {
            position.current.y = groundLevel;

            // Bounce!
            // If music is loud (beat), bounce higher
            // If quiet, small bounce
            const bounceForce = 10 + (intensity * 20); // Base 10, max 30
            velocity.current.y = bounceForce;

            // Trigger visual impact
            setLastImpactTime(state.clock.elapsedTime);
        }

        // Apply Position
        ballRef.current.position.copy(position.current);

        // Rotation (roll)
        ballRef.current.rotation.x -= velocity.current.y * 0.05;
    });


    // Create a 5x5 grid of tiles
    const gridSize = 5;
    const spacing = 2.5;

    return (
        <group>
            {/* The Ball */}
            <Trail
                width={2}
                length={6}
                color={new THREE.Color(2, 0.5, 0.5)} // Hot glowing red trail
                attenuation={(t) => t * t}
            >
                <mesh ref={ballRef} position={[5, 10, 0]}>
                    <sphereGeometry args={[0.5, 32, 32]} />
                    <meshStandardMaterial
                        color="#ff0055"
                        emissive="#ff0055"
                        emissiveIntensity={2}
                        roughness={0.1}
                        metalness={0.8}
                    />
                </mesh>
            </Trail>

            {/* The Lattice Tiles */}
            <group position={[5, -5.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                {Array.from({ length: gridSize * gridSize }).map((_, i) => {
                    const x = (i % gridSize) - Math.floor(gridSize / 2);
                    const y = Math.floor(i / gridSize) - Math.floor(gridSize / 2);

                    // Simple distance check for lighting up "current" tile
                    // We cheat a bit by using the ball's X position to highlight the center column or random
                    // For now, let's just light up the center one heavily on impact
                    const isCenter = x === 0 && y === 0;
                    const impactFactor = isCenter ? Math.max(0, 1 - (clock.elapsedTime - lastImpactTime) * 5) : 0;

                    return (
                        <mesh key={i} position={[x * spacing, y * spacing, 0]}>
                            <planeGeometry args={[2, 2]} />
                            <meshBasicMaterial
                                color={isCenter && impactFactor > 0.1 ? "#ff0088" : "#00ffff"}
                                transparent
                                opacity={isCenter ? 0.2 + impactFactor : 0.1}
                                side={THREE.DoubleSide}
                                wireframe={!isCenter} // Solid center on impact
                            />
                        </mesh>
                    );
                })}
            </group>
        </group>
    );
};

export default RhythmBall;

import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Image, Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';

const PhotoItem = ({ url, position, label, gestureRef }) => {
    const ref = useRef();
    const textRef = useRef();
    const [hovered, setHovered] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const targetScale = useRef(0);
    const currentPosition = useRef(new THREE.Vector3(...position));
    const floatTimer = useRef(0);
    const lastDragPos = useRef(new THREE.Vector3());

    // Helper for scale state
    const sizeLogic = (dragging, hover, summoned, isFloating) => {
        if (dragging || isFloating) return 2.2; // Full view
        if (hover) return 0.6;
        if (summoned) return 0.4;
        return 0; // Hidden
    };

    useFrame((state, delta) => {
        let x, y;
        let isPinching = false;
        const viewport = state.viewport;

        // Input Source: Hand or Mouse
        if (gestureRef && gestureRef.current && gestureRef.current.active) {
            x = (gestureRef.current.x * 2 - 1) * (viewport.width / 2);
            y = -(gestureRef.current.y * 2 - 1) * (viewport.height / 2);
            isPinching = gestureRef.current.isPinching;
        } else {
            x = (state.pointer.x * viewport.width) / 2;
            y = (state.pointer.y * viewport.height) / 2;
            // Mouse click handled via props, but we need to know if we should override 'pinch'
            // We'll rely on isDragging state for mouse, which is set by events
        }

        // Check distance for "Hand Hover" interaction
        const dist = Math.hypot(position[0] - x, position[1] - y);
        const isSummoned = dist < 2.0;

        // Gesture Drag Logic
        // If pinching and close (or already dragging), treat as drag
        if (isPinching && (isSummoned || isDragging)) {
            if (!isDragging) setIsDragging(true);
        } else if (!isPinching && isDragging && gestureRef && gestureRef.current && gestureRef.current.active) {
            // Only release if it was a hand drag (pinch stopped)
            setIsDragging(false);
            floatTimer.current = 0; // Start float timer on release
            lastDragPos.current.copy(currentPosition.current);
        }

        // 1. Position Logic
        if (isDragging) {
            // Pulling out: Follow input
            const targetZ = 3.0;
            currentPosition.current.x = THREE.MathUtils.lerp(currentPosition.current.x, x, delta * 15);
            currentPosition.current.y = THREE.MathUtils.lerp(currentPosition.current.y, y, delta * 15);
            currentPosition.current.z = THREE.MathUtils.lerp(currentPosition.current.z, targetZ, delta * 5);

            floatTimer.current = 0; // Reset timer
        } else {
            // Not Dragging. Check Timer.
            floatTimer.current += delta;

            if (floatTimer.current < 5.0 && lastDragPos.current.length() > 0) {
                // Float phase (Shows for a while)
                // Gently bob at the last pulled position
                currentPosition.current.x = THREE.MathUtils.lerp(currentPosition.current.x, lastDragPos.current.x, delta * 2);
                currentPosition.current.y = THREE.MathUtils.lerp(currentPosition.current.y, lastDragPos.current.y, delta * 2);
                currentPosition.current.z = THREE.MathUtils.lerp(currentPosition.current.z, lastDragPos.current.z, delta * 2);

                // Add breathing motion
                currentPosition.current.y += Math.sin(state.clock.elapsedTime * 2) * 0.005;
            } else {
                // Time up! Returns home.
                currentPosition.current.x = THREE.MathUtils.lerp(currentPosition.current.x, position[0], delta * 4);
                currentPosition.current.y = THREE.MathUtils.lerp(currentPosition.current.y, position[1], delta * 4);
                currentPosition.current.z = THREE.MathUtils.lerp(currentPosition.current.z, position[2], delta * 4);
            }
        }

        // 3. Scale Logic
        let s = sizeLogic(isDragging, hovered, isSummoned, floatTimer.current < 5.0 && lastDragPos.current.length() > 0);
        targetScale.current = THREE.MathUtils.lerp(targetScale.current, s, delta * 5.0);

        if (ref.current) {
            ref.current.position.copy(currentPosition.current);
            ref.current.scale.setScalar(targetScale.current);
            ref.current.lookAt(state.camera.position);

            if (!isDragging && isSummoned && floatTimer.current > 5.0) {
                ref.current.rotation.z = Math.sin(state.clock.elapsedTime + position[0]) * 0.1;
            } else {
                ref.current.rotation.z = 0;
            }
        }

        // 4. Text Opacity Logic (Imperative update)
        if (textRef.current) {
            const shouldShow = isDragging || (floatTimer.current < 5.0 && lastDragPos.current.length() > 0);
            textRef.current.fillOpacity = shouldShow ? 1 : 0;
        }
    });

    const handlePointerDown = (e) => {
        e.stopPropagation();
        setIsDragging(true);
        e.target.setPointerCapture(e.pointerId);
    };

    const handlePointerUp = (e) => {
        setIsDragging(false);
        e.target.releasePointerCapture(e.pointerId);
        floatTimer.current = 0; // Start float
        lastDragPos.current.copy(currentPosition.current);
    };

    return (
        <group>
            <Billboard
                ref={ref}
                position={position}
            >
                <Image
                    url={url}
                    transparent
                    scale={[1.5, 2, 1]}
                    onPointerOver={() => setHovered(true)}
                    onPointerOut={() => setHovered(false)}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerMove={(e) => isDragging && e.stopPropagation()}
                />
                <Text
                    ref={textRef} // 2. Connect textRef to <Text> component
                    position={[0, -1.2, 0]}
                    fontSize={0.2}
                    color="white"
                    anchorX="center"
                    anchorY="middle"
                    fillOpacity={0} // 3. Remove fillOpacity prop from <Text> (set default 0)
                >
                    {label}
                </Text>
            </Billboard>
        </group>
    );
};

const HiddenPhotos = ({ gestureRef }) => {
    const photos = [
        { url: '/christmas_memory_1_1765193220609.png', pos: [0, 0, 0.5], label: 'Snowman' },
        { url: '/christmas_memory_2_1765193240815.png', pos: [1.5, 1, -0.5], label: 'Gifts' },
        { url: '/christmas_memory_3_1765193261086.png', pos: [-1.5, -0.5, 0], label: 'Cookies' },
    ];

    return (
        <group>
            {photos.map((p, i) => (
                <PhotoItem key={i} url={p.url} position={p.pos} label={p.label} gestureRef={gestureRef} />
            ))}
        </group>
    );
};

export default HiddenPhotos;

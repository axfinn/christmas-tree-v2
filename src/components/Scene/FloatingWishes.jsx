/* eslint-disable react-hooks/purity */
import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';

const WISHES = [
    "Merry Christmas", "圣诞快乐", "No Bugs 2026",
    "High FPS", "Low Latency", "Warm GPU",
    "Code & Peace", "Happy Deploy", "Zero Errors",
    "万事如意", "404 Sadness Not Found", "Full Battery",
    "Stay Creative", "Infinite Loop of Joy", "Hello World"
];

const COLORS = [
    "#FF00FF", // Magenta
    "#00FFFF", // Cyan
    "#00FF00", // Lime
    "#FFD700", // Gold
    "#FF4500", // OrangeRed
    "#1E90FF", // DodgerBlue
];

const WishItem = ({ text, position, speed, delay }) => {
    const ref = useRef();
    const [myText, setMyText] = useState(text);
    const [myColor, setMyColor] = useState(COLORS[Math.floor(Math.random() * COLORS.length)]);

    // Initial Spawn: Inside the tree texture
    const pos = useRef(new THREE.Vector3(...position));
    const timer = useRef(-delay);
    const opacity = useRef(0);
    const scale = useRef(0);

    // Random drift direction (Outward from center)
    const drift = useRef(new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        0,
        (Math.random() - 0.5) * 0.5
    ));

    useFrame((state, delta) => {
        timer.current += delta;

        if (timer.current > 0) {
            // Physics: Fall Down & Drift Out
            const fallSpeed = speed * (1.0 + timer.current * 0.2); // Accelerate slightly
            pos.current.y -= fallSpeed * delta;
            pos.current.x += drift.current.x * delta;
            pos.current.z += drift.current.z * delta;

            const life = timer.current;

            // 1. Pop Out from Tree (Scale)
            if (life < 0.5) {
                // Quick Pop
                scale.current = Math.sin(life * Math.PI) * 1.5; // Bounce up
                if (life > 0.2 && scale.current < 1.0) scale.current = 1.0;

                // Opacity Fade In (More transparent now, max 0.6)
                opacity.current = Math.min(0.6, life * 2.0);
            } else if (life > 5.0) {
                // Fade Out
                opacity.current = Math.max(0, 0.6 - (life - 5.0) / 2.0);
                scale.current = THREE.MathUtils.lerp(scale.current, 0, delta * 2);
            } else {
                // Settle
                scale.current = THREE.MathUtils.lerp(scale.current, 1.0, delta * 2);
                opacity.current = 0.6;
            }

            // Reset (Respawn inside tree)
            if (life > 7.0) {
                timer.current = 0;
                scale.current = 0;

                // Random Point in Cone (Tree Shape)
                // Height -2 to 2
                const h = (Math.random() * 4) - 1.0; // Bias towards top slightly
                const r = (2.0 - h) * 0.4 * Math.random(); // Radius shrinks as we go up
                const angle = Math.random() * Math.PI * 2;

                pos.current.set(
                    Math.cos(angle) * r,
                    h,
                    Math.sin(angle) * r
                );

                drift.current.set(
                    Math.cos(angle) * 0.5, // Drift away from center
                    0,
                    Math.sin(angle) * 0.5
                );

                setMyText(WISHES[Math.floor(Math.random() * WISHES.length)]);
                setMyColor(COLORS[Math.floor(Math.random() * COLORS.length)]);
            }
        }

        if (ref.current) {
            ref.current.position.copy(pos.current);
            ref.current.fillOpacity = Math.max(0, opacity.current);
            ref.current.scale.setScalar(scale.current);
            ref.current.color = myColor;
            ref.current.lookAt(state.camera.position);
        }
    });

    return (
        <Billboard>
            <Text
                ref={ref}
                fontSize={0.2} // Reduced size for elegance
                color={myColor}
                font="https://fonts.gstatic.com/s/raleway/v14/1Ptrg8zYS_SKggPNwK4vaqI.woff"
                outlineWidth={0.008} // Thinner outline
                outlineColor="#FFFFFF"
                outlineOpacity={0.15}
                anchorX="center"
                anchorY="middle"
                fillOpacity={0}
                transparent
            >
                {myText}
            </Text>
        </Billboard>
    );
};

const FloatingWishes = ({ count = 15 }) => {
    const items = useMemo(() => {
        return new Array(count).fill(0).map(() => {
            // Initial Scatter in/around tree
            const h = (Math.random() * 4) - 1.5;
            const r = (2.5 - h) * 0.5 * Math.random();
            const angle = Math.random() * Math.PI * 2;

            return {
                text: WISHES[Math.floor(Math.random() * WISHES.length)],
                position: [
                    Math.cos(angle) * r,
                    h,
                    Math.sin(angle) * r
                ],
                speed: 0.2 + Math.random() * 0.3,
                delay: Math.random() * 10
            };
        });
    }, [count]);

    return (
        <group>
            {items.map((item, i) => (
                <WishItem
                    key={i}
                    text={item.text}
                    position={item.position}
                    speed={item.speed}
                    delay={item.delay}
                />
            ))}
        </group>
    );
};

export default FloatingWishes;

import React, { Suspense, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { OrbitControls, Stars, Sparkles, Float, Hud, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import ChristmasTree from './ChristmasTree';
import Snow from './Snow';
import FloatingWishes from './FloatingWishes';



const CameraRig = ({ isFlying, setIsFlying }) => {
    useFrame((state) => {
        if (!isFlying) return; // Stop interfering once flight is done

        // Target: Z=7.0 with FOV=35 creates a "Telephoto" look (flatter, less deformed)
        // Start: Fly high [0, 10, 35] -> End: [0, 0, 7]
        const target = new THREE.Vector3(0, 0, 7.0);

        state.camera.position.lerp(target, 0.05);
        state.camera.lookAt(0, 0, 0);

        // Check if arrived
        if (state.camera.position.distanceTo(target) < 0.1) {
            setIsFlying(false);
        }
    });
    return null;
}

const MainScene = ({ showWishes, gestureRef }) => {
    // Track if camera is being controlled by the transition rig
    const [isFlying, setIsFlying] = useState(true);

    return (
        <Canvas
            camera={{ position: [0, 10, 35], fov: 35 }}
            dpr={[1, 1.5]} // Limit pixel ratio for performance
            gl={{ powerPreference: "high-performance", antialias: false }} // Disable default AA when using PostProcessing
            style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 0 }}
        >
            {/* Background Color */}
            <color attach="background" args={['#020210']} />

            <CameraRig isFlying={isFlying} setIsFlying={setIsFlying} />

            {/* Atmosphere - Optimized Counts */}
            <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
            <Sparkles size={2} scale={[10, 10, 10]} count={50} speed={0.5} opacity={0.5} color="#ffd700" />

            {/* Post Processing - Optimized */}
            <EffectComposer disableNormalPass multisampling={0}>
                <Bloom
                    luminanceThreshold={0.2}
                    luminanceSmoothing={0.9}
                    height={300}
                    intensity={1.2}
                    levels={6} // Reduced levels
                    mipmapBlur
                />
                {/* Vignette */}
                <Vignette eskil={false} offset={0.3} darkness={0.5} />
            </EffectComposer>

            <Suspense fallback={null}>
                <Snow count={1500} />
                {showWishes && <FloatingWishes />}
                <ChristmasTree gestureRef={gestureRef} />

                <OrbitControls
                    enablePan={false}
                    enableZoom={true} // Explicitly enable zoom
                    maxPolarAngle={Math.PI / 1.6}
                    minPolarAngle={Math.PI / 3}
                    maxDistance={20} // Allow zooming out far
                    minDistance={2}  // Allow zooming in close
                    autoRotate={true}
                    autoRotateSpeed={0.8}
                    enabled={!isFlying} // Give control to user only after flight
                />
            </Suspense>
        </Canvas>
    );
};

export default MainScene;

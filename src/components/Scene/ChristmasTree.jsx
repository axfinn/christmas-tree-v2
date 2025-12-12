/* eslint-disable react-hooks/purity */
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AdditiveBlending } from 'three';
import HiddenPhotos from './HiddenPhotos';

// Custom Shader for the Particles
const ParticleMaterial = {
    uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector3(100, 100, 0) },
    },
    vertexShader: `
    uniform float uTime;
    uniform vec3 uMouse;
    attribute float aRandom;
    attribute float aSize;
    attribute float aSpeed;
    attribute vec3 aColor;
    attribute float aIsGift; 
    
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      // Base Color
      vColor = aColor;
      vec3 pos = position;

      float t = uTime * aSpeed;
      
      // Twinkle Effect (Random brightness fluctuation)
      float twinkle = sin(t * 3.0 + aRandom * 100.0) * 0.5 + 0.5;
      
      // Interaction Distance
      float dist = length(pos - uMouse);

      // --- Normal Particles Logic ---
      if (aIsGift < 0.5) {
          // Wobble
          pos.x += sin(t * 2.0 + pos.y * 5.0) * 0.02;
          pos.z += cos(t * 1.5 + pos.y * 5.0) * 0.02;
          pos.y += sin(t * 3.0 + pos.x) * 0.02;

          // Repulsion
          if (dist < 1.5) {
            vec3 dir = normalize(pos - uMouse);
            float force = (1.5 - dist) * 1.5; 
            pos += dir * force; 
          }
           vAlpha = (0.6 + 0.4 * twinkle); // Base alpha + twinkle
      } 
      // --- Hidden Gift Logic ---
      else {
          // Pulse size
          float pulse = sin(t * 3.0) * 0.2 + 1.0;
          
          if (dist < 1.0) {
             vColor = vec3(1.0, 1.0, 0.8); // Turn Warm White when found
             float shake = sin(t * 20.0) * 0.05; 
             pos.x += shake;
          } else {
             // Slowly rotate inside
             float angle = t * 0.5;
             float x = pos.x * cos(angle) - pos.z * sin(angle);
             float z = pos.x * sin(angle) + pos.z * cos(angle);
             pos.x = x;
             pos.z = z;
          }
          
          vAlpha = 1.0; 
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      float finalSize = (30.0 * aSize + 10.0);
      if (aIsGift > 0.5) finalSize *= 3.0; // Make gifts bigger

      gl_PointSize = finalSize * (1.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
    fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      if (dist > 0.5) discard;
      
      float strength = 1.0 - (dist * 2.0);
      strength = pow(strength, 3.0); // Sharper falloff for sparkly look

      gl_FragColor = vec4(vColor, strength * vAlpha);
    }
  `
};

const ChristmasTree = ({ gestureRef }) => {
    const shaderRef = useRef();

    // Generate Geometry
    const { positions, colors, sizes, speeds, randoms, isGift } = useMemo(() => {
        const count = 5000;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const speeds = new Float32Array(count);
        const randoms = new Float32Array(count);
        const isGift = new Float32Array(count);

        const colorPalette = [
            new THREE.Color('#0f5e2c'), // Forest Green
            new THREE.Color('#10743a'), // Emerald
            new THREE.Color('#ffd700'), // Gold
            new THREE.Color('#ffffff'), // White Sparkle
        ];

        const giftColor = new THREE.Color('#ff0055'); // Hot Pink/Red (Hidden Gems)

        for (let i = 0; i < count; i++) {
            sizes[i] = Math.random();
            speeds[i] = 0.5 + Math.random();
            randoms[i] = Math.random();

            // Decided if this is a gift (1 in 200 chance approx)
            let isHiddenGift = false;
            if (i < 20) isHiddenGift = true;

            if (isHiddenGift) {
                isGift[i] = 1.0;
                // Place inside core
                const h = Math.random() * 0.8 + 0.1;
                const theta = Math.random() * Math.PI * 2;
                const r = Math.random() * 0.3;

                positions[i * 3] = r * Math.cos(theta);
                positions[i * 3 + 1] = h * 4 - 2;
                positions[i * 3 + 2] = r * Math.sin(theta);

                colors[i * 3] = giftColor.r;
                colors[i * 3 + 1] = giftColor.g;
                colors[i * 3 + 2] = giftColor.b;

                sizes[i] = 1.0;
            } else {
                isGift[i] = 0.0;
                // Normal Tree
                const h = Math.random();
                const theta = h * Math.PI * 15 + Math.random() * Math.PI * 0.5;
                const r = (1 - h) * 1.8 + Math.random() * 0.2 + 0.1;

                const x = r * Math.cos(theta);
                const y = h * 4 - 2;
                const z = r * Math.sin(theta);

                positions[i * 3] = x;
                positions[i * 3 + 1] = y;
                positions[i * 3 + 2] = z;

                // Weighted Random Color (More Gold near top!)
                let paletteIndex;
                if (h > 0.8 && Math.random() > 0.5) {
                    paletteIndex = 2; // Gold
                } else if (Math.random() > 0.9) {
                    paletteIndex = 3; // Occasional White
                } else {
                    paletteIndex = Math.random() > 0.5 ? 0 : 1; // Greens
                }

                const color = colorPalette[paletteIndex];
                colors[i * 3] = color.r;
                colors[i * 3 + 1] = color.g;
                colors[i * 3 + 2] = color.b;
            }
        }

        return { positions, colors, sizes, speeds, randoms, isGift };
    }, []);

    // Frame Loop
    useFrame(({ clock, mouse, viewport }) => {
        if (shaderRef.current) {
            shaderRef.current.uniforms.uTime.value = clock.getElapsedTime();

            // Check if Hand is active
            let x, y;
            if (gestureRef && gestureRef.current && gestureRef.current.active) {
                // Map 0-1 to viewport
                x = (gestureRef.current.x * 2 - 1) * (viewport.width / 2);
                y = -(gestureRef.current.y * 2 - 1) * (viewport.height / 2); // Flip Y
            } else {
                x = (mouse.x * viewport.width) / 2;
                y = (mouse.y * viewport.height) / 2;
            }

            shaderRef.current.uniforms.uMouse.value.set(x, y, 0);
        }
    });

    return (
        <group>
            <points rotation={[0, 0, 0]}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={positions.length / 3}
                        array={positions}
                        itemSize={3}
                    />
                    <bufferAttribute
                        attach="attributes-aColor"
                        count={colors.length / 3}
                        array={colors}
                        itemSize={3}
                    />
                    <bufferAttribute
                        attach="attributes-aSize"
                        count={sizes.length}
                        array={sizes}
                        itemSize={1}
                    />
                    <bufferAttribute
                        attach="attributes-aSpeed"
                        count={speeds.length}
                        array={speeds}
                        itemSize={1}
                    />
                    <bufferAttribute
                        attach="attributes-aRandom"
                        count={randoms.length}
                        array={randoms}
                        itemSize={1}
                    />
                    <bufferAttribute
                        attach="attributes-aIsGift"
                        count={isGift.length}
                        array={isGift}
                        itemSize={1}
                    />
                </bufferGeometry>
                <shaderMaterial
                    ref={shaderRef}
                    args={[ParticleMaterial]}
                    transparent={true}
                    depthWrite={false}
                    blending={AdditiveBlending}
                />
            </points>
            <HiddenPhotos gestureRef={gestureRef} />
        </group>
    );
};

export default ChristmasTree;

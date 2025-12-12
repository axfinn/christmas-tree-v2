/* eslint-disable react-hooks/purity */
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending } from 'three';
import * as THREE from 'three';

const SnowMaterial = {
    uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ffffff') },
    },
    vertexShader: `
    uniform float uTime;
    attribute float aSize;
    attribute float aSpeed;
    attribute float aOffset; // Random starting y offset
    
    varying float vAlpha;

    void main() {
      vec3 pos = position;
      
      // Fall down
      float fall = uTime * aSpeed + aOffset;
      pos.y = 10.0 - mod(fall, 20.0); // Wrap from 10 to -10
      
      // Horizontal Drift (Sine wave based on time + y position)
      pos.x += sin(uTime * 0.5 + pos.y) * 0.5;
      pos.z += cos(uTime * 0.3 + pos.y) * 0.5;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = aSize * (20.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      
      // Fade out near top and bottom
      float h = pos.y;
      float alpha = 1.0;
      if (h > 8.0) alpha = (10.0 - h) / 2.0;
      if (h < -8.0) alpha = (h + 10.0) / 2.0;
      vAlpha = alpha;
    }
  `,
    fragmentShader: `
    uniform vec3 uColor;
    varying float vAlpha;

    void main() {
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      if (dist > 0.5) discard;
      
      float strength = 1.0 - (dist * 2.0);
      strength = pow(strength, 2.0); // Soft edge

      gl_FragColor = vec4(uColor, strength * vAlpha * 0.8);
    }
  `
};

const Snow = ({ count = 2000 }) => {
    const shaderRef = useRef();

    const { positions, sizes, speeds, offsets } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const speeds = new Float32Array(count);
        const offsets = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            // Spread wide
            positions[i * 3] = (Math.random() - 0.5) * 25;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 20; // Initial Y
            positions[i * 3 + 2] = (Math.random() - 0.5) * 25;

            sizes[i] = Math.random() * 3.0 + 1.0;
            speeds[i] = Math.random() * 2.0 + 1.0;
            offsets[i] = Math.random() * 20.0;
        }

        return { positions, sizes, speeds, offsets };
    }, [count]);

    useFrame(({ clock }) => {
        if (shaderRef.current) {
            shaderRef.current.uniforms.uTime.value = clock.getElapsedTime();
        }
    });

    return (
        <points>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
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
                    attach="attributes-aOffset"
                    count={offsets.length}
                    array={offsets}
                    itemSize={1}
                />
            </bufferGeometry>
            <shaderMaterial
                ref={shaderRef}
                args={[SnowMaterial]}
                transparent={true}
                depthWrite={false}
                blending={AdditiveBlending}
            />
        </points>
    );
};

export default Snow;

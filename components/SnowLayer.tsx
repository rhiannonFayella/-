import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { snowVertexShader, snowFragmentShader } from '../shaders';
import '../types';

interface SnowLayerProps {
  mode: number; // Used to fade snow in/out based on tree state
}

const SnowLayer: React.FC<SnowLayerProps> = ({ mode }) => {
  const count = 1500; // Low density
  const height = 60;
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const attributes = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const glow = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Random position in a cylinder/box around the tree
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * height;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;

      speeds[i] = 1.0 + Math.random() * 3.0; // Slow falling speed
      // 20% of snow glows
      glow[i] = Math.random() > 0.8 ? 1.0 : 0.0;
    }
    return { positions, speeds, glow };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uHeight: { value: height },
    uOpacity: { value: 0 },
  }), [height]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      
      // Only show snow when tree is gathered (mode -> 1)
      materialRef.current.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uOpacity.value,
        mode,
        0.02
      );
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={attributes.positions.length / 3}
          array={attributes.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aPos"
          count={attributes.positions.length / 3}
          array={attributes.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSpeed"
          count={attributes.speeds.length}
          array={attributes.speeds}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aGlow"
          count={attributes.glow.length}
          array={attributes.glow}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={snowVertexShader}
        fragmentShader={snowFragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
      />
    </points>
  );
};

export default SnowLayer;
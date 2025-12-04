
import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generateTreePositions, generateScatterPositions, generateLuxuryColors } from '../utils';
import { foliageVertexShader, foliageFragmentShader } from '../shaders';
import '../types';

interface FoliageProps {
  mode: number; // 0 to 1 interpolated
}

const FoliageLayer: React.FC<FoliageProps> = ({ mode }) => {
  // Increased count significantly for richness
  const count = 25000;
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  const attributes = useMemo(() => {
    // Increased dimensions for larger gaps: Radius 5->7.5, Height 13->18
    const treePos = generateTreePositions(count, 7.5, 18);
    const scatterPos = generateScatterPositions(count, 22); // Increased scatter radius too
    const colors = generateLuxuryColors(count);
    // Larger particles: 0.8 to 1.5
    const sizes = new Float32Array(count).map(() => Math.random() * 0.7 + 0.8);

    return {
      treePos,
      scatterPos,
      colors,
      sizes
    };
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMix: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      // Smooth lerp for uMix
      materialRef.current.uniforms.uMix.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uMix.value,
        mode,
        0.05
      );
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position" // Three.js requires a position attribute even if we override in shader
          count={attributes.treePos.length / 3}
          array={attributes.treePos}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTreePos"
          count={attributes.treePos.length / 3}
          array={attributes.treePos}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aScatterPos"
          count={attributes.scatterPos.length / 3}
          array={attributes.scatterPos}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aColor"
          count={attributes.colors.length / 3}
          array={attributes.colors}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={attributes.sizes.length}
          array={attributes.sizes}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={foliageVertexShader}
        fragmentShader={foliageFragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
      />
    </points>
  );
};

export default FoliageLayer;
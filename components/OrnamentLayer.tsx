

import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { generateTreePositions, generateScatterPositions, generateRandomOrientations, generateLuxuryColors, generateRibbonColors } from '../utils';
import { ornamentVertexShader, ornamentFragmentShader } from '../shaders';
import '../types';

interface OrnamentLayerProps {
  mode: number;
  type: 'box' | 'sphere' | 'ribbon';
  count: number;
  scale: number;
}

const OrnamentLayer: React.FC<OrnamentLayerProps> = ({ mode, type, count, scale }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const { treePos, scatterPos, orientations, colors } = useMemo(() => {
    // Ornaments radius slightly larger than foliage (7.5 -> 8.5) to "hang" on outside
    const tree = generateTreePositions(count, 8.5, 17.5); 
    const scatter = generateScatterPositions(count, 24);
    const orient = generateRandomOrientations(count);
    
    // Ribbons only get Gold or Red
    const cols = type === 'ribbon' ? generateRibbonColors(count) : generateLuxuryColors(count);
    
    return { treePos: tree, scatterPos: scatter, orientations: orient, colors: cols };
  }, [count, type]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMix: { value: 0 },
    uScale: { value: scale }, // Pass scale to shader
  }), [scale]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      materialRef.current.uniforms.uMix.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uMix.value,
        mode,
        0.04 
      );
      // Ensure scale is updated if prop changes
      materialRef.current.uniforms.uScale.value = scale;
    }
  });

  // Custom Bow Shape Definition
  const BowGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    
    // Define a more elegant bow shape
    // Center knot
    shape.moveTo(0, 0);
    
    // Right Loop
    shape.bezierCurveTo(0.5, 0.8, 1.5, 0.8, 1.5, 0);
    shape.bezierCurveTo(1.5, -0.8, 0.5, -0.8, 0, 0);
    
    // Left Loop
    shape.bezierCurveTo(-0.5, -0.8, -1.5, -0.8, -1.5, 0);
    shape.bezierCurveTo(-1.5, 0.8, -0.5, 0.8, 0, 0);

    // Tails
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0,0);
    tailShape.lineTo(-0.8, -1.8);
    tailShape.lineTo(-0.4, -1.2); // notch
    tailShape.lineTo(0.4, -1.2);
    tailShape.lineTo(0.8, -1.8);
    tailShape.lineTo(0,0);

    // Merge shapes is complex in raw Three.js without CSG, so we draw it as one path or use just the loops + tails implied
    // Simplifying to a single continuous path for extrusion
    shape.lineTo(0.5, -1.5); // Right tail end
    shape.lineTo(0.2, -0.5); // Right tail mid
    shape.lineTo(-0.2, -0.5); // Left tail mid
    shape.lineTo(-0.5, -1.5); // Left tail end
    shape.lineTo(0, 0);

    const extrudeSettings = {
      depth: 0.3, // Thicker
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05
    };
    
    return <extrudeGeometry args={[shape, extrudeSettings]} />;
  }, []);

  const Geometry = () => {
    switch(type) {
      case 'box': return <boxGeometry args={[1, 1, 1]} />;
      case 'ribbon': return BowGeometry; 
      case 'sphere': default: return <sphereGeometry args={[1, 32, 32]} />; // Base size 1, scaled by shader
    }
  }

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} key={type}>
      <Geometry />
      
      <shaderMaterial
        ref={materialRef}
        vertexShader={ornamentVertexShader}
        fragmentShader={ornamentFragmentShader}
        uniforms={uniforms}
      />
      
      {/* Custom Attributes Injection */}
      <instancedBufferAttribute attach="geometry-attributes-aTreePos" args={[treePos, 3]} />
      <instancedBufferAttribute attach="geometry-attributes-aScatterPos" args={[scatterPos, 3]} />
      <instancedBufferAttribute attach="geometry-attributes-aOrientation" args={[orientations, 4]} />
      <instancedBufferAttribute attach="geometry-attributes-aColor" args={[colors, 3]} />
    </instancedMesh>
  );
};

export default OrnamentLayer;
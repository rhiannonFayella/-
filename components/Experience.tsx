import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei';
import FoliageLayer from './FoliageLayer';
import OrnamentLayer from './OrnamentLayer';
import SnowLayer from './SnowLayer';
import PostProcessing from './PostProcessing';
import * as THREE from 'three';
import '../types';

interface ExperienceProps {
  treeState: number; // 0 or 1
}

// Rotate the whole group slowly
const Rig = () => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.05;
    }
  });
  return <group ref={groupRef} />;
}

// Glowing Top Star - Custom 5 Pointed Shape
const TreeTopper: React.FC<{ mode: number }> = ({ mode }) => {
  const ref = useRef<THREE.Group>(null);
  
  const starShape = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 1.0;
    const innerRadius = 0.4;
    
    for (let i = 0; i < points * 2; i++) {
        const r = (i % 2 === 0) ? outerRadius : innerRadius;
        const a = (i / points) * Math.PI;
        // Rotate by -PI/2 to point upwards
        const x = Math.cos(a + Math.PI/2) * r; 
        const y = Math.sin(a + Math.PI/2) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }, []);

  const extrudeSettings = useMemo(() => ({
    depth: 0.4,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 2,
    bevelSize: 0.1,
    bevelThickness: 0.1
  }), []);

  useFrame((state) => {
    if (ref.current) {
      // Lerp scale based on tree mode
      const targetScale = mode > 0.5 ? 1.5 : 0; // Increased size
      ref.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.05);
      
      // Rotate star
      ref.current.rotation.y += 0.01;
      
      // Pulse
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
      // We scale the mesh inside group to pulse
      ref.current.children[0].scale.setScalar(pulse);
    }
  });

  return (
    // Moved up higher to 11.5
    <group ref={ref} position={[0, 11.5, 0]}>
      <mesh>
        <extrudeGeometry args={[starShape, extrudeSettings]} />
        <meshBasicMaterial color="#FFFFE0" toneMapped={false} />
      </mesh>
      {/* Stronger glow */}
      <pointLight color="#FFFACD" intensity={6} distance={25} decay={2} />
    </group>
  );
}

const Experience: React.FC<ExperienceProps> = ({ treeState }) => {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ 
        antialias: false, 
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
        powerPreference: "high-performance"
      }}
    >
      <color attach="background" args={['#000502']} />
      
      {/* Adjusted camera to fit larger tree */}
      <PerspectiveCamera makeDefault position={[0, 0, 42]} fov={35} />
      <OrbitControls 
        enablePan={false} 
        maxPolarAngle={Math.PI / 1.8} 
        minDistance={20} 
        maxDistance={70} 
        autoRotate 
        autoRotateSpeed={0.5}
      />

      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 10, 5]} intensity={2.5} color="#ffd700" />
      <pointLight position={[-10, -5, -5]} intensity={1.5} color="#00ff88" />
      <pointLight position={[0, 5, 0]} intensity={1.5} color="#ffffff" distance={15} decay={2} />

      {/* Moved down to center the taller tree */}
      <group position={[0, -7, 0]}>
        {/* Core Foliage */}
        <FoliageLayer mode={treeState} />

        {/* Ornaments: Spheres */}
        <OrnamentLayer 
          mode={treeState} 
          type="sphere" 
          count={350} 
          scale={0.25} 
        />

        {/* Ornaments: Boxes (Gifts) */}
        <OrnamentLayer 
          mode={treeState} 
          type="box" 
          count={200} 
          scale={0.30} 
        />
        
        {/* Ornaments: Ribbons (New) */}
         <OrnamentLayer 
          mode={treeState} 
          type="ribbon" 
          count={150} 
          scale={0.5} // Ribbons need to be slightly larger
        />
        
        {/* Ornaments: Small Baubles */}
         <OrnamentLayer 
          mode={treeState} 
          type="sphere" 
          count={400} 
          scale={0.12} 
        />

        {/* The Star */}
        <TreeTopper mode={treeState} />
        
        {/* Falling Snow */}
        <SnowLayer mode={treeState} />
      </group>

      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      <PostProcessing />
    </Canvas>
  );
};

export default Experience;
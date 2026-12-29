'use client'

import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Points, PointMaterial, Sphere, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

function ParticleField() {
  const ref = useRef<THREE.Points>(null)
  
  const particles = useMemo(() => {
    const positions = new Float32Array(2000 * 3)
    for (let i = 0; i < 2000; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 2.5 + Math.random() * 1.5
      
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    return positions
  }, [])

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.05
      ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.03) * 0.1
    }
  })

  return (
    <Points ref={ref} positions={particles} stride={3}>
      <PointMaterial
        transparent
        color="#23D972"
        size={0.015}
        sizeAttenuation={true}
        depthWrite={false}
        opacity={0.6}
      />
    </Points>
  )
}

function OrbitRings() {
  const ring1 = useRef<THREE.Mesh>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const ring3 = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (ring1.current) {
      ring1.current.rotation.z = state.clock.elapsedTime * 0.2
    }
    if (ring2.current) {
      ring2.current.rotation.z = -state.clock.elapsedTime * 0.15
      ring2.current.rotation.x = Math.PI / 4
    }
    if (ring3.current) {
      ring3.current.rotation.z = state.clock.elapsedTime * 0.1
      ring3.current.rotation.y = Math.PI / 3
    }
  })

  return (
    <>
      <mesh ref={ring1}>
        <torusGeometry args={[2, 0.005, 16, 100]} />
        <meshBasicMaterial color="#23D972" transparent opacity={0.3} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[2.3, 0.003, 16, 100]} />
        <meshBasicMaterial color="#0D9B4E" transparent opacity={0.2} />
      </mesh>
      <mesh ref={ring3}>
        <torusGeometry args={[2.6, 0.003, 16, 100]} />
        <meshBasicMaterial color="#23D972" transparent opacity={0.15} />
      </mesh>
    </>
  )
}

function CoreSphere() {
  const sphereRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (sphereRef.current) {
      sphereRef.current.rotation.y = state.clock.elapsedTime * 0.1
    }
  })

  return (
    <Sphere ref={sphereRef} args={[1.2, 64, 64]}>
      <MeshDistortMaterial
        color="#0D9B4E"
        attach="material"
        distort={0.3}
        speed={1.5}
        roughness={0.2}
        metalness={0.8}
        transparent
        opacity={0.8}
      />
    </Sphere>
  )
}

function InnerGlow() {
  return (
    <Sphere args={[1.1, 32, 32]}>
      <meshBasicMaterial color="#23D972" transparent opacity={0.1} />
    </Sphere>
  )
}

function DataNodes() {
  const groupRef = useRef<THREE.Group>(null)
  
  const nodes = useMemo(() => {
    const positions: [number, number, number][] = []
    for (let i = 0; i < 8; i++) {
      const theta = (i / 8) * Math.PI * 2
      const r = 2.8
      positions.push([
        r * Math.cos(theta),
        (Math.random() - 0.5) * 1.5,
        r * Math.sin(theta)
      ])
    }
    return positions
  }, [])

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.08
    }
  })

  return (
    <group ref={groupRef}>
      {nodes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#23D972" />
        </mesh>
      ))}
    </group>
  )
}

export default function NeuralSphere() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#23D972" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#0D9B4E" />
        
        <CoreSphere />
        <InnerGlow />
        <OrbitRings />
        <ParticleField />
        <DataNodes />
      </Canvas>
    </div>
  )
}

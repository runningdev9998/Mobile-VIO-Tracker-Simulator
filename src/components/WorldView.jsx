import { Line, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { cameraQuaternion } from '../engine/CameraModel'
import { useSimStore } from '../store/simStore'
import { RoomScene } from './RoomScene'

function RigDebug() {
  const pose = useSimStore((state) => state.pose)
  const trail = useSimStore((state) => state.trail)
  const view = cameraQuaternion(
    new THREE.Quaternion(...pose.quaternion),
  ).toArray()

  return (
    <>
      {trail.length > 1 && (
        <Line points={trail} color="#45c4ef" lineWidth={2} />
      )}
      <group position={pose.position} quaternion={pose.quaternion}>
        <mesh>
          <boxGeometry args={[0.25, 0.16, 0.16]} />
          <meshStandardMaterial color="#f2a93b" />
        </mesh>
        <mesh position={[0.22, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.07, 0.18, 10]} />
          <meshBasicMaterial color="#fff1bd" />
        </mesh>
      </group>
      <group position={pose.position} quaternion={view}>
        <Line points={[[0, 0, 0], [-0.35, -0.22, -0.58]]} color="#ffd36a" />
        <Line points={[[0, 0, 0], [0.35, -0.22, -0.58]]} color="#ffd36a" />
        <Line points={[[0, 0, 0], [0.35, 0.22, -0.58]]} color="#ffd36a" />
        <Line points={[[0, 0, 0], [-0.35, 0.22, -0.58]]} color="#ffd36a" />
        <Line
          points={[
            [-0.35, -0.22, -0.58],
            [0.35, -0.22, -0.58],
            [0.35, 0.22, -0.58],
            [-0.35, 0.22, -0.58],
            [-0.35, -0.22, -0.58],
          ]}
          color="#ffd36a"
        />
      </group>
    </>
  )
}

export function WorldView() {
  return (
    <section className="viewport-card world-card">
      <header className="viewport-header">
        <span>WORLD / DEBUG</span>
        <small>drag to orbit · scroll to zoom</small>
      </header>
      <div className="canvas-wrap">
        <Canvas
          camera={{ position: [7.5, 5.2, 7.5], fov: 48 }}
          gl={{ antialias: true }}
        >
          <color attach="background" args={['#050708']} />
          <RoomScene showFeatures />
          <RigDebug />
          <OrbitControls target={[0, 1.4, 0]} maxDistance={14} />
        </Canvas>
      </div>
    </section>
  )
}

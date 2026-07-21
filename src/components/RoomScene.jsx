import { useMemo } from 'react'
import * as THREE from 'three'
import { FEATURE_POINTS } from '../engine/FeatureMap'
import { ROOM_SIZE } from '../engine/PoseIntegrator'
import { getRoomTexture } from '../textures/getRoomTexture'

export function RoomScene({ showFeatures = false }) {
  const texture = useMemo(() => getRoomTexture(), [])

  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[0, 2.7, 0]} intensity={12} distance={8} />
      <mesh position={[0, ROOM_SIZE[1] / 2, 0]}>
        <boxGeometry args={ROOM_SIZE} />
        <meshStandardMaterial
          map={texture}
          side={THREE.BackSide}
          roughness={0.93}
          metalness={0.04}
        />
      </mesh>
      {showFeatures &&
        FEATURE_POINTS.map((point, index) => (
          <mesh key={index} position={point}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color="#ffcc66" depthTest={false} />
          </mesh>
        ))}
    </>
  )
}

import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import {
  CAMERA_CONFIG,
  CAMERA_FOV,
  cameraQuaternion,
  canvasToPng,
} from '../engine/CameraModel'
import { useSimStore } from '../store/simStore'
import { RoomScene } from './RoomScene'

function SensorCameraDriver() {
  const nextCapture = useRef(0)
  const wasRecording = useRef(false)

  useFrame(({ camera, gl, scene }) => {
    const state = useSimStore.getState()
    camera.position.fromArray(state.pose.position)
    camera.quaternion.copy(
      cameraQuaternion(new THREE.Quaternion(...state.pose.quaternion)),
    )
    camera.updateMatrixWorld()
    gl.render(scene, camera)

    if (state.recording && !wasRecording.current) {
      nextCapture.current = state.simTime
    }
    wasRecording.current = state.recording
    if (!state.recording || state.simTime + 1e-6 < nextCapture.current) return

    const timestamp = state.timestampFor(state.simTime)
    const pose = {
      timestamp,
      position: [...state.pose.position],
      quaternion: [...state.pose.quaternion],
      velocity: [...state.pose.velocity],
    }
    const recordingSession = state.recordingSession
    nextCapture.current = state.simTime + 1 / state.config.cameraRate
    canvasToPng(gl.domElement)
      .then((blob) => {
        useSimStore
          .getState()
          .appendFrame(recordingSession, { timestamp, blob }, pose)
      })
      .catch(console.error)
  }, 1)

  return null
}

export function SensorView() {
  const recording = useSimStore((state) => state.recording)
  const frameCount = useSimStore((state) => state.frameCount)

  return (
    <section className="viewport-card sensor-card">
      <header className="viewport-header">
        <span>MONO / CAM0</span>
        <small>
          {CAMERA_CONFIG.width}×{CAMERA_CONFIG.height} · pinhole
        </small>
      </header>
      <div className="canvas-wrap sensor-canvas">
        <div className="sensor-stage">
          <Canvas
            dpr={1}
            camera={{
              fov: CAMERA_FOV,
              aspect: CAMERA_CONFIG.width / CAMERA_CONFIG.height,
              near: 0.03,
              far: 30,
            }}
            gl={{ antialias: true, preserveDrawingBuffer: true }}
          >
            <color attach="background" args={['#040607']} />
            <RoomScene />
            <SensorCameraDriver />
          </Canvas>
          <div className="sensor-overlay">
            <span className={recording ? 'rec-dot active' : 'rec-dot'} />
            <span>{recording ? 'REC' : 'STANDBY'}</span>
            <span className="frame-counter">
              F {String(frameCount).padStart(5, '0')}
            </span>
          </div>
          <div className="reticle" />
        </div>
      </div>
    </section>
  )
}

import { useEffect, useRef } from 'react'
import { IMUModel } from '../engine/IMUModel'
import { initialPose, integratePose } from '../engine/PoseIntegrator'
import { useSimStore } from '../store/simStore'
import { useKeyboardControls } from './useKeyboardControls'

export function useSimulationLoop() {
  const controls = useKeyboardControls()
  const state = useRef(initialPose())
  const imu = useRef(new IMUModel())

  useEffect(() => {
    let animationFrame
    let previous = performance.now() / 1000
    let accumulator = 0
    let simulationTime = 0

    const tick = () => {
      const now = performance.now() / 1000
      accumulator += Math.min(now - previous, 0.1)
      previous = now
      const store = useSimStore.getState()
      const dt = 1 / store.config.imuRate
      let advanced = false
      const historyBatch = []

      while (accumulator >= dt) {
        state.current = integratePose(state.current, controls(), dt)
        simulationTime += dt
        accumulator -= dt
        advanced = true

        const sample = imu.current.sample(state.current, store.config, dt)
        historyBatch.push(sample)
        const currentStore = useSimStore.getState()
        if (currentStore.recording) {
          const timestamp = currentStore.timestampFor(simulationTime)
          currentStore.appendImu({ timestamp, ...sample })
        }
      }

      if (advanced) {
        const currentStore = useSimStore.getState()
        currentStore.pushImuHistory(historyBatch)
        currentStore.publishState(state.current, simulationTime)
      }
      animationFrame = requestAnimationFrame(tick)
    }

    animationFrame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animationFrame)
  }, [controls])
}

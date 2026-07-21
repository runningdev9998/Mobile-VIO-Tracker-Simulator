import { afterEach, describe, expect, it, vi } from 'vitest'
import { IMUModel } from './IMUModel'
import { initialPose } from './PoseIntegrator'

const noiseless = {
  gyroNoise: 0,
  accelNoise: 0,
  gyroBiasWalk: 0,
  accelBiasWalk: 0,
}

describe('IMUModel', () => {
  afterEach(() => vi.restoreAllMocks())

  it('reports positive specific force at rest in a Y-up world', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const sample = new IMUModel().sample(initialPose(), noiseless, 0.005)

    expect(sample.accel[0]).toBeCloseTo(0)
    expect(sample.accel[1]).toBeCloseTo(9.81)
    expect(sample.accel[2]).toBeCloseTo(0)
    expect(sample.gyro).toEqual([0, 0, 0])
  })
})

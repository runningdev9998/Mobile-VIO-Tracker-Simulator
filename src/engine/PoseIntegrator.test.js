import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { initialPose, integratePose, integrateQuaternion } from './PoseIntegrator'

describe('PoseIntegrator', () => {
  it('integrates body-forward acceleration smoothly', () => {
    const state = integratePose(
      initialPose(),
      { forward: 1, elevation: 0, strafe: 0, yaw: 0, roll: 0 },
      0.01,
    )

    expect(state.velocity.x).toBeGreaterThan(0)
    expect(state.position.x).toBeGreaterThan(0)
    expect(state.position.y).toBeCloseTo(1.5)
  })

  it('integrates angular velocity into a normalized quaternion', () => {
    const result = integrateQuaternion(
      new THREE.Quaternion(),
      new THREE.Vector3(0, 1, 0),
      0.5,
    )

    expect(result.length()).toBeCloseTo(1)
    expect(result.angleTo(new THREE.Quaternion())).toBeCloseTo(0.5)
  })

  it('stops downward motion at the floor boundary', () => {
    const pose = initialPose()
    pose.position.y = 0.221
    pose.velocity.y = -2
    const result = integratePose(
      pose,
      { forward: 0, elevation: 0, strafe: 0, yaw: 0, roll: 0 },
      0.01,
    )

    expect(result.position.y).toBe(0.22)
    expect(result.velocity.y).toBe(0)
    expect(result.accelerationWorld.y).toBeGreaterThan(0)
  })
})

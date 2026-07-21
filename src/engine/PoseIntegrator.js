import * as THREE from 'three'

export const ROOM_SIZE = [6, 3, 6]

export function initialPose() {
  return {
    position: new THREE.Vector3(0, 1.5, 0),
    velocity: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    angularVelocity: new THREE.Vector3(),
    accelerationWorld: new THREE.Vector3(),
  }
}

export function integrateQuaternion(quaternion, omega, dt) {
  const speed = omega.length()
  if (speed === 0) return quaternion.clone()
  const delta = new THREE.Quaternion().setFromAxisAngle(
    omega.clone().normalize(),
    speed * dt,
  )
  return quaternion.clone().multiply(delta).normalize()
}

export function integratePose(state, controls, dt, roomSize = ROOM_SIZE) {
  const accelerationBody = new THREE.Vector3(
    controls.forward * 2.8,
    controls.elevation * 2.2,
    controls.strafe * 2.8,
  )
  const commandedAccelerationWorld = accelerationBody.applyQuaternion(
    state.quaternion,
  )

  const linearDamping = Math.exp(-1.65 * dt)
  const velocity = state.velocity
    .clone()
    .addScaledVector(commandedAccelerationWorld, dt)
    .multiplyScalar(linearDamping)
  const position = state.position.clone().addScaledVector(velocity, dt)

  const margin = 0.22
  const bounds = {
    x: [-roomSize[0] / 2 + margin, roomSize[0] / 2 - margin],
    y: [margin, roomSize[1] - margin],
    z: [-roomSize[2] / 2 + margin, roomSize[2] / 2 - margin],
  }
  Object.entries(bounds).forEach(([axis, [minimum, maximum]]) => {
    if (position[axis] < minimum || position[axis] > maximum) {
      position[axis] = THREE.MathUtils.clamp(position[axis], minimum, maximum)
      velocity[axis] = 0
    }
  })
  const accelerationWorld = velocity
    .clone()
    .sub(state.velocity)
    .divideScalar(dt)

  const angularVelocity = new THREE.Vector3(
    0,
    controls.yaw * 1.15,
    controls.roll * 0.95,
  )

  return {
    position,
    velocity,
    quaternion: integrateQuaternion(
      state.quaternion,
      angularVelocity,
      dt,
    ),
    angularVelocity,
    accelerationWorld,
  }
}

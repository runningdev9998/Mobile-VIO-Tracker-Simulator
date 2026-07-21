import * as THREE from 'three'

const GRAVITY = new THREE.Vector3(0, -9.81, 0)

function gaussian() {
  const u = Math.max(Number.EPSILON, Math.random())
  const v = Math.max(Number.EPSILON, Math.random())
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function noisyVector(vector, standardDeviation) {
  return vector.clone().add(
    new THREE.Vector3(
      gaussian() * standardDeviation,
      gaussian() * standardDeviation,
      gaussian() * standardDeviation,
    ),
  )
}

export class IMUModel {
  constructor() {
    this.gyroBias = new THREE.Vector3()
    this.accelBias = new THREE.Vector3()
  }

  reset() {
    this.gyroBias.set(0, 0, 0)
    this.accelBias.set(0, 0, 0)
  }

  sample(state, config, dt) {
    const gyroWalk = config.gyroBiasWalk * Math.sqrt(dt)
    const accelWalk = config.accelBiasWalk * Math.sqrt(dt)
    this.gyroBias.add(
      new THREE.Vector3(gaussian(), gaussian(), gaussian()).multiplyScalar(
        gyroWalk,
      ),
    )
    this.accelBias.add(
      new THREE.Vector3(gaussian(), gaussian(), gaussian()).multiplyScalar(
        accelWalk,
      ),
    )

    const inverseOrientation = state.quaternion.clone().invert()
    const specificForce = state.accelerationWorld
      .clone()
      .sub(GRAVITY)
      .applyQuaternion(inverseOrientation)
    const gyro = noisyVector(
      state.angularVelocity.clone().add(this.gyroBias),
      config.gyroNoise,
    )
    const accel = noisyVector(
      specificForce.add(this.accelBias),
      config.accelNoise,
    )

    return {
      gyro: gyro.toArray(),
      accel: accel.toArray(),
      gyroBias: this.gyroBias.toArray(),
      accelBias: this.accelBias.toArray(),
    }
  }
}

import * as THREE from 'three'

export const CAMERA_CONFIG = {
  width: 640,
  height: 400,
  fx: 420,
  fy: 420,
  cx: 320,
  cy: 200,
}

export const CAMERA_FOV =
  (2 * Math.atan(CAMERA_CONFIG.height / (2 * CAMERA_CONFIG.fy)) * 180) /
  Math.PI

// Body +X is forward; a Three.js camera looks down local -Z.
export const CAMERA_FROM_BODY = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0),
  -Math.PI / 2,
)

export function cameraQuaternion(bodyQuaternion) {
  return bodyQuaternion.clone().multiply(CAMERA_FROM_BODY)
}

export async function canvasToPng(canvas) {
  const captureCanvas = document.createElement('canvas')
  captureCanvas.width = CAMERA_CONFIG.width
  captureCanvas.height = CAMERA_CONFIG.height
  captureCanvas
    .getContext('2d')
    .drawImage(canvas, 0, 0, CAMERA_CONFIG.width, CAMERA_CONFIG.height)

  return new Promise((resolve, reject) => {
    captureCanvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Frame capture failed'))),
      'image/png',
    )
  })
}

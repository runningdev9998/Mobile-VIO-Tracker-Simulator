import JSZip from 'jszip'
import { CAMERA_CONFIG } from './CameraModel'
import { FEATURE_POINTS } from './FeatureMap'

const csv = (header, rows) =>
  `${header}\n${rows.map((row) => row.join(',')).join('\n')}\n`
const timestampOrder = (a, b) => {
  const first = BigInt(a.timestamp)
  const second = BigInt(b.timestamp)
  return first < second ? -1 : first > second ? 1 : 0
}

export async function exportDataset(dataset, config) {
  if (!dataset.frames.length) {
    throw new Error('Record at least one camera frame before exporting.')
  }

  const zip = new JSZip()
  const root = zip.folder('dataset/mav0')
  const imageFolder = root.folder('cam0/data')
  const frames = [...dataset.frames].sort(timestampOrder)
  const imu = [...dataset.imu].sort(timestampOrder)
  const groundTruth = [...dataset.groundTruth].sort(timestampOrder)

  frames.forEach((frame) => imageFolder.file(`${frame.timestamp}.png`, frame.blob))
  root.file(
    'cam0/data.csv',
    csv(
      '#timestamp [ns],filename',
      frames.map((frame) => [frame.timestamp, `${frame.timestamp}.png`]),
    ),
  )
  root.file(
    'cam0/sensor.yaml',
    `sensor_type: camera
comment: Synthetic pinhole camera
T_BS:
  rows: 4
  cols: 4
  data: [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1]
rate_hz: ${config.cameraRate}
resolution: [${CAMERA_CONFIG.width}, ${CAMERA_CONFIG.height}]
camera_model: pinhole
intrinsics: [${CAMERA_CONFIG.fx}, ${CAMERA_CONFIG.fy}, ${CAMERA_CONFIG.cx}, ${CAMERA_CONFIG.cy}]
distortion_model: radtan
distortion_coefficients: [0, 0, 0, 0]
`,
  )
  root.file(
    'imu0/data.csv',
    csv(
      '#timestamp [ns],w_RS_S_x [rad s^-1],w_RS_S_y [rad s^-1],w_RS_S_z [rad s^-1],a_RS_S_x [m s^-2],a_RS_S_y [m s^-2],a_RS_S_z [m s^-2]',
      imu.map((sample) => [
        sample.timestamp,
        ...sample.gyro,
        ...sample.accel,
      ]),
    ),
  )
  root.file(
    'imu0/sensor.yaml',
    `sensor_type: imu
comment: Synthetic body-frame IMU
T_BS:
  rows: 4
  cols: 4
  data: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
rate_hz: ${config.imuRate}
gyroscope_noise_density: ${config.gyroNoise / Math.sqrt(config.imuRate)}
gyroscope_random_walk: ${config.gyroBiasWalk}
accelerometer_noise_density: ${config.accelNoise / Math.sqrt(config.imuRate)}
accelerometer_random_walk: ${config.accelBiasWalk}
`,
  )
  root.file(
    'body.yaml',
    `body_frame: B
world_frame: W
convention: "Y-up, body +X forward, +Y up, +Z right"
gravity_magnitude: 9.81
camera_imu_time_offset_ns: 0
`,
  )
  root.file(
    'groundtruth/data.csv',
    csv(
      '#timestamp [ns],p_WB_x [m],p_WB_y [m],p_WB_z [m],q_WB_w,q_WB_x,q_WB_y,q_WB_z,v_WB_x [m s^-1],v_WB_y [m s^-1],v_WB_z [m s^-1]',
      groundTruth.map((pose) => [
        pose.timestamp,
        ...pose.position,
        pose.quaternion[3],
        pose.quaternion[0],
        pose.quaternion[1],
        pose.quaternion[2],
        ...pose.velocity,
      ]),
    ),
  )
  root.file(
    'map_groundtruth.csv',
    csv(
      '#feature_id,p_W_x [m],p_W_y [m],p_W_z [m]',
      FEATURE_POINTS.map((point, index) => [index, ...point]),
    ),
  )

  // PNG frames are already compressed; storing avoids a long, redundant
  // main-thread recompression pass for larger recordings.
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `vio-synthetic-${Date.now()}.zip`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

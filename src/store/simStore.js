import { create } from 'zustand'

const emptyDataset = () => ({ frames: [], imu: [], groundTruth: [] })

export const useSimStore = create((set, get) => ({
  pose: {
    position: [0, 1.5, 0],
    velocity: [0, 0, 0],
    quaternion: [0, 0, 0, 1],
    angularVelocity: [0, 0, 0],
  },
  simTime: 0,
  recording: false,
  recordingSession: 0,
  recordingStartNs: '0',
  recordingStartTime: 0,
  dataset: emptyDataset(),
  frameCount: 0,
  trail: [],
  imuHistory: [],
  config: {
    cameraRate: 30,
    imuRate: 200,
    gyroNoise: 0.003,
    accelNoise: 0.03,
    gyroBiasWalk: 0.00008,
    accelBiasWalk: 0.0008,
  },
  setConfig: (patch) =>
    set((state) => ({ config: { ...state.config, ...patch } })),
  publishState: (state, simTime) =>
    set((store) => {
      const position = state.position.toArray()
      const trail =
        simTime - (store.lastTrailTime ?? -1) > 0.08
          ? [...store.trail.slice(-249), position]
          : store.trail
      return {
        simTime,
        pose: {
          position,
          velocity: state.velocity.toArray(),
          quaternion: state.quaternion.toArray(),
          angularVelocity: state.angularVelocity.toArray(),
        },
        trail,
        lastTrailTime:
          trail === store.trail ? store.lastTrailTime : simTime,
      }
    }),
  pushImuHistory: (samples) =>
    set((state) => ({
      imuHistory: [...state.imuHistory, ...samples].slice(-400),
    })),
  timestampFor: (simTime) => {
    const state = get()
    return (
      BigInt(state.recordingStartNs) +
      BigInt(Math.max(0, Math.round((simTime - state.recordingStartTime) * 1e9)))
    ).toString()
  },
  startRecording: () =>
    set((state) => ({
      recording: true,
      recordingSession: state.recordingSession + 1,
      recordingStartNs: (BigInt(Date.now()) * 1000000n).toString(),
      recordingStartTime: state.simTime,
      dataset: emptyDataset(),
      frameCount: 0,
    })),
  stopRecording: () => set({ recording: false }),
  appendImu: (row) => get().dataset.imu.push(row),
  appendFrame: (recordingSession, row, groundTruth) => {
    if (get().recordingSession !== recordingSession) return
    get().dataset.frames.push(row)
    get().dataset.groundTruth.push(groundTruth)
    set((state) => ({ frameCount: state.frameCount + 1 }))
  },
}))

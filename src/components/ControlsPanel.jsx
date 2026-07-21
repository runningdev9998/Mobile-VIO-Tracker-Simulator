import { useState } from 'react'
import { exportDataset } from '../engine/DatasetExporter'
import { useSimStore } from '../store/simStore'

const formatVector = (values, digits = 2) =>
  values.map((value) => Number(value).toFixed(digits)).join('  ')

function NumberControl({ label, value, min, max, step, onChange, suffix }) {
  return (
    <label className="number-control">
      <span>{label}</span>
      <div>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(event) => {
            const nextValue = Number(event.target.value)
            if (event.target.value !== '' && Number.isFinite(nextValue)) {
              onChange(Math.min(max, Math.max(min, nextValue)))
            }
          }}
        />
        <em>{suffix}</em>
      </div>
    </label>
  )
}

function RangeControl({ label, value, min, max, step, onChange }) {
  return (
    <label className="range-control">
      <span>{label}</span>
      <output>{value}</output>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export function ControlsPanel() {
  const recording = useSimStore((state) => state.recording)
  const pose = useSimStore((state) => state.pose)
  const config = useSimStore((state) => state.config)
  const frameCount = useSimStore((state) => state.frameCount)
  const setConfig = useSimStore((state) => state.setConfig)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  const patch = (key) => (value) => setConfig({ [key]: value })
  const toggleRecording = () => {
    if (recording) useSimStore.getState().stopRecording()
    else useSimStore.getState().startRecording()
  }
  const runExport = async () => {
    setError('')
    setExporting(true)
    try {
      const state = useSimStore.getState()
      await exportDataset(state.dataset, state.config)
    } catch (reason) {
      setError(reason.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <aside className="controls-panel">
      <div className="panel-brand">
        <div className="brand-mark">V</div>
        <div>
          <h1>VIO SYNTHETIC LAB</h1>
          <p>MONOCULAR + INERTIAL RIG</p>
        </div>
      </div>

      <section className="control-section transport">
        <button
          className={recording ? 'record-button stop' : 'record-button'}
          onClick={toggleRecording}
        >
          <span /> {recording ? 'STOP RECORDING' : 'START RECORDING'}
        </button>
        <div className="capture-stats">
          <span>{frameCount} frames</span>
          <span>{useSimStore.getState().dataset.imu.length} imu</span>
        </div>
        <button
          className="export-button"
          disabled={exporting || frameCount === 0}
          onClick={runExport}
        >
          {exporting ? 'PACKAGING…' : 'EXPORT EUROC DATASET ↗'}
        </button>
        {error && <p className="panel-error">{error}</p>}
      </section>

      <section className="control-section">
        <h2>SENSOR RATES</h2>
        <NumberControl
          label="CAMERA"
          value={config.cameraRate}
          min={1}
          max={60}
          step={1}
          suffix="HZ"
          onChange={patch('cameraRate')}
        />
        <NumberControl
          label="IMU"
          value={config.imuRate}
          min={50}
          max={500}
          step={10}
          suffix="HZ"
          onChange={patch('imuRate')}
        />
      </section>

      <section className="control-section">
        <h2>NOISE MODEL</h2>
        <RangeControl
          label="GYRO σ"
          value={config.gyroNoise}
          min={0}
          max={0.02}
          step={0.001}
          onChange={patch('gyroNoise')}
        />
        <RangeControl
          label="ACCEL σ"
          value={config.accelNoise}
          min={0}
          max={0.2}
          step={0.01}
          onChange={patch('accelNoise')}
        />
        <RangeControl
          label="GYRO BIAS RW"
          value={config.gyroBiasWalk}
          min={0}
          max={0.001}
          step={0.00002}
          onChange={patch('gyroBiasWalk')}
        />
        <RangeControl
          label="ACCEL BIAS RW"
          value={config.accelBiasWalk}
          min={0}
          max={0.01}
          step={0.0002}
          onChange={patch('accelBiasWalk')}
        />
      </section>

      <section className="control-section pose-readout">
        <h2>GROUND TRUTH / BODY</h2>
        <div><span>POSITION</span><code>{formatVector(pose.position)}</code></div>
        <div><span>VELOCITY</span><code>{formatVector(pose.velocity)}</code></div>
        <div><span>QUAT XYZW</span><code>{formatVector(pose.quaternion, 3)}</code></div>
      </section>

      <section className="control-section key-map">
        <h2>BODY CONTROL</h2>
        <div><kbd>↑</kbd><kbd>↓</kbd><span>THRUST ±X</span></div>
        <div><kbd>←</kbd><kbd>→</kbd><span>YAW</span></div>
        <div><kbd>A</kbd><kbd>D</kbd><span>STRAFE</span></div>
        <div><kbd>W</kbd><kbd>S</kbd><span>ELEVATION</span></div>
        <div><kbd>Q</kbd><kbd>E</kbd><span>ROLL</span></div>
      </section>
    </aside>
  )
}

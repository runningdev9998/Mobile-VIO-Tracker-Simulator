import { useEffect, useRef } from 'react'
import { useSimStore } from '../store/simStore'

const COLORS = ['#58d7ff', '#f4bd4f', '#f26f6f']

function drawChart(ctx, samples, width, top, height, field, range, title, unit) {
  ctx.fillStyle = '#090d10'
  ctx.fillRect(0, top, width, height)
  ctx.strokeStyle = '#1e282d'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i += 1) {
    const y = top + (i / 4) * height
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  const center = top + height / 2
  ctx.strokeStyle = '#3b484e'
  ctx.beginPath()
  ctx.moveTo(0, center)
  ctx.lineTo(width, center)
  ctx.stroke()

  for (let axis = 0; axis < 3; axis += 1) {
    ctx.beginPath()
    samples.forEach((sample, index) => {
      const x = (index / Math.max(1, samples.length - 1)) * width
      const value = Math.max(-range, Math.min(range, sample[field][axis]))
      const y = center - (value / range) * (height * 0.43)
      if (index === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.strokeStyle = COLORS[axis]
    ctx.lineWidth = 1.35
    ctx.stroke()
  }

  ctx.fillStyle = '#aeb9bd'
  ctx.font = '11px ui-monospace, monospace'
  ctx.fillText(`${title}  ±${range} ${unit}`, 10, top + 17)
}

export function IMUStripChart() {
  const canvasRef = useRef()

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    let frame

    const render = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.round(rect.width * dpr)
        canvas.height = Math.round(rect.height * dpr)
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      const history = useSimStore.getState().imuHistory
      const half = rect.height / 2
      drawChart(context, history, rect.width, 0, half, 'accel', 14, 'ACCEL', 'm/s²')
      drawChart(
        context,
        history,
        rect.width,
        half,
        half,
        'gyro',
        1.5,
        'GYRO',
        'rad/s',
      )
      frame = requestAnimationFrame(render)
    }

    frame = requestAnimationFrame(render)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <section className="imu-card">
      <div className="imu-title">
        <span>IMU0 / LIVE TELEMETRY</span>
        <span className="axis-legend">
          <i className="axis-x" /> X <i className="axis-y" /> Y{' '}
          <i className="axis-z" /> Z
        </span>
      </div>
      <canvas ref={canvasRef} />
    </section>
  )
}

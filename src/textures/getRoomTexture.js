import * as THREE from 'three'

function proceduralTextureCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const random = mulberry32(84921)

  ctx.fillStyle = '#090d10'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  for (let i = 0; i < 115; i += 1) {
    const x = random() * canvas.width
    const y = random() * canvas.height
    const radius = 25 + random() * 150
    const sides = 3 + Math.floor(random() * 4)
    ctx.beginPath()
    for (let j = 0; j < sides; j += 1) {
      const angle = (j / sides) * Math.PI * 2 + random() * 0.45
      const px = x + Math.cos(angle) * radius * (0.45 + random())
      const py = y + Math.sin(angle) * radius * (0.45 + random())
      if (j === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle =
      i % 4 === 0
        ? `rgba(46, 148, 207, ${0.3 + random() * 0.45})`
        : `rgba(${20 + random() * 50}, ${25 + random() * 55}, ${30 + random() * 65}, 0.9)`
    ctx.fill()
    ctx.strokeStyle = `rgba(235, 245, 250, ${0.35 + random() * 0.6})`
    ctx.lineWidth = 3 + random() * 8
    ctx.stroke()
  }

  for (let i = 0; i < 65; i += 1) {
    let x = random() * canvas.width
    let y = random() * canvas.height
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let j = 0; j < 3 + random() * 7; j += 1) {
      x += (random() - 0.5) * 150
      y += (random() - 0.5) * 150
      ctx.lineTo(x, y)
    }
    ctx.strokeStyle = random() > 0.18 ? '#e8edf0' : '#3293c8'
    ctx.lineWidth = 4 + random() * 7
    ctx.stroke()
  }

  return canvas
}

function mulberry32(seed) {
  return function random() {
    let value = (seed += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

let cachedTexture

export function getRoomTexture() {
  if (cachedTexture) return cachedTexture

  cachedTexture = new THREE.CanvasTexture(proceduralTextureCanvas())
  cachedTexture.colorSpace = THREE.SRGBColorSpace
  cachedTexture.wrapS = THREE.RepeatWrapping
  cachedTexture.wrapT = THREE.RepeatWrapping
  cachedTexture.repeat.set(1.5, 1)
  cachedTexture.anisotropy = 8

  const image = new Image()
  image.onload = () => {
    cachedTexture.image = image
    cachedTexture.needsUpdate = true
  }
  image.src = '/textures/room-texture.jpg'

  return cachedTexture
}

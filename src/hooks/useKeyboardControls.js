import { useCallback, useEffect, useRef } from 'react'

const preventKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'KeyQ',
  'KeyE',
])

export function useKeyboardControls() {
  const pressed = useRef(new Set())

  useEffect(() => {
    const update = (down) => (event) => {
      if (!preventKeys.has(event.code)) return
      event.preventDefault()
      if (down) pressed.current.add(event.code)
      else pressed.current.delete(event.code)
    }
    const onDown = update(true)
    const onUp = update(false)
    const onBlur = () => pressed.current.clear()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return useCallback(() => ({
    forward:
      Number(pressed.current.has('ArrowUp')) -
      Number(pressed.current.has('ArrowDown')),
    strafe:
      Number(pressed.current.has('KeyD')) -
      Number(pressed.current.has('KeyA')),
    elevation:
      Number(pressed.current.has('KeyW')) -
      Number(pressed.current.has('KeyS')),
    yaw:
      Number(pressed.current.has('ArrowLeft')) -
      Number(pressed.current.has('ArrowRight')),
    roll:
      Number(pressed.current.has('KeyQ')) -
      Number(pressed.current.has('KeyE')),
  }), [])
}

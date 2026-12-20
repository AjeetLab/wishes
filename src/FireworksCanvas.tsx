import { useEffect, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer } from 'three'

type Spark = {
  age: number
  life: number
  vx: number
  vy: number
  vz: number
  red: number
  green: number
  blue: number
}

export default function FireworksCanvas({ reducedMotion }: { reducedMotion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || reducedMotion) return

    let active = true
    let frame = 0
    let resize: ResizeObserver | undefined
    let disposeScene = () => {}

    if (!active) return
    const contextOptions = { alpha: true, antialias: false, powerPreference: 'low-power' as WebGLPowerPreference }
    let context: WebGLRenderingContext | WebGL2RenderingContext | null =
      canvas.getContext('webgl2', contextOptions) as WebGL2RenderingContext | null
    if (!context) context = canvas.getContext('webgl', contextOptions) as WebGLRenderingContext | null
    if (!context) return

    const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false })
    const scene = new Scene()
    const camera = new PerspectiveCamera(54, 1, 0.1, 100)
    camera.position.z = 12

    const isLowPower = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4
    const count = isLowPower ? 220 : 420
    const geometry = new BufferGeometry()
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sparks: Spark[] = Array.from({ length: count }, () => ({
        age: 99,
        life: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        red: 1,
        green: 1,
        blue: 1,
      }))
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    geometry.setAttribute('color', new BufferAttribute(colors, 3))
    const material = new PointsMaterial({
      size: isLowPower ? 0.09 : 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
    scene.add(new Points(geometry, material))

    let nextSpark = 0
    let lastBurst = 0
    let lastFrame = 0
    const burstColors = [
      new Color('#f5d58b'),
      new Color('#f6b56f'),
      new Color('#e9c6ff'),
      new Color('#c7e9ff'),
    ]

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1 : 1.35))
      renderer.setSize(bounds.width, bounds.height, false)
      camera.aspect = bounds.width / bounds.height
      camera.updateProjectionMatrix()
    }

    const burst = () => {
      const bounds = canvas.getBoundingClientRect()
      const aspect = bounds.width / Math.max(bounds.height, 1)
      const centerX = (Math.random() - 0.5) * Math.min(aspect * 7.5, 15)
      const centerY = (Math.random() - 0.5) * 4.5
      const centerZ = (Math.random() - 0.5) * 1.8
      const color = burstColors[Math.floor(Math.random() * burstColors.length)]
      const particles = isLowPower ? 34 : 54

      for (let index = 0; index < particles; index += 1) {
        const sparkIndex = nextSpark
        nextSpark = (nextSpark + 1) % count
        const spark = sparks[sparkIndex]
        const offset = sparkIndex * 3
        const theta = Math.random() * Math.PI * 2
        const vertical = Math.random() * 2 - 1
        const horizontal = Math.sqrt(1 - vertical * vertical)
        const speed = 1.2 + Math.random() * 2.8
        const tint = color.clone().offsetHSL((Math.random() - 0.5) * 0.035, 0, (Math.random() - 0.5) * 0.08)

        positions[offset] = centerX
        positions[offset + 1] = centerY
        positions[offset + 2] = centerZ
        colors[offset] = tint.r
        colors[offset + 1] = tint.g
        colors[offset + 2] = tint.b
        spark.age = 0
        spark.life = 1.35 + Math.random() * 1.1
        spark.vx = Math.cos(theta) * horizontal * speed
        spark.vy = vertical * speed
        spark.vz = Math.sin(theta) * horizontal * speed * 0.45
        spark.red = tint.r
        spark.green = tint.g
        spark.blue = tint.b
      }
    }

    const animate = (time: number) => {
      if (!active) return
      frame = window.requestAnimationFrame(animate)
      if (time - lastFrame < 40) return
      const delta = Math.min((time - (lastFrame || time)) / 1000, 0.05)
      lastFrame = time
      if (time - lastBurst > 1850) {
        burst()
        lastBurst = time
      }

      for (let index = 0; index < count; index += 1) {
        const spark = sparks[index]
        if (spark.age >= spark.life) continue
        spark.age += delta
        spark.vy -= 1.05 * delta
        const offset = index * 3
        positions[offset] += spark.vx * delta
        positions[offset + 1] += spark.vy * delta
        positions[offset + 2] += spark.vz * delta
        const fade = Math.max(0, 1 - spark.age / spark.life)
        colors[offset] = spark.red * fade
        colors[offset + 1] = spark.green * fade
        colors[offset + 2] = spark.blue * fade
      }

      geometry.attributes.position.needsUpdate = true
      geometry.attributes.color.needsUpdate = true
      renderer.render(scene, camera)
    }

    resizeCanvas()
    resize = new ResizeObserver(resizeCanvas)
    resize.observe(canvas)
    frame = window.requestAnimationFrame(animate)
    disposeScene = () => {
      resize?.disconnect()
      renderer.dispose()
      geometry.dispose()
      material.dispose()
    }

    return () => {
      active = false
      window.cancelAnimationFrame(frame)
      resize?.disconnect()
      disposeScene()
    }
  }, [reducedMotion])

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />
}

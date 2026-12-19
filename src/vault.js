import * as T from 'three'
import { feature } from 'topojson-client'
import atlas from 'world-atlas/land-110m.json'

// Sample the coastline once. Equal spacing along each parallel keeps the
// visible point density even as the globe rotates.
function continents() {
  const mask = document.createElement('canvas')
  mask.width = 1440
  mask.height = 720
  const ctx = mask.getContext('2d')
  const land = feature(atlas, atlas.objects.land).features[0].geometry
  for (const polygon of land.coordinates) {
    ctx.beginPath()
    for (const ring of polygon) {
      ring.forEach(([lng, lat], i) =>
        ctx[i ? 'lineTo' : 'moveTo'](720 + lng * 4, 360 - lat * 4),
      )
      ctx.closePath()
    }
    ctx.fill('evenodd')
  }
  const pixels = ctx.getImageData(0, 0, 1440, 720).data
  const positions = [],
    colors = []
  for (let lat = -78; lat < 86; lat += 1.75) {
    const y = (lat * Math.PI) / 180,
      c = Math.cos(y)
    for (let lng = -180; lng < 180; lng += 1.75 / c) {
      if (
        !pixels[
          4 * (Math.floor(360 - lat * 4) * 1440 + Math.floor(720 + lng * 4)) + 3
        ]
      )
        continue
      const x = (lng * Math.PI) / 180
      positions.push(Math.sin(x) * c, Math.sin(y), Math.cos(x) * c)
      const v = Math.random()
      colors.push(1, 0.27 + 0.47 * v, 0.035 + 0.22 * v)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}

function glowTexture(rim) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(256, 256, 0, 256, 256, 256)
  const stops = rim
    ? [
        [0, 0],
        [0.53, 0.03],
        [0.674, 0.28],
        [0.69, 0.85],
        [0.7, 0.45],
        [0.75, 0.16],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.08, 0.86],
        [0.25, 0.27],
        [1, 0],
      ]
  for (const [p, a] of stops)
    gradient.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 512)
  return new T.CanvasTexture(canvas)
}
export function network() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20)
  camera.position.z = 6
  const root = new T.Group(),
    earth = new T.Group()
  scene.add(root)
  root.add(earth)
  earth.add(
    new T.Mesh(
      new T.SphereGeometry(0.991, 96, 72),
      new T.MeshBasicMaterial({ color: 0x080503 }),
    ),
  )
  const dots = new T.Points(
    continents(),
    new T.PointsMaterial({ vertexColors: true, sizeAttenuation: false }),
  )
  earth.add(dots)
  const lines = new T.LineBasicMaterial({
    color: 0xff941f,
    transparent: true,
    opacity: 0.145,
  })
  const circle = new T.BufferGeometry().setFromPoints(
    new T.EllipseCurve(0, 0, 1, 1).getPoints(180),
  )
  for (let i = 0; i < 18; i++) {
    const meridian = new T.Line(circle, lines)
    meridian.rotation.y = (i * Math.PI) / 18
    earth.add(meridian)
    const lat = new T.Line(circle, lines)
    lat.rotation.x = Math.PI / 2
    lat.position.y = Math.cos((i * Math.PI) / 18)
    lat.scale.setScalar(Math.sin((i * Math.PI) / 18))
    earth.add(lat)
  }
  const light = glowTexture(false)
  function glow(texture, size, color, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.scale.setScalar(size)
    root.add(sprite)
    return sprite
  }
  const halo = glow(glowTexture(true), 2.9, 0xff8508, 0.91)
  halo.position.z = 1.02
  ;[
    [-0.85, 0.53, 0.6],
    [-0.21, 0.965, 0.84],
    [0.81, -0.56, 0.4],
  ].forEach(([x, y, size]) =>
    glow(light, size, 0xff920c, 0.9).position.set(x, y, 1.1),
  )
  const orbits = [
    [0.34, 0.43, 1.26],
    [-0.56, 0.39, 1.29],
    [1.13, 0.68, 1.19],
    [-0.31, 0.77, 1.14],
  ].map(([tilt, slant, r], i) => {
    const ring = new T.Line(
      circle,
      new T.LineBasicMaterial({
        color: 0xff9e2d,
        transparent: true,
        opacity: i === 3 ? 0.28 : 0.69,
      }),
    )
    ring.rotation.order = 'ZXY'
    ring.rotation.z = tilt
    ring.rotation.x = Math.acos(slant)
    ring.scale.setScalar(r)
    root.add(ring)
    const spark = glow(light, 0.2, 0xffbc44, 1)
    return { ring, spark }
  })
  let angle = 0
  return (renderer, { w, h, mobile, dpr }, s) => {
    const r =
      (mobile
        ? Math.min(w * 0.27, h * 0.133)
        : Math.min(w * 0.191, h * 0.318)) *
      (1 + s.away * 0.52)
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.far = 10 * r
    camera.position.z = r * 5
    camera.updateProjectionMatrix()
    root.position.set(
      mobile ? 0 : 0.242 * w,
      mobile ? 0.263 * h : -0.032 * h,
      0,
    )
    root.scale.setScalar(r)
    if (!s.still) angle += s.dt * 0.078
    earth.rotation.set(0.28 + s.my * 0.1, -0.45 + angle + s.mx * 0.12, -0.11)
    dots.material.size = Math.max(1.5, r * 0.013) * dpr
    orbits.forEach(({ ring, spark }, i) => {
      const t = i * 2.13 + angle * (i + 3)
      ring.updateMatrix()
      spark.position.set(Math.cos(t), Math.sin(t), 0).applyMatrix4(ring.matrix)
    })
    renderer.render(scene, camera)
  }
}

// Each cell remembers how far the surface has loosened and where its dust is
// travelling. The same field drives the portrait, the points and the 2D fallback.
const spacing = 8
const width = 1536 / spacing
const height = 1024 / spacing
const count = width * height
const lag = 0.078
const clamp = (n) => Math.min(1, Math.max(0, n))
const smooth = (n) => n * n * (3 - 2 * n)

function noiseGrid() {
  // Repeatable, interpolated noise keeps nearby fragments moving in tufts.
  let seed = 427
  const values = Float32Array.from({ length: 65536 }, () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  })
  return (x, y) => {
    const ix = Math.floor(x),
      iy = Math.floor(y)
    const i = ix + iy * 256
    const u = smooth(x - ix),
      v = smooth(y - iy)
    return (
      (values[i] * (1 - u) + values[i + 1] * u) * (1 - v) +
      (values[i + 256] * (1 - u) + values[i + 257] * u) * v
    )
  }
}

export function createRepulsion() {
  const noise = noiseGrid()
  const pixels = new Uint8Array(count * 4)
  const array = () => new Float32Array(count)
  const strength = array(),
    energy = array(),
    vx = array(),
    vy = array()
  const warpX = array(),
    warpY = array(),
    grain = array(),
    response = array()
  for (let i = 0; i < count; i++) {
    const x = ((i % width) + 0.5) * spacing,
      y = (Math.floor(i / width) + 0.5) * spacing
    warpX[i] = 118 * noise(x / 131, y / 103) + 50 * noise(x / 47, y / 31)
    warpY[i] =
      91 * noise(x / 82 + 52, y / 126) + 32 * noise(x / 36 + 54, y / 38)
    grain[i] = noise(x / 54 + 92, y / 46) * 0.32 + noise(x / 18, y / 19) * 0.15
    response[i] = 0.95 + 0.4 * noise(x / 67, y / 62 + 80)
  }
  let previous = null,
    tail = null,
    active = false,
    dwell = 0,
    fullWave = 0,
    lastFull = false
  const queue = []
  function update({ time, dt, px, py, hit, full, still }) {
    // Timestamp the path rather than waiting for a stationary hover. Even
    // short swipes crossing the silhouette register after the delay.
    if (still) {
      queue.length = 0
      previous = tail = null
    } else {
      const latest = queue.at(-1) ?? previous
      if (
        hit ? !latest?.hit || px !== latest.x || py !== latest.y : latest?.hit
      )
        queue.push({ time, x: px, y: py, hit })
      while (queue.length && time - queue[0].time >= lag) {
        const point = queue.shift()
        previous = point.hit ? point : null
      }
    }
    const point = still ? (hit ? { x: px, y: py } : null) : previous
    if (!active && !point && !full && !lastFull) return false
    if (full && lastFull && !active) return false
    const step = Math.min(0.05, dt)
    if (!full) fullWave = 0
    else fullWave = still ? 1 : Math.min(1, fullWave + step * 2.25)
    lastFull = full
    const decay = Math.exp(-step * 4.7)
    const t = still ? 0 : time
    const flowX = Math.cos(1.7 * t),
      flowY = Math.sin(1.3 * t)
    const startX = point?.x ?? 0,
      startY = point?.y ?? 0
    const dx = point && tail ? tail.x - startX : 0
    const dy = point && tail ? tail.y - startY : 0
    const lengthSq = dx * dx + dy * dy
    const path = lengthSq > 0 && lengthSq < 560 * 560
    // Let the opening breathe outwards on a pause, then draw it into a
    // narrower wake during a swipe.
    if (!point || still || full) dwell = 0
    else dwell = clamp(dwell + step * 1.1 - Math.sqrt(lengthSq) / 160)
    const reach = 1 + 0.37 * smooth(dwell)
    const push = path
      ? 1 / (Math.max(0.01, step) * 1750 + Math.sqrt(lengthSq))
      : 0
    tail = point
    active = false
    for (let i = 0; i < count; i++) {
      const x = ((i % width) + 0.5) * spacing,
        y = (Math.floor(i / width) + 0.5) * spacing
      let target = 0,
        forceX = 0,
        forceY = 0
      if (full) {
        const delay =
          clamp(0.46 + ((x - 768) * 0.34 + y - 460 + warpX[i]) * 0.00057) * 0.91
        target = smooth(clamp((fullWave - delay + 0.12) * 6))
        forceX = (x - 768) / 480
        forceY = (y - 460) / 480
      } else if (point) {
        // Warp the airflow across the cloth. The falloff has no hard cutoff.
        const rx = x - startX,
          ry = y - startY
        const along = path ? clamp((rx * dx + ry * dy) / lengthSq) : 0
        const ax = rx - dx * along,
          ay = ry - dy * along
        const u = (ax + ay * 0.31 + warpX[i] + warpY[i] * flowX * 0.31) / 151
        const v = (ay + warpY[i] + warpX[i] * flowY * 0.25) / 123
        const d2 = (u * u + v * v) / (reach * reach)
        const pressure = (1.35 + grain[i]) * Math.exp(-0.56 * d2)
        const core = 1.25 * Math.exp(-(ax * ax + ay * ay) / 13500)
        target = clamp(Math.max(core, pressure))
        forceX = ax / 180 - dx * push * 1.6 + warpY[i] / 115
        forceY = ay / 180 - dy * push * 1.6 - warpX[i] / 150 - 0.24
      }
      const was = strength[i]
      const speed = target > was ? 11 : 4.6
      const blend = still ? 1 : 1 - Math.exp(-step * speed * response[i])
      let next = was + (target - was) * blend
      if (Math.abs(next - target) < 0.002) next = target
      strength[i] = next
      const impulse = Math.min(
        1,
        (Math.abs(next - was) * 0.24) / Math.max(step, 0.001),
      )
      energy[i] = still ? 0 : Math.max(impulse, energy[i] * decay)
      if (target > 0.02) {
        vx[i] += (Math.tanh(forceX) - vx[i]) * blend
        vy[i] += (Math.tanh(forceY) - vy[i]) * blend
      }
      const j = i * 4
      pixels[j] = Math.round(next * 255)
      pixels[j + 1] = Math.round(energy[i] * 255)
      pixels[j + 2] = Math.round(127.5 + 127.5 * vx[i])
      pixels[j + 3] = Math.round(127.5 + 127.5 * vy[i])
      if (Math.abs(next - (full ? 1 : 0)) > 0.001 || energy[i] > 0.004)
        active = true
    }
    return true
  }
  return {
    width,
    height,
    pixels,
    update,
    get moving() {
      return active
    },
  }
}

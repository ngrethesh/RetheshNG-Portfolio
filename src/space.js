// A separate depth field keeps atmospheric movement behind the title and the portrait.
export function space(canvas) {
  const ctx = canvas.getContext('2d')
  const stars = Array.from({ length: 820 }, () => ({
    x: Math.random() - 0.5,
    y: Math.random() - 0.5,
    z: Math.random(),
    r: Math.random(),
    f: Math.random() * 6.28,
  }))
  const lines = [
    'const secure = true',
    '0x4B 0x8D 0x03',
    'if (access) {',
    '  return token;',
    '}',
    '01001001',
    '<system />',
    'async function init()',
    'let key = 0x01',
    '  await verify()',
    '  // encrypted',
    '  101101010100',
    '  001010110010',
  ]
  const code = Array.from({ length: 22 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (0.21 + Math.random() * 0.38),
    y: Math.random() * 1.2 - 0.6,
    z: 0.2 + Math.random() * 0.75,
    n: 1 + Math.floor(Math.random() * 5),
    start: i % lines.length,
  }))
  return ({ w, h }, { time, mx, my, burst, page, travel, still }) => {
    ctx.clearRect(0, 0, w, h)
    const drift = still ? 0 : Math.sin(time * 0.16)
    ctx.textAlign = 'left'
    for (const c of code) {
      const size = (7 + c.z * 5) * Math.min(1.3, w / 1150 + 0.24)
      ctx.font = size + 'px monospace'
      ctx.fillStyle = '#ffedd3'
      ctx.globalAlpha = 0.032 + 0.053 * c.z
      const x = (0.48 + c.x) * w - mx * c.z * 30
      const y =
        (0.5 + c.y) * h + drift * 32 * c.z - my * c.z * 24 + page * 75 * c.z
      for (let j = 0; j < c.n; j++)
        ctx.fillText(
          lines[(c.start + j) % lines.length],
          x,
          y + j * size * 1.45,
        )
    }
    ctx.fillStyle = '#ffcd91'
    ctx.strokeStyle = '#ffe0b9'
    const zoom = burst + travel * 1.2
    for (const p of stars) {
      const z = 0.22 + ((p.z + time * 0.008 + page * 0.37 + zoom * 0.45) % 1)
      const x = (p.x * w + Math.sin(time * 0.21 + p.f) * 16 - mx * 25) / z
      const y = (p.y * h + Math.cos(time * 0.29 + p.f) * 20 - my * 25) / z
      if (Math.abs(x) > w * 0.51 || Math.abs(y) > h * 0.51) continue
      const r = (0.2 + 1.35 * p.r * p.r) / z
      ctx.globalAlpha = Math.min(
        0.95,
        ((0.42 + Math.sin(p.f + time) * 0.25) * (0.4 + p.r * 0.6)) / z,
      )
      if (zoom > 0.04) {
        ctx.beginPath()
        ctx.moveTo(w * 0.5 + x, h * 0.5 + y)
        ctx.lineTo(
          w * 0.5 + x * (1 + 0.12 * zoom),
          h * 0.5 + y * (1 + 0.12 * zoom),
        )
        ctx.lineWidth = r * 0.8
        ctx.stroke()
      } else ctx.fillRect(w * 0.5 + x, h * 0.5 + y, r, r)
    }
    ctx.globalAlpha = 1
  }
}

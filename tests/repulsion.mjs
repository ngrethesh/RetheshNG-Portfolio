import assert from 'node:assert/strict'
import { createRepulsion } from '../src/repulsion.js'

const field = createRepulsion()
const state = {
  time: 0,
  dt: 1 / 60,
  hit: true,
  px: 768,
  py: 420,
  full: false,
  still: false,
}
function step(n) {
  for (let j = 0; j < n; j++) {
    field.update(state)
    state.time += state.dt
  }
}
function sample(x, y, channel = 0) {
  return field.pixels[
    (Math.floor(y / 8) * field.width + Math.floor(x / 8)) * 4 + channel
  ]
}
step(5)
assert.equal(
  sample(768, 420),
  0,
  'The surface should hold until the cursor delay expires',
)
step(2)
assert(
  sample(768, 420) > 0 && sample(768, 420) < 200,
  'The surface should lift gradually',
)
step(35)
const fringe = Array.from({ length: 16 }, (_, i) => {
  const angle = (Math.PI * i) / 8
  return sample(768 + Math.cos(angle) * 180, 420 + Math.sin(angle) * 180)
})
assert(
  Math.max(...fringe) - Math.min(...fringe) > 75,
  'Falloff should vary around the cursor',
)
state.px = 1024
step(9)
assert(
  sample(768, 420) > 75,
  'The previous position should have a trailing reveal',
)
assert(sample(1024, 420) > 0, 'The new position should be active')
assert(sample(964, 420, 2) > 128, 'Dust should follow the swipe')
state.hit = false
step(200)
assert.equal(field.moving, false)
assert(
  field.pixels.every((v, i) => i % 4 !== 0 || v === 0),
  'The entire surface should reset',
)
state.full = true
step(12)
assert(
  sample(768, 100) > sample(768, 830),
  'The full reveal should sweep from hood to shoulders',
)
step(150)
assert(
  field.pixels.every((v, i) => i % 4 !== 0 || v === 255),
  'All pieces should clear the portrait',
)
assert.equal(field.moving, false)
state.full = false
step(200)
assert.equal(field.moving, false)
console.log('Particle delay, spread, swipe, full reveal and recovery passed')

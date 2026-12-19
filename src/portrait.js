import * as T from 'three'
import { createRepulsion } from './repulsion.js'

const W = 1536,
  H = 1024
// Both images are registered in the relief mesh's pixel coordinates.
const helmetFit = { x: 389, y: 12, sx: 0.6, sy: 0.54 }
let helmetPixels
export function onHelmet(x, y) {
  return (
    !!helmetPixels &&
    x >= 0 &&
    x < W &&
    y >= 0 &&
    y < H &&
    helmetPixels[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 96
  )
}

// Keep the supplied artwork intact on disk. Key the near-white studio
// backgrounds at load time, protecting the eyeglasses and metal zipper.
function illustration(image, isHelmet) {
  const ctx = canvasLayer(W, H)
  if (isHelmet) {
    const { x, y, sx, sy } = helmetFit
    ctx.drawImage(
      image,
      x,
      y,
      image.naturalWidth * sx,
      image.naturalHeight * sy,
    )
  } else ctx.drawImage(image, 168, 18)
  const frame = ctx.getImageData(0, 0, W, H)
  const p = frame.data
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      if (!p[i + 3]) continue
      const protectedArea =
        !isHelmet &&
        ((y > 277 && y < 440 && x > 591 && x < 942) ||
          (y > 615 && x > 480 && x < 1050))
      const low = Math.min(p[i], p[i + 1], p[i + 2])
      if (!protectedArea) p[i + 3] = (240 - low) * 3.5
      if (!p[i + 3]) continue
      const brightness = p[i] * 0.24 + p[i + 1] * 0.66 + p[i + 2] * 0.1
      const jacket = !isHelmet && y > 477 && (y > 710 || x < 668 || x > 891)
      const tone = isHelmet ? 0.68 : jacket ? 0.88 : 0.3
      const light = isHelmet
        ? 1.28 - (0.51 * (x - 512)) / 512
        : jacket
          ? 0.88
          : 1
      p[i] = light * (p[i] * (1 - tone) + brightness * tone * 1.05)
      p[i + 1] = light * (p[i + 1] * (1 - tone) + brightness * tone)
      p[i + 2] = light * (p[i + 2] * (1 - tone) + brightness * tone * 0.94)
    }
  }
  ctx.putImageData(frame, 0, 0)
  if (isHelmet) helmetPixels = p
  return ctx.canvas
}

function rimLight(ctx, layer) {
  ctx.save()
  ctx.shadowColor = '#ffae56'
  ctx.shadowBlur = 16
  ctx.drawImage(layer, 0, 0)
  ctx.shadowBlur = 5
  ctx.shadowOffsetX = 2
  ctx.drawImage(layer, 0, 0)
  ctx.shadowOffsetX = -1
  ctx.drawImage(layer, 0, 0)
  ctx.restore()
}

// Red stores the solid shell silhouette. Green isolates the actual glass
// so reflections can track the pointer without leaking onto the jacket.
function helmetMatte(shell) {
  const ctx = canvasLayer(W, H)
  ctx.fillRect(0, 0, W, H)
  const raw = ctx.getImageData(0, 0, W, H)
  for (let i = 0; i < helmetPixels.length; i += 4)
    raw.data[i] = helmetPixels[i + 3]
  ctx.putImageData(raw, 0, 0)
  const { x, y, sx, sy } = helmetFit
  ctx.setTransform(sx, 0, 0, sy, x, y)
  const visor = new Path2D(
    'M317 507 Q335 454 627 458 Q924 456 944 507 L935 657 Q922 698 835 739 C732 781 711 637 632 641 C549 642 521 780 428 738 Q325 698 319 650Z',
  )
  ctx.fillStyle = '#ff0'
  ctx.fill(visor)
  const plate = shell.getContext('2d')
  plate.save()
  plate.setTransform(sx, 0, 0, sy, x, y)
  plate.clip(visor)
  const glass = plate.createLinearGradient(0, 450, 0, 755)
  glass.addColorStop(0, '#ffb86b70')
  glass.addColorStop(0.17, '#ff8e3621')
  glass.addColorStop(0.55, '#120b0405')
  glass.addColorStop(1, '#ff974026')
  plate.fillStyle = glass
  plate.fill(visor)
  plate.shadowColor = '#ff9c38'
  plate.shadowBlur = 10
  plate.strokeStyle = '#ffda9e'
  plate.lineWidth = 5
  plate.stroke(visor)
  plate.restore()
  return ctx.canvas
}

export function portraitLayers(person, helmet) {
  const subject = illustration(person, false)
  const shell = illustration(helmet, true)
  const matte = helmetMatte(shell)
  const uncovered = canvasLayer(W, H)
  rimLight(uncovered, subject)
  const covered = canvasLayer(W, H)
  // The collar and shoulders stay in place under the helmet. Hair is hidden
  // until the pieces above it move, including at the crown and temples.
  covered.save()
  covered.beginPath()
  covered.rect(0, 482, W, H - 482)
  covered.clip()
  covered.drawImage(uncovered.canvas, 0, 0)
  covered.globalCompositeOperation = 'source-atop'
  const shade = covered.createRadialGradient(768, 497, 118, 768, 497, 257)
  shade.addColorStop(0, '#000e')
  shade.addColorStop(1, '#0000')
  covered.fillStyle = shade
  covered.fillRect(0, 482, W, 290)
  covered.restore()
  rimLight(covered, shell)
  return { covered: covered.canvas, open: uncovered.canvas, matte }
}

const bell = (n) => Math.exp(-n * n)
function depthAt(x, y) {
  const dx = (x - 768) / 260
  const dome = 104 * bell(dx * 0.95) * bell((y - 306) / 267)
  const visor = 54 * bell(dx * 1.22) * bell((y - 335) / 79)
  const brow = 26 * bell(dx) * bell((y - 198) / 55)
  const chin = 86 * bell(dx * 1.65) * bell((y - 528) / 131)
  const collar = 61 * bell((Math.abs(dx) - 0.94) * 3) * bell((y - 642) / 114)
  const torso = 82 * bell((y - 955) / 247) * bell(dx * 0.54)
  return dome + visor + brow + chin + collar + torso
}
const field = createRepulsion()
const vertex = `
varying vec2 pixel;
void main(){
  pixel=vec2(uv.x,1.-uv.y)*vec2(1536.,1024.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment = `
varying vec2 pixel;
uniform sampler2D shell, photo, matte, motion;
uniform float sweep;
uniform vec2 pointer;
float hash(vec2 p){
  vec3 a=fract(p.xyx*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
void main(){
  vec2 uv=vec2(pixel.x/1536.,1.-pixel.y/1024.);
  vec4 base=texture2D(shell,uv);
  vec3 rgb=base.rgb;
  float alpha=base.a;
  vec2 surface=texture2D(matte,uv).rg;
  if(surface.g>.001){
    float u=(pixel.x-768.)/181.;
    float v=(pixel.y-330.)/94.;
    float glimmer=exp(-abs(u+.29*v+.32-pointer.x*.8)*9.);
    float strip=exp(-abs(v+.31-u*u*.10-pointer.y*.34)*25.);
    rgb+=surface.g*vec3(1.,.72,.42)*(glimmer*.17+strip*.28);
  }
  vec2 state=texture2D(motion,pixel/vec2(1536.,1024.)).rg;
  if(state.r>.001){
    float noise=hash(floor(pixel/2.1))*.36+hash(floor(pixel/7.))*.44+hash(floor(pixel))*.20;
    float lift=state.r+(noise-.5)*1.42*state.r*(1.-state.r);
    float reveal=smoothstep(.25,.68,lift);
    vec4 person=texture2D(photo,uv);
    float opacity=mix(alpha,person.a,reveal);
    rgb=mix(rgb*alpha,person.rgb*person.a,reveal)/max(.001,opacity);
    alpha=opacity;
    float ember=1.-smoothstep(.0,.17,abs(lift-.46));
    rgb+=vec3(.87,.43,.11)*surface.r*ember*(.13+step(.75,noise)*.95+state.g*.27);
  }
  if(alpha<.003)discard;
  rgb+=vec3(1.,.81,.56)*exp(-abs(pixel.y-sweep)*.038);
  gl_FragColor=vec4(rgb,alpha*smoothstep(0.,100.,1024.-pixel.y));
}`
const dustVertex = `
attribute vec3 seed;
attribute vec2 pixel;
uniform float time, size;
uniform float ambientDust;
uniform sampler2D motion;
varying float intensity, shade;
void main(){
  vec4 field=texture2D(motion,pixel/vec2(1536.,1024.));
  vec2 drift=(field.ba*2.-1.)*vec2(1.,-1.);
  float loosen=smoothstep(.02+seed.y*.23,.83+seed.y*.17,field.r);
  float angle=seed.x*6.283+time*(.7+seed.z*.9);
  vec2 curl=vec2(sin(angle),cos(angle*.87+pixel.x*.018));
  float travel=(.25+seed.z*.93)*loosen;
  vec2 offset=drift*238.+curl*(42.+seed.x*98.)+vec2(79.,81.);
  vec3 p=position+vec3(offset,seed.y*148.)*travel;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  // Motion releases a cloud from the whole surface. Only faint drifting
  // grains remain once the cursor comes to rest.
  // Keep the exposed portrait readable as loose dust crosses it.
  vec2 landing=(pixel+offset*travel*vec2(1.,-1.))/vec2(1536.,1024.);
  float clearArea=smoothstep(.53,.93,texture2D(motion,landing).r);
  intensity=smoothstep(.01,.38,loosen)*(ambientDust+field.g*.66)*(.26+seed.z*.72)*(1.-.78*clearArea);
  intensity*=.68+.32*sin(angle*3.+seed.y*7.);
  shade=seed.y;
  gl_PointSize=max(1.,(.85+seed.z*2.25)*size);
  if(intensity<.01) gl_Position=vec4(2.,2.,2.,1.);
}`
const dustFragment = `
varying float intensity,shade;
void main(){
  if(intensity<.01)discard;
  vec3 c=mix(vec3(1.,.57,.16),vec3(1.),step(.48,shade));
  gl_FragColor=vec4(c,intensity*(1.-.7*length(gl_PointCoord-.5)));
}`

// Split the same relief mesh into independent pieces. Every triangle keeps
// its original UVs, so it carries its portion of the helmet as it tumbles.
function makeFragments(model, uniforms) {
  const geometry = model.toNonIndexed()
  const vertices = geometry.attributes.position
  const uv = geometry.attributes.uv
  const centers = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  const samples = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  geometry.setAttribute('center', centers)
  geometry.setAttribute('sampleAt', samples)
  for (let i = 0; i < vertices.count; i += 3) {
    const x = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3
    const y = 1 - (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3
    const seed = Math.random()
    for (let j = i; j < i + 3; j++) samples.setXYZ(j, x, y, seed)
  }
  function resize() {
    const source = model.attributes.position
    const avg = new T.Vector3()
    for (let i = 0; i < vertices.count; i += 3) {
      avg.set(0, 0, 0)
      for (let j = i; j < i + 3; j++) {
        vertices.copyAt(j, source, model.index.getX(j))
        avg.x += vertices.getX(j) / 3
        avg.y += vertices.getY(j) / 3
        avg.z += vertices.getZ(j) / 3
      }
      for (let j = i; j < i + 3; j++) centers.setXYZ(j, avg.x, avg.y, avg.z)
    }
    centers.needsUpdate = vertices.needsUpdate = true
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      attribute vec3 center, sampleAt;
      uniform sampler2D motion, matte;
      uniform float time;
      varying vec2 vUv;
      varying float fade, glint;
      void main(){
        vec4 state=texture2D(motion,sampleAt.xy);
        float seed=sampleAt.z;
        float release=smoothstep(.11+seed*.26,.76+seed*.19,state.r);
        float shell=texture2D(matte,vec2(sampleAt.x,1.-sampleAt.y)).r;
        fade=shell*smoothstep(.025,.23,release)*(1.-smoothstep(.45,.96,release));
        if(fade<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 wind=(state.ba*2.-1.)*vec2(1.,-1.);
        float phase=seed*49.+time*1.56;
        vec2 swirl=vec2(cos(phase),sin(phase*.84));
        float flight=release*(.24+.88*seed);
        vec3 shift=vec3(wind*117.+swirl*36.+vec2(42.,38.),48.+seed*83.)*flight;
        vec3 corner=(position-center)*(1.-.84*release);
        float spin=flight*(5.+seed*9.);
        float c=cos(spin),s=sin(spin);
        corner.xz=mat2(c,s,-s,c)*corner.xz;
        corner.xy=mat2(s,-c,c,s)*corner.xy;
        glint=pow(abs(s),9.)*(.46+seed*.6);
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(center+corner+shift,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float fade, glint;
      uniform sampler2D shell;
      void main(){
        vec3 pigment=texture2D(shell,vUv).rgb;
        vec3 color=pigment+vec3(1.,.65,.24)*glint;
        gl_FragColor=vec4(color,fade*.87);
      }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return { mesh, resize }
}

export function portrait({ covered, open, matte }) {
  const group = new T.Group()
  const scene = new T.Scene()
  scene.add(group)
  const camera = new T.PerspectiveCamera(38, 1, 1, 6000)
  const motion = new T.DataTexture(field.pixels, field.width, field.height)
  motion.magFilter = motion.minFilter = T.LinearFilter
  motion.needsUpdate = true
  const uniforms = {
    shell: { value: new T.CanvasTexture(covered) },
    photo: { value: new T.CanvasTexture(open) },
    matte: { value: new T.CanvasTexture(matte) },
    pointer: { value: new T.Vector2() },
    sweep: { value: -300 },
    motion: { value: motion },
    time: { value: 0 },
    ambientDust: { value: 0 },
    size: { value: 1 },
  }
  const model = new T.PlaneGeometry(1536, 1024, 176, 126)
  const pos = model.attributes.position
  // Break the regular grid while keeping the outer texture edges in place.
  const uv = model.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    if (uv.getX(i) > 0 && uv.getX(i) < 1 && uv.getY(i) > 0 && uv.getY(i) < 1)
      uv.setXY(
        i,
        uv.getX(i) + (Math.random() - 0.5) * 0.0026,
        uv.getY(i) + (Math.random() - 0.5) * 0.0037,
      )
  }
  const fragments = makeFragments(model, uniforms)
  group.add(fragments.mesh)
  const actor = new T.Mesh(
    model,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
    }),
  )
  group.add(actor)
  const count = 18500
  const dust = new T.BufferGeometry()
  const coords = [],
    seeds = []
  for (let i = 0; i < count; i++) {
    let x, y
    do {
      x = 506 + Math.random() * 524
      y = 22 + Math.random() * 654
    } while (!onHelmet(x, y))
    coords.push(x, y)
    seeds.push(Math.random(), Math.random(), Math.random())
  }
  dust.setAttribute('seed', new T.Float32BufferAttribute(seeds, 3))
  dust.setAttribute('pixel', new T.Float32BufferAttribute(coords, 2))
  dust.setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  )
  const dustCloud = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  dustCloud.renderOrder = 2
  group.add(dustCloud)
  function resize({ w, h, scale, top, dpr }) {
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.position.z = h / scale / (2 * Math.tan((19 * Math.PI) / 180))
    const offset = (h * 0.5 - top) / scale - 512
    // Perspective-correct each vertex so the photo matches the projected shell at rest.
    function project(buffer, i, x, y) {
      const depth = depthAt(x, y),
        factor = 1 - depth / camera.position.z
      buffer.setXYZ(i, (x - 768) * factor, (512 - y + offset) * factor, depth)
    }
    for (let i = 0; i < pos.count; i++)
      project(
        pos,
        i,
        model.attributes.uv.getX(i) * 1536,
        (1 - model.attributes.uv.getY(i)) * 1024,
      )
    for (let i = 0; i < count; i++)
      project(dust.attributes.position, i, coords[2 * i], coords[2 * i + 1])
    pos.needsUpdate = dust.attributes.position.needsUpdate = true
    fragments.resize()
    uniforms.size.value = dpr * scale
  }
  function render(renderer, state) {
    const { time, mx, my, exit, intro, still } = state
    group.rotation.y = still ? 0 : mx * 0.095 + exit * 0.64
    group.rotation.x = still ? 0 : my * 0.056
    group.position.y = still ? 0 : Math.sin(time * 1.3) * 3
    group.position.z = still
      ? 0
      : camera.position.z * (0.52 * (1 - intro) + 0.86 * exit)
    uniforms.sweep.value = intro < 1 ? intro * 1520 - 240 : 1320
    uniforms.time.value = time
    uniforms.pointer.value.set(mx, my)
    uniforms.ambientDust.value = state.full ? 0 : 0.17
    if (field.update(state)) motion.needsUpdate = true
    dustCloud.visible = fragments.mesh.visible = !still && field.moving
    renderer.render(scene, camera)
  }
  return { resize, render }
}

// Canvas fallback for browsers without a WebGL2 context.
let stencil, layer
function canvasLayer(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')
}
export function flatPortrait(ctx, { covered, open }, layout, s) {
  const { scale, top, w } = layout
  ctx.save()
  ctx.translate(w / 2 - scale * 768, top)
  ctx.scale(scale, scale)
  ctx.drawImage(covered, 0, 0)
  const changed = field.update(s)
  if (changed || field.moving || s.full) {
    stencil ??= canvasLayer(field.width, field.height)
    layer ??= canvasLayer(1536, 1024)
    if (changed) {
      const frame = stencil.createImageData(field.width, field.height)
      for (let i = 0; i < frame.data.length; i += 4)
        frame.data[i + 3] = field.pixels[i]
      stencil.putImageData(frame, 0, 0)
      layer.globalCompositeOperation = 'copy'
      layer.drawImage(open, 0, 0)
      layer.globalCompositeOperation = 'destination-in'
      layer.drawImage(stencil.canvas, 0, 0, 1536, 1024)
    }
    ctx.globalCompositeOperation = 'destination-out'
    ctx.drawImage(stencil.canvas, 0, 0, 1536, 1024)
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(layer.canvas, 0, 0)
  }
  ctx.restore()
}

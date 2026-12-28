// All distances are in scene units. The worktop is at y = 1.65.
;(() => {
  const T = THREE,
    V = T.Vector3,
    pi = Math.PI
  const canvas = document.querySelector('#studio')
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.025, 60)
  scene.background = new T.Color(0x423258)
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  let seed = 325
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dark = 0x1d1930,
    metal = 0x495065,
    ivory = 0xffe5c5,
    timber = 0x995539
  function put(parent, object, x, y, z) {
    parent.add(object)
    object.position.set(x, y, z)
    return object
  }
  function group(parent, x, y, z) {
    return put(parent, new T.Group(), x, y, z)
  }
  const materials = new Map()
  function mat(color) {
    if (color.isMaterial) return color
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.73 }))
    return materials.get(color)
  }
  const lit = (color) => new T.MeshBasicMaterial({ color })
  function mesh(parent, geometry, c, x, y, z) {
    const m = new T.Mesh(geometry, mat(c))
    m.castShadow = m.receiveShadow = !m.material.isMeshBasicMaterial
    return put(parent, m, x, y, z)
  }
  function box(p, x, y, z, w, h, d, c, r = 0) {
    return mesh(
      p,
      r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    )
  }
  function ball(p, x, y, z, r, c) {
    return mesh(p, new T.SphereGeometry(r, 28, 18), c, x, y, z)
  }
  function cyl(p, x, y, z, r, h, c, base = r) {
    return mesh(p, new T.CylinderGeometry(r, base, h, 32), c, x, y, z)
  }
  function ring(p, x, y, z, r, t, c, arc = 2 * pi) {
    return mesh(p, new T.TorusGeometry(r, t, 10, 56, arc), c, x, y, z)
  }
  function line(p, points, r, c) {
    const curve = new T.CatmullRomCurve3(points.map((v) => new V(...v)))
    return mesh(
      p,
      new T.TubeGeometry(curve, Math.max(12, points.length * 4), r, 7, false),
      c,
      0,
      0,
      0,
    )
  }
  function texture(w, h, draw, glowing = true) {
    const sheet = document.createElement('canvas')
    sheet.width = w
    sheet.height = h
    const ctx = sheet.getContext('2d')
    draw(ctx, w, h)
    const map = new T.CanvasTexture(sheet)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    return glowing ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map })
  }
  function print(p, x, y, z, w, h, c) {
    return mesh(p, new T.PlaneGeometry(w, h), c, x, y, z)
  }
  function text(ctx, str, x, y, size, color, font = 'Arial') {
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px ' + font
    ctx.fillText(str, x, y)
  }
  function path(ctx, pts, color, width = 2, fill = false) {
    ctx.beginPath()
    for (const [x, y] of pts) ctx.lineTo(x, y)
    ctx.lineWidth = width
    ctx.strokeStyle = ctx.fillStyle = color
    fill ? ctx.fill() : ctx.stroke()
  }
  function dot(ctx, x, y, r, color) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * pi)
    ctx.fillStyle = color
    ctx.fill()
  }
  const soft = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#130c21bb')
    g.addColorStop(1, '#130c2100')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  soft.transparent = true
  soft.depthWrite = false
  function shade(p, x, y, z, w, d) {
    print(p, x, y, z, w, d, soft).rotation.x = -pi / 2
  }
  const halo = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffd799')
    g.addColorStop(0.16, '#ff883553')
    g.addColorStop(1, '#ff491000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const glowMat = new T.SpriteMaterial({
    map: halo.map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  function glow(p, x, y, z, r) {
    const sprite = put(p, new T.Sprite(glowMat), x, y, z)
    sprite.scale.set(r, r, 1)
    return sprite
  }

  // A drawn Dublin skyline with the Samuel Beckett Bridge and Poolbeg stacks.
  const sunset = texture(1500, 1200, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    ;['#474394', '#bc6cbd', '#ff9472', '#ffcf7a', '#e77a63', '#534377'].forEach((s, i) =>
      sky.addColorStop(i / 5, s),
    )
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 80; i++) {
      const x = rand() * w,
        y = rand() * 610
      c.fillStyle = i % 2 ? '#ffbe9344' : '#ad548230'
      c.beginPath()
      c.ellipse(x, y, rand() * 220, rand() * 13, -0.04, 0, pi * 2)
      c.fill()
    }
    const glow = c.createRadialGradient(690, 635, 80, 690, 635, 410)
    glow.addColorStop(0, '#fff395b0')
    glow.addColorStop(1, '#ffce6000')
    c.fillStyle = glow
    c.fillRect(0, 0, w, h)
    dot(c, 690, 635, 104, '#fff6bd')
    for (let i = 0; i < 7; i++) {
      const x = 280 + rand() * 650,
        y = 300 + rand() * 200
      path(
        c,
        [
          [x, y],
          [x + 10, y + 4],
          [x + 19, y],
          [x + 10, y + 8],
        ],
        '#633755',
        3,
      )
    }
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < w; ) {
        const b = 22 + rand() * 74,
          t = 724 + k * 53 - rand() * 87
        c.fillStyle = ['#b75f73', '#894866', '#4e3759'][k]
        c.fillRect(x, t, b, 920 - t)
        c.fillRect(x + 10, t - 13, 9, 17)
        for (let a = x + 9; a < x + b - 5; a += 15)
          for (let y = t + 13; y < 888; y += 20) {
            c.fillStyle = rand() < 0.3 ? '#ffbc73' : '#49295055'
            c.fillRect(a, y, 6, 10)
          }
        x += b
      }
    }
    for (const x of [954, 1036]) {
      path(
        c,
        [
          [x - 19, 770],
          [x - 10, 443],
          [x + 10, 443],
          [x + 20, 770],
        ],
        '#753952',
        1,
        true,
      )
      for (let j = 0; j < 4; j++)
        path(
          c,
          [
            [x, 466 + j * 55],
            [x, 492 + j * 55],
          ],
          '#ffd9ac',
          20 + j * 2,
        )
      dot(c, x, 441, 4, '#ffc582')
    }
    for (let i = 0; i < 2500; i++) {
      const x = rand() * w,
        y = 922 + rand() * 300
      c.fillStyle =
        Math.abs(x - 690) < rand() * 210 ? '#ffcf7299' : rand() < 0.5 ? '#442d6044' : '#ffb56d55'
      c.fillRect(x, y, rand() * 75, rand() * 5)
    }
    const bridge = '#36294b'
    for (let i = 0; i < 16; i++)
      path(
        c,
        [
          [120 + i * 45, 967],
          [754 - i * 9, 563 + i * 19],
        ],
        bridge,
        3,
      )
    for (let i = 0; i < 7; i++)
      path(
        c,
        [
          [770 - i * 8, 552 + i * 9],
          [1300 - i * 49, 970],
        ],
        bridge,
        4,
      )
    c.beginPath()
    c.moveTo(779, 535)
    c.quadraticCurveTo(595, 760, 661, 980)
    c.lineTo(590, 980)
    c.quadraticCurveTo(560, 767, 779, 535)
    c.fillStyle = bridge
    c.fill()
    path(
      c,
      [
        [0, 985],
        [650, 944],
        [1500, 965],
      ],
      bridge,
      30,
    )
    for (let x = 0; x < w; x += 60) dot(c, x, 925 + Math.abs(x - 650) * 0.05, 5, '#ffd78c')
    for (let i = 0; i < 55000; i++) {
      c.fillStyle = '#39205413'
      c.fillRect(rand() * w, rand() * h, 2, 2)
    }
  })
  const wall = texture(
    1024,
    1024,
    (c, w, h) => {
      c.fillStyle = '#837799'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 70000; i++) {
        c.fillStyle = '#35204414'
        c.fillRect(rand() * w, rand() * h, 1, 2)
      }
    },
    false,
  )
  box(scene, 3.88, 4.5, -2, 10.2, 12, 0.22, wall)
  box(scene, -4, 1, -2, 5.6, 2.4, 0.22, wall)
  box(scene, -6.58, 3.6, -2, 1, 8, 0.22, wall)
  box(scene, -3.62, 8.42, -2, 5, 4, 0.22, wall)
  for (const x of [-6.65, 6.65]) box(scene, x, 4.6, 2, 0.2, 12, 9, wall)
  box(scene, 0, -0.12, 1, 15, 0.24, 10, 0x653849)
  const rug = texture(
    1024,
    768,
    (c, w, h) => {
      c.fillStyle = '#333459'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ca795d'
      c.lineWidth = 12
      c.strokeRect(24, 24, w - 48, h - 48)
      for (let x = 64; x < w; x += 64)
        for (let y = 72; y < h; y += 80) {
          path(
            c,
            [
              [x - 22, y],
              [x, y - 27],
              [x + 22, y],
              [x, y + 27],
              [x - 22, y],
            ],
            '#95607b',
            5,
          )
          dot(c, x, y, 6, '#e58a6e')
        }
    },
    false,
  )
  print(scene, 0, 0.009, 2.04, 6.48, 5.6, rug).rotation.x = -pi / 2
  const windowView = print(scene, -3.66, 4.27, -2.1, 5.25, 4.96, sunset)
  windowView.userData.id = 'me'
  for (const x of [-6.12, -1.2, -4.85]) box(scene, x, 4.2, -1.82, 0.115, 4.62, 0.22, dark)
  for (const y of [2.04, 5.38, 6.34]) box(scene, -3.66, y, -1.82, 5.12, 0.12, 0.24, dark)
  box(scene, -3.66, 2.05, -1.62, 5.22, 0.15, 0.72, timber)
  for (let j = 0; j < 6; j++) {
    const slat = box(scene, -3.65, 6.39 - j * 0.135, -1.61, 5.08, 0.05, 0.18, 0x633852)
    slat.rotation.x = 0.46
  }
  line(
    scene,
    [
      [-1.57, 6, -1.51],
      [-1.57, 4.34, -1.51],
    ],
    0.011,
    ivory,
  )
  ball(scene, -1.57, 4.34, -1.51, 0.048, timber)
  const wood = texture(
    2048,
    512,
    (c, w, h) => {
      c.fillStyle = '#bd7852'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 5300; i++) {
        const y = rand() * h,
          x = rand() * w
        path(
          c,
          [
            [x, y],
            [x + rand() * 540, y + rand() * 2],
          ],
          rand() > 0.5 ? '#6d2d2218' : '#f6b06c16',
          rand() * 2,
        )
      }
      for (let y = 100; y < h; y += 106)
        path(
          c,
          [
            [0, y],
            [w, y],
          ],
          '#622d2744',
          2,
        )
    },
    false,
  )
  box(scene, 0, 1.53, 0.13, 7.8, 0.24, 2.95, wood, 0.045)
  for (const x of [-3.6, 3.6]) {
    for (const z of [-1.04, 1.36]) box(scene, x, 0.74, z, 0.16, 1.48, 0.16, dark)
    box(scene, x, 0.18, 0.16, 0.16, 0.15, 2.54, dark)
  }
  for (const x of [-5.03, 5.03]) {
    box(scene, x, 0.69, -0.38, 2.06, 1.38, 2.13, 0x744455, 0.04)
    box(scene, x, 1.4, -0.38, 2.16, 0.12, 2.21, wood, 0.035)
    for (let i = 0; i < 3; i++) {
      box(scene, x, 0.27 + i * 0.434, 0.71, 1.94, 0.4, 0.09, timber, 0.02)
      box(scene, x, 0.31 + i * 0.434, 0.8, 0.53, 0.057, 0.08, metal, 0.018)
    }
  }

  // Printed artwork and illuminated screens
  const targets = {}
  function topic(id, x, y, z, size) {
    const root = group(scene, x, y, z)
    root.userData.id = id
    targets[id] = { root, size, center: new V(x, y, z) }
    return root
  }
  const monitor = topic('research', -0.22, 3.03, -0.46, 3.27)
  shade(scene, -0.22, 1.656, -0.4, 2.6, 1.3)
  box(monitor, 0, -1.32, 0, 1.42, 0.11, 0.76, metal, 0.05)
  box(monitor, 0, -0.89, -0.07, 0.26, 0.89, 0.22, dark, 0.04)
  box(monitor, 0, 0, 0, 3.26, 1.98, 0.22, 0x151524, 0.075)
  box(monitor, 0, -0.915, 0.113, 3.1, 0.082, 0.02, metal)
  ball(monitor, 1.43, -0.916, 0.13, 0.015, lit(0x71fff9))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const movie = document.createElement('video')
  movie.loop = movie.muted = movie.playsInline = true
  movie.poster = 'images/tactai-wallpaper-poster.jpg'
  const still = new Image()
  still.src = movie.poster
  const wallpaper = document.createElement('canvas')
  wallpaper.width = 960
  wallpaper.height = 540
  const ctx = wallpaper.getContext('2d', { colorSpace: 'srgb' })
  const display = lit(0xffffff)
  display.toneMapped = false
  const local = location.protocol === 'file:'
  if (local) {
    // file: media can be drawn in 2D but is blocked from WebGL texture uploads.
    wallpaper.className = 'wallpaper'
    canvas.after(wallpaper)
    display.color.setHex(0x101936)
  } else {
    display.map = new T.CanvasTexture(wallpaper)
    display.map.colorSpace = T.SRGBColorSpace
  }
  const screen = print(monitor, 0, 0.041, 0.114, 3.072, 1.728, display)
  const localPrints = []
  function projectWallpaper() {
    if (!local) return
    projectCanvas(screen, wallpaper, 3.072, 1.728)
    for (const { plane, sheet, w, h } of localPrints) projectCanvas(plane, sheet, w, h)
  }
  function projectCanvas(plane, sheet, width, height) {
    // Project the canvas onto exactly the same four vertices as the screen plane.
    const m = plane.matrixWorld
      .clone()
      .premultiply(camera.matrixWorldInverse)
      .premultiply(camera.projectionMatrix)
    const a = m.elements
    const rows = [0, 4, 8, 12].flatMap((i) => {
      if (i === 8) return [0, 0, 1, 0]
      const k = [width / sheet.width, -height / sheet.height, 1, 1][i / 4]
      const coord = (j) =>
        i === 12 ? a[i + j] - (width / 2) * a[j] + (height / 2) * a[4 + j] : a[i + j] * k
      const w = coord(3)
      return [((w + coord(0)) * innerWidth) / 2, ((w - coord(1)) * innerHeight) / 2, 0, w]
    })
    sheet.style.visibility = a[15] > 0 ? 'visible' : 'hidden'
    sheet.style.transform = 'matrix3d(' + rows.join(',') + ')'
  }
  let started = false
  const playButton = document.querySelector('#play-simulation')
  function terminal(cursor) {
    ctx.fillStyle = '#091726'
    ctx.fillRect(0, 0, 960, 540)
    for (let y = 0; y < 540; y += 6) {
      ctx.fillStyle = '#84ffda08'
      ctx.fillRect(0, y, 960, 2)
    }
    ctx.shadowColor = '#38ffca66'
    ctx.shadowBlur = 14
    text(ctx, '>', 56, 286, 62, '#ffac77', 'monospace')
    const prompt = 'run tact_ai'
    text(ctx, prompt, 122, 286, 62, '#88ffdb', 'monospace')
    if (cursor) ctx.fillRect(125 + ctx.measureText(prompt).width, 238, 29, 56)
    ctx.shadowBlur = 0
    if (display.map) display.map.needsUpdate = true
  }
  terminal(true)
  function begin() {
    if (started) return
    started = true
    playButton.hidden = true
    movie.currentTime = 0
    motion()
  }
  playButton.hidden = false
  playButton.onclick = begin
  function playback() {
    if (!started) {
      movie.pause()
      return
    }
    if (reduced.matches || document.hidden) {
      movie.pause()
      return
    }
    if (!movie.src) movie.src = 'images/tactai-wallpaper.mp4'
    movie.play().catch(() => {})
  }

  const poster = topic('dublin', 3.36, 4.33, -1.785, 2.55)
  poster.rotation.z = -0.052
  poster.scale.setScalar(0.8)
  const flyer = photoMaterial('images/yed-poster.webp', 1400, 1980, (c, img) =>
    c.drawImage(img, 0, 0),
  )
  const sheet = new T.PlaneGeometry(1.93, 2.73, 32, 40)
  const corners = sheet.attributes.position
  for (let i = 0; i < corners.count; i++) {
    const curl = Math.max(0, Math.abs(corners.getX(i)) + Math.abs(corners.getY(i)) - 2.04)
    corners.setZ(i, curl * curl)
  }
  const printMesh = mesh(poster, sheet, flyer, 0, 0, 0)
  mountPrint(
    printMesh,
    1.93,
    2.73,
    [-1, 1].map((i) => [i * 0.79, 1.335, 0.47, 0.124, i * -0.35, 0xffd990]),
  )
  const phone = topic('golf', 2.25, 2.34, 0.63, 1.5)
  phone.rotation.set(-0.19, -0.19, -0.035)
  box(phone, 0, 0, 0, 0.74, 1.37, 0.104, dark, 0.065)
  const golf = texture(480, 920, (c, w, h) => {
    c.fillStyle = '#124338'
    c.fillRect(0, 0, w, h)
    text(c, 'Pocket Caddy', 28, 92, 63, '#fff6db')
    text(c, 'GPS YARDAGES', 33, 145, 27, '#c8f698', 'monospace')
    c.lineCap = 'round'
    const pts = [
      [172, 735],
      [263, 577],
      [148, 409],
      [305, 291],
    ]
    for (let i = 0; i < 3; i++) path(c, pts, ['#276751', '#449867', '#aee783'][i], 330 - i * 75)
    dot(c, 305, 291, 72, '#d9f89a')
    path(
      c,
      [
        [305, 292],
        [305, 166],
        [388, 196],
        [305, 220],
      ],
      '#fb683b',
      12,
    )
    c.setLineDash([7, 19])
    path(
      c,
      [
        [171, 739],
        [220, 551],
        [305, 291],
      ],
      '#fff',
      7,
    )
    dot(c, 171, 739, 26, '#fff')
    text(c, 'SWING ANALYSIS', 81, 884, 36, '#fff', 'monospace')
  })
  print(phone, 0, 0, 0.054, 0.674, 1.277, golf)
  box(scene, 2.25, 1.704, 0.54, 0.84, 0.102, 0.63, metal, 0.04)
  shade(scene, 2.25, 1.656, 0.55, 1.5, 1)
  const cabinet = group(scene, 4.81, 1.96, 0.13)
  box(cabinet, 0, 0, 0, 1.33, 0.98, 1.02, 0x6245ad, 0.07)
  cyl(cabinet, 0, 0.49, 0, 0.446, 0.05, dark)
  cyl(cabinet, 0, 0.516, 0, 0.19, 0.02, metal)
  box(cabinet, 0, 0.14, 0.51, 1.24, 0.43, 0.035, 0xc4bad2, 0.05)
  for (let i = 0; i < 4; i++) {
    cyl(cabinet, -0.455 + i * 0.303, 0.14, 0.545, 0.116, 0.043, dark).rotation.x = pi / 2
    for (let k = 0; k < 5; k++)
      ball(
        cabinet,
        -0.455 + i * 0.303 + Math.sin(k * 1.257) * 0.06,
        0.14 + Math.cos(k * 1.257) * 0.06,
        0.568,
        0.011,
        metal,
      )
  }
  for (const x of [-0.31, 0.31]) box(cabinet, x, -0.254, 0.511, 0.46, 0.09, 0.03, 0x30214d, 0.01)
  shade(scene, 4.81, 1.463, 0.08, 2.1, 1.6)
  const sports = topic('basketball', -5.2, 1.98, 0.1, 1.45)
  sports.scale.setScalar(0.75)
  ball(sports, 0, 0, 0, 0.695, 0xf36a1f)
  sports.rotation.z = -0.49
  ring(sports, 0, 0, 0, 0.69, 0.016, dark).rotation.y = pi / 2
  ring(sports, 0, 0, 0, 0.69, 0.016, dark).rotation.x = pi / 2
  for (const x of [-0.48, 0.48]) ring(sports, x, 0, 0, 0.5, 0.017, dark).rotation.y = pi / 2
  shade(scene, -5.2, 1.465, 0.1, 1.5, 0.95)
  const books = topic('clubs', 0.33, 5.26, -1.44, 2.9)
  box(books, 0, -0.51, 0, 2.96, 0.112, 0.74, wood, 0.025)
  const colors = [0xf86b3a, 0x366b94, 0xf5ac53, 0x4f4076, 0x437674, 0xc44050, 0xf0d2af]
  for (let i = 0; i < 8; i++) {
    if (i > 5) continue
    const h = 0.72 + rand() * 0.38
    const book = group(books, -1.18 + i * 0.193, h / 2 - 0.45, 0)

    box(book, 0, 0, 0, 0.18, h, 0.54, colors[i % 7], 0.014)
    for (const y of [0.3, 0.23, -0.37]) box(book, 0, h * y, 0.272, 0.148, 0.017, 0.005, ivory)
    if (i === 1 || i === 3 || i === 5) {
      const label = texture(512, 144, (c) => {
        c.fillStyle = '#221f42'
        c.fillRect(0, 0, 512, 144)
        text(c, ['VEX V5', 'ROBOTICS', 'WALTON'][(i - 1) / 2], 25, 102, 84, '#f9d79d', 'monospace')
      })
      print(book, 0, -0.05, 0.274, 0.435, 0.127, label).rotation.z = -pi / 2
    }
  }
  const about = topic('me', -2.93, 4.17, -1.79, 3)
  function photoMaterial(src, w, h, draw) {
    const material = texture(w, h, (c) => {
      c.fillStyle = '#fff9e9'
      c.fillRect(0, 0, w, h)
    })
    const sheet = material.map.image
    if (local) {
      material.map = null
      // Local files cannot be uploaded to WebGL. Keep the mesh for positioning only.
      material.visible = false
      material.localSheet = sheet
    }
    const image = new Image()
    image.onload = async () => {
      await document.fonts.load('700 70px Caveat')
      draw(sheet.getContext('2d'), image)
      if (local) material.paintPrint()
      else material.map.needsUpdate = true
      animate(performance.now(), true)
    }
    image.src = src
    return material
  }
  function mountPrint(plane, w, h, tape) {
    if (!local) {
      for (const [x, y, width, height, angle, color] of tape) {
        box(plane, x, y, 0.055, width, height, 0.012, color).rotation.z = angle
      }
      return
    }
    // Project one surface, including the tape extending beyond the paper edges.
    const source = plane.material.localSheet
    const sheet = document.createElement('canvas')
    const pad = 0.16,
      scale = source.width / w
    sheet.width = Math.round((w + 2 * pad) * scale)
    sheet.height = Math.round((h + 2 * pad) * scale)
    sheet.className = 'wallpaper'
    canvas.after(sheet)
    localPrints.push({ plane, sheet, w: w + 2 * pad, h: h + 2 * pad })
    plane.material.paintPrint = () => {
      const c = sheet.getContext('2d')
      c.setTransform(scale, 0, 0, scale, sheet.width / 2, sheet.height / 2)
      c.drawImage(source, -w / 2, -h / 2, w, h)
      for (const [x, y, width, height, angle] of tape) {
        c.save()
        c.translate(x, -y)
        c.rotate(-angle)
        c.fillStyle = '#eab692'
        c.fillRect(-width / 2, -height / 2, width, height)
        c.restore()
      }
    }
  }
  const portrait = photoMaterial('images/young-scientist.webp', 480, 720, (c, img) => {
    c.drawImage(img, 22, 22, 436, 582)
    text(c, "Hi, I'm Alec.", 59, 686, 74, '#30253c', 'Caveat')
  })
  const instant = group(about, 0.48, 0.25, 0.1)
  instant.rotation.z = -0.12
  const photoPlane = print(instant, 0, 0, 0, 0.68, 1.02, portrait)
  mountPrint(photoPlane, 0.68, 1.02, [[0, 0.49, 0.32, 0.095, 0.21, ivory]])

  // The workbench
  box(scene, -0.08, 1.677, 0.51, 3.83, 0.047, 1.93, 0x272745, 0.023)
  const keyboard = group(scene, -0.36, 1.735, 0.87)
  keyboard.rotation.y = -0.06
  box(keyboard, 0, 0, 0, 2.12, 0.103, 0.73, dark, 0.05)
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 15; col++) {
      if (row === 4 && col > 3 && col < 10) continue
      const space = row === 4 && col === 3
      box(
        keyboard,
        (col - 7 + (space ? 3 : 0)) * 0.136,
        0.078,
        (row - 2) * 0.132,
        space ? 0.93 : 0.122,
        0.079,
        0.115,
        col === 0 || col === 14 ? 0xe56a55 : row === 0 || col > 11 ? 0x6485aa : 0xd6d6ee,
        0.012,
      )
    }
  const mouse = ball(scene, 1.14, 1.766, 0.98, 0.185, 0x97acd1)
  mouse.scale.set(0.87, 0.62, 1.48)
  line(
    scene,
    [
      [1.13, 1.79, 0.77],
      [1.23, 1.73, 0.15],
      [1.44, 1.73, -0.24],
      [0.38, 1.72, -0.81],
    ],
    0.016,
    dark,
  )
  for (let i = 0; i < 3; i++) {
    const wire = group(scene, 0, 0, i * 0.049)
    line(
      wire,
      [
        [-0.19, 2.3, -0.67],
        [-0.29, 1.69, -0.91],
        [-1.71, 1.68, -0.74],
        [-2.47, 1.68, -0.38],
      ],
      0.021,
      dark,
    )
  }
  const lamp = group(scene, -3.9, 1.66, -0.72)
  cyl(lamp, 0, 0.05, 0, 0.43, 0.106, 0xd66326)
  line(
    lamp,
    [
      [0, 0.08, 0],
      [-0.54, 1.14, 0],
    ],
    0.05,
    dark,
  )
  line(
    lamp,
    [
      [-0.54, 1.14, 0],
      [0.06, 2.15, 0],
    ],
    0.05,
    dark,
  )
  ball(lamp, -0.54, 1.14, 0, 0.119, 0xf68735)
  const shadeHead = group(lamp, 0.16, 1.97, 0)
  shadeHead.rotation.z = 0.62
  cyl(shadeHead, 0, 0, 0, 0.176, 0.51, 0xff7c26, 0.467)
  cyl(shadeHead, 0, -0.255, 0, 0.455, 0.02, lit(0xffec9b))
  ball(shadeHead, 0, -0.266, 0, 0.13, lit(0xfff6c7))
  glow(shadeHead, 0, -0.32, 0.06, 1.95)
  const deskLight = put(scene, new T.PointLight(0xff953a, 5.2, 4.8), -3.0, 3.25, 0.1)
  const headset = group(scene, 3.32, 1.845, -0.1)
  headset.scale.setScalar(0.78)
  headset.rotation.set(-0.78, -0.28, 0.05, 'YXZ')
  ring(headset, 0, 0, 0, 0.493, 0.065, 0x252338, pi)
  ring(headset, 0, 0.043, 0, 0.494, 0.021, 0xb5805d, pi)
  for (const side of [-1, 1]) {
    const ear = group(headset, side * 0.408, -0.025, 0)
    ear.rotation.y = -side * 0.84
    cyl(ear, 0, 0, 0, 0.234, 0.205, metal).rotation.x = pi / 2
    ring(ear, 0, 0, -0.082, 0.231, 0.014, 0xf49c64)
    cyl(ear, 0, 0, 0.105, 0.205, 0.02, dark).rotation.x = pi / 2
    ring(ear, 0, 0, 0.128, 0.17, 0.075, 0x30283f)
    line(
      headset,
      [
        [side * 0.488, 0.09, 0],
        [side * 0.54, 0.02, -0.05],
        [side * 0.51, -0.04, -0.08],
      ],
      0.036,
      0xad8c79,
    )
  }
  const tea = group(scene, 1.59, 1.71, 1.19)
  cyl(tea, 0, 0.18, 0, 0.18, 0.36, 0x53b9a7, 0.153)
  ring(tea, 0.178, 0.19, 0, 0.099, 0.032, 0x53b9a7)
  ring(tea, 0, 0.36, 0, 0.178, 0.014, ivory).rotation.x = pi / 2
  cyl(tea, 0, 0.363, 0, 0.167, 0.006, lit(0xd59662))
  line(
    tea,
    [
      [-0.06, 0.37, 0],
      [-0.08, 0.38, 0.17],
      [-0.09, 0.24, 0.17],
    ],
    0.006,
    ivory,
  )
  box(tea, -0.09, 0.22, 0.17, 0.068, 0.076, 0.009, 0xffbc51)
  const steam = new T.MeshBasicMaterial({
    color: 0xfff3da,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  })
  for (const x of [-0.06, 0.04])
    line(
      tea,
      [
        [x, 0.4, 0],
        [x + 0.035, 0.49, 0],
        [x - 0.02, 0.6, 0],
        [x, 0.68, 0],
      ],
      0.009,
      steam,
    )
  // A power strip, two hanging leads and a row of amber status lights.
  box(scene, 1.49, 1.246, -0.93, 2.12, 0.27, 0.28, dark, 0.042)
  for (let i = 0; i < 4; i++) {
    const x = 0.79 + i * 0.43
    box(scene, x, 1.225, -0.754, 0.25, 0.17, 0.16, metal, 0.025)
    ball(scene, x + 0.074, 1.26, -0.665, 0.017, lit(0xffb540))
    if (i % 2 === 0)
      line(
        scene,
        [
          [x, 1.23, -0.68],
          [x + 0.05, 0.33, -0.4],
          [x + 0.43, 0.24, -0.51],
          [x + 1.04, 1.49, -1.33],
        ],
        0.031,
        dark,
      )
  }
  function plant(parent, x, y, z, s) {
    const p = group(parent, x, y, z)
    p.scale.setScalar(s)
    cyl(p, 0, 0.25, 0, 0.32, 0.5, 0xd87950, 0.225)
    cyl(p, 0, 0.48, 0, 0.355, 0.1, 0xffa366)
    cyl(p, 0, 0.535, 0, 0.31, 0.01, 0x482130)
    for (let j = 0; j < 17; j++) {
      const a = rand() * pi * 2,
        b = 0.25 + rand() * 0.96
      const leaf = group(p, 0, 0.52, 0)
      leaf.rotation.set(0, a, b, 'YXZ')
      const blade = ball(leaf, 0, 0.36, 0, 0.404, [0x247363, 0x35835d, 0x628343][j % 3])
      blade.scale.set(0.26, rand() * 0.6 + 0.66, 0.085)
    }
  }
  plant(books, 0.97, -0.45, 0, 0.68)
  const darkInk = '#28223d'
  // Personal objects. Coordinates are relative to each object's pivot.
  function oval(p, x, y, z, w, h, d, c) {
    const m = ball(p, x, y, z, 1, c)
    m.scale.set(w, h, d)
    return m
  }
  const fur = new T.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xafa5aa }),
    cream = new T.MeshStandardMaterial({ color: 0xf9ead5, emissive: 0x968b87 }),
    earHeight = 0.255,
    earWidth = 0.174
  const mio = group(scene, -0.86, 0.03, 1.15)
  mio.rotation.y = 0.13
  shade(mio, 0, 0, 0, 3.2, 1.94)
  const chest = group(mio, 0, 0, 0)
  oval(chest, 0.18, 0.43, -0.11, 0.92, 0.49, 0.62, cream)
  for (let i = 0; i < 8; i++) {
    const a = i * 0.38
    oval(chest, 0.23 + 0.62 * Math.cos(a), 0.54, -0.09 - 0.4 * Math.sin(a), 0.34, 0.35, 0.31, fur)
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.26
    oval(
      mio,
      0.24 + 0.79 * Math.cos(a),
      0.29,
      0.52 * Math.sin(a),
      0.28,
      0.26 - i * 0.008,
      0.25,
      fur,
    )
  }
  for (let x of [-0.86, -0.46]) oval(mio, x, 0.145, 0.5, 0.234, 0.141, 0.26, cream)
  const head = group(mio, -0.58, 0.59, 0.23)
  head.rotation.set(-0.08, -0.07, -0.14)
  oval(head, 0, 0, 0, 0.55, 0.43, 0.47, fur)
  for (let i = 0; i < 14; i++) {
    const a = (i * pi) / 7
    oval(head, 0.454 * Math.cos(a), 0.322 * Math.sin(a), -0.09, 0.197, 0.19, 0.29, fur)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.34
    oval(
      chest,
      0.78 + 0.32 * Math.cos(a),
      0.53 + 0.32 * Math.sin(a),
      0.24 + i * 0.036,
      0.216,
      0.199,
      0.184,
      fur,
    )
  }
  const ears = []
  for (let i of [-1, 1]) {
    oval(head, i * 0.38, -0.065, 0, 0.23, 0.238, 0.31, fur)
    const ear = group(head, i * 0.315, 0.322, 0)
    ears.push(ear)
    ear.rotation.z = -i * 0.38
    cyl(ear, 0, earHeight / 2, 0, 0.03, earHeight, fur, earWidth)
    cyl(ear, 0, 0.11, 0.057, 0.014, 0.16, 0xe6c7b6, 0.096)
    ball(ear, 0, earHeight, 0, 0.03, fur)
    line(
      head,
      [
        [i * 0.127, 0.044, 0.448],
        [i * 0.224, 0.008, 0.439],
        [i * 0.319, 0.055, 0.384],
      ],
      0.019,
      dark,
    )
  }
  oval(head, 0, -0.123, 0.398, 0.247, 0.181, 0.279, cream)
  oval(head, 0, -0.075, 0.661, 0.126, 0.084, 0.066, dark)
  line(
    head,
    [
      [-0.108, -0.179, 0.634],
      [0, -0.211, 0.63],
      [0.108, -0.179, 0.634],
    ],
    0.009,
    dark,
  )

  const arm = group(scene, -2.52, 1.66, 0.3)
  arm.scale.setScalar(1.2)
  const hand = group(arm, 0, 0.45, 0)
  // Bolted shoulder, elbow and wrist. The front caps face the room.
  const shoulder = new V(-0.24, 0.307, -0.13),
    elbow = new V(-0.894, 0.81, 0.005),
    wrist = new V(0, 0.94, 0)
  shade(arm, -0.24, 0.005, -0.13, 1.1, 0.84)
  cyl(arm, -0.24, 0.065, -0.13, 0.302, 0.122, metal, 0.352)
  cyl(arm, -0.24, 0.171, -0.13, 0.18, 0.137, ivory, 0.254)
  function armLink(a, b, r) {
    const axis = b.clone().sub(a)
    const link = cyl(
      arm,
      ...a.clone().lerp(b, 0.5).toArray(),
      r * 0.73,
      axis.length() - 0.12,
      ivory,
      r,
    )
    link.quaternion.setFromUnitVectors(new V(0, 1, 0), axis.normalize())
  }
  armLink(shoulder, elbow, 0.162)
  armLink(elbow, wrist, 0.155)
  for (const pivot of [shoulder, elbow, wrist]) {
    const r = pivot === wrist ? 0.125 : 0.196
    const joint = group(arm, ...pivot.toArray())
    for (const [z, radius, length, color] of [
      [0, r, 0.32, ivory],
      [0.17, r * 0.82, 0.044, metal],
      [0.2, r * 0.55, 0.032, 0xe7a157],
      [0.222, r * 0.25, 0.024, dark],
    ]) {
      cyl(joint, 0, 0, z, radius, length, color).rotation.x = pi / 2
    }
  }
  for (let i = 0; i < 2; i++) {
    line(
      arm,
      [
        [-0.28, 0.15, 0.076],
        [-0.77, 0.415, 0.102],
        [-1.06, 0.635, 0.14],
        [-1.012, 0.973 + i * 0.05, 0.174],
        [-0.63, 1.022 + i * 0.05, 0.105],
        [-0.14, 0.998, 0.137],
      ],
      0.014,
      i ? 0x257774 : 0xc4723e,
    )
  }
  box(hand, 0, 0.694, -0.042, 0.46, 0.37, 0.255, ivory, 0.079)
  const cup = group(hand, 0.039, 0.79, 0.19)
  cyl(cup, 0, 0.17, 0, 0.237, 0.593, 0xfff1d3, 0.158)
  cyl(cup, 0, 0.47, 0, 0.22, 0.006, 0xb48b70)
  ring(cup, 0, 0.47, 0, 0.233, 0.018, ivory).rotation.x = pi / 2
  const fingers = []
  for (let j = 0; j < 4; j++) {
    const y = 0.687 + j * 0.112
    const f = group(hand, -0.19, y, 0.012)
    fingers.push(f)
    const reach = 0.9 + Math.sin(j) * 0.09
    const points = [
      [0, 0, 0],
      [-0.065, 0, 0.147],
      [-0.005, 0, 0.304],
      [0.173 * reach, 0, 0.392],
      [0.32 * reach, 0, 0.392],
    ]
    for (let k = 0; k < 4; k++) {
      const a = new V(...points[k]),
        b = new V(...points[k + 1]),
        delta = b.clone().sub(a)
      const m = box(
        f,
        ...a.lerp(b, 0.5).toArray(),
        0.093,
        0.089,
        delta.length() * 0.9,
        ivory,
        0.019,
      )
      m.quaternion.setFromUnitVectors(new V(0, 0, 1), delta.normalize())
      ball(f, ...points[k], 0.046, metal)
    }
    line(
      f,
      points.map(([x, y, z]) => [x - 0.04, y, z + 0.046]),
      0.009,
      [0xd97740, 0x43897a][j % 2],
    )
    line(
      hand,
      [
        [-0.22, y, 0.04],
        [-0.297, 0.65 + j * 0.06, 0.03],
        [-0.178, 0.416, 0.137],
        [-0.56, 0.37, 0.146],
      ],
      0.009,
      j % 2 ? 0x32906c : 0xaa542b,
    )
  }
  for (let j = 0; j < 3; j++)
    box(
      hand,
      0.222 + j * 0.037,
      0.63 + 0.069 * j,
      0.13 + j * 0.087,
      0.134,
      0.119,
      0.17,
      ivory,
      0.035,
    ).rotation.x = -0.57
  const copper = group(scene, -1.615, 1.714, 0.731)
  const foil = new T.MeshStandardMaterial({ color: 0xff8641, metalness: 0.38, roughness: 0.21 })
  cyl(copper, 0, 0.08, 0, 0.163, 0.158, foil)
  cyl(copper, 0, 0.16, 0, 0.111, 0.006, 0x603524)
  ring(copper, 0, 0.164, 0, 0.12, 0.013, ivory).rotation.x = pi / 2
  box(copper, -0.088, 0.089, 0.222, 0.14, 0.014, 0.29, foil).rotation.set(0.55, -0.49, 0)
  line(
    cabinet,
    [
      [-0.45, 0.35, -0.42],
      [-0.44, 0.735, -0.48],
      [0, 0.785, -0.48],
      [0.44, 0.735, -0.48],
      [0.45, 0.35, -0.42],
    ],
    0.059,
    0x8663ce,
  )

  // Pinboard illustrations
  const memo = group(scene, 5.297, 4.086, -1.74)
  box(memo, 0, 0, 0, 1.42, 2.42, 0.095, 0xad6849, 0.04)
  function card(x, y, w, h, tilt, draw) {
    const item = group(memo, x, y, 0.079)
    item.rotation.z = tilt
    print(
      item,
      0,
      0,
      0,
      w,
      h,
      texture(320, 320, (c) => {
        c.fillStyle = '#fff2cf'
        c.fillRect(0, 0, 320, 320)
        draw(c)
      }),
    )
    ball(item, 0, h * 0.43, 0.029, 0.038, 0xbd362b)
    return item
  }
  const track = card(-0.33, 0.72, 0.63, 0.71, 0.068, (c) => {
    path(
      c,
      [
        [0, 250],
        [193, 155],
        [320, 236],
        [320, 320],
        [0, 320],
      ],
      '#ba703a',
      1,
      true,
    )
    for (let j = 0; j < 4; j++)
      path(
        c,
        [
          [25 + j * 36, 224 - j * 17],
          [52 + j * 36, 242 - j * 17],
        ],
        '#603834',
        12,
      )
    for (let x of [143, 248]) {
      dot(c, x, 136, 36, darkInk)
      dot(c, x, 136, 28, '#fff2cf')
    }
    path(
      c,
      [
        [143, 136],
        [170, 82],
        [193, 135],
        [143, 136],
        [222, 80],
        [248, 136],
        [213, 57],
        [242, 57],
      ],
      '#368274',
      10,
    )
  })
  const trip = card(0.336, 0.72, 0.606, 0.735, -0.07, (c) => {
    c.fillStyle = '#93cddd'
    c.fillRect(0, 0, 320, 320)
    path(
      c,
      [
        [0, 129],
        [100, 75],
        [181, 69],
        [222, 0],
        [320, 0],
        [320, 231],
        [219, 270],
        [245, 290],
        [179, 266],
        [161, 187],
        [135, 174],
        [162, 241],
        [92, 179],
        [37, 261],
        [0, 259],
      ],
      '#e3dfae',
      1,
      true,
    )
    path(
      c,
      [
        [97, 87],
        [148, 139],
        [199, 158],
        [213, 228],
        [234, 272],
      ],
      '#c54d36',
      9,
    )
    for (let [x, y] of [
      [97, 87],
      [234, 272],
    ])
      dot(c, x, y, 16, darkInk)
  })
  const fire = card(-0.33, -0.084, 0.62, 0.69, -0.086, (c) => {
    c.fillStyle = '#ac352b'
    c.fillRect(32, 93, 256, 176)
    path(
      c,
      [
        [16, 92],
        [160, 39],
        [304, 92],
      ],
      darkInk,
      1,
      true,
    )
    text(c, 'FIRE', 100, 143, 46, 'white')
    for (let i of [52, 171]) {
      c.fillStyle = '#f4ca9a'
      c.fillRect(i, 162, 94, 107)
      for (let j = 0; j < 4; j++)
        path(
          c,
          [
            [i, 173 + j * 26],
            [i + 94, 173 + j * 26],
          ],
          '#a56751',
          5,
        )
    }
  })
  const paper = card(0.337, -0.104, 0.603, 0.794, 0.062, (c) => {
    text(c, 'Tactile Contact-Manifold', 17, 64, 24, darkInk)
    text(c, 'Safety Filtering for Learned', 17, 93, 22, darkInk)
    text(c, 'Manipulation Policies', 17, 122, 23, darkInk)
    for (let i of [18, 163])
      for (let j = 0; j < 13; j++)
        path(
          c,
          [
            [i, 148 + j * 11],
            [i + 110 + rand() * 22, 148 + j * 11],
          ],
          '#524a63',
          4,
        )
  })
  const calendar = card(0.025, -0.846, 0.82, 0.566, -0.047, (c) => {
    c.fillStyle = '#bc3825'
    c.fillRect(0, 0, 320, 100)
    text(c, 'JANUARY', 36, 78, 52, 'white')
    text(c, '11', 60, 285, 201, darkInk)
  })

  for (const i of [0, 1]) {
    const height = 0.74 + i * 0.15
    box(
      books,
      0.02 + i * 0.23,
      height / 2 - 0.45,
      0,
      0.218,
      height,
      0.54,
      i ? 0xf09854 : 0x38828a,
      0.017,
    )
  }
  const rv = group(scene, -5.42, 2.317, -1.405)
  box(rv, 0, 0, 0, 0.629, 0.286, 0.258, ivory, 0.026)
  box(rv, 0.348, -0.055, 0, 0.207, 0.166, 0.241, ivory, 0.02)
  for (const x of [-0.184, 0.046, 0.25]) box(rv, x, 0.04, 0.13, 0.141, 0.099, 0.017, metal)
  for (const x of [-0.195, 0.291]) ball(rv, x, -0.128, 0.08, 0.075, dark)
  box(rv, 0, -0.046, 0.139, 0.628, 0.028, 0.01, 0xcc5f31)
  const pastry = group(scene, 3.2, 1.7, 1.02)
  pastry.scale.setScalar(0.8)
  cyl(pastry, 0, 0, 0, 0.427, 0.052, ivory, 0.37)
  oval(pastry, 0, 0.099, 0, 0.366, 0.112, 0.153, 0xffbb68)
  oval(pastry, 0, 0.168, 0, 0.357, 0.069, 0.154, 0x51231c)
  for (let i = 0; i < 3; i++)
    line(
      pastry,
      [
        [-0.194 + i * 0.142, 0.215, -0.081],
        [-0.158 + i * 0.142, 0.237, 0],
        [-0.114 + i * 0.142, 0.219, 0.08],
      ],
      0.009,
      ivory,
    )

  const songs = [
    'Love Yourz, J. Cole',
    'oh yeah?, Steve Lacy',
    "(Sittin' On) The Dock of the Bay, Otis Redding",
  ]
  const stories = [
    { id: 'mio', object: mio, text: 'This is Mio, my dog.' },
    {
      id: 'robot-hand',
      object: arm,
      link: 'hardware',
      text: 'My first robot arm. It can lift a paper cup without denting it.',
    },
    {
      id: 'copper-tape',
      object: copper,
      text: 'Slug tape from a garden shop. We used it in our first touch sensor.',
    },
    {
      id: 'monitor',
      object: monitor,
      link: 'research',
      text: 'Our robot simulation. Click to watch.',
    },
    { id: 'bike-track', object: track, text: 'The bike track my friends and I built.' },
    { id: 'map', object: trip, text: 'Amsterdam to Athens by train.' },
    {
      id: 'fire-station',
      object: fire,
      text: 'My local fire station. I hope to build robots for them one day.',
    },
    { id: 'paper', object: paper, link: 'paper', text: 'The first paper I worked on.' },
    {
      id: 'calendar',
      object: calendar,
      text: '11 January: I start at a robotics lab in Darmstadt, Germany.',
    },
    { id: 'basketball', object: sports, link: 'basketball', text: "I've been playing since 2019." },
    {
      id: 'gamecube',
      object: cabinet,
      text: "I've had my GameCube for 5 years now. I've had to disassemble and reassemble it way too many times. It's still my favourite console though.",
    },
    { id: 'headphones', object: headset, text: 'My favourite songs right now:' },
    {
      id: 'poster',
      object: poster,
      link: 'dublin',
      text: 'My co-founders and I started this so young people in Dublin could meet other builders.',
    },
    {
      id: 'phone',
      object: phone,
      link: 'golf',
      text: 'Our golf app. It gives you distances and analyses your swing.',
    },
    { id: 'toy-rv', object: rv, text: 'I rode across the US in an RV with my dog.' },
    { id: 'eclair', object: pastry, text: 'I used to work at a Dublin \u00e9clair shop.' },
    { id: 'tea', object: tea, text: 'I love my morning Irish tea.' },
  ]

  const lights = group(scene, 0, 0, 0)
  const cord = [],
    bulbs = []
  for (let i = 0; i <= 32; i++) {
    const x = -1.18 + i * 0.24,
      y = 6.46 - 0.28 * Math.sin((i * pi) / 16) ** 2 - (0.12 * i) / 32
    cord.push([x, y, -1.46])
    if (i % 2 === 0) {
      cyl(lights, x, y - 0.047, -1.46, 0.036, 0.105, dark)
      const object = ball(lights, x, y - 0.14, -1.46, 0.069, lit(0xffe694))
      const aura = glow(lights, x, y - 0.14, -1.4, 0.78)
      aura.material = glowMat.clone()
      bulbs.push({ object, aura, off: false })
    }
  }
  line(lights, cord, 0.019, dark)
  scene.add(new T.HemisphereLight(0xffdffa, 0x9265d4, 1.12))
  const sun = put(scene, new T.DirectionalLight(0xff9857, 2.18), -4.6, 5.1, -1.4)
  sun.target.position.set(1, 1, 2)
  scene.add(sun.target)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 0.1, far: 20 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00042
  sun.shadow.normalBias = 0.019
  put(scene, new T.PointLight(0x7855ff, 14, 8), 3.26, 3.12, -0.98)
  const monitorLight = put(scene, new T.PointLight(0x2faeff, 3.3, 3.8), -0.19, 2.72, 0.19)
  put(scene, new T.PointLight(0xff6835, 9, 6), -3.84, 3.82, -1.36)
  put(scene, new T.PointLight(0xff995c, 4, 4), 1.87, 5.57, -1.14)

  // Keep the selected object centered in the space left by the reading panel.
  const pins = [...document.querySelectorAll('.pin')]
  // The Tact AI label belongs to the hand. Its page frames the hand and the screen together.
  targets.research.center.set(-1.12, 2.86, -0.2)
  targets.research.size = 4.35
  const handLabel = new V(-2.52 - 0.1, 1.6, 1.4)

  const initialPan = () => (innerWidth / innerHeight < 0.65 ? -1.75 : innerWidth / innerHeight < 1 ? -1.6 : 0)
  let selected = '',
    pan = initialPan(),
    frame = 0,
    look = new V(),
    shift = new T.Vector2()
  const narrow = () => innerWidth < 800
  const maxPan = () => (camera.aspect >= 1.3 ? 0 : Math.max(0, 6.12 - 3.55 * camera.aspect))
  // Screen-space buttons move with the room. Store tight world bounds once.
  const layer = document.createElement('div')
  layer.className = 'objects'
  canvas.after(layer)
  const note = document.createElement('div')
  note.className = 'story-note'
  note.setAttribute('aria-hidden', 'true')
  layer.after(note)
  let active = null,
    since = 0,
    moving = false
  function bounds(root) {
    const low = new V(Infinity, Infinity, Infinity),
      high = low.clone().negate()
    root.updateWorldMatrix(true, true)
    root.traverse((m) => {
      if (!m.isMesh) return
      const g = m.geometry
      if (!g.boundingBox) g.computeBoundingBox()
      const b = g.boundingBox.clone().applyMatrix4(m.matrixWorld)
      low.min(b.min)
      high.max(b.max)
    })
    return { low, high }
  }
  const controls = [...stories, ...bulbs]
  function positionButtons() {
    for (const s of controls) {
      const { low, high } = s.bounds
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity
      for (const x of [low.x, high.x])
        for (const y of [low.y, high.y])
          for (const z of [low.z, high.z]) {
            const v = new V(x, y, z).project(camera)
            const u = ((v.x + 1) * innerWidth) / 2,
              w = ((1 - v.y) * innerHeight) / 2
            left = Math.min(left, u)
            right = Math.max(right, u)
            top = Math.min(top, w)
            bottom = Math.max(bottom, w)
          }
      const min = s.aura ? Math.min(32, innerHeight * 0.05) : 34
      const width = Math.max(min, right - left),
        height = Math.max(min, bottom - top)
      s.x = (left + right) / 2
      s.y = (top + bottom) / 2
      Object.assign(s.button.style, {
        left: s.x - width / 2 + 'px',
        top: s.y - height / 2 + 'px',
        width: width + 'px',
        height: height + 'px',
        zIndex: String(Math.round(100000 / (width * height))),
      })
    }
  }
  function place(s) {
    const b = s.button.getBoundingClientRect()
    note.textContent = s.text
    if (s.object === mio) {
      const photo = new Image()
      photo.src = 'images/mio/note.webp'
      photo.alt = 'Mio'
      note.prepend(photo)
    }
    if (s.object === headset) {
      const list = document.createElement('ul')
      for (const song of songs) {
        const item = document.createElement('li')
        item.textContent = song
        list.append(item)
      }
      note.append(list)
    }
    const w = note.offsetWidth,
      h = note.offsetHeight
    const clip = (x, n) => Math.max(13, Math.min(n - 13, x))
    const x = clip(s.x - w / 2, innerWidth - w),
      y = clip(s.y - h / 2, innerHeight - h)
    const options = [
      [b.right + 16, y],
      [b.left - w - 16, y],
      [x, b.top - h - 16],
      [x, b.bottom + 16],
    ]
    if (s.object === poster || s.object.parent === memo) {
      // Stay attached to the individual card, even when the wall is crowded.
      const above = [x, b.top - h - 10],
        below = [x, b.bottom + 14]
      const left = [b.left - w - 10, y],
        right = [b.right + 10, y]
      const choices =
        s.object === poster
          ? [left, right, below, above]
          : s.object.position.y > 0
            ? [above, left, right, below]
            : s.object.position.x < 0
              ? [left, below, above, right]
              : [below, right, left, above]
      const [u, v] = choices.find(
        ([u, v]) => u >= 10 && u + w <= innerWidth - 10 && v >= 16 && v + h <= innerHeight - 10,
      ) || [x, clip(b.bottom + 14, innerHeight - h)]
      note.style.left = u + 'px'
      note.style.top = v + 'px'
      note.classList.add('shown')
      return
    }
    if (s.object === mio) {
      const side = options.slice(0, 2).find(([u]) => u >= 10 && u + w <= innerWidth - 10)
      if (side || b.top > h + 24) {
        note.style.left = (side ? side[0] : x) + 'px'
        note.style.top = (side ? Math.min(y, innerHeight - h - 58) : b.top - h - 12) + 'px'
        note.classList.add('shown')
        return
      }
    }
    // Prefer clear wall or floor to covering another story or a navigation control.
    const obstacles = [
      ...pins,
      document.querySelector('header'),
      document.querySelector('.guide'),
      ...stories.filter((i) => i !== s).map((i) => i.button),
    ].map((el) => el.getBoundingClientRect())
    for (let v = 16; v + h < innerHeight - 10; v += 20) {
      for (let u = 14; u + w < innerWidth - 10; u += 20) options.push([u, v])
    }
    let best = Infinity
    for (const [u, v] of options) {
      if (u < 10 || v < 10 || u + w > innerWidth - 10 || v + h > innerHeight - 10) continue
      if (u + w + 10 > b.left && u - 10 < b.right && v + h + 10 > b.top && v - 14 < b.bottom)
        continue
      const overlap = obstacles.reduce(
        (n, r) =>
          n +
          Math.max(0, Math.min(u + w + 6, r.right) - Math.max(u - 6, r.left)) *
            Math.max(0, Math.min(v + h + 6, r.bottom) - Math.max(v - 12, r.top)),
        0,
      )
      const score = overlap + Math.hypot(u + w / 2 - s.x, v + h / 2 - s.y)
      if (score < best) {
        best = score
        note.style.left = u + 'px'
        note.style.top = v + 'px'
      }
    }
    note.classList.toggle('shown', best !== Infinity)
  }
  function highlight(s, on) {
    s.object.traverse((m) => {
      if (!m.isMesh) return
      if (on) {
        m.userData.original = m.material
        m.material = m.material.clone()
        if (m.material.emissive) m.material.emissive.add(new T.Color(0x543d28))
        else m.material.color.multiplyScalar(1.18)
      } else if (m.userData.original) {
        m.material.dispose()
        m.material = m.userData.original
        delete m.userData.original
      }
    })
    if (local && s.object === monitor) wallpaper.style.filter = on ? 'brightness(1.2)' : ''
  }
  function show(s) {
    if (s && (selected || moving || drag?.moved)) return
    if (s === active) return
    if (active) highlight(active, false)
    active = s
    since = performance.now()
    if (s) {
      highlight(s, true)
      place(s)
    } else note.classList.remove('shown')
    animate(since, true)
  }
  const roomLights = scene.children.filter(
    (m) => m.isLight && m !== deskLight && m !== monitorLight,
  )
  const levels = roomLights.map((m) => m.intensity)
  let night = false,
    dusk = 0
  function dim(b, off) {
    b.object.material.color.setHex(off ? 0x493955 : 0xffe694)
    b.aura.material.opacity = off ? 0 : 1
    if (reduced.matches) animate(performance.now(), true)
  }
  bulbs.forEach((b, index) => {
    const button = document.createElement('button')
    b.button = button
    b.bounds = bounds(b.object)
    button.dataset.bulb = index
    button.setAttribute('aria-label', 'Light ' + (index + 1))
    button.setAttribute('aria-pressed', 'true')
    layer.append(button)
    button.onpointerenter = (e) => {
      if (e.pointerType !== 'mouse') return
      clearTimeout(b.timer)
      dim(b, true)
    }
    button.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') b.timer = setTimeout(() => dim(b, b.off), 1000)
    }
    button.onfocus = () => {
      if (button.matches(':focus-visible') && (b.x < 16 || b.x > innerWidth - 16)) {
        pan = Math.min(maxPan(), Math.max(-maxPan(), b.object.position.x))
        view('', true)
      }
    }
    button.onclick = (e) => {
      if (e.detail && dragged) return
      const reset = night
      if (night) bulbs.forEach((light) => (light.off = false))
      else b.off = !b.off
      night = bulbs.every((light) => light.off)
      for (const light of bulbs) {
        light.button.setAttribute('aria-pressed', String(!light.off))
        if (light === b || reset) dim(light, light.off)
      }
      if (reduced.matches) animate(performance.now(), true)
    }
  })
  let drag
  for (const s of stories) {
    const button = document.createElement('button'),
      description = document.createElement('span')
    s.button = button
    s.bounds = bounds(s.object === monitor ? screen : s.object)
    description.id = 'note-' + s.id
    description.hidden = true
    description.textContent = s.text + (s.object === headset ? ' ' + songs.join(', ') : '')
    button.type = 'button'
    button.dataset.story = s.id
    button.setAttribute('aria-label', s.id.replaceAll('-', ' '))
    button.setAttribute('aria-describedby', description.id)
    layer.append(button, description)
    button.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') show(s)
    }
    button.onpointerleave = (e) => {
      if (e.pointerType === 'mouse' && active === s) show(null)
    }
    button.onfocus = () => {
      if (selected || moving) return
      // Recenter only for keyboard focus. Moving a tapped button between
      // pointerup and click makes mobile browsers send the click to main.
      if (button.matches(':focus-visible') && (s.x < 20 || s.x > innerWidth - 20)) {
        pan = Math.max(-maxPan(), Math.min(maxPan(), (s.bounds.low.x + s.bounds.high.x) / 2))
        view('', true)
      }
      show(s)
    }
    button.onblur = () => {
      if (active === s) show(null)
    }
    button.onclick = (e) => {
      if (e.detail && dragged) return
      if (s.object === monitor) begin()
      if (s.link) {
        show(null)
        openTopic(s.link)
      } else show(s)
    }
  }
  for (const pin of pins) {
    const isHand = pin.hash === '#research'
    const s = stories.find((t) => (isHand ? t.object === arm : t.link === pin.hash.slice(1)))
    if (!s) continue
    if (isHand) pin.addEventListener('click', begin)
    pin.setAttribute('aria-describedby', 'note-' + s.id)
    pin.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') show(s)
    }
    pin.onfocus = () => show(s)
    pin.onpointerleave = pin.onblur = () => {
      if (active === s) show(null)
    }
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') show(null)
  })
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-story]')) show(null)
  })
  let last = 0,
    sourceFrame = -1
  function animate(t, force = false) {
    if (!force && (location.hash === '#pages' || document.hidden || moving || t - last < 32)) return
    if (dusk !== Number(night)) {
      const step = reduced.matches ? 1 : Math.max(0, t - last) / 1050
      dusk = night ? Math.min(1, dusk + step) : Math.max(0, dusk - step)
      roomLights.forEach((light, i) => (light.intensity = levels[i] * (1 - 0.91 * dusk)))
      sunset.color.setRGB(1 - 0.96 * dusk, 1 - 0.93 * dusk, 1 - 0.7 * dusk)
    }
    last = t
    const elapsed = t - since
    const wave = reduced.matches ? 0 : Math.sin(t * 0.00167)
    chest.scale.y = 1 + 0.036 * wave
    ears[0].rotation.z =
      0.38 +
      (!reduced.matches && active?.object === mio && elapsed < 450
        ? 0.28 * Math.sin(elapsed * 0.014)
        : 0)
    fingers.forEach((f) => (f.rotation.y = active?.object === arm ? -0.052 : 0))
    if (!started) {
      const cursor = reduced.matches || t % 1100 < 620
      if (sourceFrame !== cursor) {
        terminal(cursor)
        sourceFrame = cursor
      }
    } else {
      const play = !reduced.matches && !movie.paused && movie.readyState >= 2
      const stamp = play ? movie.currentTime : 0
      if (sourceFrame !== stamp && (play || still.naturalWidth)) {
        ctx.drawImage(play ? movie : still, 0, 0, 960, 540)
        if (display.map) display.map.needsUpdate = true
        sourceFrame = stamp
      }
    }
    if (force || !selected || selected === 'research') renderer.render(scene, camera)
  }
  let tick
  function motion() {
    cancelAnimationFrame(tick)
    playback()
    animate(performance.now(), true)
    if (reduced.matches || document.hidden) return
    function loop(t) {
      animate(t)
      tick = requestAnimationFrame(loop)
    }
    tick = requestAnimationFrame(loop)
  }
  still.onload = () => animate(performance.now(), true)
  document.addEventListener('visibilitychange', motion)
  reduced.addEventListener('change', motion)

  function view(id, instant = false) {
    moving = true
    show(null)
    if (!instant || id) layer.hidden = true
    selected = id
    cancelAnimationFrame(frame)
    const item = targets[id],
      center = item ? item.center.clone() : new V(pan, 2.95, 0)
    const pos = new V(
      pan,
      4.15,
      camera.aspect >= 1.3
        ? Math.max(10.53, 17.55 / camera.aspect)
        : Math.max(10.55, 6.95 / camera.aspect),
    )
    const oldFov = camera.fov
    let fov = 39
    const offset = new T.Vector2()
    if (item) {
      const w = narrow() ? innerWidth : innerWidth - Math.min(530, innerWidth * 0.4)
      const h = narrow() ? innerHeight * 0.4 : innerHeight
      offset.set((innerWidth - w) / 2, (innerHeight - h) / 2)
      const size = id === 'me' ? 3.8 : item.size
      let distance = Math.max((size * 1.88 * innerHeight) / w, (size * 1.69 * innerHeight) / h)
      if (distance > 7) {
        fov = (360 / pi) * Math.atan((distance / 7) * Math.tan((39 * pi) / 360))
        distance = 7
      }
      pos.copy(center).add(new V(-center.x * 0.085, 0.1, distance))
      if (id === 'basketball') pos.y += distance * 0.28
      if (id === 'golf') pos.y += distance * 0.15
      if (id === 'me') pos.x -= 0.9
    }
    const start = camera.position.clone(),
      from = look.clone(),
      prev = shift.clone(),
      began = performance.now()
    function paint(t) {
      const a = instant || reduced.matches ? 1 : Math.max(0, Math.min(1, (t - began) / 860))
      const k = a * a * (3 - 2 * a)
      camera.position.lerpVectors(start, pos, k)
      look.lerpVectors(from, center, k)
      shift.lerpVectors(prev, offset, k)
      camera.fov = oldFov + (fov - oldFov) * k
      camera.setViewOffset(innerWidth, innerHeight, shift.x, shift.y, innerWidth, innerHeight)
      camera.lookAt(look)
      renderer.render(scene, camera)
      projectWallpaper()
      if (a === 1) {
        moving = false
        if (!id) {
          positionButtons()
          layer.hidden = false
        }
      }
      if (!item)
        for (const pin of pins) {
          const portraitTag = pin.hash === '#me'
          const v = portraitTag
            ? photoPlane.localToWorld(new V(0, 0.55, 0))
            : pin.hash === '#research'
              ? handLabel.clone()
              : targets[pin.hash.slice(1)].center.clone()
          if (!portraitTag) v.y += Number(pin.dataset.dy)
          if (pin.hash === '#dublin') v.x += 0.5
          v.project(camera)
          const x = (v.x + 1) * innerWidth * 0.5
          pin.style.left = x + 'px'
          pin.style.top = (1 - v.y) * innerHeight * 0.5 - (portraitTag ? 32 : 0) + 'px'
          if (a === 1) {
            const margin = pin.hash === '#golf' ? 76 : pin.hash === '#dublin' ? 43 : 63
            pin.hidden = x < margin || x > innerWidth - margin
          }
          pin.style.opacity = String(Math.max(0, (a - 0.78) / 0.22))
        }
      if (a < 1) frame = requestAnimationFrame(paint)
    }
    paint(began)
  }
  let previousWidth = innerWidth
  function resize() {
    if (previousWidth !== innerWidth) pan = initialPan()
    previousWidth = innerWidth
    mio.position.x =
      innerWidth / innerHeight < 0.65
        ? -1.7
        : -Math.min(2.25, (3.6 * innerWidth) / innerHeight - 1.22)
    mio.scale.setScalar(innerWidth / innerHeight > 1.68 ? 0.73 : 0.848)
    mio.position.z = innerWidth / innerHeight > 1.68 ? 0.925 : 1.18
    if (innerWidth / innerHeight < 0.57) mio.position.z = 2.04
    else if (innerWidth / innerHeight < 1.3) mio.position.z = 0.89
    stories[0].bounds = bounds(mio)
    lights.position.y = innerHeight < 820 && innerWidth >= 800 ? -0.24 : 0
    for (const b of bulbs) b.bounds = bounds(b.object)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    pan = Math.max(-maxPan(), Math.min(maxPan(), pan))
    view(selected, true)
  }
  resize()
  motion()
  window.addEventListener('resize', resize)
  document.body.classList.add('ready')
  const ray = new T.Raycaster()
  function hit(e) {
    ray.setFromCamera(
      { x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight },
      camera,
    )
    let node = ray.intersectObjects(
      [...Object.values(targets).map((t) => t.root), windowView],
      true,
    )[0]?.object
    while (node && !node.userData.id) node = node.parent
    return node?.userData.id
  }
  let dragged = false
  const main = canvas.parentElement
  main.addEventListener('pointerdown', (e) => {
    dragged = false
    if (e.target !== canvas && !e.target.matches('[data-story],[data-bulb]')) return
    drag = { x: e.clientX, y: e.clientY, pan, moved: false }
  })
  main.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = drag.x - e.clientX,
        dy = drag.y - e.clientY
      if (Math.hypot(dx, dy) > 8) {
        dragged = drag.moved = true
        show(null)
        main.setPointerCapture(e.pointerId)
        if (maxPan() && Math.abs(dx) > Math.abs(dy)) {
          pan = Math.max(
            -maxPan(),
            Math.min(maxPan(), drag.pan + dx * Math.max(7.6 / innerHeight, 5 / innerWidth)),
          )
          view('', true)
        }
      }
    } else if (e.target === canvas) {
      const id = hit(e)
      canvas.style.cursor = id ? 'pointer' : 'default'
      for (const pin of pins) pin.classList.toggle('over', pin.hash === '#' + id)
    }
  })
  main.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && e.target === canvas) {
      const id = hit(e)
      if (id === 'research') begin()
      if (id) openTopic(id)
    }
    drag = null
  })
  main.onpointercancel = () => (drag = null)

  // A modal dialog retargets clicks on the visible room to its backdrop.
  document.querySelector('dialog').addEventListener('click', (e) => {
    if (
      selected === 'research' &&
      !started &&
      e.target === e.currentTarget &&
      hit(e) === 'research'
    ) {
      e.preventDefault()
      begin()
    }
  })
  window.addEventListener('studio-focus', (e) => {
    if (started && e.detail !== 'research') {
      started = false
      movie.pause()
      playButton.hidden = false
      terminal(true)
      sourceFrame = true
    }
    if (selected !== e.detail) view(e.detail)
  })
})()

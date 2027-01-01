/* La stessa equazione che disegna l'orologio: acqua attorno a un cilindro, x(1 - a²/(x²+y²)) = costante. Misure in mm. */
(() => {
  // la corrente di ogni orologio: sassi [x, y, raggio] e vortici [forza], in mm. C-05 non ha ostacoli, solo un orizzonte. C-01 ha la sua formula esatta
  window.CORRENTI = { 'c-02': { sassi: [[-11.5, 0, 12.5], [11.5, 0, 12.5]] }, 'c-03': { sassi: [[0, 0, 21]], vortice: 30 }, 'c-04': { sassi: [[0, -8, 23]] }, 'c-05': { orizzonte: true } }
  const A2 = 19.6 * 10.6, MEZZA = 19.6, SC = 23.8, L = 100, PASSO = .5
  const smorza = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
  const linea = (s, c) => { let x = (c + Math.sqrt(c * c + 4 * A2)) / 2; for (let i = 0; i < 14; i++) { const q = x * x + s * s, d = (x * (1 - A2 / q) - c) / (1 - A2 / q + 2 * A2 * x * x / (q * q)); x -= d; if (Math.abs(d) < 1e-4) break } return x }
  // profilo del bracciale disteso, come nel modello 3D
  const Y = [0], Z = [5.55]
  for (let l = PASSO; l <= L; l += PASSO) { const g = Math.max(0, (l - 11) * 2.3), a = 30 * (1 - Math.exp(-g / 30)) * (1 - smorza((l - SC - 1) / 42)) * Math.PI / 180, k = Y.length - 1; Y.push(Y[k] + PASSO * Math.cos(a)); Z.push(Z[k] - PASSO * Math.sin(a)) }
  const bordo = Y.map((_, k) => linea(k * PASSO, MEZZA - A2 / MEZZA))
  const quieto = matchMedia('(prefers-reduced-motion:reduce)')

  // gli altri modelli: linee seguite passo passo in una corrente con uno o più sassi e, se c'è, un vortice. Tutto in mm, y verso l'alto.
  // k = 1: i sassi sono duri e l'acqua li aggira; k = 0: sono morbidi, le linee passano intere dietro l'orologio e si curvano appena
  const segui = ({ sassi = [], vortice = 0, orizzonte }, m, W, H, k) => {
    const su = m.y / m.u + 3, giu = (H - m.y) / m.u + 3, sx = m.x / m.u, dx = (W - m.x) / m.u, out = []
    if (orizzonte) { for (let x = 1.7; x < Math.max(sx, dx) + 3; x += 3.4) for (const v of [-1, 1]) { const p = []; for (let y = su; y > 0; y -= .8) p.push([v * x, y]); p.push([v * x, 0]); out.push({ i: out.length, p }) } return out }
    const mv = 900 * (1 - k)
    const vel = (x, y) => { let u = 0, v = -1; for (const [cx, cy, b] of sassi) { const X = x - cx, Y = y - cy, r = X * X + Y * Y + b * b * 1.2 * (1 - k) + 1e-6; u += 2 * b * b * X * Y / (r * r); v -= b * b * (X * X - Y * Y) / (r * r) } if (vortice) { const r = x * x + y * y + mv + 1e-6; u -= vortice * y / r; v += vortice * x / r } const q = Math.hypot(u, v) + 1e-6; return [u / q, v / q] }
    for (let x = -sx - 60, i = 0; x < dx + 60; x += 2.6, i++) {
      let a = x, b = su, p = [], dentro = 0
      for (let n = 0; n < 700 && b > -giu && b < su + 4; n++) { p.push([a, b]); if (a > -sx && a < dx) dentro++; const [i, j] = vel(a, b), [u, v] = vel(a + i * .4, b + j * .4); a += u * .8; b += v * .8; if (sassi.some(([cx, cy, s]) => Math.hypot(a - cx, b - cy) < s * .9 * k)) break }
      if (dentro > 20) out.push({ i, p })
    }
    return out
  }
  /* disegna le linee attorno all'orologio; misura() → {u: pixel per mm, x, y: centro}, angolo() → gradi, campo: la corrente di un altro modello.
     Restituisce quiete(k), che distende le linee (0) o le riporta attorno all'orologio (1), e cambia(campo), per passare a un altro modello */
  window.corrente = (tela, misura, angolo = () => 0, colore = '238,241,236', campo) => {
    const g = tela.getContext('2d'); let W, H, m, linee = [], larghe = 60, vista = false, ferma = true, k = 1, meta = 1, da = 1, inizio = 0
    const dito = { x: 0, y: 0, tx: 0, ty: 0, b: 0, tb: 0 }
    const prepara = () => {
      const d = Math.min(2, devicePixelRatio || 1), r = tela.getBoundingClientRect(); W = r.width; H = r.height; tela.width = W * d; tela.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); m = misura(W, H); linee = []
      if (campo) { linee = segui(campo, m, W, H, k); return disegna(performance.now()) }
      const oltre = larghe = Math.max(m.x, W - m.x) / m.u + 6
      for (let i = 0, c = 10.9; c < oltre && i < 46; i++, c += 1.9 + i * .16) linee.push(Y.map((_, j) => linea(j * PASSO, c)))
      disegna(performance.now())
    }
    // una linea in pixel: piegata dal mouse, sottile, con una luce che ci scorre dentro
    const traccia = (px, py, i, t, forte, lume, scarto) => {
      const b = dito.b * k, tot = px.length
      if (b > .5) for (let n = 0; n < tot; n++) { const dx = px[n] - dito.x, dy = py[n] - dito.y, s = b * b / (dx * dx + dy * dy + b * b * .7); px[n] += dx * s; if (campo) py[n] += dy * s * .4 }
      const tratto = (da, al, op) => { g.beginPath(); for (let k = Math.max(0, da); k <= Math.min(tot - 1, al); k++) k === Math.max(0, da) ? g.moveTo(px[k], py[k]) : g.lineTo(px[k], py[k]); g.strokeStyle = `rgba(${colore},${op})`; g.stroke() }
      g.lineWidth = 1; tratto(0, tot - 1, forte)
      if (!quieto.matches && lume) { const c = Math.floor((t * .012 * (1 + (i % 3) * .25) + i * 71 + scarto) % (tot + 80)) - 40; for (let e = 0; e < 5; e++) tratto(c - 34 + e * 7, c + 34 - e * 7, .09) }
    }
    const disegna = t => {
      g.clearRect(0, 0, W, H)
      if (campo) {
        if (campo.orizzonte) { g.fillStyle = `rgba(${colore},.13)`; g.fillRect(0, Math.round(m.y), W, H); g.fillStyle = `rgba(${colore},.45)`; g.fillRect(0, Math.round(m.y), W, 1) }
        return linee.forEach(({ i, p }) => traccia(p.map(p => m.x + p[0] * m.u), p.map(p => m.y - p[1] * m.u), i, t, .22, i % 5 === 0, 0))
      }
      const a = angolo() * Math.PI / 180, co = Math.abs(Math.cos(a)), si = Math.sin(a), n = Y.length, tot = 2 * n - 1, passo = larghe / linee.length
      linee.forEach((q, i) => {
        for (const v of [-1, 1]) {
          const px = [], py = []
          const X = (i + .5) * passo                                             // distesa: linee a passo costante, appena gonfie all'altezza dell'orologio
          for (let h = 0; h < tot; h++) { const j = Math.abs(h - n + 1), segno = h < n - 1 ? -1 : 1, mezzo = co * bordo[j] + si * 2.2, duro = mezzo + q[j] - bordo[j], x = k === 1 ? duro : duro * k + (1 - k) * X * (1 + .25 * Math.exp(-X / 25 - Y[j] * Y[j] / 500)); px.push(m.x + m.u * (v * x - si * (Z[j] - 1.5))); py.push(m.y + segno * m.u * Y[j]) }
          traccia(px, py, i, t, i ? .2 : .2 + .14 * k, (i * 2 + (v > 0)) % 5 === 0, v > 0 ? 133 : 0)
        }
      })
    }
    const giro = t => {
      if (!vista) { ferma = true; return }
      if (k !== meta) { const u = quieto.matches ? 1 : Math.min(1, (t - inizio) / 700); k = u >= 1 ? meta : da + (meta - da) * smorza(u); if (campo) linee = segui(campo, m, W, H, k) }
      dito.x += (dito.tx - dito.x) * .12; dito.y += (dito.ty - dito.y) * .12; dito.b += (dito.tb - dito.b) * .07
      disegna(t); requestAnimationFrame(giro)
    }
    new IntersectionObserver(e => { vista = e[e.length - 1].isIntersecting; if (vista && ferma) { ferma = false; requestAnimationFrame(giro) } }).observe(tela)
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || quieto.matches) return; const r = tela.getBoundingClientRect(); if (dito.tb === 0 && dito.b < 1) { dito.x = e.clientX - r.left; dito.y = e.clientY - r.top } dito.tx = e.clientX - r.left; dito.ty = e.clientY - r.top; dito.tb = 46 }, { passive: true })
    document.documentElement.addEventListener('pointerleave', () => dito.tb = 0)
    new ResizeObserver(prepara).observe(tela)
    return {
      quiete(v) { if (v === meta) return; da = k; meta = v; inizio = performance.now() },
      cambia(nuovo) { tela.style.opacity = 0; setTimeout(() => { campo = nuovo; k = meta; prepara(); tela.style.opacity = '' }, 180) }
    }
  }
})()

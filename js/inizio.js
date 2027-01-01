/* Home. Cinque orologi nella stessa corrente: un solo campo con tutti gli ostacoli, e un'inquadratura che scorrendo passa dall'insieme al singolo orologio. Misure in mm. */
(() => {
  const scena = document.querySelector('.fiume'), tela = document.getElementById('fiume'), g = tela.getContext('2d'), testi = [...document.querySelectorAll('.tappa')], nomi = [...document.querySelectorAll('.nomi a')], quieto = matchMedia('(prefers-reduced-motion:reduce)')
  const OROLOGI = nomi.map(a => ({ foto: a.dataset.foto, tinta: a.dataset.tinta.match(/\w\w/g).map(v => parseInt(v, 16)) })), N = OROLOGI.length
  // gli ostacoli di ognuno, dal centro del suo quadrante: [x, y, raggio]. C-03 aggiunge un vortice, C-05 non ha ostacoli: è l'orizzonte
  const SASSI = [[[0, 0, 19]], [[-11.5, 0, 12.5], [11.5, 0, 12.5]], [[0, 0, 21]], [[0, -8, 22]], []], VORTICE = 2
  const FONDO = [187, 185, 177], SCURE = [20, 62, 68], CHIARE = [238, 241, 236]     // l'insieme sta su una pietra chiara con le linee scure (css: body --acqua); avvicinandosi a C-01 tornano i colori dell'acqua
  const morbido = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }, mischia = (a, b, k) => a + (b - a) * k
  let W, H, D, t = -1, acceso = false, vista = false, prima = '', linee = [], insieme, vicino, copie = []
  const dito = { x: 0, y: 0, tx: 0, ty: 0, b: 0, tb: 0 }

  /* ---------- inquadratura: u pixel per mm, passo tra gli orologi, c orologio al centro, x e y sullo schermo ---------- */
  const misura = () => {
    const largo = W >= 900
    insieme = largo ? { u: Math.min(W / 390, (H - 300) / 97), passo: 66, x: W / 2, y: H * .5 + 30 } : { u: Math.min(H * .42 / 76, W / 64), passo: 60, x: W / 2, y: H * .66 }
    vicino = largo ? { u: Math.min(H / 120, W * .36 / 52), passo: 152, x: W * .66, y: H * .53 } : { u: Math.min((H * .56 - 70) / 76, W / 56), passo: 130, x: W / 2, y: 66 + (H * .56 - 70) / 2 }
    vicino.passo = Math.max(vicino.passo, Math.max(vicino.x, W - vicino.x) / vicino.u + 36)     // da fermo si vede un orologio solo: i vicini restano oltre il bordo (mezza foto è 33 mm)
  }
  const inquadra = p => {
    if (p < 1) { const k = morbido(p); return { u: insieme.u * Math.pow(vicino.u / insieme.u, k), passo: mischia(insieme.passo, vicino.passo, k), c: mischia(2, 0, k), x: mischia(insieme.x, vicino.x, k), y: mischia(insieme.y, vicino.y, k), oriz: 0 } }
    const i = Math.floor(p), f = p - i, s = Math.sin(Math.PI * f); return { u: vicino.u * (1 - .26 * s), passo: vicino.passo * (1 - .3 * s), c: p - 1, x: vicino.x, y: vicino.y, oriz: morbido(p - N + 1) }
  }
  // ogni tappa sta ferma per un tratto di scorrimento, poi si passa alla successiva
  const tappa = v => { const i = Math.floor(v); return i + morbido((v - i - .2) / .6) }

  // l'orologio già visto svanisce, e l'acqua si richiude, prima che arrivi il testo del successivo
  const resta = (i, c) => t > 1 ? 1 - morbido((c - i - .15) / .45) : 1

  /* ---------- le linee: seguite passo passo nel campo comune ---------- */
  const segui = q => {
    const su = q.y / q.u + 2, giu = (H - q.y) / q.u + 2, cx = q.c * q.passo, sx = cx - q.x / q.u, dx = cx + (W - q.x) / q.u, S = [], out = []; let vx = null, forza = 0
    SASSI.forEach((L, i) => { const o = i * q.passo, m = resta(i, q.c); if (m <= 0 || o < sx - 130 || o > dx + 130) return; for (const [a, b, r] of L) S.push(o + a, b, r * r * m); if (i === VORTICE) { vx = o; forza = 26 * m } })
    const vel = (x, y) => {
      let u = 0, v = -1; for (let j = 0; j < S.length; j += 3) { const X = x - S[j], Y = y - S[j + 1], r = X * X + Y * Y + .001, k = S[j + 2] / (r * r); u += 2 * k * X * Y; v -= k * (X * X - Y * Y) }
      if (vx !== null) { const X = x - vx, r = X * X + y * y + .001, k = forza * Math.exp(-r / 2600) / r; u -= k * y; v += k * X } const n = Math.hypot(u, v) + 1e-6; vel.u = u / n; vel.v = v / n
    }
    for (let n = Math.ceil((sx - 45) / 2.6); n * 2.6 < dx + 45; n++) {
      let a = n * 2.6, b = su, dentro = 0; const p = []
      for (let k = 0; k < 420 && b > -giu && b < su + 3; k++) {
        p.push(q.x + (a - cx) * q.u, q.y - b * q.u); if (a > sx && a < dx) dentro++
        vel(a, b); vel(a + vel.u * .55, b + vel.v * .55); a += vel.u * 1.1; b += vel.v * 1.1
        let urto = false; for (let j = 0; j < S.length; j += 3) if ((a - S[j]) ** 2 + (b - S[j + 1]) ** 2 < S[j + 2] * .78) urto = true; if (urto) break
      }
      if (dentro > 8) out.push({ n: Math.abs(n * 7919 % 97), luce: ((n % 5) + 5) % 5 === 0, p })
    }
    return out
  }

  /* ---------- gli orologi: due copie per foto, già alla misura esatta delle due inquadrature, così da fermi sono nitidi ---------- */
  let giro = 0
  const prepara = async () => {
    const io = ++giro, lati = [vicino.u, insieme.u].map(u => { const h = Math.round(76 * u * D); return [Math.round(h * .875), h] })
    await Promise.all(OROLOGI.map(async (o, i) => {
      if (!o.im) { const im = new Image(); im.src = o.foto; try { await im.decode() } catch { return } o.im = im }
      const due = await Promise.all(lati.map(([w, h]) => createImageBitmap(o.im, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }))); if (io !== giro) return due.forEach(b => b.close())
      copie[i]?.due.forEach(b => b.close()); copie[i] = { due, nato: copie[i]?.nato ?? performance.now() }; prima = ''
    }))
  }

  const disegna = ora => {
    const q = inquadra(t), segno = [q.u, q.c, q.passo, W, H].map(v => v.toFixed(4)).join(); if (segno !== prima) { linee = segui(q); prima = segno }
    // l'acqua prende il colore dell'orologio inquadrato
    const a = Math.max(0, Math.min(N - 1, Math.floor(q.c))), b = Math.min(N - 1, a + 1), k = t < 1 ? 0 : q.c - a, A = OROLOGI[t < 1 ? 0 : a].tinta, B = OROLOGI[t < 1 ? 0 : b].tinta, z = morbido(t), c = A.map((v, i) => Math.round(t < 1 ? mischia(FONDO[i], v, z) : mischia(v, B[i], k))).join(), tratto = SCURE.map((v, i) => Math.round(mischia(v, CHIARE[i], z))).join(), forza = 1.9 - .9 * z
    if (c !== disegna.c) { document.body.style.setProperty('--acqua', `rgb(${c})`); disegna.c = c }
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineWidth = 1
    const B2 = dito.b * dito.b, piega = (x, y) => { if (B2 < 1) return x; const dx = x - dito.x, dy = y - dito.y; return x + dx * B2 / (dx * dx + dy * dy + B2 * .7) }
    g.strokeStyle = `rgba(${tratto},${.24 * forza})`; g.beginPath()
    for (const { p } of linee) for (let i = 0; i < p.length; i += 2) i ? g.lineTo(piega(p[i], p[i + 1]), p[i + 1]) : g.moveTo(piega(p[i], p[i + 1]), p[i + 1]); g.stroke()
    if (!quieto.matches) { g.strokeStyle = `rgba(${tratto},${.1 * forza})`; for (const { n, luce, p } of linee) { if (!luce) continue; const tot = p.length / 2, m = Math.floor((ora * .009 * (1 + n % 3 * .25) + n * 7) % (tot + 50)) - 25; for (let e = 0; e < 5; e++) { g.beginPath(); const da = Math.max(0, m - 22 + e * 5), al = Math.min(tot - 1, m + 22 - e * 5); for (let i = da; i <= al; i++) { const x = piega(p[i * 2], p[i * 2 + 1]), y = p[i * 2 + 1]; i === da ? g.moveTo(x, y) : g.lineTo(x, y) } g.stroke() } } }
    if (q.oriz > 0) { const y = Math.round(q.y); g.globalAlpha = q.oriz; g.fillStyle = `rgb(${c})`; g.fillRect(0, y, W, H); g.fillStyle = 'rgba(238,241,236,.1)'; g.fillRect(0, y, W, H); g.fillStyle = 'rgba(238,241,236,.5)'; g.fillRect(0, y, W, 1); g.globalAlpha = 1 }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; let nasce = false
    copie.forEach((o, i) => {
      if (!o) return; const h = 76 * q.u * D, w = h * .875, x = (q.x + (i - q.c) * q.passo * q.u) * D, y = q.y * D; if (x + w / 2 < 0 || x - w / 2 > W * D) return
      const sorge = quieto.matches ? 1 : morbido((ora - o.nato) / 700); if (sorge < 1) nasce = true
      const m = resta(i, q.c); if (m <= 0) return; g.globalAlpha = sorge * m
      const giusta = o.due.find(b => Math.abs(b.height - h) < 1); giusta ? g.drawImage(giusta, Math.round(x - giusta.width / 2), Math.round(y - giusta.height / 2)) : g.drawImage(o.due[0], x - w / 2, y - h / 2, w, h)
    }); g.globalAlpha = 1
    const qui = t < .3 ? 0 : Math.abs(t - Math.round(t)) < .3 ? Math.round(t) : -1; if (qui !== disegna.qui) { testi.forEach((e, i) => e.classList.toggle('su', i === qui)); scena.classList.toggle('insieme', qui === 0); disegna.qui = qui }
  }
  const chiede = () => Math.max(0, Math.min(N, -scena.getBoundingClientRect().top / (H * .95)))
  const passo = ora => {
    if (!vista) { acceso = false; return }
    const v = tappa(chiede()); t = t < 0 || quieto.matches ? v : Math.abs(v - t) < .0004 ? v : t + (v - t) * .13
    dito.x += (dito.tx - dito.x) * .12; dito.y += (dito.ty - dito.y) * .12; dito.b += (dito.tb - dito.b) * .07; disegna(ora); requestAnimationFrame(passo)
  }
  new IntersectionObserver(e => { vista = e[e.length - 1].isIntersecting; if (vista && !acceso) { acceso = true; requestAnimationFrame(passo) } }).observe(tela)
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || quieto.matches) return; if (dito.tb === 0 && dito.b < 1) { dito.x = e.clientX; dito.y = e.clientY } dito.tx = e.clientX; dito.ty = e.clientY; dito.tb = 40 }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => dito.tb = 0)
  let attesa; new ResizeObserver(() => {
    const r = tela.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1); tela.width = Math.round(W * D); tela.height = Math.round(H * D); misura(); prima = ''
    nomi.forEach((a, i) => { const u = insieme.u; Object.assign(a.style, { left: insieme.x + (i - 2) * insieme.passo * u + 'px', top: insieme.y - 38 * u + 'px', width: insieme.passo * u + 'px', height: 76 * u + 70 + 'px' }) })
    clearTimeout(attesa); attesa = setTimeout(prepara, copie.length ? 200 : 0); if (t >= 0) disegna(performance.now())
  }).observe(tela)

  /* ---------- il sasso da spostare: x(1 - a²/(x²+y²)) = costante, fuori e dentro il cerchio ---------- */
  const lago = document.getElementById('sasso'), l = lago.getContext('2d'), s = { x: .5, y: .5, tx: .5, ty: .5 }; let w, h, d, r, visto = false, gira = false, fili = [], presa = null, riparte = 0, sosta = { x: .5, y: .5 }
  const linea = (y, c) => { const v = c < 0 ? -1 : 1, a2 = r * r; c = Math.abs(c); let x = (c + Math.sqrt(c * c + 4 * a2)) / 2; for (let i = 0; i < 9; i++) { const q = x * x + y * y, k = (x * (1 - a2 / q) - c) / (1 - a2 / q + 2 * a2 * x * x / (q * q)); x -= k; if (Math.abs(k) < .02) break } return v * x }
  const traccia = ora => {
    if (!visto) { gira = false; return }
    if (!presa && !quieto.matches && ora > riparte) {                                                        // si muove da solo, piano; lasciato, aspetta 2 secondi e riprende da dove si trova
      let k = Math.min(1, (ora - riparte) / 3500); k = k * k * (3 - 2 * k); s.tx = sosta.x + (.5 + .13 * Math.sin(ora / 2600) - sosta.x) * k; s.ty = sosta.y + (.5 + .1 * Math.sin(ora / 3700) - sosta.y) * k
    }
    { const v = presa ? .22 : .09; s.x += (s.tx - s.x) * v; s.y += (s.ty - s.y) * v } const X = s.x * w, Y = s.y * h
    l.setTransform(d, 0, 0, d, 0, 0); l.clearRect(0, 0, w, h); l.strokeStyle = 'rgba(23,69,75,.55)'; l.lineWidth = 1; l.beginPath()
    fili.forEach(f => {
      const c = f.x - X; f.lato += ((c < 0 ? -1 : 1) - f.lato) * .16; const k = (f.lato + 1) / 2, solo = k < .01 || k > .99       // un filo che cambia lato passa sotto il sasso, non salta
      for (let y = -4; y <= h + 4; y += 6) { const x = X + (solo ? linea(y - Y, c || .01) : mischia(linea(y - Y, -Math.abs(c) - .01), linea(y - Y, Math.abs(c) + .01), k)); y < 0 ? l.moveTo(x, y) : l.lineTo(x, y) }
    }); l.stroke()
    l.fillStyle = '#17454b'; l.beginPath(); l.arc(X, Y, r, 0, 7); l.fill(); l.strokeStyle = 'rgba(238,241,236,.5)'; l.beginPath()
    for (const v of [-1, 1]) for (let i = 0; i < 9; i++) { const c = r * (.05 + i * .2 + i * i * .035); for (let j = 0; j <= 60; j++) { const f = (j / 60 - .5) * Math.PI * .9999, q = -c / Math.cos(f), R = (q + Math.sqrt(q * q + 4 * r * r)) / 2, x = X + v * R * Math.cos(f), y = Y + R * Math.sin(f); j ? l.lineTo(x, y) : l.moveTo(x, y) } } l.stroke()
    requestAnimationFrame(traccia)
  }
  // si sposta solo tenendo premuto il tasto sinistro (sul telefono, con un dito): segue il gesto da dove si trova, senza saltare sotto il puntatore
  const entro = (v, m) => Math.max(m, Math.min(1 - m, v))
  lago.addEventListener('pointerdown', e => { if (presa || (e.pointerType === 'mouse' && e.button !== 0)) return; s.tx = s.x; s.ty = s.y; presa = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: s.x, sy: s.y }; lago.setPointerCapture(e.pointerId); lago.classList.add('preso') })
  lago.addEventListener('pointermove', e => { if (!presa || e.pointerId !== presa.id) return; s.tx = entro(presa.sx + (e.clientX - presa.x) / w, r * 1.1 / w); s.ty = entro(presa.sy + (e.clientY - presa.y) / h, r * 1.1 / h) })
  const molla = e => { if (presa && e.pointerId === presa.id) { presa = null; riparte = performance.now() + 2000; sosta = { x: s.tx, y: s.ty }; lago.classList.remove('preso') } }
  for (const n of ['pointerup', 'pointercancel']) lago.addEventListener(n, molla)
  lago.addEventListener('mousedown', e => { if (e.button === 0) e.preventDefault() })   // trascinando non si seleziona il testo
  new ResizeObserver(() => { const q = lago.getBoundingClientRect(); w = q.width; h = q.height; d = Math.min(2, devicePixelRatio || 1); r = Math.min(w * .17, h * .2, 130); lago.width = w * d; lago.height = h * d; const p = w < 600 ? 13 : 17; fili = Array.from({ length: Math.ceil(w / p) + 9 }, (_, i) => ({ x: (i - 4) * p, lato: (i - 4) * p < s.x * w ? -1 : 1 })) }).observe(lago)
  new IntersectionObserver(e => { visto = e[e.length - 1].isIntersecting; if (visto && !gira) { gira = true; requestAnimationFrame(traccia) } }).observe(lago)
})()

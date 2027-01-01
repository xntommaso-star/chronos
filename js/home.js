/* Scorrendo, l'orologio gira: quadrante, profilo, movimento. un fotogramma ogni 2°, preparato alla misura esatta dello schermo: niente ridimensionamenti mentre scorre. */
(() => {
  const scena = document.querySelector('.scena'), palco = scena.querySelector('.palco'), tela = document.getElementById('giro'), g = tela.getContext('2d'), fermi = [...scena.querySelectorAll('.fermo')], capi = [...scena.querySelectorAll('.capo')], fatti = scena.querySelector('.fatti')
  const FW = 52, FH = 150, N = 91, MEMORIA = 26e7, foto = [], smorza = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
  let m, meta = 0, ora = 0, corre = false, scala = 1, w, h, sopra, parte, turno = 0, partito = false, caricato, attesa
  const misura = (W, H) => W < 900 ? { u: Math.min(W * .57 / 39.2, H * .37 / 46.5), x: W / 2, y: H * .325 } : { u: Math.max(H / 138, Math.min(W * .185, 356) / 52), x: W / 2, y: H * .515 }
  // da 0 a 1 lungo la scena → gradi e capitolo
  const gradi = p => 90 * smorza((p - .32) / .2) + 90 * smorza((p - .66) / .2)
  const capitolo = p => p < .13 ? 0 : p < .37 ? 1 : p < .71 ? 2 : 3
  const posa = () => {
    const r = palco.getBoundingClientRect(), d = devicePixelRatio || 1, tondo = v => Math.round(v * d) / d; m = misura(r.width, r.height); w = tondo(FW * m.u); h = FH * m.u
    const x = tondo(m.x - w / 2), y = m.y - h / 2; sopra = tondo(Math.max(0, -y)); parte = tondo(Math.min(h - sopra, r.height - Math.max(0, y)))
    scala = Math.min(d, 2, 1040 / w); while (w * parte * scala * scala * 4 * 46 > MEMORIA) scala *= .9
    for (const e of fermi) Object.assign(e.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px' })
    Object.assign(tela.style, { width: w + 'px', height: parte + 'px', left: x + 'px', top: tondo(y + sopra) + 'px' })
    tela.width = Math.round(w * scala); tela.height = Math.round(parte * scala); g.imageSmoothingQuality = 'high'; mostra()
    const ritaglio = [w, sopra, parte, scala].join(); if (partito && ritaglio !== caricato) { clearTimeout(attesa); attesa = setTimeout(carica, 250) }
  }
  const vicina = a => { const k = Math.round(a / 2); for (let d = 0; d < N; d++) { if (foto[k - d]) return foto[k - d]; if (foto[k + d]) return foto[k + d] } }
  const mostra = () => {
    const q = vicina(ora); fermi[0].classList.toggle('su', !q); if (!q) return
    const s = tela.height / parte; g.clearRect(0, 0, tela.width, tela.height); g.drawImage(q.b, 0, Math.round((q.da * h - sopra) * s), tela.width, Math.round(q.alta * h * s))
  }
  const passo = () => { const d = meta - ora; ora = Math.abs(d) < .15 || matchMedia('(prefers-reduced-motion:reduce)').matches ? meta : ora + d * .16; mostra(); if (ora !== meta) requestAnimationFrame(passo); else corre = false }
  const scorre = () => {
    const r = scena.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - palco.offsetHeight))); meta = gradi(p); const c = capitolo(p)
    capi.forEach((e, i) => e.classList.toggle('su', i === c)); fatti.classList.toggle('su', c === 0); if (!corre && ora !== meta) { corre = true; requestAnimationFrame(passo) }
  }
  const prendi = async nome => {                                                  // da disco (doppio clic) fetch non è permesso: si passa da un'immagine
    if (location.protocol !== 'file:') { const r = await fetch(nome); if (!r.ok) throw 0; return r.blob() }
    const im = new Image(); im.src = nome; await im.decode(); return im
  }
  const carica = () => {
    partito = true; caricato = [w, sopra, parte, scala].join(); const mio = ++turno, tw = tela.width, th = tela.height, da = sopra / h, alta = parte / h, hd = tw > 700
    const salto = innerWidth < 900 || tw * th * 4 * N > MEMORIA ? 2 : 1, ordine = []
    for (const s of [45, 15, 6, 2, 1]) if (s >= salto) for (let k = 0; k < N; k += s) if (!ordine.includes(k)) ordine.push(k)
    let i = 0; const uno = async () => {
      while (i < ordine.length && mio === turno) {
        const k = ordine[i++], gr = String(k * 2).padStart(3, '0'), fermo = k % 45 === 0, W = fermo ? 1560 : hd ? 1040 : 780, H = W * FH / FW
        try {
          const b = await createImageBitmap(await prendi(fermo ? `images/fermo-${gr}.webp` : `images/giro/${hd ? 'hd/' : ''}${gr}.webp`), 0, Math.round(da * H), W, Math.round(alta * H), { resizeWidth: tw, resizeHeight: th, resizeQuality: 'high' })
          if (mio !== turno) return b.close()
          foto[k]?.b.close(); foto[k] = { b, da, alta }; if (Math.abs(k * 2 - ora) < 34) mostra()
        } catch { /* resta il fotogramma vicino */ }
      }
    }
    for (let k = 0; k < 4; k++) uno()
  }
  addEventListener('scroll', scorre, { passive: true }); new ResizeObserver(posa).observe(palco); posa(); scorre(); ora = meta; mostra()
  corrente(document.getElementById('correnti'), misura, () => ora)
  document.readyState === 'complete' ? carica() : addEventListener('load', carica)
})()

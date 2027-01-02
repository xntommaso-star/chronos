/* Pagina di un modello: la foto a pixel esatti, le linee della sua corrente e l'orologio che si gira a mano. */
(() => {
  const palco = document.querySelector('.vetrina'), nome = palco.dataset.modello, foto = [document.getElementById('uno'), document.getElementById('due')], torna = document.getElementById('torna'), tela = document.getElementById('libera')
  const misura = (W, H) => W < 900 ? { u: Math.max(H / 140, Math.min(H / 100, W / 58)), x: W / 2, y: H * .52 } : { u: Math.max(H / 140, Math.min(H / 118, W * .36 / 52)), x: W * .5, y: H * .525 }
  let su = 0, turno = 0, vivo, libero = false, arriva, preso = null, ultimo = 0
  const posa = e => {
    // la foto è alta 150 mm: il cinturino esce sopra e sotto
    const m = misura(palco.clientWidth, palco.clientHeight), d = devicePixelRatio || 1, t = v => Math.round(v * d) / d, h = 150 * m.u, w = h * 1560 / 3520
    Object.assign(e.style, { width: t(w) + 'px', height: t(h) + 'px', left: t(m.x - w / 2) + 'px', top: t(m.y - h / 2) + 'px' }); return [Math.round(w * d), Math.round(h * d)]
  }
  const prendi = async n => {                                                     // da disco (doppio clic) fetch non è permesso: si passa da un'immagine
    if (location.protocol !== 'file:') { const r = await fetch(n); if (!r.ok) throw 0; return r.blob() }
    const im = new Image(); im.src = n; await im.decode(); return im
  }
  const file = w => `images/config/${nome}/${w > 1050 ? 'hd/' : ''}disteso-${palco.dataset.foto}.webp`
  const aggiorna = async () => {
    const io = ++turno, e = foto[1 - su]; let b
    try { const [w, h] = posa(e); b = await createImageBitmap(await prendi(file(w)), { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }) } catch { return }
    if (io !== turno) return b.close()
    e.width = b.width; e.height = b.height; e.getContext('2d').drawImage(b, 0, 0); b.close(); e.setAttribute('aria-label', palco.dataset.fronte); e.removeAttribute('aria-hidden'); foto[su].setAttribute('aria-hidden', 'true'); e.classList.add('su'); foto[su].classList.remove('su'); su = 1 - su
  }
  let attesa; const ridimensiona = () => { if (libero) { inquadra(); vivo.disegna() } const [w, h] = foto.map(posa)[su]; if (foto[su].classList.contains('su') && (foto[su].width !== w || foto[su].height !== h)) { clearTimeout(attesa); attesa = setTimeout(aggiorna, 250) } }
  // il pulsante riporta l'orologio nella posizione della foto, poi la foto prende il suo posto
  torna.addEventListener('click', () => { if (!libero || palco.classList.contains('rientra')) return; palco.classList.add('rientra'); acqua.quiete(1); mano.rientra(); vivo.torna(() => { libero = false; mano.azzera(); palco.classList.add('posato'); palco.classList.remove('libero', 'rientra'); setTimeout(() => palco.classList.remove('posato'), 500) }) })

  /* ---------- girarlo a mano, come nel configuratore: il modello 3D si carica solo quando serve ---------- */
  const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e) })
  // la stessa foto posata sul modello 3D: così il primo istante del modello è la foto. Da disco i pixel di un'immagine non si possono usare: se ne legge una copia in js/foto
  const pelle = async nome => {
    let b; if (location.protocol !== 'file:') b = await prendi(nome); else { await script('js/foto/' + nome.replace('images/config/', '').replace('hd/', '').replaceAll('/', '-').replace('.webp', '.js')); b = new Blob([Uint8Array.from(atob(FOTO), c => c.charCodeAt(0))], { type: 'image/webp' }) }
    return createImageBitmap(b)
  }
  const chiama = () => arriva ??= (async () => { await Promise.all([script(`js/orologio3d-${nome.replace('-', '')}.js`), window.orologio3d || script('js/orologio3d.js')]); const o = await orologio3d(tela, OROLOGIO); delete window.OROLOGIO; try { inquadra(o); o.foto(await pelle(file(foto[su].width)), 150 * 1560 / 3520); palco.classList.add('unito') } catch {} vivo = o })().catch(e => { if (e instanceof Event) arriva = undefined; else palco.classList.add('senza3d') })   // un file non arrivato: premendo di nuovo si riprova
  const inquadra = (o = vivo) => { const W = palco.clientWidth, H = palco.clientHeight, m = mano.vista(misura(W, H)); o.inquadra('fronte', W, H, m.x, m.y, m.u) }
  const entra = () => { if (libero) return; inquadra(); vivo.azzera(); vivo.disegna(); libero = true; palco.classList.add('libero'); acqua.quiete(0) }
  // tastiera e ingrandimento: js/comandi.js
  const mano = comandi({ palco, torna, vivo: () => vivo, chiama, entra, inquadra, misura, desta() { if (palco.classList.contains('rientra')) { palco.classList.remove('rientra'); acqua.quiete(0); mano.ferma(); vivo.ferma(); vivo.lascia(true) } } })
  palco.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.button === 1 || preso) return; if (e.pointerType === 'mouse') e.preventDefault(); preso = { id: e.pointerId, x: e.clientX, y: e.clientY, mosso: false }; palco.setPointerCapture(e.pointerId); palco.classList.add('preso'); chiama(); if (libero) vivo.ferma() })
  palco.addEventListener('pointermove', e => {
    if (!preso || e.pointerId !== preso.id || !vivo) return; if (mano.due()) { preso.x = e.clientX; preso.y = e.clientY; return } const dx = e.clientX - preso.x, dy = e.clientY - preso.y; if (!preso.mosso && Math.hypot(dx, dy) < 4) return
    if (!preso.mosso) { preso.mosso = true; entra(); acqua.quiete(0); palco.classList.remove('rientra'); mano.ferma(); vivo.ferma(); vivo.sposta(0, 0) } preso.x = e.clientX; preso.y = e.clientY; ultimo = e.timeStamp; vivo.sposta(dx, dy)
  })
  const lascia = e => { if (!preso || e.pointerId !== preso.id) return; if (libero) vivo.lascia(e.timeStamp - ultimo > 60); preso = null; palco.classList.remove('preso') }
  for (const n of ['pointerup', 'pointercancel']) palco.addEventListener(n, lascia)
  palco.addEventListener('contextmenu', e => { if (!palco.classList.contains('senza3d')) e.preventDefault() })
  if (matchMedia('(hover:hover)').matches) palco.addEventListener('pointerenter', chiama, { once: true })
  // le linee aggirano l'orologio solo nella foto di fronte; appena si gira si distendono e gli passano dietro
  const acqua = corrente(document.getElementById('correnti'), misura, () => 0, nome === 'c-05' ? '27,40,48' : undefined, CORRENTI[nome])
  new ResizeObserver(ridimensiona).observe(palco); foto.forEach(posa); aggiorna()
})()

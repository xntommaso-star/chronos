/* Cinque orologi, ognuno con le sue scelte e un modello 3D da girare. La scelta sta nell'indirizzo, così il link si può condividere. */
(() => {
  const modulo = document.querySelector('.scheda'), palco = document.querySelector('.vetrina'), foto = [document.getElementById('uno'), document.getElementById('due')], torna = document.getElementById('torna'), detto = document.getElementById('riassunto'), titolo = document.getElementById('titolo'), copia = document.getElementById('copia'), gruppi = [...modulo.querySelectorAll('fieldset[data-modello]')]
  let mod = 'c-01', su = 0, turno = 0, vivo, libero = false, arriva, preso = null, ultimo = 0
  const suoi = () => gruppi.filter(g => g.dataset.modello === mod), segnato = g => g.querySelector('input:checked')
  const dall = new URLSearchParams(location.search), chiesto = [...modulo.elements.modello].find(e => e.value === dall.get('modello')); if (chiesto) { chiesto.checked = true; mod = chiesto.value }
  for (const g of suoi()) { const e = [...g.querySelectorAll('input')].find(e => e.value === dall.get(g.dataset.nome)); if (e) e.checked = true }
  const scelta = () => Object.fromEntries(suoi().map(g => [g.dataset.nome, segnato(g).value]))
  // per il modello 3D: C-01 legge i nomi, gli altri i colori dei materiali. Il quadrante decide per ultimo
  const vesti = s => mod === 'c-01' ? s : Object.assign({}, ...Object.keys(s).sort((a, b) => (a === 'quadrante') - (b === 'quadrante')).map(n => VARIANTI[mod][n][s[n]]))
  const file = (s, hd) => `images/config/${mod === 'c-01' ? '' : mod + '/'}${hd ? 'hd/' : ''}${mod === 'c-01' ? 'fronte' : 'disteso'}-${Object.values(s).join('-')}.webp`
  const prendi = async nome => {                                                  // da disco (doppio clic) fetch non è permesso: si passa da un'immagine
    if (location.protocol !== 'file:') { const r = await fetch(nome); if (!r.ok) throw 0; return r.blob() }
    const im = new Image(); im.src = nome; await im.decode(); return im
  }
  const misura = (W, H) => ({ u: Math.max(H / 140, Math.min(H / (W < 899 ? 100 : 131), W / 58)), x: W / 2, y: H * (W < 899 ? .52 : .5) })
  const posa = e => {
    const W = palco.clientWidth, H = palco.clientHeight, m = misura(W, H)
    const primo = mod === 'c-01', h = 150 * m.u, w = primo ? 52 * m.u : h * 1560 / 3520   // 150 mm: il cinturino esce sopra e sotto
    const d = devicePixelRatio || 1, t = v => Math.round(v * d) / d                 // posizione e misura cadono su pixel interi: niente sfocatura
    Object.assign(e.style, { width: t(w) + 'px', height: t(h) + 'px', left: t(m.x - w / 2) + 'px', top: t(m.y - h / 2) + 'px' }); return [Math.round(w * d), Math.round(h * d)]
  }
  // la foto, ridotta una volta sola alla misura esatta dello schermo
  const prepara = async (s, [w, h]) => { const hd = w > (mod === 'c-01' ? 780 : 1050); return createImageBitmap(await prendi(file(s, hd)), { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }) }
  const dipingi = (e, b) => { e.width = b.width; e.height = b.height; e.getContext('2d').drawImage(b, 0, 0); b.close() }
  const aggiorna = async () => {
    const s = scelta(), io = ++turno, orologio = [...modulo.elements.modello].find(e => e.checked); if (vivo) tingi(vivo)
    for (const g of gruppi) g.hidden = g.dataset.modello !== mod
    document.documentElement.style.setProperty('--campo', segnato(suoi()[0]).dataset.campo)
    const nome = mod.toUpperCase(); titolo.textContent = `${nome} ${orologio.dataset.titolo}`; detto.textContent = `${nome} with ${suoi().map(g => segnato(g).dataset.testo).join(', ')}.`
    try { history.replaceState(null, '', '?' + new URLSearchParams({ ...(mod !== 'c-01' && { modello: mod }), ...s })) } catch {}
    scrivi(s); const altra = foto[1 - su]; let b; try { b = await prepara(s, posa(altra)) } catch { return } if (io !== turno) return b.close()
    dipingi(altra, b); altra.setAttribute('aria-label', detto.textContent); altra.removeAttribute('aria-hidden'); foto[su].setAttribute('aria-hidden', 'true')
    altra.classList.add('su'); foto[su].classList.remove('su'); su = 1 - su
  }
  /* ---------- il foglio da stampare: stessa foto, a grandezza naturale (150 mm), con le scelte e le misure dell'orologio ---------- */
  const foglio = document.querySelector('.foglio'), stampa = document.getElementById('stampa'), schede = JSON.parse(document.getElementById('schede').textContent), ritratto = foglio.querySelector('img')
  const scrivi = (s, hd = foto[su].width > (mod === 'c-01' ? 780 : 1050)) => {
    const righe = (dove, voci) => foglio.querySelector(dove).replaceChildren(...voci.map(([a, b]) => { const r = document.createElement('div'); for (const [t, x] of [['dt', a], ['dd', b]]) { const e = document.createElement(t); e.textContent = x; r.append(e) } return r }))
    foglio.querySelector('h2').textContent = titolo.textContent; righe('.sue', schede[mod]); righe('.tue', suoi().map(g => [g.querySelector('legend').textContent, segnato(g).nextElementSibling.textContent]))
    foglio.querySelector('.giorno').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); foglio.querySelector('.link').textContent = location.protocol === 'file:' ? '' : location.href
    ritratto.src = file(s, hd); ritratto.style.width = (mod === 'c-01' ? 52 : 150 * 1560 / 3520) + 'mm'
  }
  stampa.addEventListener('click', async () => { stampa.disabled = true; scrivi(scelta(), true); try { await ritratto.decode() } catch { scrivi(scelta(), false); await ritratto.decode().catch(() => {}) } stampa.disabled = false; print() })
  // finestra ridimensionata: la foto segue subito, poi viene rifatta alla nuova misura
  let attesa; const ridimensiona = () => { if (libero) { inquadra(); vivo.disegna() } const [w, h] = foto.map(posa)[su]; if (foto[su].classList.contains('su') && (foto[su].width !== w || foto[su].height !== h)) { clearTimeout(attesa); attesa = setTimeout(aggiorna, 250) } }
  // un altro orologio: il modello 3D di prima si chiude, foto e linee cambiano insieme
  const passa = nuovo => {
    mod = nuovo; mano.azzera(); if (libero) { libero = false; palco.classList.remove('libero', 'rientra') } preso = null; palco.classList.remove('preso', 'senza3d', 'unito'); arriva = undefined
    if (vivo) { vivo.chiudi(); vivo = undefined } const nuova = tela.cloneNode(); tela.replaceWith(nuova); tela = nuova; foto[su].classList.remove('su'); acqua.cambia(CORRENTI[mod])
  }
  modulo.addEventListener('change', e => { if (e.target.name === 'modello') passa(e.target.value); aggiorna() }); modulo.addEventListener('submit', e => e.preventDefault())
  modulo.addEventListener('reset', e => { e.preventDefault(); for (const g of suoi()) g.querySelector('input').checked = true; aggiorna() })   // si ricomincia dallo stesso orologio
  // il pulsante riporta l'orologio nella posizione della foto, poi la foto prende il suo posto
  torna.addEventListener('click', () => { if (!libero || palco.classList.contains('rientra')) return; palco.classList.add('rientra'); acqua.quiete(1); mano.rientra(); vivo.torna(() => { libero = false; mano.azzera(); palco.classList.add('posato'); palco.classList.remove('libero', 'rientra'); setTimeout(() => palco.classList.remove('posato'), 500) }) })

  /* ---------- girarlo a mano: tasto destro (o sinistro) premuto, sul telefono un dito. Il modello 3D si carica solo quando serve ---------- */
  let tela = document.getElementById('libera')
  const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e) })
  // la stessa foto posata sul modello 3D: così il primo istante del modello è la foto. Da disco i pixel di un'immagine non si possono usare: se ne legge una copia in js/foto
  const pelle = async nome => {
    let b; if (location.protocol !== 'file:') b = await prendi(nome); else { await script('js/foto/' + nome.replace('images/config/', '').replace('hd/', '').replaceAll('/', '-').replace('.webp', '.js')); b = new Blob([Uint8Array.from(atob(FOTO), c => c.charCodeAt(0))], { type: 'image/webp' }) }
    return createImageBitmap(b)
  }
  // colori e foto del modello cambiano insieme, in un colpo solo
  let tinta = 0; const tingi = async o => {
    const io = ++tinta, s = scelta(), di = mod; let b; try { b = await pelle(file(s, foto[su].width > (di === 'c-01' ? 780 : 1050))) } catch {} if (io !== tinta || di !== mod) return b?.close()
    o.configura(vesti(s)); palco.classList.toggle('unito', !!b); o.foto(b, di === 'c-01' ? 52 : 150 * 1560 / 3520); if (libero) o.disegna()
  }
  const carica = async () => {
    const di = mod, [file, dove] = di === 'c-01' ? ['orologio3d-dati', 'C01'] : ['orologio3d-' + di.replace('-', ''), 'OROLOGIO']
    try {
      const [dati] = await Promise.all([script(`js/${file}.js`).then(() => { const d = window[dove]; delete window[dove]; return d }), window.orologio3d || script('js/orologio3d.js')]); if (di !== mod) return
      const o = await orologio3d(tela, dati); if (di !== mod) return o.chiudi(); inquadra(o); await tingi(o); if (di !== mod) return o.chiudi(); vivo = o
    } catch (e) { if (di !== mod) return; if (e instanceof Event) arriva = undefined; else palco.classList.add('senza3d') }   // un file non arrivato: premendo di nuovo si riprova
  }, chiama = () => arriva ??= carica()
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
  if (matchMedia('(hover:hover)').matches) palco.addEventListener('pointerenter', chiama)
  copia.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(location.href) } catch { ok = false } copia.textContent = ok ? 'Link copied' : 'Copy the address from the bar'; setTimeout(() => copia.textContent = 'Copy link', 2200) })
  // le linee aggirano l'orologio solo nella foto di fronte; appena si gira si distendono e gli passano dietro
  const acqua = corrente(document.getElementById('correnti'), misura, undefined, undefined, CORRENTI[mod])
  new ResizeObserver(ridimensiona).observe(palco); foto.forEach(posa); aggiorna()
})()

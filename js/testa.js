/* La testata resta ferma in alto. Nella homepage e in Our Philosophy si ritira scendendo e torna appena si risale. */
(() => {
  const t = document.querySelector('.testa'); let prima = scrollY
  if (document.body.classList.contains('casa')) {
    const f = () => { const y = Math.max(0, scrollY); if (Math.abs(y - prima) < 6 && y > 8) return; t.classList.toggle('via', y > 8 && y > prima && !t.contains(document.activeElement)); prima = y }
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); t.addEventListener('focusin', () => t.classList.remove('via'))
  }
  // il menu: Esc, la croce o la scelta di una voce lo chiudono; finché è aperto il resto della pagina non riceve il tasto Tab
  const apri = document.querySelector('.apri'), menu = document.getElementById('menu'), nav = menu.querySelector('nav'), radice = document.documentElement, resto = [...document.body.children].filter(e => e !== menu && e.tagName !== 'SCRIPT'), croce = document.createElement('button')
  croce.className = 'chiudi'; croce.type = 'button'; croce.setAttribute('aria-label', 'Close menu'); menu.append(croce)
  let attesa
  const via = () => { menu.hidden = true; radice.style.overflow = ''; radice.style.removeProperty('--barra') }
  const mostra = (si, subito) => {
    clearTimeout(attesa)
    if (si && menu.hidden) { radice.style.setProperty('--barra', innerWidth - radice.clientWidth + 'px'); radice.style.overflow = 'hidden'; menu.hidden = false; if (!largo.matches) { scegli(null); nav.scrollTop = 0 } menu.offsetWidth }  // la misura fa partire l'animazione da chiuso
    menu.classList.toggle('aperto', si); apri.setAttribute('aria-expanded', si); resto.forEach(e => e.inert = si); (si ? nav : apri).focus({ preventScroll: true })
    if (!si) subito || matchMedia('(prefers-reduced-motion:reduce)').matches ? via() : attesa = setTimeout(via, 460)
  }
  // le foto della prima sezione si caricano appena ci si avvicina al pulsante, le altre all'apertura
  const gruppi = [...menu.querySelectorAll('.gruppo')], largo = matchMedia('(min-width:900px)')
  const prepara = () => largo.matches && gruppi[0].querySelectorAll('img').forEach(i => i.loading = 'eager')
  for (const e of ['pointerenter', 'focus', 'touchstart']) apri.addEventListener(e, prepara, { once: true, passive: true })
  // sul telefono le voci sono semplici link: si apre soltanto quella degli orologi
  const scegli = g => gruppi.forEach(e => { const b = e.firstElementChild; e.classList.toggle('scelto', e === g); largo.matches || e.matches('.apribile') ? b.setAttribute('aria-expanded', e === g) : b.removeAttribute('aria-expanded') })
  // computer: basta passarci sopra. La breve attesa evita di cambiare sezione mentre si va in diagonale verso i riquadri
  let passa; const ferma = () => clearTimeout(passa)
  for (const g of gruppi) {
    const b = g.firstElementChild
    b.addEventListener('pointerenter', e => { ferma(); if (largo.matches && e.pointerType === 'mouse') passa = setTimeout(scegli, 110, g) }); b.addEventListener('pointerleave', ferma)
    b.addEventListener('focus', () => { if (largo.matches && b.matches(':focus-visible')) scegli(g) })
    // col mouse e con la tastiera la voce porta alla sua pagina; sul tablet largo il primo tocco mostra i riquadri e il secondo la apre; sul telefono solo Watches apre e richiude il suo elenco
    b.addEventListener('click', e => {
      ferma(); const scelto = g.classList.contains('scelto')
      if (largo.matches && (scelto || e.pointerType !== 'touch') || !largo.matches && !g.matches('.apribile')) return
      e.preventDefault(); scegli(scelto ? null : g)
    })
  }
  largo.addEventListener('change', () => scegli(largo.matches ? gruppi[0] : null))
  menu.querySelector('.velo').addEventListener('click', () => mostra(false))
  apri.addEventListener('click', () => mostra(true)); croce.addEventListener('click', () => mostra(false)); addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aperto')) mostra(false) })
  // verso un'altra pagina il menu resta aperto fino al cambio; tornando indietro si ritrova chiuso
  menu.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !e.defaultPrevented && a.pathname === location.pathname) mostra(false) }); addEventListener('pageshow', e => { if (e.persisted && !menu.hidden) mostra(false, true) })
})()

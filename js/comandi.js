/* L'orologio 3D senza trascinarlo: tastiera e ingrandimento. Lo usano le pagine dei modelli e il configuratore.
   La pagina passa: palco, torna (il pulsante), vivo() il modello 3D, chiama() che lo carica, entra() che lo mostra, inquadra() che lo ridisegna alla scala di adesso, desta() che ferma il ritorno, misura(W, H) */
window.comandi = ({ palco, torna, vivo, chiama, entra, inquadra, desta, misura }) => {
  const MAX = 3.4, PASSO = 1.5, calmo = matchMedia('(prefers-reduced-motion:reduce)'), piu = palco.querySelector('.piu'), meno = palco.querySelector('.meno'), detto = palco.querySelector('.quanto')
  let k = 1, ox = 0, oy = 0, turno = 0, dita = null
  const limita = () => { const m = misura(palco.clientWidth, palco.clientHeight), l = 24 * m.u * (k - 1); ox = Math.max(-l, Math.min(l, ox)); oy = Math.max(-l, Math.min(l, oy)) }
  const segna = () => { piu.disabled = k > MAX - .05; meno.disabled = k < 1.01; palco.classList.toggle('vicina', k > 1.01) }
  const metti = (nk, nx, ny) => { k = nk; ox = nx; oy = ny; limita(); inquadra() }
  // dal valore di adesso a quello nuovo; il motore ridisegna da solo finché lo si tiene sveglio
  const va = (nk, nx, ny, dura) => {
    const io = ++turno, da = [k, ox, oy], t0 = performance.now(), o = vivo(); if (calmo.matches) dura = 0
    return new Promise(fatto => { const passo = t => { if (io !== turno || o !== vivo()) return; const u = dura ? Math.min(1, Math.max(0, (t - t0) / dura)) : 1, e = 1 - (1 - u) ** 3; metti(da[0] * (nk / da[0]) ** e, da[1] + (nx - da[1]) * e, da[2] + (ny - da[2]) * e); segna(); u < 1 ? requestAnimationFrame(passo) : fatto() }; requestAnimationFrame(passo) })
  }
  const pronto = async () => { await chiama(); if (!vivo()) return false; desta(); entra(); return true }
  // p: il punto che resta fermo mentre ci si avvicina, rispetto al centro dell'orologio
  const verso = (nk, p) => { nk = Math.max(1, Math.min(MAX, nk)); const q = nk / k; return p ? [nk, p[0] - (p[0] - ox) * q, p[1] - (p[1] - oy) * q] : [nk, ox * q, oy * q] }
  const zoom = async (f, p) => { if (!await pronto()) return; const n = f(k); vivo().ferma(); vivo().sposta(0, 0); await va(...verso(n, p), 320); vivo()?.lascia(true); detto.textContent = `Zoom ${Math.round(k * 100)}%` }
  const punto = (x, y) => { const r = palco.getBoundingClientRect(), m = misura(r.width, r.height); return [x - r.left - m.x, y - r.top - m.y] }
  piu.addEventListener('click', () => zoom(k => k * PASSO)); meno.addEventListener('click', () => zoom(k => k / PASSO < 1.15 ? 1 : k / PASSO))
  palco.addEventListener('dblclick', e => { if (!e.target.closest('button') && !palco.classList.contains('senza3d')) zoom(k => k < 1.6 ? 2.25 : 1, punto(e.clientX, e.clientY)) })
  // Ctrl e rotella, o due dita sul touchpad: la rotella da sola scorre la pagina come sempre
  palco.addEventListener('wheel', e => {
    if (!e.ctrlKey || palco.classList.contains('senza3d')) return; e.preventDefault(); if (!vivo()) return void chiama()
    desta(); entra(); turno++; metti(...verso(k * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006), punto(e.clientX, e.clientY))); segna(); vivo().disegna()
  }, { passive: false })
  // sul telefono: due dita ingrandiscono e spostano, un dito continua a girare
  const tocchi = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), p: punto((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) } }
  palco.addEventListener('touchstart', e => { if (e.touches.length !== 2 || palco.classList.contains('senza3d')) return; if (e.cancelable) e.preventDefault(); dita = tocchi(e); if (!vivo()) return void chiama(); desta(); entra(); turno++ }, { passive: false })
  palco.addEventListener('touchmove', e => {
    if (!dita || e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); if (!vivo()) return; entra(); const n = tocchi(e), [nk, x, y] = verso(k * n.d / dita.d, dita.p)
    metti(nk, x + n.p[0] - dita.p[0], y + n.p[1] - dita.p[1]); segna(); dita = n; vivo().disegna()
  }, { passive: false })
  for (const n of ['touchend', 'touchcancel']) palco.addEventListener(n, e => { if (e.touches.length < 2) dita = null })
  // tastiera: frecce per girare, + e − per avvicinarsi, Esc per tornare alla foto
  const FRECCE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  palco.addEventListener('keydown', async e => {
    if (e.ctrlKey || e.metaKey || e.altKey || palco.classList.contains('senza3d')) return; const f = FRECCE[e.key]
    if (f) {
      e.preventDefault(); if (!await pronto()) return;
      const passo = Math.min(palco.clientWidth, palco.clientHeight) / (calmo.matches ? 9 : 60); vivo().sposta(f[0] * passo, f[1] * passo); if (calmo.matches) vivo().lascia(true)
    } else if (e.key === '+' || e.key === '=') { e.preventDefault(); piu.click() } else if (e.key === '-' || e.key === '_') { e.preventDefault(); meno.click() } else if (e.key === 'Escape' || e.key === 'Home') { if (palco.classList.contains('libero')) { e.preventDefault(); torna.click() } }
  })
  palco.addEventListener('focus', () => { if (palco.matches(':focus-visible')) chiama() })
  segna()
  return {
    /* la scala e il centro di adesso, a partire da quelli della foto */
    vista: m => ({ u: m.u * k, x: m.x + ox, y: m.y + oy }),
    due: () => !!dita,
    /* mentre l'orologio torna in posizione, anche la distanza torna quella della foto */
    rientra() { if (document.activeElement === torna) palco.focus({ preventScroll: true }); if (k > 1 || ox || oy) va(1, 0, 0, 1000); detto.textContent = '' },
    ferma() { turno++ }, azzera() { turno++; k = 1; ox = oy = 0; segna() }
  }
}

/* I filmati del movimento: si caricano quando ci si avvicina e girano solo mentre si vedono. Il clic non li ferma; da tastiera la barra spaziatrice li ferma e li fa ripartire. Con il movimento ridotto o il risparmio dati resta la foto, e partono solo su richiesta: lì il clic li avvia */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData
  const vai = v => v.play().catch(() => {})
  const vede = new IntersectionObserver(L => L.forEach(e => { const v = e.target; if (e.isIntersecting && !v.dataset.fermo) vai(v); else v.pause() }), { threshold: .15 })
  const vicino = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.preload = 'auto'; vicino.unobserve(e.target) } }), { rootMargin: '500px 0px' })
  document.querySelectorAll('video').forEach(v => {
    const parti = () => { if (v.paused) { delete v.dataset.fermo; vai(v) } }
    const cambia = () => { if (v.paused) parti(); else { v.dataset.fermo = 1; v.pause() } }
    if (calmo) { v.dataset.fermo = 1; v.style.cursor = 'pointer'; v.title = 'Click to play'; v.addEventListener('play', () => { v.style.cursor = ''; v.title = '' }) } else vicino.observe(v)
    vede.observe(v); v.addEventListener('click', parti)
    v.addEventListener('mousedown', e => e.preventDefault())      // il clic non porta qui la tastiera: la barra spaziatrice continua a scorrere la pagina
    if (!v.closest('[aria-hidden]')) { v.tabIndex = 0; v.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambia() } }) }
  })
})()

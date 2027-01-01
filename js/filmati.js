/* I filmati del movimento: si caricano quando ci si avvicina, girano solo mentre si vedono, si fermano e ripartono con un clic (o con la barra spaziatrice). Con il movimento ridotto o il risparmio dati resta la foto, e partono solo su richiesta */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData
  const vai = v => v.play().catch(() => {})
  const vede = new IntersectionObserver(L => L.forEach(e => { const v = e.target; if (e.isIntersecting && !v.dataset.fermo) vai(v); else v.pause() }), { threshold: .15 })
  const vicino = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.preload = 'auto'; vicino.unobserve(e.target) } }), { rootMargin: '500px 0px' })
  document.querySelectorAll('video').forEach(v => {
    const cambia = () => { if (v.paused) { delete v.dataset.fermo; vai(v) } else { v.dataset.fermo = 1; v.pause() } }
    if (calmo) v.dataset.fermo = 1; else vicino.observe(v); vede.observe(v)
    v.style.cursor = 'pointer'; v.title = 'Click to pause or play'; v.addEventListener('click', cambia)
    if (!v.closest('[aria-hidden]')) { v.tabIndex = 0; v.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cambia() } }) }
  })
})()

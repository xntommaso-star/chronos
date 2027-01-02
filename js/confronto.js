/* Due orologi alla stessa scala: foto, spessore e misure seguono i due menu. I dati sono nella pagina, scritti da strumenti/sito.py */
(() => {
  const blocco = document.querySelector('.pari'), dati = JSON.parse(document.getElementById('pari').textContent), lati = [...blocco.querySelectorAll('figure')], menu = lati.map(l => l.querySelector('select')), righe = [...blocco.querySelectorAll('tbody tr')], teste = blocco.querySelectorAll('thead th'), esito = blocco.querySelector('.esito')
  const mm = v => Math.abs(v).toFixed(1) + ' mm'
  const mostra = () => {
    const due = menu.map(m => dati.find(d => d.id === m.value)), [a, b] = due, larga = a.largo - b.largo, alta = a.spesso - b.spesso
    lati.forEach((l, i) => {
      const d = due[i], im = l.querySelector('img'), file = `images/modelli/${d.id}-fronte-sd.webp`; l.classList.toggle('chiaro', d.chiaro); for (const [n, v] of [['--c', d.colore], ['--l', d.largo], ['--s', d.spesso]]) l.style.setProperty(n, v)
      if (im.getAttribute('src') !== file) { im.src = file; im.alt = d.nome + ' from the front' } l.querySelector('.taglio span').textContent = d.spesso + ' mm thick'; teste[i].textContent = d.codice
      for (const o of menu[i].options) o.disabled = o.value === due[1 - i].id                                                    // lo stesso orologio due volte non dice nulla
    })
    righe.forEach((r, i) => { const [x, y] = due.map(d => d.righe[i]); r.cells[1].textContent = x; r.cells[2].textContent = y; r.classList.toggle('uguale', x === y) })
    const parti = []; if (Math.abs(larga) > .04) parti.push(`${mm(larga)} ${larga > 0 ? 'wider' : 'narrower'}`); if (Math.abs(alta) > .04) parti.push(`${mm(alta)} ${alta > 0 ? 'thicker' : 'thinner'}`)
    esito.textContent = parti.length ? `${a.codice} is ${parti.join(' and ')} than ${b.codice}.` : `${a.codice} and ${b.codice} are the same width and thickness.`
  }
  for (const m of menu) for (const e of ['input', 'change']) m.addEventListener(e, mostra); mostra()
  addEventListener('pageshow', mostra)   // tornando sulla pagina il browser può rimettere i menu com'erano, senza avvisare
})()

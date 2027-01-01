/* Homepage: la luce che si accende, il riflesso che si muove appena, i quattro passi di C-01. Senza questo file la pagina resta completa e ferma. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)'), hero = document.querySelector('.hero'), scatto = document.getElementById('scatto'), acqua = document.getElementById('acqua'), stretta = matchMedia('(max-aspect-ratio:9/10)')
  scatto.decode().catch(() => {}).then(() => requestAnimationFrame(() => hero.classList.add('accesa')))

  /* ---------- il riflesso. Si ridisegna solo l'acqua, sopra la fotografia: l'orologio resta la foto originale, nitida ---------- */
  const LUOGO = { hero: { riva: .719, x: .685, rapporto: 2 }, telefono: { riva: .605, x: .5, rapporto: .5625 } }       // dove il bracciale tocca l'acqua, in frazioni della foto
  const mare = async () => {
    const g = acqua.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!g || quieto.matches) return
    const V = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}', F = `#version 300 es
      precision highp float;in vec2 u;out vec4 o;uniform sampler2D foto,sagoma;uniform vec4 taglio;uniform vec3 luogo;uniform float t;
      void main(){vec2 q=taglio.xy+u*taglio.zw;float giu=q.y-luogo.y;float forza=smoothstep(.0,.22,giu);if(giu<=0.){o=vec4(0.);return;}
        vec2 d=vec2((q.x-luogo.x)*luogo.z,giu*3.2);float r=length(d);
        float onda=sin(r*46.-t*1.15)+.6*sin(d.x*19.+d.y*31.-t*.8)+.4*sin(d.y*74.-t*1.7);
        vec2 s=vec2(onda*.0021/luogo.z*2.,onda*.0011)*forza;float a=smoothstep(.0,.05,giu)*(1.-texture(sagoma,q).a);
        o=vec4(texture(foto,q+s).rgb*a,a);}`
    const pr = g.createProgram(); for (const [tipo, testo] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]]) { const s = g.createShader(tipo); g.shaderSource(s, testo); g.compileShader(s); g.attachShader(pr, s) } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0)
    const U = n => g.getUniformLocation(pr, n), carica = (n, im) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE) }
    let L, pronto = 0, acceso = false
    const prendi = async () => { const io = ++pronto, n = stretta.matches ? 'telefono' : 'hero', im = new Image(), sa = new Image(); im.src = scatto.currentSrc; sa.src = `images/home/${n}-maschera.webp`; await Promise.all([im.decode(), sa.decode()]); if (io !== pronto) return; carica(0, im); carica(1, sa); L = LUOGO[n]; misura() }
    const misura = () => {
      const d = Math.min(1.5, devicePixelRatio || 1), W = hero.clientWidth, H = hero.clientHeight; acqua.width = Math.round(W * d); acqua.height = Math.round(H * d); g.viewport(0, 0, acqua.width, acqua.height); if (!L) return
      const k = Math.max(W / L.rapporto, H), w = W / (k * L.rapporto), h = H / k, [px, py] = stretta.matches ? [.5, 0] : [.76, .5]; g.uniform4f(U('taglio'), (1 - w) * px, (1 - h) * py, w, h); g.uniform3f(U('luogo'), L.x, L.riva, L.rapporto); g.uniform1i(U('foto'), 0); g.uniform1i(U('sagoma'), 1); parti()
    }
    const passo = ora => { if (scrollY > hero.clientHeight || document.hidden || !L) { acceso = false; return } g.uniform1f(U('t'), ora / 1000); g.drawArrays(g.TRIANGLES, 0, 3); requestAnimationFrame(passo) }, parti = () => { if (!acceso) { acceso = true; requestAnimationFrame(passo) } }
    const fuori = () => { acqua.style.display = 'none'; L = undefined }                    // aperta da disco la pagina non può leggere le foto: il riflesso resta fermo
    try { await prendi() } catch { return fuori() } addEventListener('scroll', parti, { passive: true }); document.addEventListener('visibilitychange', parti); new ResizeObserver(misura).observe(hero); stretta.addEventListener('change', () => setTimeout(() => prendi().catch(fuori), 60))
  }
  scatto.decode().then(mare).catch(() => {})

  /* ---------- i quattro passi di C-01: la foto a sinistra segue il testo che si sta leggendo ---------- */
  const passi = [...document.querySelectorAll('.passi li')], immagini = [...document.querySelectorAll('.scena>*')]
  const centro = new IntersectionObserver(v => v.forEach(e => { if (!e.isIntersecting) return; const i = passi.indexOf(e.target); passi.forEach((p, k) => p.classList.toggle('qui', k === i)); immagini.forEach((m, k) => m.classList.toggle('su', k === i)) }), { rootMargin: '-49% 0px -49% 0px' }); passi.forEach(p => centro.observe(p))
  const sale = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); sale.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.sale').forEach(e => sale.observe(e))
})()

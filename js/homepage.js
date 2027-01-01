/* Homepage: la luce che si accende, l'acqua che si muove senza fine, i quattro passi di C-01. Senza questo file la pagina resta completa e ferma. */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)'), hero = document.querySelector('.hero'), scatto = document.getElementById('scatto'), acqua = document.getElementById('acqua'), stretta = matchMedia('(max-aspect-ratio:9/10)')
  scatto.decode().catch(() => {}).then(() => requestAnimationFrame(() => hero.classList.add('accesa')))

  /* ---------- il riflesso. Si ridisegna solo l'acqua, sopra la fotografia: l'orologio resta la foto originale, nitida ---------- */
  const LUOGO = { hero: { riva: .719, x: .685, rapporto: 2, orizzonte: .5 }, telefono: { riva: .605, x: .5, rapporto: .5625, orizzonte: .47 } }       // dove il bracciale tocca l'acqua, in frazioni della foto
  const mare = async () => {
    const g = acqua.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!g || quieto.matches) return
    const V = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}', F = `#version 300 es
      precision highp float;in vec2 u;out vec4 o;uniform sampler2D foto,sagoma;uniform vec4 taglio;uniform vec4 luogo;uniform float t;
      // pendenza di un'onda che va verso una direzione; quelle troppo fitte per lo schermo si spengono
      vec2 onda(vec2 p,vec2 v,float k,float w,float f){float a=dot(p,v)*k;return v*cos(a-t*w+f)*(1.-smoothstep(.6,1.8,fwidth(a)));}
      void main(){vec2 q=taglio.xy+u*taglio.zw;float giu=q.y-luogo.w;if(giu<=.004){o=vec4(0.);return;}
        // dal punto della foto al punto sul piano dell'acqua, visto in prospettiva
        vec2 p=vec2((q.x-luogo.x)*luogo.z,2.1)/giu,c=p-vec2(0.,2.1/(luogo.y-luogo.w));float r=length(c),a=r*17.,fitto=1.-smoothstep(.6,1.8,fwidth(a));
        vec2 m=c/max(r,.05)*(cos(a-t*2.1)+.45*cos(a*.53-t*1.3+1.))*fitto*exp(-r*.3)*smoothstep(0.,.25,r)*1.25;       // cerchi che si allargano da dove l'orologio tocca l'acqua
        m+=.34*onda(p,vec2(.96,.28),7.,.9,0.)+.3*onda(p,vec2(-.6,.8),9.5,1.15,2.)+.24*onda(p,vec2(.3,-.95),14.,1.5,4.);
        m+=.34*onda(p,vec2(.35,-.94),1.3,.75,1.)+.34*onda(p,vec2(-.5,-.87),2.6,.95,3.);                                // onde lunghe, per l'acqua lontana
        m+=(.3*onda(p,vec2(-.28,-.96),23.,1.9,5.)+.24*onda(p,vec2(.72,-.69),31.,2.3,.5))*smoothstep(.2,.42,giu);    // increspature fini, in primo piano
        float sotto=smoothstep(.0,.16,q.y-luogo.y),lontano=smoothstep(.004,.06,giu);
        vec3 f=texture(foto,q+vec2(m.x*.0052/luogo.z*2.,m.y*.0032)*sotto).rgb;
        float luce=m.y*.75+m.x*.35;f=f*(1.+luce*.33*lontano)+vec3(.80,.90,.92)*luce*.0085*lontano+vec3(.80,.90,.92)*max(luce,0.)*max(luce,0.)*.012*lontano;
        float v=lontano*(1.-texture(sagoma,q).a);o=vec4(f*v,v);}`
    const pr = g.createProgram(); for (const [tipo, testo] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]]) { const s = g.createShader(tipo); g.shaderSource(s, testo); g.compileShader(s); g.attachShader(pr, s) } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0)
    const U = n => g.getUniformLocation(pr, n), carica = (n, im) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE) }
    let L, pronto = 0, acceso = false
    // da disco il browser non lascia leggere le foto: se ne usa una copia dentro js/foto (strumenti/foto_js.py)
    const copie = () => window.ACQUA ? ACQUA : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'js/foto/home.js'; e.onload = () => ok(ACQUA); e.onerror = no; document.head.append(e) })
    const prendi = async () => { const io = ++pronto, n = stretta.matches ? 'telefono' : 'hero', im = new Image(), sa = new Image(); [im.src, sa.src] = location.protocol === 'file:' ? (await copie())[n] : [scatto.currentSrc, `images/home/${n}-maschera.webp`]; await Promise.all([im.decode(), sa.decode()]); if (io !== pronto) return; carica(0, im); carica(1, sa); L = LUOGO[n]; misura() }
    const misura = () => {
      const d = Math.min(1.5, devicePixelRatio || 1), W = hero.clientWidth, H = hero.clientHeight; acqua.width = Math.round(W * d); acqua.height = Math.round(H * d); g.viewport(0, 0, acqua.width, acqua.height); if (!L) return
      const k = Math.max(W / L.rapporto, H), w = W / (k * L.rapporto), h = H / k, [px, py] = stretta.matches ? [.5, 0] : [.76, .5]; g.uniform4f(U('taglio'), (1 - w) * px, (1 - h) * py, w, h); g.uniform4f(U('luogo'), L.x, L.riva, L.rapporto, L.orizzonte); g.uniform1i(U('foto'), 0); g.uniform1i(U('sagoma'), 1); parti()
    }
    const passo = ora => { if (scrollY > hero.clientHeight || document.hidden || !L) { acceso = false; return } g.uniform1f(U('t'), ora / 1000); g.drawArrays(g.TRIANGLES, 0, 3); requestAnimationFrame(passo) }, parti = () => { if (!acceso) { acceso = true; requestAnimationFrame(passo) } }
    const fuori = () => { acqua.style.display = 'none'; L = undefined }                    // senza foto il riflesso resta fermo
    try { await prendi() } catch { return fuori() } addEventListener('scroll', parti, { passive: true }); document.addEventListener('visibilitychange', parti); new ResizeObserver(misura).observe(hero); stretta.addEventListener('change', () => setTimeout(() => prendi().catch(fuori), 60))
  }
  scatto.decode().then(mare).catch(() => {})

  /* ---------- i quattro passi di C-01: la foto a sinistra segue il testo che si sta leggendo ---------- */
  const passi = [...document.querySelectorAll('.passi li')], immagini = [...document.querySelectorAll('.scena>*')]
  const centro = new IntersectionObserver(v => v.forEach(e => { if (!e.isIntersecting) return; const i = passi.indexOf(e.target); passi.forEach((p, k) => p.classList.toggle('qui', k === i)); immagini.forEach((m, k) => m.classList.toggle('su', k === i)) }), { rootMargin: '-49% 0px -49% 0px' }); passi.forEach(p => centro.observe(p))
  const sale = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); sale.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.sale').forEach(e => sale.observe(e))
})()

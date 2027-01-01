/* Our Philosophy: un giardino secco visto dall'alto. I solchi nella sabbia seguono la formula dell'acqua attorno ai sassi, x(1 - a²/(x²+y²)) = costante; l'ombra gira come in una meridiana.
   Tutto è calcolato dalla scheda grafica, pixel per pixel. Senza WebGL o senza JavaScript resta la fotografia della stessa scena (images/giardino-*.webp). */
(() => {
  const sale = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); sale.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.sale').forEach(e => sale.observe(e))

  const quieto = matchMedia('(prefers-reduced-motion:reduce)'), sez = document.querySelector('.corrente'), tela = document.getElementById('linee'), detto = sez.querySelector('.detto')
  const FRAMMENTO = `precision highp float;
uniform vec2 W; uniform vec3 S[3]; uniform vec3 L; uniform float passo, rastrello, D; uniform vec4 liscio;
float caso(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rumore(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(caso(i),caso(i+vec2(1,0)),f.x),mix(caso(i+vec2(0,1)),caso(i+vec2(1,1)),f.x),f.y); }
float nuvole(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rumore(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
// distanza dal centro di un sasso: 1 sul bordo. Il contorno è irregolare, diverso per ognuno
float bordo(vec2 p,vec3 s){ vec2 q=(p-s.xy)/s.z; float t=atan(q.y,q.x),k=s.z*.013/D; return length(q)/(.95+.05*sin(2.*t+k)+.028*sin(3.*t+k*2.3)+.012*sin(5.*t+k)); }
float alto(vec2 p,vec3 s){ float d=bordo(p,s); return d>=1.?0.:s.z*.6*pow(1.-pow(d,2.5),.56); }
float ruvido(vec2 p,vec3 s){ vec2 q=(p-s.xy)/s.z; return alto(p,s)+s.z*(.05*nuvole(q*2.6+s.z)+.012*nuvole(q*13.)); }
void main(){
  vec2 p=gl_FragCoord.xy;
  // la funzione di corrente e la sua pendenza
  float psi=p.x-S[0].x, vicino=1e5; vec2 g=vec2(1,0);
  for(int i=0;i<3;i++){ vec2 q=p-S[i].xy; float r=dot(q,q)+1.,a=S[i].z*1.07; a*=a; psi-=a*q.x/r; g-=a*vec2(q.y*q.y-q.x*q.x,-2.*q.x*q.y)/(r*r); vicino=min(vicino,(bordo(p,S[i])-1.)*S[i].z); }
  float mano=(nuvole(p/D*.006)-.5)*passo*.35, u=(psi+mano)/passo+.5, f=fract(u), v=length(g), w=clamp(v/passo*1.6,.1,.45);
  float solco=cos(3.14159*f)*smoothstep(0.,w,f)*smoothstep(0.,w,1.-f);
  float testo=smoothstep(liscio.x,liscio.y,p.x)*(1.-smoothstep(liscio.z,liscio.w,p.y)), fronte=W.y*(1.15-1.4*rastrello)+passo*(caso(vec2(floor(u),3.))*5.);
  float forza=testo*smoothstep(0.,passo*3.,p.y-fronte)*smoothstep(0.,passo*.5,vicino)*clamp(2.4-v*.8,.0,1.);
  vec2 grana=vec2(caso(floor(p/D*1.4)),caso(floor(p/D*1.4)+71.))-.5, dune=vec2(nuvole(p/D*.011),nuvole(p/D*.011+40.))-.5;
  vec3 N=normalize(vec3(solco*.5*forza*g/max(v,.001)+grana*mix(.07,.13,testo)+dune*.08,1.));
  float luce=max(dot(N,L)/L.z,0.); luce=luce>1.?1.+.36*(1.-exp(-(luce-1.)/.36)):luce;
  // l'ombra dei sassi: si risale verso il sole e si guarda quanto ci si avvicina
  float ombra=1.; vec2 dir=normalize(L.xy); float sale=L.z/length(L.xy), cov=0.; vec3 pietra=vec3(0.);
  float base0=0.; for(int i=0;i<3;i++) base0=max(base0,alto(p,S[i]));
  float lungo=S[0].z*.62/sale;
  for(int i=1;i<=34;i++){ float t=lungo*pow(float(i)/34.,1.4); vec2 q=p+dir*t; float h=0.; for(int j=0;j<3;j++) h=max(h,alto(q,S[j])); if(h>0.) ombra=min(ombra,.5+(base0+1.5*D+t*sale-h)/(t*.16+2.*D)); }
  ombra=smoothstep(0.,1.,ombra);
  vec3 sabbia=vec3(.868,.858,.826)*(.97+.06*nuvole(p/D*.004))*(.97+.05*caso(floor(p/D*1.4)+9.));
  float contatto=1.-.42*exp(-max(vicino,0.)/(S[0].z*.07));
  vec3 col=sabbia*(vec3(.47,.50,.53)*contatto*(1.+.55*dot(N.xy,vec2(-.3,.8)))+vec3(.53,.50,.47)*luce*ombra);
  for(int i=0;i<3;i++){
    float d=bordo(p,S[i]); if(d>1.02) continue; vec3 s=S[i]; float e=1.2*D, h=ruvido(p,s);
    vec3 n=normalize(vec3(h-ruvido(p+vec2(e,0),s),h-ruvido(p+vec2(0,e),s),e)); vec2 q=(p-s.xy)/s.z;
    float m=nuvole(q*3.+s.z), punti=caso(floor(p/D*.9)+s.z), vena=i==0?smoothstep(.022,.006,abs(q.y*.55+q.x*.8+.32+(nuvole(q*2.2)-.5)*.35))*smoothstep(.25,.6,nuvole(q*6.)):0.;
    vec3 tinta=i==0?vec3(.155,.168,.175):i==1?vec3(.40,.385,.36):vec3(.24,.27,.27);
    tinta*=.72+.6*m+.22*(punti-.5); tinta=mix(tinta,vec3(.62,.61,.58),vena*.75);
    float dif=max(dot(n,L),0.), lucido=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),22.);
    vec3 c=tinta*(vec3(.38,.42,.46)*(.45+.55*n.z)+vec3(1.75,1.66,1.52)*dif*ombra)+lucido*ombra*vec3(.17,.165,.15)+sabbia*.1*(1.-n.z)*tinta*2.;
    col=mix(col,c,clamp((1.-d)*s.z/D+.5,0.,1.));
  }
  gl_FragColor=vec4(col,1);
}`
  const gl = tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }), ferma = () => sez.classList.add('ferma'); if (!gl) return ferma()
  const pezzo = (tipo, testo) => { const s = gl.createShader(tipo); gl.shaderSource(s, testo); gl.compileShader(s); return s }, prog = gl.createProgram(), vs = pezzo(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'), fs = pezzo(gl.FRAGMENT_SHADER, FRAMMENTO)
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(fs)); return ferma() }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0)
  const U = n => gl.getUniformLocation(prog, n), u = { W: U('W'), S: U('S'), L: U('L'), passo: U('passo'), rastrello: U('rastrello'), D: U('D'), liscio: U('liscio') }
  tela.addEventListener('webglcontextlost', () => { vista = false; ferma() })

  const morbido = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }, MATTINO = 2.3                 // da dove viene la luce, in radianti: in alto a sinistra
  let W, H, vista = false, gira = false, inizio = 0, ultimo = 0, angolo = MATTINO + .75, cerca = null, centro = [0, 0], fatto = false
  const disegna = ora => {
    if (!vista) { gira = false; return }
    requestAnimationFrame(disegna); if (ora - ultimo < 30 || quieto.matches && fatto) return; const dt = Math.min(100, ora - ultimo); ultimo = ora; inizio ||= ora   // trenta immagini al secondo bastano: la luce è lenta
    const s = (ora - inizio) / 1000, p = quieto.matches ? 1 : morbido(s / 3.2), meta = quieto.matches ? MATTINO : cerca ?? MATTINO + .55 * Math.sin(s / 9 + 1.57)
    let scarto = (meta - angolo) % (Math.PI * 2); if (scarto > Math.PI) scarto -= Math.PI * 2; if (scarto < -Math.PI) scarto += Math.PI * 2; angolo += quieto.matches ? scarto : scarto * (1 - Math.exp(-dt / 700))
    const el = .5; gl.uniform3f(u.L, Math.cos(angolo) * Math.cos(el), Math.sin(angolo) * Math.cos(el), Math.sin(el)); gl.uniform1f(u.rastrello, p); gl.drawArrays(gl.TRIANGLES, 0, 3); fatto = true
  }
  new ResizeObserver(() => {
    W = tela.clientWidth; H = tela.clientHeight; if (!W) return; const D = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (W * H)), 2); tela.width = Math.round(W * D); tela.height = Math.round(H * D); gl.viewport(0, 0, tela.width, tela.height)
    const largo = W >= 900 || W > H * 1.3, sotto = largo ? 0 : detto.offsetTop + detto.offsetHeight, R = largo ? Math.min(W * .135, H * .25) : Math.min(W * .25, (H - sotto) * .25), X = W * (largo ? .68 : .47), Y = largo ? H * .53 : sotto + (H - sotto) * .56
    centro = [X, Y]; const sassi = [[X, Y, R], [X + R * 1.62, Y - R * 1.12, R * .4], [X - R * 1.22, Y + R * 1.3, R * .21]]
    gl.uniform2f(u.W, tela.width, tela.height); gl.uniform1f(u.D, D); gl.uniform1f(u.passo, (largo ? Math.max(17, W * .0125) : 15) * D); gl.uniform3fv(u.S, sassi.flatMap(([x, y, r]) => [x * D, (H - y) * D, r * D]))
    largo ? gl.uniform4f(u.liscio, W * .36 * D, W * .5 * D, 1e5, 2e5) : gl.uniform4f(u.liscio, -2, -1, (H - sotto - 60) * D, (H - sotto) * D); fatto = false
  }).observe(tela)
  new IntersectionObserver(e => { vista = e.at(-1).isIntersecting && !gl.isContextLost(); if (vista && !gira) { gira = true; requestAnimationFrame(disegna) } }).observe(sez)
  // il sole segue il puntatore: l'ombra cade dalla parte opposta
  sez.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || quieto.matches) return; const r = tela.getBoundingClientRect(), x = e.clientX - r.left - centro[0], y = centro[1] - (e.clientY - r.top); if (Math.hypot(x, y) > 40) cerca = Math.atan2(y, x) }, { passive: true })
  sez.addEventListener('pointerleave', () => { cerca = null })
})()

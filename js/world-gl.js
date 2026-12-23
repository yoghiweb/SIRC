/* SIRC V3 — scene fotografiche in 3D.
   Le fotografie originali vengono proiettate nello spazio:
   - tunnel: la parete e' un cilindro reale, la telecamera avanza lungo l'asse;
   - colata e tecnico: una mappa di profondita' separa primo piano e sfondo.
   I passaggi avvengono nella luce: i toni chiari "bruciano" per primi. */
(function () {
  'use strict';
  const VERT = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
varying vec2 p;
uniform sampler2D tT,tC,tCd,tM,tMd;
uniform vec4 fT,fC,fM;            // inquadratura: scala.xy, centro.xy
uniform float pT,pC,pM;           // avanzamento locale di ogni scena
uniform float kA,kB;              // passaggi tunnel>colata, colata>tecnico
uniform float time,alpha,res;
uniform vec2 mouse;
const vec2 ASP=vec2(1.7778,1.);

float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 fr(vec4 f,vec2 q){return (q-.5)*f.xy+f.zw;}

// Volo nel cilindro: un punto a raggio r sta a profondita' 1/r. Avanzando di d
// si guarda la parete che prima era a 1/r + d. Il fondo e' un piano a ZE.
vec2 bore(vec2 uv,float d){
  const float ZE=9.3; vec2 c=vec2(.702,.630);
  vec2 v=(uv-c)*ASP; float r=max(length(v),1e-4), z=ZE-d;
  float s=r<1./z ? r*z/ZE : 1./(1./r+d);
  return c+v/r*s/ASP;
}
vec3 tunnel(vec2 q){
  float e=smoothstep(0.,1.,pT);
  float rush=smoothstep(.70,1.,pT); rush*=rush;
  float d=1.15*pT*(.35+.65*e)+7.1*rush;
  float sp=.02+.9*rush;                       // scia di movimento, cresce con la velocita'
  vec2 uv=fr(fT,q);
  uv+=mouse*vec2(-.010,-.008)*smoothstep(0.,.15,pT)*length((uv-vec2(.702,.63))*ASP);
  float haze=noise(uv*vec2(26.,18.)+vec2(0.,time*1.1))-.5;
  uv.y+=haze*.0016*smoothstep(0.,.1,pT)*smoothstep(.75,.25,length((uv-vec2(.702,.63))*ASP));
  vec3 c=vec3(0.); float j=hash(q*913.)*step(.01,rush);
  for(int i=0;i<8;i++){ c+=texture2D(tT,clamp(bore(uv,max(0.,d-sp*(float(i)+j)/8.*step(.001,pT))),.001,.999)).rgb; }
  c/=8.;
  float gr=1./(9.3-d), r=length((uv-vec2(.702,.63))*ASP);
  float fl=.94+.06*noise(vec2(time*2.3,3.));
  c+=vec3(1.,.55,.2)*fl*(.10*smoothstep(0.,.3,pT)+.9*rush)*exp(-max(0.,r-gr)/(gr*1.6+.05));
  return c;
}
// Riproiezione con profondita': cerca il punto della foto che, spostato, cade qui.
vec2 warp(sampler2D dm,vec2 t,vec2 fp,float zoom,vec2 sh){
  vec2 s=t;
  for(int i=0;i<7;i++){
    float D=texture2D(dm,clamp(s,.002,.998)).r;
    vec2 n=fp+(t-sh*(D-.35)-fp)/(1.045+zoom*(.25+D));
    s=mix(s,n,.8);
  }
  return clamp(s,.001,.999);
}
vec3 colata(vec2 q){
  float rush=smoothstep(.76,1.,pC); rush*=rush;
  vec2 m=vec2(.572,.36);
  vec2 t=m+(fr(fC,q)-m)/(1.+2.6*rush);
  float hot=exp(-dot((t-vec2(.50,.68))*vec2(5.,2.6),(t-vec2(.50,.68))*vec2(5.,2.6)));
  t+=vec2(noise(t*vec2(40.,22.)+vec2(0.,time*1.6))-.5,noise(t*vec2(30.,20.)+vec2(7.,time*1.4))-.5)*.0026*hot;
  vec2 sh=vec2(mix(.034,-.034,pC),mix(-.012,.012,pC))+mouse*vec2(-.010,-.006);
  vec2 s=warp(tCd,t,vec2(.36,.56),mix(.0,.13,pC),sh);
  vec3 c=texture2D(tC,s).rgb;
  float L=lum(c);
  // il metallo scorre: la modulazione segue il getto e la bocca della siviera
  float jet=smoothstep(.62,.9,L)*smoothstep(.62,.58,s.x)*smoothstep(.48,.50,s.x);
  float cx=s.x+.055*(s.y-.45)*2.;
  c*=1.+jet*(noise(vec2(cx*95.,s.y*11.-time*2.6))-.5)*.34;
  c*=1.+smoothstep(.35,.8,c.r-c.b)*(noise(vec2(time*1.7,1.))-.5)*.10;
  return c+vec3(1.,.42,.12)*rush*.75;
}
vec3 tecnico(vec2 q){
  float rush=smoothstep(.70,1.,pM); rush*=rush;
  vec2 m=vec2(.861,.427);
  vec2 t=m+(fr(fM,q)-m)/(1.+9.*rush);
  vec2 sh=vec2(mix(-.030,.034,pM),.004)+mouse*vec2(-.010,-.006);
  vec2 s=warp(tMd,t,m,mix(.0,.12,pM),sh);
  vec3 c=texture2D(tM,s).rgb;
  return c*(1.-smoothstep(.80,.985,pM));
}
// La luce consuma la prima scena e rivela la seconda.
vec3 burn(vec3 a,vec3 b,float k){
  float la=lum(a), g=4.*k*(1.-k);
  vec3 ea=a*(1.+2.2*k)+vec3(1.,.62,.28)*k*k*1.1;
  vec3 eb=b*(1.+1.8*(1.-k))+vec3(1.,.55,.22)*(1.-k)*(1.-k)*.9;
  float w=smoothstep(0.,1.,clamp(k*1.7-.7*(1.-la),0.,1.));
  return mix(ea,eb,w)+vec3(1.,.5,.18)*g*.10;
}
void main(){
  vec3 c;
  if(kB>=1.) c=tecnico(p);
  else if(kB>0.) c=burn(colata(p),tecnico(p),kB);
  else if(kA>=1.) c=colata(p);
  else if(kA>0.) c=burn(tunnel(p),colata(p),kA);
  else c=tunnel(p);
  float mx=max(c.r,max(c.g,c.b));                  // alte luci: tinta conservata, poi bianco caldo
  if(mx>.82){float o=mx-.82; c*=(.82+.18*(1.-exp(-o*2.2)))/mx; 
    c=mix(c,vec3(1.,.70,.20),.62*(1.-exp(-o*1.1)));                  // arancio > oro > bianco, come il metallo
    c=mix(c,vec3(1.,.95,.82),1.-exp(-max(0.,lum(max(vec3(0.),vec3(o)))-.95)*1.1));}
  c+=(hash(p*res+fract(time)*61.)-.5)*.022*smoothstep(0.,.1,pT);
  gl_FragColor=vec4(c*alpha,alpha);
}`;

  window.createWorldGL = function (canvas, files) {
    const api = { ready: false, resize() {}, draw() {} };
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return api;
    let prog, U = {}, W = 0, H = 0, mobile = false, scale = 1, texReady = false;
    const images = [];

    function build() {
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      U = {};
      ['tT', 'tC', 'tCd', 'tM', 'tMd', 'fT', 'fC', 'fM', 'pT', 'pC', 'pM', 'kA', 'kB', 'time', 'alpha', 'res', 'mouse']
        .forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
    }
    function upload() {
      ['tT', 'tC', 'tCd', 'tM', 'tMd'].forEach((n, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, images[i]);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.uniform1i(U[n], i);
      });
      texReady = true;
    }
    function size() {
      const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.5) * scale;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    api.resize = (w, h, m) => { W = w; H = h; mobile = m; size(); };

    // Con doppio clic (file://) il browser vieta le foto esterne in WebGL: si usa la copia incorporata.
    const source = location.protocol === 'file:'
      ? new Promise((ok, ko) => {
          const s = document.createElement('script'); s.src = files.embed;
          s.onload = () => ok(files.names.map(n => window.SIRC_STILLS[n])); s.onerror = ko; document.head.appendChild(s);
        })
      : Promise.resolve(files.names.map(n => files.base + n));
    source.then(list => Promise.all(list.map((src, i) => new Promise((ok, ko) => {
      const im = new Image(); let tries = 0;
      im.onload = () => { images[i] = im; ok(); };
      im.onerror = () => { if (tries++ < 3) setTimeout(() => { im.src = src; }, 900 * tries); else ko(new Error(src)); };
      im.src = src;
    })))).then(() => { build(); upload(); api.ready = true; })
      .catch(e => console.warn('WebGL non disponibile, uso le fotografie:', e && e.message));

    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.ready = false; canvas.style.visibility = 'hidden'; });
    canvas.addEventListener('webglcontextrestored', () => { build(); upload(); size(); api.ready = true; });

    const clamp = x => Math.min(1, Math.max(0, x));
    let prev = 0, slow = 0, shown = null;
    api.draw = ({ sy, vh, now, mouse, inJourney, sections, frame }) => {
      const [, , T, C, M] = sections;
      const alpha = clamp((sy - (T.start - T.fade * vh)) / (T.fade * vh));
      const on = inJourney && alpha > 0 && texReady;
      if (on !== shown) { shown = on; canvas.style.visibility = on ? 'visible' : 'hidden'; }
      if (!on) { prev = 0; return; }
      // Se il dispositivo fatica, scende la risoluzione e non la fluidita'.
      if (prev) { slow = slow * 0.95 + (now - prev) * 0.05; if (slow > 26 && scale > 0.5) { scale *= 0.8; slow = 14; size(); } }
      prev = now;
      const pr = s => clamp((sy - s.start) / (s.end - s.start));
      const cut = (s, w) => clamp((sy - (s.start - w * vh)) / (2 * w * vh));
      const f4 = (u, s) => { const f = frame(s, pr(s)); gl.uniform4f(u, f.sx, f.sy, f.cx, f.cy); };
      f4(U.fT, T); f4(U.fC, C); f4(U.fM, M);
      gl.uniform1f(U.pT, pr(T)); gl.uniform1f(U.pC, pr(C)); gl.uniform1f(U.pM, pr(M));
      gl.uniform1f(U.kA, cut(C, 0.34)); gl.uniform1f(U.kB, cut(M, 0.34));
      gl.uniform1f(U.time, (now / 1000) % 600); gl.uniform1f(U.alpha, alpha); gl.uniform1f(U.res, canvas.height);
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return api;
  };
})();

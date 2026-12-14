// LOADER + REVEAL: darkness. Glowing dots gather into the lab's name while the page loads.
// Then the letters light up as windows, and the camera flies through the H into the site.
import * as T from 'three';
const clamp = t => Math.min(1, Math.max(0, t)), ease = t => t * t * t * (t * (t * 6 - 15) + 10), R = Math.random, PW = 2048, PH = 1024, FONT = s => `800 ultra-expanded ${s}px Anybody`;
export function makeOpening(still) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .01, 120), goal = new T.Vector2(); let half = 5, stack = null, ready = false, dots = null;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, sharp = canvas(PW, PH), soft = canvas(PW / 4, PH / 4), tS = new T.CanvasTexture(sharp), tG = new T.CanvasTexture(soft); tS.anisotropy = 8; tS.generateMipmaps = false; tS.minFilter = T.LinearFilter;
  const U = { uP: { value: 0 }, uLit: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uSize: { value: new T.Vector2(1, 1) }, uLine: { value: new T.Vector3() }, uS: { value: tS }, uG: { value: tG }, uOut: { value: 0 }, uGot: { value: 0 } };
  const add = { transparent: true, depthTest: false, depthWrite: false };
  // the dark wall: solid everywhere except the letters, which turn into openings
  const wall = new T.Mesh(new T.PlaneGeometry(90, 60), new T.ShaderMaterial({ ...add, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
    varying vec2 v;uniform vec2 uSize;uniform vec3 uLine;uniform sampler2D uS,uG;uniform float uP,uLit,uT,uOut,uGot;
    float g(float x,float c,float w,float a){float d=(x-c)/w;return a*exp(-d*d);}
    float beat(float x){return g(x,.2,.035,.13)+g(x,.28,.012,-.16)+g(x,.31,.015,1.)+g(x,.345,.014,-.3)+g(x,.55,.055,.26);}
    float f(float x){float k=(x+uLine.x)/(2.*uLine.x);return uLine.z*(beat(k*2.2-.1)*step(k*2.2-.1,1.)*step(0.,k*2.2-.1)+beat(k*2.2-1.1)*step(1.1,k*2.2));}
    void main(){vec2 uv=v/uSize+.5;float in1=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.)*uGot,m=texture2D(uS,uv).a,w=max(fwidth(m),.004);m=smoothstep(.5-w,.5+w,m)*in1;
      float halo=texture2D(uG,uv).a*in1;vec3 c=vec3(.016,.034,.031)+vec3(.03,.07,.06)*exp(-dot(v,v)*.035);
      float form=smoothstep(.35,1.,uP);c+=(vec3(.16,.40,.34)*(form*.4+uLit*1.)+vec3(.9,.95,.86)*uLit*.3)*halo*(1.-uOut*.92);
      float X=mix(-uLine.x,uLine.x,uP),h=uLine.x*.004,d=9.;vec2 p=vec2(v.x,v.y-uLine.y),a=vec2(clamp(p.x-h*7.,-uLine.x,X),0.);a.y=f(a.x);
      if(abs(p.y)>uLine.z*1.25)d=abs(p.y)-uLine.z*.2;else for(int i=-6;i<8;i++){vec2 b=vec2(clamp(p.x+h*float(i),-uLine.x,X),0.);b.y=f(b.x);vec2 e=b-a;d=min(d,length(p-a-e*clamp(dot(p-a,e)/(dot(e,e)+1e-7),0.,1.)));a=b;}
      float px=fwidth(v.y),ww=uLine.x*.0026,on=(1.-uLit)*step(.002,uP);vec3 red=vec3(1.,.30,.17);c+=red*(1.-smoothstep(ww,ww+px*1.5,d))*on+red*exp(-d*d/(uLine.x*uLine.x*.0006))*.22*on;
      float hd=length(p-vec2(X,f(X)));c+=vec3(1.,.55,.4)*exp(-hd*hd/(uLine.x*uLine.x*.0005))*on;
      gl_FragColor=vec4(c,1.-m*uLit);}` })); wall.renderOrder = 0; wall.frustumCulled = false; scene.add(wall);
  const point = (frag, vert, n, at) => { const geo = new T.BufferGeometry(); for (const k in at) geo.setAttribute(k, new T.BufferAttribute(at[k], at[k].length / n)); const m = new T.Points(geo, new T.ShaderMaterial({ ...add, blending: T.AdditiveBlending, uniforms: U, vertexShader: vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; };
  // far dust, so the dark has depth
  { const n = 1400, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(R() - .5) * 26, (R() - .5) * 18, R() * 9.5], i * 3); s[i] = R(); }
    point('varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.55,.80,.72)*a*smoothstep(.5,0.,d),1.);}', 'attribute float seed;uniform float uT,uPx,uOut;varying float a;void main(){vec3 p=position;p.x+=sin(uT*.2+seed*40.)*.3;p.y+=cos(uT*.17+seed*70.)*.3;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;a=(.10+.4*seed*seed)*(1.-uOut)*smoothstep(.1,1.,-v.z);gl_PointSize=clamp(uPx*(8.+seed*14.)/max(.3,-v.z),1.,uPx*9.);}', n, { position: p, seed: s }); }
  function write() { const lines = stack ? ['AI-', 'HSEAS'] : ['AI-HSEAS'], g = sharp.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PW, PH); g.font = FONT(200); const wide = Math.max(...lines.map(l => g.measureText(l).width)), fs = 200 * Math.min(1720 / wide, 400 / 200 * (stack ? 1 : 2)); g.font = FONT(fs); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; const w = wide * fs / 200, x0 = (PW - w) / 2, cap = g.measureText('H').actualBoundingBoxAscent, step = cap * 1.24, top = (PH - cap - step * (lines.length - 1)) / 2;
    lines.forEach((l, i) => g.fillText(l, x0, top + cap + step * i)); const before = g.measureText(stack ? '' : 'AI-').width, hw = g.measureText('H').width, row = stack ? 1 : 0, gx = x0 + before + hw / 2, gy = top + step * row + cap * .5;
    const s = soft.getContext('2d'); s.clearRect(0, 0, PW / 4, PH / 4); for (const b of [34, 16, 7]) { s.shadowColor = 'rgba(255,255,255,.55)'; s.shadowBlur = b; s.shadowOffsetX = PW; s.drawImage(sharp, -PW, 0, PW / 4, PH / 4); } tS.needsUpdate = tG.needsUpdate = true;
    const data = g.getImageData(0, 0, PW, PH).data, hit = []; for (let y = 0; y < PH; y += 3) for (let x = 0; x < PW; x += 3) if (data[(y * PW + x) * 4 + 3] > 130) hit.push(x, y);
    // aim for the solid middle of the H bar: look up and down from its centre for the ink
    let ya = gy, yb = gy; const ink = y => data[((y | 0) * PW + (gx | 0)) * 4 + 3] > 130; while (ink(ya) && ya > 1) ya--; while (ink(yb) && yb < PH - 1) yb++; const goalPx = [gx / PW - .5, .5 - (ya + yb) / 2 / PH, w / PW, cap / PH, step / PH];
    const n = stack ? 9000 : 30000, to = new Float32Array(n * 3), from = new Float32Array(n * 3), seed = new Float32Array(n); for (let i = 0; i < n; i++) { const j = (R() * hit.length / 2 | 0) * 2; to.set([(hit[j] + R() * 3) / PW - .5, .5 - (hit[j + 1] + R() * 3) / PH, R() < .55 ? 0 : R()], i * 3); const a = R() * 6.283, r = 1.5 + Math.pow(R(), .6) * 8; from.set([Math.cos(a) * r, Math.sin(a) * r * .5, R() * 11 - 2.5], i * 3); seed[i] = R(); }
    if (dots) { scene.remove(dots); dots.geometry.dispose(); dots.material.dispose(); }
    dots = point('varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*(smoothstep(.5,.12,d)+.25*smoothstep(.5,0.,d)),1.);}', `attribute vec3 from;attribute float seed;uniform float uP,uT,uPx,uOut,uLit;uniform vec2 uSize;uniform vec3 uLine;varying vec3 c;
      void main(){float t=clamp(uP*1.75-seed*.35-(position.x+.5)*.38,0.,1.);t=1.-pow(1.-t,3.);vec3 a=from;float an=uT*.16+(1.-t)*1.2+length(from.xy)*.12;a.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*vec2(a.x,a.y*1.4);a.y*=.72;
        vec3 b=vec3(position.xy*uSize,position.z*uSize.x*.045);vec3 p=mix(a,b,t);p+=vec3(sin(p.y*1.9+uT+seed*6.),cos(p.x*1.6+uT*.8+seed*5.),sin(p.x+p.y+uT))*.5*t*(1.-t)*2.;
        float wave=exp(-pow((position.x-mix(-.65,.65,fract(uT*.42)))*16.,2.))*t;p.z+=wave*.22;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float D=-v.z;vec3 cool=mix(vec3(.30,.66,.58),vec3(.90,1.,.93),seed*.9+.1);c=mix(cool*.75,cool,t);c=mix(c,vec3(1.,.34,.2)*1.5,wave);c*=(.85+.15*t+uLit*.2)*(1.-uOut)*smoothstep(.05,.8,D);
        gl_PointSize=clamp(uPx*(mix(26.,21.,t)+seed*9.+wave*10.)/max(.2,D),1.2,uPx*14.);}`, n, { position: to, from, seed }); dots.renderOrder = 2; ready = true; U.uGot.value = 1; dots.userData = goalPx; fitText(); }
  function fitText() { if (!ready) return; const [x, y, w, cap, step] = dots.userData, W = half * 2 * (stack ? .86 : .80) / w; U.uSize.value.set(W, W * PH / PW); goal.set(x * W, y * W * PH / PW); const low = -(cap + (stack ? step : 0)) / 2 * W * PH / PW; U.uLine.value.set(w * W / 2, low - (stack ? 1. : 1.15) * Math.min(1, half / 4), Math.min(.5, half * .13)); }
  const fonts = Promise.race([document.fonts.load(FONT(100), 'AI-HSEAS'), new Promise(f => setTimeout(f, 2500))]); fonts.then(() => { if (dots === null && stack !== null && !gone) write(); }); let gone = false;
  return { scene, cam,
    size(aspect, height) { cam.aspect = aspect; cam.updateProjectionMatrix(); half = aspect * 3.153; U.uPx.value = height / 900 * (aspect < .9 ? 1.25 : 1); const s = aspect < .9; if (s !== stack) { stack = s; if (ready) write(); } fitText(); },
    set(p, open, t) { U.uP.value = still ? 1 : p; U.uT.value = t; const fly = ease(clamp((open - .16) / .62)), z = 10 * Math.pow(.012, fly), aim = 1 - Math.pow(1 - fly, 3), sway = (1 - aim) * (still ? 0 : 1); U.uLit.value = clamp(open / .2) ** 2; U.uOut.value = clamp((open - .42) / .3);
      const k = Math.min(1, half / 5);   // the sway shrinks with the screen, so the name stays whole on phones
      cam.position.set(goal.x * aim + Math.sin(t * .4) * 1.1 * k * sway, goal.y * aim + Math.cos(t * .33) * .4 * k * sway, z + (1 - p) * 1.6 * sway); cam.lookAt(goal.x * aim, goal.y * aim, 0); cam.rotateZ(Math.sin(fly * Math.PI) * -.10); },
    dispose() { gone = true; scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); tS.dispose(); tG.dispose(); } };
}

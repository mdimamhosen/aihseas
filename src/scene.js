// THE STORY: one cloud of particles becomes each field's signal while normal page scroll moves the camera.
import * as T from 'three'; import { makeShapes } from './shapes.js'; import { makeOpening } from './loader.js'; import { makeBackdrop } from './rays.js'; import { makeVoice } from './voice.js';
const html = document.documentElement, q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion:reduce)').matches, stage = document.getElementById('stage');
html.classList.add('gl');   // shows the canvas, so it can be measured
let VW = stage.clientWidth || innerWidth, VH = stage.clientHeight || innerHeight; const portrait = () => VW / VH < .9;
const L = T.MathUtils.lerp, C = T.MathUtils.clamp, S = T.MathUtils.smoothstep, $ = i => document.getElementById(i), breathe = () => new Promise(f => setTimeout(f, 16));
let small = Math.min(VW, VH) < 600, stack = portrait();
const skip = !html.classList.contains('loading');

/* ---------- one entry per chapter. m = phone. cam = where we stand, look = what we look at ---------- */
const CH = [
  { bg: '#dce6da', fg: '#12231f', grid: '#8fb3a2', ga: .5, add: 0, cam: [-1.1, .35, 10.9], look: [0, 0, 0], m: { cam: [0, -.6, 15.5], look: [0, -.6, 0] } },
  { bg: '#f1d5d0', fg: '#3a1216', grid: '#d9918c', ga: .75, add: 0, cam: [-5.2, 3.3, 8.4], look: [.1, -1.25, -.2], cap: [-.7, -.72, .85, .62], m: { cam: [-4.6, 5.6, 13], look: [.2, -2.1, 0], cap: [0, -.8, 1.6, .6] } },
  { bg: '#171038', fg: '#f7ead2', grid: '#171038', ga: 0, add: 1, cam: [5.4, 4.3, 9.6], look: [1.3, -1.5, -1.2], cap: [.55, -.66, .72, .68], m: { cam: [4.2, 7.4, 15.5], look: [.2, -4.7, -1], cap: [0, -.65, 1.6, .75] }, scrim: .45 },
  { bg: '#2d3a30', fg: '#fff3da', grid: '#2d3a30', ga: 0, add: .75, cam: [0, -.2, 9], look: [0, .55, -8], m: { cam: [0, .2, 10], look: [0, -.2, -8], cap: [0, -.85, 1.6, .5] }, cap: [-.6, -.82, .8, .5], scrim: .72 },
  { bg: '#0e1417', fg: '#e6ece9', grid: '#0e1417', ga: 0, add: 1, cam: [.6, 1.9, 9.6], look: [0, -1.5, -6], m: { cam: [.3, 3.4, 11.5], look: [0, -3.4, -5], cap: [0, -.8, 1.6, .6] }, cap: [-.75, -.72, .85, .6], scrim: .6 },
  { bg: '#dce6da', fg: '#12231f', grid: '#8fb3a2', ga: .5, add: 0, cam: [0, -.9, 10], look: [0, -.9, 0], m: { cam: [0, -.9, 12], look: [0, -.9, 0] } } ];
// quiet zone behind each caption, in screen units from -1 to 1: centre x, centre y, half width, half height
const NONE = [0, -3, .6, .6], zone = (c, ph) => VH < 520 && !ph ? c === CH[2] ? [.62, -.4, .85, 1.2] : c === CH[5] ? NONE : [-.8, -.6, c === CH[0] ? .85 : 1, .8] : (ph ? c.m.cap : c.cap) || NONE, va4 = (o, a, b, t) => o.set(L(a[0], b[0], t), L(a[1], b[1], t), L(a[2], b[2], t), L(a[3], b[3], t));
const colour = h => new T.Color().setStyle(h, T.LinearSRGBColorSpace); CH.forEach(c => { c.BG = colour(c.bg); c.FG = colour(c.fg); c.GR = colour(c.grid); });

let r; try { r = new T.WebGLRenderer({ canvas: $('stage'), antialias: !small, powerPreference: 'high-performance' }); } catch (e) { clearTimeout(window.__net); window.__plain(); throw e; }   // no 3D on this device: show the plain page
 r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace;   // colours below are already screen colours
const cam = new T.PerspectiveCamera(38, 1, .1, 120), back = makeBackdrop(r, small), voice = makeVoice(), paper = skip ? null : makeOpening(still);
let cloud, U = { uP: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uIn: { value: 1 }, uAdd: { value: 0 }, uSpec: { value: voice.tex }, uRow: { value: 0 }, uRay: { value: back.rayTex }, uRes: { value: new T.Vector2() }, uSmall: { value: small ? 1 : 0 }, uFit: { value: 1 }, uWay: { value: new T.Vector4(-1, .74, -.5, 1.5) }, uEnd: { value: 9 }, uHot: { value: -1 }, uCap: { value: new T.Vector4(0, 0, .01, .01) } };
let ratio = Math.min(devicePixelRatio, small ? 1.25 : 1.75);
function size() { VW = stage.clientWidth || innerWidth; VH = stage.clientHeight || innerHeight;
  { const m = CH[0].m, up = C((800 - VH) * .4, 0, 62) * 2 * Math.tan(cam.fov * Math.PI / 360) * 15.5 / VH; m.cam[1] = m.look[1] = -.6 - up; }   // short phones: the name moves up to make room
  r.setPixelRatio(ratio); r.setSize(VW, VH, false); cam.aspect = VW / VH; cam.updateProjectionMatrix(); const w = r.domElement.width, h = r.domElement.height; back.size(w, h); U.uPx.value = h / 900; U.uRes.value.set(w, h); paper?.size(cam.aspect, r.domElement.height);
  U.uFit.value = portrait() ? C(cam.aspect * 10.7 * .91 / 4.5, .6, 1.6) : Math.min(1, cam.aspect * 7.57 * .9 / 10.6);   // the name always fits the screen
  if (cloud && ((Math.min(VW, VH) < 600) !== small || portrait() !== stack)) { small = Math.min(VW, VH) < 600; stack = portrait(); U.uSmall.value = +small; const old = cloud.children[0]; makeCloud(); old.geometry.dispose(); old.material.dispose(); } }
// phones hide and show the address bar while you scroll: that must not rebuild the picture
addEventListener('resize', () => { if (stage.clientWidth !== VW || Math.abs(stage.clientHeight - VH) > 130) size(); }); size();
let calm = 0, avg = .016, level = 0;
function lighten() { level++; calm = 45; avg = .016; if (ratio > 1) { ratio = Math.max(1, ratio - .4); size(); } else if (cloud && cloud.children[0].geometry.drawRange.count === Infinity) { const g = cloud.children[0].geometry; g.setDrawRange(0, Math.round(g.attributes.position.count * .62)); } else if (ratio > .7) { ratio = .7; size(); } else back.plain = true; }
 clearTimeout(window.__net); if (skip) html.classList.remove('loading');

function makeCloud() { const N = small ? 24000 : 84000, P = small ? 6000 : 17000, { out, kind, seed } = makeShapes(N, P, stack), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(out[0], 3)); out.slice(1).forEach((a, i) => g.setAttribute('s' + (i + 1), new T.BufferAttribute(a, 3))); g.setAttribute('kind', new T.BufferAttribute(kind, 1)); g.setAttribute('seed', new T.BufferAttribute(seed, 1));
  const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: `
  attribute vec3 s1,s2,s3,s4,s5;attribute float kind,seed;uniform float uP,uT,uPx,uIn,uRow,uSmall,uFit,uEnd,uHot;uniform vec4 uWay;uniform vec4 uCap;uniform sampler2D uSpec;varying vec4 vC;varying float vDust,vPen;
  float run(float x,float v){return mod(x+10.+uT*v,20.)-10.;}
  float g(float x,float c,float w,float a){float d=(x-c)/w;return a*exp(-d*d);}
  float ecg(float x){x=fract(x);return g(x,.2,.035,.13)+g(x,.28,.012,-.16)+g(x,.31,.015,1.)+g(x,.345,.014,-.3)+g(x,.55,.055,.26);}
  vec3 flow(vec3 p){return vec3(sin(p.y*1.7+uT*.5)+cos(p.z*1.3-uT*.4),sin(p.z*1.5+uT*.45)+cos(p.x*1.1+uT*.3),sin(p.x*1.6-uT*.35)+cos(p.y*1.4+uT*.5))*.5;}
  float st(float a){float t=clamp((uP-a)*1.6-seed*.6,0.,1.);return t*t*(3.-2.*t);}
  void main(){float pen=step(.5,kind)*step(kind,1.5),dust=step(1.5,kind);float a=st(0.),b=st(1.),c=st(2.),d=st(3.),e=st(4.);
    float w0=1.-a,w1=a*(1.-b),w2=b*(1.-c),w3=c*(1.-d),w4=d*(1.-e),w5=e;
    // hero: one line, then four. Each branch carries its own field's signal
    vec3 p0=position;float ch=min(3.,floor(seed*4.)),split=0.,beat=0.,cut=1.;if(pen>.5){float k=p0.x*.314159,X=run(p0.x,1.7);split=smoothstep(uWay.z,uWay.w,X);
      float own=ch<.5?ecg(p0.x*.15)*.5:ch<1.5?sin(k*52.)*.2*pow(abs(sin(k*4.)*sin(k*7.+1.)),.8):ch<2.5?sin(k*4.)*.13+sin(k*9.+1.)*.07:.17*clamp(sin(k*7.)*4.,-1.,1.);
      p0.y+=mix(ecg(p0.x*.15)*.62,own+uWay.x-ch*uWay.y-position.y,split);p0.x=X;cut=1.-smoothstep(uEnd-.35,uEnd,X);}
    else{p0.y=(p0.y-1.5)*uFit+1.5;p0.x*=uFit;beat=max(0.,ecg((p0.x-uT*1.7)*.15));p0.y+=beat*.08;p0.z+=beat*.5+sin(p0.x*1.3+uT*.8)*.04;}
    float lane=abs(s1.z);vec3 p1=s1;p1.y=ecg(s1.x*.2+(1.-pen)*s1.z*.012)*2.15*mix(exp(-lane*lane*.11),1.,pen)-.5;if(pen<.5)p1.y+=sin(s1.z*2.+s1.x*.6)*.03;p1.x=run(s1.x,1.5);
    float sq=(s2.x+5.6)/11.2*64.-.5,sf=fract(sq);sf=sf*sf*(3.-2.*sf);float sp=texture2D(uSpec,vec2((floor(sq)+sf+.5)/64.,uRow-s2.y*.95)).r;vec3 p2=vec3(s2.x,sp*2.5*(1.-s2.y*.35)-1.7+pen*.02,s2.z);
    vec3 p3=s3;if(pen>.5){p3.z=8.-mod(8.-s3.z+uT*1.3,34.);float off=(seed-.5)*.62;p3.x=sin(p3.z*.33)*2.3+sin(p3.z*.15+1.)*1.8+off;p3.y=-2.1+sin(p3.z*5.+seed*9.+uT*2.)*.012;}
    if(dust>.5){p3.x+=sin(uT*.35+seed*40.)*.8;p3.y=mod(p3.y+1.8+uT*.07*(seed-.2)+sin(uT*.4+seed*17.)*.2,6.5)-1.8;}
    vec3 p4=s4;if(pen>.5){p4.z=5.5-mod(5.5-s4.z+uT*1.6,34.);p4.x=1.3*sin((5.-p4.z)*.28)+(seed-.5)*.16;}
    vec3 p5=s5;p5.y+=ecg(s5.x*.15)*.75;p5.x=run(s5.x,1.4);
    vec3 p=p0;p=mix(p,p1,a);p=mix(p,p2,b);p=mix(p,p3,c);p=mix(p,p4,d);p=mix(p,p5,e);
    float mid=4.*(a*(1.-a)+b*(1.-b)+c*(1.-c)+d*(1.-d)+e*(1.-e));p+=flow(p*1.1+seed)*mid*mix(.75,.22,pen);p+=normalize(flow(p0*.7+seed*6.)+1e-3)*(1.-uIn)*(1.5+seed*4.);
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float D=-v.z;
    vec3 ink=vec3(.07,.137,.122),red=vec3(.84,.228,.122);
    vec3 c0=mix(ink,vec3(.09,.25,.22),smoothstep(.6,1.,seed));float deep=step(.09,-position.z)*(1.-pen);c0=mix(c0,vec3(.50,.64,.57),deep);c0=mix(c0,red,smoothstep(.12,.6,beat)*(1.-deep*.5));vec3 c1=mix(vec3(.42,.10,.13),vec3(.66,.26,.27),lane*.2);vec3 c5=red;
    float hgt=clamp(sp*1.25,0.,1.);vec3 c2=mix(vec3(.21,.16,.50),vec3(.74,.22,.46),smoothstep(0.,.45,hgt));c2=mix(c2,vec3(1.,.74,.30),smoothstep(.4,.95,hgt));
    float bank=smoothstep(-2.1,-1.1,p3.y);vec3 c3=mix(vec3(.42,.47,.36),vec3(.93,.76,.47),bank);
    float dist=length(p4.xz-vec2(0.,5.)),ring=mod(uT*9.,46.),hit=exp(-pow((dist-ring)*.55,2.))+.35*exp(-max(0.,ring-dist)*.22)*step(dist,ring);vec3 c4=mix(vec3(.26,.34,.36),vec3(.80,.90,.87),clamp((p4.y+2.)*.28+hit,0.,1.));
    float a0=.92,a1=.62*exp(-lane*.16),a2=.42+hgt*.8,a3=.55*smoothstep(32.,9.,D),thing=step(.1,kind)*step(kind,.4),a4=(.46+hit*.7+thing*.35)*smoothstep(60.,14.,D),a5=.9;c4=mix(c4,vec3(.97,.95,.86),thing*.65);a1*=smoothstep(10.,8.8,abs(p1.x));
    vec3 col=c0*w0+c1*w1+c2*w2+c3*w3+c4*w4+c5*w5;float al=a0*w0+a1*w1+a2*w2+a3*w3+a4*w4+a5*w5;
    if(pen>.5){vec3 hot=mix(red,vec3(1.,.36,.2),w2+w3+w4),tone=ch<.5?red:ch<1.5?vec3(.27,.18,.62):ch<2.5?vec3(.55,.39,.06):ink;col=mix(hot,tone,split*w0);al=mix(.95,.9*smoothstep(44.,12.,D),w3+w4);al*=mix(1.,cut,w0);}
    vDust=dust*w3;vPen=pen;vec2 cq=(gl_Position.xy/gl_Position.w-uCap.xy)/uCap.zw;al*=.06+.94*smoothstep(.55,1.05,length(cq));
    al*=smoothstep(.3,1.6,D)*uIn;vC=vec4(col,al);
    float sz=1.9*w0+1.9*w1+2.9*w2+2.0*w3+(2.3+thing*.6)*w4+2.2*w5;sz*=mix(.75+seed*.6,1.5,pen);if(pen>.5)sz*=1.+w0*split*(abs(ch-uHot)<.5?1.:.22);else sz*=1.+w0*.5;if(dust>.5)sz=mix(sz,1.4+seed*seed*seed*6.,w3);
    gl_PointSize=clamp(uPx*sz*11./D*mix(1.,1.25,uSmall),1.,uPx*16.);}`, fragmentShader: `
  varying vec4 vC;varying float vDust,vPen;uniform float uAdd;uniform sampler2D uRay;uniform vec2 uRes;void main(){float d=length(gl_PointCoord-.5);float a=vC.a*smoothstep(.5,.28,d);vec3 c=vC.rgb;
    if(vDust>.01){float b=dot(texture2D(uRay,gl_FragCoord.xy/uRes).rgb,vec3(.5,.4,.1));c=mix(c,vec3(1.,.88,.62),vDust);a=mix(a,smoothstep(.5,.05,d)*(.03+smoothstep(.12,.6,b)*.9),vDust);}
    gl_FragColor=vec4(c*a,a*(1.-uAdd*(1.-vPen*.9)));}` });
  cloud = new T.Scene(); const pts = new T.Points(g, m); pts.frustumCulled = false; cloud.add(pts); }

/* ---------- scroll ---------- */
const secs = [...document.querySelectorAll('#story .ch')], caps = secs.map(s => s.firstElementChild), story = $('story'); let tops = [], hs = [], end = 0;
const measure = () => { tops = secs.map(s => s.offsetTop + story.offsetTop); hs = secs.map(s => s.offsetHeight); end = story.offsetTop + story.offsetHeight; }; measure(); new ResizeObserver(measure).observe(document.body);
const prog = () => { const y = scrollY; let p = 0; for (let i = 0; i < secs.length - 1; i++) { const t = (y - tops[i]) / hs[i]; if (t >= 0) p = i + S(Math.min(1, t), .3, .98); } return p; };
let mx = 0, my = 0, tx = 0, ty = 0; addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; });

/* ---------- the four signals in the opening: HTML links that sit at the end of their own lines ---------- */
const ways = [...document.querySelectorAll('.hero .ways a')], full = document.querySelector('.hero .full'), v4 = new T.Vector3();
ways.forEach((a, i) => { a.onpointerenter = a.onfocus = () => U.uHot.value = i; a.onpointerleave = a.onblur = () => U.uHot.value = -1; });
function placeWays(ph) { const W = VW, H = VH, w = U.uWay.value; ph ? w.set(-.95, .62, -2.3 * cam.aspect / .46, -.75) : w.set(-1.02, .76, -.7, 1.5);
  const edge = (px, y) => { v4.set(px / W * 2 - 1, 0, .5).unproject(cam).sub(cam.position); const k = -cam.position.z / v4.z; return cam.position.x + v4.x * k; };
  if (ph) { v4.set(0, 0, .05).project(cam); const zero = v4.y; v4.set(0, 1, .05).project(cam); const floor = (1 - (full.offsetTop - 30) / H * 2 - zero) / (v4.y - zero); w.y = C((w.x - floor) / 3, .3, .62); }   // the four lines end above the lab's full name
  const wide = Math.max(...ways.map(a => a.offsetWidth)), pad = W - ways[0].parentElement.getBoundingClientRect().right, x = edge(W - pad - wide - 14); U.uEnd.value = L(edge(-40), x, T.MathUtils.smootherstep(drawn, 0, 1));
  ways.forEach((a, i) => { v4.set(x, w.x - i * w.y, .05).project(cam); a.style.transform = `translateY(${((.5 - v4.y / 2) * H - a.offsetHeight / 2).toFixed(1)}px)`; }); }

/* ---------- microphone ---------- */
const mic = $('mic'), note = $('micnote'), idle = note.textContent; if (navigator.mediaDevices?.getUserMedia) mic.parentElement.hidden = false;
const quiet = msg => { voice.stop(); mic.textContent = 'Say something'; mic.setAttribute('aria-pressed', 'false'); note.textContent = msg || idle; };
mic.onclick = async () => { if (mic.getAttribute('aria-pressed') === 'true') return quiet(); mic.setAttribute('aria-pressed', 'true'); mic.textContent = 'Stop listening'; note.textContent = 'Waiting for permission.'; try { if (await voice.start()) note.textContent = 'Listening. Low sounds rise on the left, high sounds on the right.'; } catch { quiet('The microphone is not available, so this is a made-up phrase.'); } };
document.addEventListener('visibilitychange', () => { if (document.hidden && mic.getAttribute('aria-pressed') === 'true') quiet(); });

/* ---------- frame ---------- */
let waiting = skip, load = 0, shown = 0, open = skip ? 1 : 0, cur = null, last = performance.now(), time = 0, drawn = skip || still ? 1 : 0, done = skip, fgWas = ''; const P0 = new T.Vector3(), P1 = new T.Vector3(), mix = new T.Color(), va = (a, o) => o.set(a[0], a[1], a[2]);
function finish() { done = true; html.classList.remove('loading', 'opening'); html.classList.add('shown'); html.style.overflow = ''; paper?.dispose(); }
function frame(now) { requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return;
  if (open < 1) { shown = q.has('hold') ? +q.get('hold') : Math.min(load, shown + dt / 2.7); const n = Math.round(shown * 100); $('pct').textContent = n; $('load').setAttribute('aria-valuenow', n);
    if (q.has('open') && load === 1) { open = +q.get('open'); shown = 1; html.classList.add('opening'); } else if (shown >= 1) { if (!open) html.classList.add('opening'); open = still ? 1 : Math.min(1, open + dt / 3); if (!done && open > .79) finish(); } }
  else if (scrollY > end) { if (voice.live()) quiet(); return; }  // story is off screen: stop drawing
  if (load === 1 || shown > .2) { if (calm > 0) calm--; else if (raw < .6) { avg += (raw - avg) * .08; if (avg > .027 && level < 5) lighten(); } }   // slow device: fewer pixels, then fewer dots
  if (!still) time += dt; U.uT.value = still ? 2.2 : time; const goal = prog(); cur = cur === null ? goal : cur + (goal - cur) * (still ? 1 : 1 - Math.exp(-dt * 5.5)); if (still) cur = Math.round(cur);
  const i = Math.min(CH.length - 2, Math.floor(cur)), t = cur - i, ph = portrait(), A = CH[i], B = CH[i + 1], a = ph ? A.m : A, b = ph ? B.m : B, k = still ? 1 : 1 - Math.exp(-dt * 4); mx += ((still ? 0 : tx) - mx) * k; my += ((still ? 0 : ty) - my) * k;
  const s = T.MathUtils.smootherstep(t, 0, 1); P0.copy(va(a.cam, P0)).lerp(va(b.cam, P1), s); const env = C(1 - Math.abs(cur - 3) * 1.25, 0, 1), env2 = S(env, 0, .9); cam.position.copy(P0); cam.position.x += mx * L(.7, 2.2, env2); cam.position.y -= my * .5; cam.position.z += (1 - S(open, 0, 1)) * 2.5 - (cur - 3) * env2 * 2.4;
  P0.copy(va(a.look, P0)).lerp(va(b.look, P1), s); if (cur < 1 && !still) cam.position.x += Math.sin(time * .35) * .45 * (1 - cur); cam.lookAt(P0); cam.updateMatrixWorld(); if (done) drawn = Math.min(1, drawn + dt / 1.9); if (cur < .5) placeWays(ph);
  back.U.uBg.value.copy(A.BG).lerp(B.BG, t); back.U.uGrid.value.copy(A.GR).lerp(B.GR, t); back.U.uGA.value = L(A.ga, B.ga, t); back.U.uShift.value = still ? 0 : time * .35 * C(1 - Math.abs(cur - 1), 0, 1);
  U.uP.value = cur; U.uAdd.value = L(A.add, B.add, t); U.uIn.value = S(open, .1, 1); if (Math.abs(cur - 2) < 1) { if (!still) voice.tick(dt); U.uRow.value = voice.row(); } else if (voice.live() || mic.getAttribute('aria-pressed') === 'true') quiet();
  r.clear(); if (cloud && load === 1) { back.draw(cam, env2, ph); r.render(cloud, cam); if (waiting) { waiting = false; requestAnimationFrame(() => html.classList.remove('wait')); setTimeout(() => html.style.removeProperty('--back'), 900); } } if (!done) { r.clearDepth(); paper.set(shown, open, still ? 0 : time); r.render(paper.scene, paper.cam); }
  { const bg = back.U.uBg.value, lum = c => .2126 * c.r ** 2.2 + .7152 * c.g ** 2.2 + .0722 * c.b ** 2.2 + .05, ratioTo = c => { const x = lum(c) / lum(bg); return x > 1 ? x : 1 / x; }; mix.copy(t < .02 || (t < .98 && ratioTo(A.FG) > ratioTo(B.FG)) ? A.FG : B.FG); }   // always the text colour that reads best right now
  const fg = '#' + mix.getHexString(T.LinearSRGBColorSpace); if (fg !== fgWas) html.style.setProperty('--fg', fgWas = fg); va4(U.uCap.value, zone(A, ph), zone(B, ph), s); html.style.setProperty('--shade', env2.toFixed(3)); html.style.setProperty('--scrim', L(A.scrim || 0, B.scrim || 0, t).toFixed(3));
  caps.forEach((c, n) => { const o = C(1.3 - Math.abs(cur - n) * 3.2, 0, 1); c.style.setProperty('--o', o.toFixed(3)); c.style.setProperty('--v', o > .01 ? 'visible' : 'hidden'); }); }
requestAnimationFrame(frame);
addEventListener('pagehide', () => { try { if (html.classList.contains('solid')) sessionStorage.removeItem('look'); else sessionStorage.look = '#' + mix.copy(back.U.uBg.value).lerp(colour('#7a6444'), back.U.uEnv.value).getHexString(T.LinearSRGBColorSpace) + ' ' + fgWas; } catch {} });   // a reload starts in the same colours

/* ---------- real loading steps ---------- */
const steps = [() => Promise.race([Promise.all([document.fonts.load('800 ultra-expanded 100px Anybody', 'AI-HSEAS'), document.fonts.load('400 18px Atkinson')]), new Promise(f => setTimeout(f, 3000))]), makeCloud, ...back.steps, () => r.compileAsync(cloud, cam), () => r.compileAsync(back.scene, cam)];
const rescue = setTimeout(() => { load = 1; shown = 1; }, 9000), limit = p => Promise.race([p, new Promise(f => setTimeout(f, 4000))]);   // one stuck step never traps the visitor
setTimeout(() => { if (!done && !q.has('hold') && !q.has('open')) { open = 1; finish(); } }, 15000);
for (let i = 0; i < steps.length; i++) { try { await limit(steps[i]()); } catch (e) { console.warn('Loading step failed', e); } load = (i + 1) / steps.length; await breathe(); }
clearTimeout(rescue);

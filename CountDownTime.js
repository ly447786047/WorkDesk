'use strict';
/* =====================================================================
   New Year Countdown — Lively wallpaper (Canvas 2D)
   Layers: background cache -> back fireworks -> skyline -> reflection
           -> scene props -> glitter/confetti -> text -> front fx -> bloom
   ===================================================================== */
var cv = document.getElementById('CountDownTime'), ctx = cv.getContext('2d');
var diagEl = document.getElementById('diag');
function mk(w, h) { var c = document.createElement('canvas'); c.width = w || 2; c.height = h || 2; return c; }
var fxB = mk(), fbx = fxB.getContext('2d');      // fireworks behind the skyline
var fxF = mk(), ffx = fxF.getContext('2d');      // fireworks / sparks in front
var tx = mk(), tcx = tx.getContext('2d');        // text layer
var glw = mk(), gcx = glw.getContext('2d');      // bloom buffer (low res)
var bg = mk(), bgx = bg.getContext('2d');        // background cache
var LAY = [mk(), mk(), mk()];                    // skyline layers far/mid/near
var refl = mk(), rcx = refl.getContext('2d');
var haloSpr = mk(), starSpr = mk(), raySpr = mk(), beaconSpr = mk();
var vign = mk(), plate = mk(), sun = mk(), bokehSpr = mk(), bubSpr = mk(), dotSpr = mk(), beamSpr = mk();

/* ---------------- settings ---------------- */
var P = {
  scene: 0, palette: 1, digitFont: 0, digitFinish: 0, transition: 0,
  digitColor: '#E8C26A', skyTop: '#010309', skyBottom: '#0B1A36', lightColor: '#FFCF7A',
  showDays: true, showHours: true, showMinutes: true, showSeconds: true, showYear: true, showLabels: true,
  topText: '新年倒计时', posX: 50, posY: 44, size: 100,
  intensity: 70, speed: 100, glow: 60, shimmer: 60, particles: 60, confetti: 60,
  timeBall: true, dropTime: 60, parallax: 50, searchlights: true,
  tension: 70, celebText: 'Happy New Year', celebMinutes: 15, fwIntensity: 75, fwColors: 0,
  fwColor1: '#FFD36B', fwColor2: '#FF5E9C',
  clickFireworks: true, cursorSparkles: true, idleFireworks: 3,
  audioReact: 60, beatFireworks: false, quality: 0, diagnostics: false
};
var PAL = [null,
  { name: 'Midnight Gold', digitColor: '#E8C26A', skyTop: '#010309', skyBottom: '#0B1A36', lightColor: '#FFCF7A', accent: '#FFF2D2', fw: ['#FFD36B', '#FFF1C9', '#FF9F43', '#FFB4C8', '#9FD4FF'], neon: false },
  { name: 'Champagne Rose', digitColor: '#F0B49A', skyTop: '#080306', skyBottom: '#2A1018', lightColor: '#FFB48E', accent: '#FFE9DE', fw: ['#FFC2A8', '#FFE6D6', '#FF8FA3', '#F6D08B', '#FFFFFF'], neon: false },
  { name: 'Silver Frost', digitColor: '#DCE6F0', skyTop: '#010409', skyBottom: '#0D2033', lightColor: '#BFE3FF', accent: '#F2F8FF', fw: ['#CFE9FF', '#FFFFFF', '#8FC7FF', '#D9D2FF', '#A8FFF0'], neon: false },
  { name: 'Neon Night', digitColor: '#FF5FD2', skyTop: '#04010D', skyBottom: '#1B0636', lightColor: '#5FF4FF', accent: '#FFE6FB', fw: ['#FF4FD8', '#5FF4FF', '#B26BFF', '#FFE36B', '#7DFF9B'], neon: true }];
var FONTS = [
  { fam: '"Didot", "Bodoni 72", "Bodoni MT", "Playfair Display", Georgia, serif', w: '700', st: 'normal' },
  { fam: '"Bahnschrift", "DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif', w: '300', st: 'condensed' },
  { fam: '"Segoe UI Light", "Segoe UI", "Helvetica Neue", "Avenir Next", sans-serif', w: '200', st: 'normal' },
  { fam: '"Segoe UI Black", "Arial Black", "Helvetica Neue", sans-serif', w: '900', st: 'normal' }];
var UIFONT = '"Segoe UI", "Helvetica Neue", "Avenir Next", Arial, sans-serif';
var SCRIPT = '"Segoe Script", "Snell Roundhand", "Brush Script MT", "Lucida Handwriting", cursive';

/* ---------------- helpers ---------------- */
var seedV = 20270101;
function rnd() { seedV |= 0; seedV = seedV + 0x6D2B79F5 | 0; var t = Math.imul(seedV ^ seedV >>> 15, 1 | seedV); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function srng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function easeBack(t) { var c = 1.7; t -= 1; return 1 + t * t * ((c + 1) * t + c); }
function normHex(v) {
  v = String(v || '').trim(); if (v[0] !== '#') v = '#' + v;
  if (v.length === 9) v = '#' + v.slice(3);            /* #AARRGGBB -> #RRGGBB */
  if (v.length === 4) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : '#FFFFFF';
}
function rgb(h) { h = normHex(h); return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : +a.toFixed(3)) + ')'; }
function shade(c, k) { return k >= 0 ? mixc(c, [255, 255, 255], k) : mixc(c, [0, 0, 0], -k); }
var WHITE = [255, 255, 255], BLACK = [0, 0, 0];

/* ---------------- resolved palette ---------------- */
var C = {}, palDirty = true;
function resolvePalette() {
  var p = P.palette > 0 && PAL[P.palette] ? PAL[P.palette] : null;
  C.digit = rgb(p ? p.digitColor : P.digitColor);
  C.top = rgb(p ? p.skyTop : P.skyTop);
  C.bot = rgb(p ? p.skyBottom : P.skyBottom);
  C.light = rgb(p ? p.lightColor : P.lightColor);
  C.accent = p ? rgb(p.accent) : mixc(C.light, WHITE, .75);
  var fin = P.digitFinish === 0 ? (p && p.neon ? 2 : 1) : P.digitFinish;
  C.finish = fin;
  var fw;
  if (P.fwColors === 1) fw = ['#FF4D6A', '#FFB340', '#FFE45C', '#4DFF9A', '#4DC3FF'];
  else if (P.fwColors === 2) fw = ['#FFD36B', '#FFF3D0', '#FFB84D', '#FFE9A8', '#FFFFFF'];
  else if (P.fwColors === 3) { var a = rgb(P.fwColor1), b = rgb(P.fwColor2); fw = [a, b, mixc(a, b, .5), mixc(a, WHITE, .55), mixc(b, WHITE, .55)]; }
  else fw = p ? p.fw : [C.light, C.digit, mixc(C.light, WHITE, .6), mixc(C.digit, WHITE, .5), WHITE];
  C.fw = fw.map(function (x) { return typeof x === 'string' ? rgb(x) : x; });
  C.fw.push(WHITE); C.fw.push(rgb('#FFC870'));          /* 5 = white, 6 = gold */
  C.fws = C.fw.map(function (c) { return [.16, .38, .68, 1].map(function (a) { return css(c, a); }); });
  C.conf = [C.digit, shade(C.digit, .5), C.light, C.accent, C.fw[0], C.fw[2], C.fw[1], WHITE];
  C.confS = C.conf.map(function (c) { return [css(shade(c, -.45)), css(shade(c, -.15)), css(shade(c, .25))]; });
  palDirty = false;
}

/* ---------------- time ---------------- */
var stepped = false, simTime = 0, stepBase = 0, clockOffset = 0, previewOffset = 0, previewEnd = 0, previewing = false;
var PREVIEW_CELEB = 32000;
function realNow() { return stepped ? stepBase + simTime * 1000 : Date.now(); }
/* clockOffset only moves the clock in tests; previews use their own offset, always measured from the real time */
function baseNow() { return realNow() + clockOffset; }
function now() { return baseNow() + previewOffset; }
function timeState() {
  var n = now(), d = new Date(n), y = d.getFullYear();
  var ny = new Date(y, 0, 1, 0, 0, 0, 0).getTime(), target = new Date(y + 1, 0, 1, 0, 0, 0, 0).getTime();
  var celebMs = previewing ? PREVIEW_CELEB : P.celebMinutes * 60000;
  var since = n - ny;
  return { n: n, year: y, since: since, celeb: since >= 0 && since < celebMs, celebMs: celebMs, rem: target - n, next: y + 1 };
}

/* ---------------- canvas sizing ---------------- */
var W = 2, H = 2, S = 1, TS = 1, RS = 1, qLevel = 3, qLocked = false, HZ = 0, PM = 0, needBuild = true;
var QSCALE = [1, .6, .78, 1];
/* 尺寸以 #CountDownTime 自己的盒子为准（嵌在 card-software 里，不再是整屏） */
function boxSize() {
  var r = null;
  try { r = cv.getBoundingClientRect(); } catch (e) { }
  var w = (r && r.width) ? r.width : (cv.clientWidth || 2);
  var h = (r && r.height) ? r.height : (cv.clientHeight || 2);
  return [Math.max(2, w), Math.max(2, h)];
}
function resize() {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  RS = dpr * QSCALE[qLevel];
  var bs = boxSize();
  /* 卡片被隐藏（display:none）时拿不到尺寸，先保持上一次的，别把画布缩成 2px */
  if (bs[0] < 8 || bs[1] < 8) return;
  W = Math.max(2, Math.round(bs[0] * RS)); H = Math.max(2, Math.round(bs[1] * RS));
  cv.width = W; cv.height = H;
  [fxB, fxF, tx].forEach(function (c) { c.width = W; c.height = H; });
  glw.width = Math.max(2, W >> 2); glw.height = Math.max(2, H >> 2);
  needBuild = true;
}

/* ---------------- static builds ---------------- */
var WIN = [], BEACON = [], TOWER = null, GARL = [], FLOOR = 0;
function radialSprite(c, size, stops) {
  c.width = c.height = size; var x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, size, size);
}
function buildSprites() {
  radialSprite(dotSpr, 64, [[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  var b = C.light;
  radialSprite(bokehSpr, 128, [[0, css(b, .55)], [.72, css(b, .4)], [.86, css(b, .55)], [.95, css(b, .2)], [1, css(b, 0)]]);
  radialSprite(haloSpr, 128, [[0, css(mixc(C.light, WHITE, .5), .9)], [.25, css(C.light, .35)], [.6, css(C.light, .08)], [1, css(C.light, 0)]]);
  radialSprite(beaconSpr, 64, [[0, 'rgba(255,90,80,1)'], [.2, 'rgba(255,60,50,.6)'], [1, 'rgba(255,40,40,0)']]);
  (function () {
    starSpr.width = starSpr.height = 96; var q = starSpr.getContext('2d'), c = 48;
    var g = q.createRadialGradient(c, c, 0, c, c, 22); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = g; q.fillRect(0, 0, 96, 96);
    q.fillStyle = css(mixc(C.accent, WHITE, .6));
    [[46, 2.2], [24, 1.6]].forEach(function (st, n) { q.save(); q.translate(c, c); if (n) q.rotate(Math.PI / 4);
      var L = st[0], w = st[1]; q.beginPath(); q.moveTo(0, -L); q.quadraticCurveTo(w * .4, -w * .4, L, 0); q.quadraticCurveTo(w * .4, w * .4, 0, L);
      q.quadraticCurveTo(-w * .4, w * .4, -L, 0); q.quadraticCurveTo(-w * .4, -w * .4, 0, -L); q.globalAlpha = n ? .55 : 1; q.fill(); q.restore(); });
    raySpr.width = 32; raySpr.height = 256; q = raySpr.getContext('2d');
    g = q.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, css(mixc(C.light, WHITE, .5), .9)); g.addColorStop(1, css(C.light, 0));
    q.fillStyle = g; q.beginPath(); q.moveTo(16, 256); q.lineTo(0, 0); q.lineTo(32, 0); q.closePath(); q.fill();
  })();
  radialSprite(plate, 256, [[0, 'rgba(0,0,0,.5)'], [.55, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]);
  /* bubble */
  bubSpr.width = bubSpr.height = 48; var q = bubSpr.getContext('2d');
  var g = q.createRadialGradient(24, 24, 10, 24, 24, 22); g.addColorStop(0, css(C.accent, 0)); g.addColorStop(.8, css(C.accent, .12)); g.addColorStop(1, css(C.accent, .6));
  q.fillStyle = g; q.beginPath(); q.arc(24, 24, 22, 0, 7); q.fill();
  q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.ellipse(17, 16, 5, 3.2, -.7, 0, 7); q.fill();
  /* searchlight beam */
  beamSpr.width = 256; beamSpr.height = 1024; q = beamSpr.getContext('2d');
  g = q.createLinearGradient(0, 1024, 0, 0); g.addColorStop(0, css(C.accent, .5)); g.addColorStop(.5, css(C.accent, .14)); g.addColorStop(1, css(C.accent, 0));
  q.fillStyle = g; q.beginPath(); q.moveTo(120, 1024); q.lineTo(0, 0); q.lineTo(256, 0); q.lineTo(136, 1024); q.closePath(); q.fill();
  /* vignette */
  vign.width = W; vign.height = H; q = vign.getContext('2d');
  g = q.createRadialGradient(W * .5, H * .48, Math.min(W, H) * .25, W * .5, H * .5, Math.hypot(W, H) * .62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  /* top-left icon zone: keep it calm and dark */
  g = q.createRadialGradient(0, 0, 0, 0, 0, Math.min(W, H) * .75); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(0, 0, W, H);
  /* deco sunburst */
  var R = 1024; sun.width = sun.height = R; q = sun.getContext('2d'); q.translate(R / 2, R / 2);
  for (var i = 0; i < 48; i++) {
    var a0 = i / 48 * Math.PI * 2, a1 = a0 + Math.PI / 48 * (i % 2 ? .55 : .9);
    q.fillStyle = css(C.light, i % 2 ? .05 : .09); q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, R / 2, a0, a1); q.closePath(); q.fill();
  }
  q.globalCompositeOperation = 'destination-in';
  g = q.createRadialGradient(0, 0, 0, 0, 0, R / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.12, 'rgba(0,0,0,.6)'); g.addColorStop(.5, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = g; q.fillRect(-R / 2, -R / 2, R, R);
}
function skyGradient(x, h0, h1) {
  var g = x.createLinearGradient(0, h0, 0, h1);
  g.addColorStop(0, css(C.top)); g.addColorStop(.55, css(mixc(C.top, C.bot, .45))); g.addColorStop(1, css(C.bot)); return g;
}
function buildStars(x, w, h, n, R, maxY) {
  for (var i = 0; i < n; i++) {
    var sx = R() * w, sy = Math.pow(R(), 1.4) * maxY, a = (.15 + R() * .6) * (1 - sy / maxY * .7);
    var tl = sx < W * .3 && sy < H * .45 ? .35 : 1;              /* fewer stars under the desktop icons */
    x.fillStyle = css(mixc(WHITE, C.light, R() * .4), a * tl); var s = R() < .08 ? 2 : 1.2;
    x.fillRect(sx, sy, s * RS, s * RS);
  }
}
function buildScene() {
  resolvePalette(); buildSprites();
  var R = srng(1977 + P.scene * 31);
  PM = Math.round(W * .03);
  bg.width = W + PM * 2; bg.height = H;
  var x = bgx, BW = bg.width;
  WIN = []; BEACON = []; TOWER = null; GARL = [];
  if (P.scene === 0) {
    HZ = Math.round(H * .8);
    x.fillStyle = skyGradient(x, 0, HZ); x.fillRect(0, 0, BW, HZ);
    buildStars(x, BW, H, 520, R, HZ * .9);
    var g = x.createLinearGradient(0, HZ * .45, 0, HZ); g.addColorStop(0, css(C.light, 0)); g.addColorStop(1, css(C.light, .13));
    x.fillStyle = g; x.fillRect(0, 0, BW, HZ);
    /* water */
    g = x.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, css(shade(C.bot, -.35))); g.addColorStop(1, css(shade(C.top, -.3)));
    x.fillStyle = g; x.fillRect(0, HZ, BW, H - HZ);
    buildSkyline(R);
  } else if (P.scene === 1) {
    HZ = H;
    var g2 = x.createRadialGradient(BW * .62, H * .58, 0, BW * .62, H * .58, Math.hypot(W, H) * .7);
    g2.addColorStop(0, css(shade(C.bot, .06))); g2.addColorStop(.5, css(mixc(C.bot, C.top, .6))); g2.addColorStop(1, css(C.top));
    x.fillStyle = g2; x.fillRect(0, 0, BW, H);
    /* soft out-of-focus party lights, blurred once */
    var t = mk(BW >> 1, H >> 1), q = t.getContext('2d');
    for (var i = 0; i < 46; i++) {
      var bx = (.2 + R() * .85) * t.width, by = R() * t.height * .9, br = (12 + R() * 46) * S;
      if (bx < t.width * .3 && by < t.height * .45) continue;
      q.globalAlpha = .1 + R() * .25; q.drawImage(bokehSpr, bx - br, by - br, br * 2, br * 2);
    }
    x.save(); x.filter = 'blur(' + Math.round(6 * RS) + 'px)'; x.drawImage(t, 0, 0, BW, H); x.restore();
    x.globalCompositeOperation = 'lighter';
    for (i = 0; i < 4; i++) {
      var rg = x.createLinearGradient(BW, 0, BW * .3, H); rg.addColorStop(0, css(C.light, .05)); rg.addColorStop(1, css(C.light, 0));
      x.fillStyle = rg; x.beginPath(); x.moveTo(BW * (.75 + i * .07), 0); x.lineTo(BW * (.8 + i * .07), 0); x.lineTo(BW * (.25 + i * .12), H); x.lineTo(BW * (.12 + i * .12), H); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  } else {
    FLOOR = Math.round(H * .84); HZ = FLOOR;
    x.fillStyle = skyGradient(x, 0, FLOOR); x.fillRect(0, 0, BW, FLOOR);
    /* deco wall: fluted panels and stepped arches */
    x.strokeStyle = css(C.light, .07); x.lineWidth = Math.max(1, 1.2 * RS);
    for (var px = BW * .5 % (60 * S); px < BW; px += 60 * S) { if (px < BW * .28) continue; x.beginPath(); x.moveTo(px, FLOOR * .12); x.lineTo(px, FLOOR); x.stroke(); }
    var acx = BW * .5;
    for (i = 0; i < 7; i++) {
      var ar = H * (.34 + i * .065);
      x.strokeStyle = css(C.light, .16 - i * .018); x.lineWidth = Math.max(1, (i === 0 ? 2.4 : 1.3) * RS);
      x.beginPath(); x.moveTo(acx - ar, FLOOR); x.lineTo(acx - ar, FLOOR - ar * .55); x.arc(acx, FLOOR - ar * .55, ar, Math.PI, 0); x.lineTo(acx + ar, FLOOR); x.stroke();
    }
    var g3 = x.createRadialGradient(acx, FLOOR * .62, 0, acx, FLOOR * .62, H * .7); g3.addColorStop(0, css(C.light, .10)); g3.addColorStop(1, css(C.light, 0));
    x.fillStyle = g3; x.fillRect(0, 0, BW, FLOOR);
    /* floor */
    var g4 = x.createLinearGradient(0, FLOOR, 0, H); g4.addColorStop(0, css(shade(C.bot, -.2))); g4.addColorStop(1, css(shade(C.top, -.4)));
    x.fillStyle = g4; x.fillRect(0, FLOOR, BW, H - FLOOR);
    x.strokeStyle = css(C.light, .10); x.lineWidth = Math.max(1, RS);
    for (i = -18; i <= 18; i++) { x.beginPath(); x.moveTo(acx + i * W * .02, FLOOR); x.lineTo(acx + i * W * .16, H); x.stroke(); }
    for (i = 1; i < 7; i++) { var fy = FLOOR + (H - FLOOR) * Math.pow(i / 7, 1.7); x.beginPath(); x.moveTo(0, fy); x.lineTo(BW, fy); x.stroke(); }
    /* bead garlands */
    var gx = W * .22;
    while (gx < W * 1.02) { var gw = W * (.1 + R() * .06); GARL.push({ x0: gx, x1: gx + gw, sag: H * (.05 + R() * .05), ph: R() * 6.28, sp: .6 + R() * .5 }); gx += gw * .78; }
  }
  /* layers for skyline only; others keep them empty */
  needBuild = false;
}
function buildSkyline(R) {
  var LW = W + PM * 2;
  var cols = [mixc(mixc(C.bot, C.top, .25), C.light, .05), shade(mixc(C.top, C.bot, .55), -.35), shade(C.top, -.55)];
  var hmin = [.10, .08, .05], hvar = [.18, .26, .2], wmin = [.02, .022, .03], wvar = [.03, .035, .04];
  for (var L = 0; L < 3; L++) {
    var c = LAY[L]; c.width = LW; c.height = HZ; var x = c.getContext('2d'); x.clearRect(0, 0, LW, HZ);
    var bx = -R() * 30 * S;
    while (bx < LW) {
      var bw = W * (wmin[L] + R() * wvar[L]);
      var fx = (bx + bw / 2 - PM) / W;
      var env = .45 + .55 * sstep(-.02, .28, fx);                         /* low under the icons */
      if (L > 0) env *= .58 + .42 * Math.min(1, Math.abs(fx - P.posX / 100) * 3.2);   /* open the sky behind the countdown */
      var bh = H * (hmin[L] + R() * hvar[L]) * env;
      if (L === 2 && !TOWER && fx > .74) {                               /* landmark tower with the time ball */
        bw = W * .05; bh = H * .36;
        var tx0 = bx, top = HZ - bh;
        x.fillStyle = css(cols[2]);
        x.fillRect(tx0, top, bw, bh);
        x.fillRect(tx0 + bw * .12, top - H * .05, bw * .76, H * .05);
        x.fillRect(tx0 + bw * .26, top - H * .09, bw * .48, H * .04);
        x.beginPath(); x.moveTo(tx0 + bw * .34, top - H * .09); x.lineTo(tx0 + bw * .5, top - H * .15); x.lineTo(tx0 + bw * .66, top - H * .09); x.fill();
        /* deco light bands on the crown */
        x.fillStyle = css(C.light, .55);
        for (var k = 0; k < 3; k++) x.fillRect(tx0 + bw * (.14 + k * .12), top - H * (.045 - k * .0), bw * (.72 - k * .24), Math.max(1, 1.5 * RS));
        windows(x, tx0, top, bw, bh, 2, R, .55);
        var mastTop = top - H * .31, mastBot = top - H * .17;
        TOWER = { x: tx0 + bw / 2, mastTop: mastTop, mastBot: mastBot };
        BEACON.push({ L: 2, x: tx0 + bw / 2, y: top - H * .15 - 2 * RS, ph: 0 });
        bx += bw + W * .004; continue;
      }
      var top2 = HZ - bh;
      x.fillStyle = css(cols[L]);
      x.fillRect(bx, top2, bw, bh + 1);
      var roof = R();
      if (roof < .22) { x.beginPath(); x.moveTo(bx + bw * .15, top2); x.lineTo(bx + bw * .5, top2 - bw * (.6 + R())); x.lineTo(bx + bw * .85, top2); x.fill(); }
      else if (roof < .45) { x.fillRect(bx + bw * .15, top2 - bh * .06, bw * .7, bh * .06 + 1); x.fillRect(bx + bw * .3, top2 - bh * .1, bw * .4, bh * .04 + 1); }
      else if (roof < .62) {
        var ah = H * (.02 + R() * .05); x.fillRect(bx + bw * .5 - RS, top2 - ah, 2 * RS, ah);
        if (L > 0) BEACON.push({ L: L, x: bx + bw * .5, y: top2 - ah, ph: R() * 6.28 });
      }
      if (L > 0 && R() < .25) { x.fillStyle = css(C.light, L === 2 ? .35 : .2); x.fillRect(bx, top2, bw, Math.max(1, RS)); }
      windows(x, bx, top2, bw, bh, L, R, L === 0 ? .18 : L === 1 ? .32 : .42);
      bx += bw + (R() < .3 ? W * .006 : 0);
    }
  }
}
function windows(x, bx, top, bw, bh, L, R, density) {
  var sx = (L === 0 ? 5 : 7) * S * (1 + R() * .4), sy = sx * (1.25 + R() * .3), ww = sx * .5, wh = sy * .5;
  var warm = R() < .7, base = warm ? [255, 214, 150] : [205, 228, 255];
  base = mixc(base, C.light, .3);
  var pad = sx * .6, dens = density * (.5 + R());
  for (var y = top + sy; y < HZ - sy * .8; y += sy) {
    var rowOn = R() < .85;
    for (var wx = bx + pad; wx < bx + bw - pad - ww; wx += sx) {
      if (!rowOn || R() > dens) continue;
      var a = (L === 0 ? .25 : .45) + R() * .5;
      x.fillStyle = css(base, a); x.fillRect(wx, y, ww, wh);
      if (L > 0 && R() < .03 && WIN.length < 140) WIN.push({ L: L, x: wx, y: y, w: ww, h: wh, c: base, ph: R() * 6.28, sp: .2 + R() * .8, band: (R() * 16) | 0 });
    }
  }
}

/* ---------------- particles ---------------- */
var parts = [], rockets = [], flashes = [], rings = [], conf = [], streams = [], glit = [], bubs = [], queue = [];
var MAXP = 4200;
function addP(o) { if (parts.length < MAXP * QSCALE[qLevel]) parts.push(o); }
function spark(x, y, vx, vy, life, col, w, layer, drag, grav, kind) {
  addP({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, col: col, w: w, layer: layer, drag: drag, grav: grav, kind: kind || 0, tr: .035 });
}
var SHELLS = ['peony', 'chrys', 'ring', 'willow', 'palm', 'crackle', 'double', 'strobe'];
function shell(x, y, size, layer, type, col) {
  var k = (.55 + P.intensity / 160) * size, sp = 410 * S * size * (.85 + rnd() * .3);
  var c1 = col == null ? (rnd() * 5) | 0 : col, c2 = (c1 + 1 + ((rnd() * 4) | 0)) % 5;
  var n = Math.round((70 + rnd() * 60) * k * (qLevel === 1 ? .6 : 1));
  type = type || SHELLS[(rnd() * SHELLS.length) | 0];
  flashes.push({ x: x, y: y, r: 120 * S * size, life: .35, max: .35, col: c1, layer: layer });
  skyFlash = Math.min(1.4, skyFlash + .35 * size); skyCol = C.fw[c1];
  var i, a, z, v;
  if (type === 'ring') {
    var tilt = .35 + rnd() * .6, rot = rnd() * 6.28;
    for (i = 0; i < n; i++) { a = i / n * 6.28; var ux = Math.cos(a), uy = Math.sin(a) * tilt;
      var rx = ux * Math.cos(rot) - uy * Math.sin(rot), ry = ux * Math.sin(rot) + uy * Math.cos(rot);
      spark(x, y, rx * sp, ry * sp, 1.3 + rnd() * .4, c1, 2.2 * S, layer, 1.7, 70 * S); }
    for (i = 0; i < n * .4; i++) { a = rnd() * 6.28; v = sp * .35 * rnd(); spark(x, y, Math.cos(a) * v, Math.sin(a) * v, 1 + rnd() * .5, 5, 1.6 * S, layer, 1.9, 70 * S); }
  } else if (type === 'willow') {
    for (i = 0; i < n; i++) { a = rnd() * 6.28; z = Math.sqrt(rnd()); v = sp * .8 * z;
      spark(x, y, Math.cos(a) * v, Math.sin(a) * v, 2.8 + rnd() * 1.2, 6, 1.8 * S, layer, 2.4, 95 * S, 3); }
  } else if (type === 'palm') {
    var arms = 7 + ((rnd() * 4) | 0);
    for (i = 0; i < arms; i++) { a = i / arms * 6.28 + rnd() * .3; v = sp * (.9 + rnd() * .2);
      addP({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .15, life: 1.6, max: 1.6, col: c1, w: 4 * S, layer: layer, drag: 1.4, grav: 120 * S, kind: 4, tr: .06 }); }
  } else {
    var dbl = type === 'double';
    for (i = 0; i < n; i++) {
      /* random point on a sphere, projected: dense center like a real shell */
      z = rnd() * 2 - 1; a = rnd() * 6.28; var r = Math.sqrt(1 - z * z); v = sp * (.92 + rnd() * .16);
      var kind = type === 'crackle' ? 2 : type === 'strobe' ? 5 : type === 'chrys' ? 1 : 0;
      spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v, 1.2 + rnd() * .6 + (kind === 1 ? .5 : 0), i % 3 === 0 && !dbl ? c2 : c1, (kind === 1 ? 2.4 : 2.1) * S, layer, 1.8, 75 * S, kind);
    }
    if (dbl) for (i = 0; i < n * .5; i++) { z = rnd() * 2 - 1; a = rnd() * 6.28; r = Math.sqrt(1 - z * z); v = sp * .48;
      spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v, 1.4 + rnd() * .4, c2, 2 * S, layer, 1.8, 75 * S); }
  }
}
function launch(x0, y0, tx_, ty, size, layer, type, col) {
  var dy = ty - y0, t = .9 + rnd() * .35, vy = dy / t - 0.5 * -160 * S * t;
  rockets.push({ x: x0, y: y0, vx: (tx_ - x0) / t, vy: dy / t - 80 * S * t, t: 0, T: t, size: size, layer: layer, type: type, col: col });
}
function randomShowLaunch(size, layer) {
  var x = W * (.28 + rnd() * .7), y = H * (.1 + rnd() * .3);
  launch(x + (rnd() - .5) * W * .1, HZ || H, x, y, size, layer);
}
function ring(x, y, r0, r1, life, col, w) { rings.push({ x: x, y: y, r0: r0, r1: r1, life: life, max: life, col: col, w: w }); }
function confettiPiece(x, y, vx, vy) {
  if (conf.length > 900 * QSCALE[qLevel]) return;
  conf.push({ x: x, y: y, vx: vx, vy: vy, r: rnd() * 6.28, vr: (rnd() - .5) * 8, f: rnd() * 6.28, vf: 4 + rnd() * 9,
    w: (5 + rnd() * 6) * S, h: (9 + rnd() * 8) * S, c: (rnd() * 8) | 0, sh: rnd() < .22 ? 1 : 0, ph: rnd() * 6.28, life: 30 });
}
function confettiCannon(fromLeft, n) {
  /* a few bursts over ~1.2 s, from a spread of points near each bottom corner */
  for (var k = 0; k < 4; k++) queue.push({ at: RT + k * .3, f: (function (k) { return function () {
    for (var i = 0; i < n / 4; i++) {
      var x0 = fromLeft ? (rnd() * 140 - 40) * S : W - (rnd() * 140 - 40) * S, y0 = H + 10 * S;
      var a = (fromLeft ? -1.15 + k * .08 : -1.99 - k * .08) + (rnd() - .5) * .8, v = (950 + rnd() * 750) * S;
      confettiPiece(x0, y0, Math.cos(a) * v, Math.sin(a) * v);
    } }; })(k) });
}
function streamer(x, y, vx, vy) {
  if (streams.length > 60) return;
  var pts = []; for (var i = 0; i < 16; i++) pts.push([x, y]);
  streams.push({ pts: pts, x: x, y: y, vx: vx, vy: vy, c: (rnd() * 8) | 0, ph: rnd() * 6.28, w: (3 + rnd() * 2) * S, life: 14 });
}

/* ---------------- state ---------------- */
var T = 0, RT = 0, skyFlash = 0, skyCol = WHITE, flash = 0, flashCol = WHITE, shake = 0;
var kCount = 1, kFinal = 0, kCeleb = 0, celebAge = 99, celebYear = 0, firedFor = -1, lastFinalN = -1, lastDays = -1;
var dayFx = 0, dayMsg = 0, ballDrop = 0, ballGlow = 0, clink = 0, nextIdle = 4, nextCeleb = 0, lastMode = '';
var mouse = { x: -1, y: -1, has: false, lastMove: -99 }, par = { x: 0, y: 0, vx: 0, vy: 0 }, tickAge = 9;
var slots = { d: [], h: [], m: [], s: [] }, revealT = 0;
var aud = { bands: new Float32Array(16), peak: .05, level: 0, beat: 0, hist: [], packets: 0, lastBeat: -9, maxv: 0 };
var fl = [{ bub: [] }, { bub: [] }];

/* ---------------- audio ---------------- */
/* 页面里已经有一个 livelyAudioListener（右下角频谱），先转交给它，再跑自己的，避免互相覆盖 */
var __prevAudio = (typeof window.livelyAudioListener === 'function') ? window.livelyAudioListener : null;
window.livelyAudioListener = function (arr) {
  if (__prevAudio) { try { __prevAudio(arr); } catch (e) { } }
  if (!arr || !arr.length) return; aud.packets++;
  var n = arr.length, mx = 0;
  for (var b = 0; b < 16; b++) {
    var i0 = Math.floor(Math.pow(b / 16, 1.9) * n), i1 = Math.max(i0 + 1, Math.floor(Math.pow((b + 1) / 16, 1.9) * n)), s = 0;
    for (var i = i0; i < i1 && i < n; i++) s += arr[i]; s /= (i1 - i0); if (s > mx) mx = s;
    var v = s / aud.peak; v = Math.min(1.5, v);
    aud.bands[b] += (v - aud.bands[b]) * (v > aud.bands[b] ? .55 : .08);
  }
  aud.maxv = Math.max(aud.maxv * .99, mx);
  aud.peak = Math.max(.02, Math.max(aud.peak * .995, mx));
  var e = (arr[0] + arr[1] + arr[2]) / 3; aud.hist.push(e); if (aud.hist.length > 43) aud.hist.shift();
  var avg = aud.hist.reduce(function (a, b) { return a + b; }, 0) / aud.hist.length;
  if (e > avg * 1.42 && e > aud.peak * .2 && RT - aud.lastBeat > .19) { aud.lastBeat = RT; aud.beat = 1; onBeat(); }
  var lv = 0; for (b = 0; b < 16; b++) lv += aud.bands[b]; aud.level = lv / 16;
};
function onBeat() {
  if (P.beatFireworks && P.audioReact > 0 && rockets.length < 6 && rnd() < .55) randomShowLaunch(.55 + rnd() * .3, 0);
}

/* ---------------- events: midnight / ticks / day ---------------- */
function opening() {
  flash = 1; flashCol = mixc(C.light, WHITE, .6); shake = Math.max(shake, .6 * (P.tension / 100 + .3));
  ballGlow = 1; clink = 1;
  var k = P.fwIntensity / 100;
  for (var i = 0; i < Math.round(10 + 14 * k); i++) queue.push({ at: RT + i * .16 + rnd() * .1, f: function () { randomShowLaunch(.9 + rnd() * .5, 0); } });
  queue.push({ at: RT + .05, f: function () { shell(W * .5, H * .25, 1.5, 0, 'peony', 6); } });
  var cn = Math.round(80 + 260 * P.confetti / 100);
  confettiCannon(true, cn); confettiCannon(false, cn);
  for (i = 0; i < Math.round(10 + 22 * P.confetti / 100); i++) streamer(W * (.05 + rnd() * .9), -20 * S - rnd() * H * .3, (rnd() - .5) * 60 * S, 80 * S);
  ring(L0.cx, L0.cy, 0, Math.hypot(W, H) * .6, 1.4, 6, 10 * S);
  revealT = 0;
}
function finalTick(n) {
  tickAge = 0;
  var k = P.tension / 100;
  ring(L0.cx, L0.cy, L0.fs * .4, L0.fs * (.75 + (10 - n) * .05), .9, n % 2 ? 6 : 0, (2 + (10 - n) * .5) * S);
  shake = Math.max(shake, (.08 + (10 - n) * .035) * k);
  if (n <= 3) for (var i = 0; i < 26; i++) { var a = rnd() * 6.28, v = (150 + rnd() * 300) * S; spark(L0.cx, L0.cy, Math.cos(a) * v, Math.sin(a) * v, .6 + rnd() * .5, 6, 2 * S, 1, 2.5, 40 * S); }
}
function startDayFx() {
  dayFx = 1; dayMsg = 1;
  var u = L0.unitPos && L0.unitPos.d;
  var x = u ? u.x : L0.cx, y = u ? u.y : L0.cy;
  for (var i = 0; i < 70; i++) { var a = rnd() * 6.28, v = (80 + rnd() * 260) * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 60 * S, .8 + rnd() * .9, rnd() < .5 ? 6 : 5, 1.7 * S, 1, 2.2, 90 * S); }
  ring(x, y, 10 * S, 180 * S, 1.1, 6, 3 * S);
  queue.push({ at: RT + .25, f: function () { launch(W * .3, HZ || H, W * .34, H * .2, .7, 0, 'chrys', 6); } });
  queue.push({ at: RT + .6, f: function () { launch(W * .72, HZ || H, W * .68, H * .17, .7, 0, 'peony', 0); } });
  for (i = 0; i < 4; i++) streamer(x + (rnd() - .5) * 200 * S, -20 * S, (rnd() - .5) * 40 * S, 60 * S);
}
function realTarget() { return new Date(new Date(baseNow()).getFullYear() + 1, 0, 1).getTime(); }
function startPreviewFinal() {
  var target = realTarget();
  previewOffset = target - baseNow() - 11400; previewing = true; previewEnd = target + PREVIEW_CELEB; lastFinalN = -1; firedFor = -1;
}
function startPreviewCeleb() {
  var target = realTarget();
  previewOffset = target - baseNow() + 30; previewing = true; previewEnd = target + PREVIEW_CELEB; firedFor = -1;
}

/* ---------------- layout ---------------- */
var L0 = { cx: 0, cy: 0, fs: 100 };
var mwCache = {};
function fontStr(fi, px) { var f = FONTS[fi]; return f.w + ' ' + Math.max(1, Math.round(px)) + 'px ' + f.fam; }
function setFont(c, fi, px) { c.font = fontStr(fi, px); try { c.fontStretch = FONTS[fi].st === 'condensed' ? 'condensed' : 'normal'; } catch (e) { } }
function maxDigitW(fi, px) {
  var k = fi + ':' + Math.round(px); if (mwCache[k]) return mwCache[k];
  setFont(tcx, fi, px); var m = 0; for (var i = 0; i < 10; i++) m = Math.max(m, tcx.measureText(String(i)).width);
  return (mwCache[k] = m);
}

/* ---------------- update ---------------- */
function update(dt) {
  RT += dt; var sp = P.speed / 100; T += dt * sp;
  S = Math.min(W / 1920, H / 1080); TS = Math.min(W / 1150, H / 1080) * P.size / 100;
  if (needBuild) buildScene(); if (palDirty) { resolvePalette(); buildScene(); }
  if (previewing && now() >= previewEnd - 50) { previewing = false; previewOffset = 0; firedFor = -1; }
  var st = timeState();
  var Sw = Math.min(W / 1150, H / 1080);
  L0.cx = W * P.posX / 100; L0.cy = H * P.posY / 100; L0.fs = 430 * Sw * P.size / 100;

  /* ---- mode ---- */
  var mode = st.celeb ? 'celeb' : st.rem <= 10600 ? 'final' : 'count';
  if (st.celeb && firedFor !== st.year) { firedFor = st.year; celebYear = st.year; celebAge = 0; opening(); }
  if (st.celeb) celebYear = st.year;
  var kr = 1 - Math.exp(-dt * 3.2);
  kCeleb += ((mode === 'celeb' ? 1 : 0) - kCeleb) * kr;
  kFinal += ((mode === 'final' ? 1 : 0) - kFinal) * (1 - Math.exp(-dt * (mode === 'celeb' ? 14 : 6)));
  kCount += ((mode === 'count' ? 1 : 0) - kCount) * kr;
  celebAge += dt; revealT += dt; tickAge += dt;
  if (mode === 'final') { var n = clamp(Math.ceil(st.rem / 1000), 1, 10); if (n !== lastFinalN) { lastFinalN = n; finalTick(n); } } else lastFinalN = -1;
  /* day change (only while counting) */
  var days = Math.floor(st.rem / 86400000);
  if (mode === 'count' && lastDays >= 0 && days === lastDays - 1 && lastMode === 'count') startDayFx();
  lastDays = mode === 'count' ? days : -1; lastMode = mode;
  dayFx = Math.max(0, dayFx - dt * .55); dayMsg = Math.max(0, dayMsg - dt * .22);

  /* ---- time ball ---- */
  var dropT = P.dropTime * 1000, target = 0;
  if (mode === 'celeb') target = st.since < st.celebMs - 5000 ? 1 : 0; else if (st.rem < dropT) target = 1 - st.rem / dropT;
  if (mode !== 'celeb' && st.rem < dropT) ballDrop = target; else ballDrop += (target - ballDrop) * (1 - Math.exp(-dt * 1.2));
  ballGlow = Math.max(mode === 'celeb' ? .55 : 0, ballGlow - dt * .4);
  clink = Math.max(0, clink - dt * .7);

  /* ---- scheduled ---- */
  for (var qi = queue.length - 1; qi >= 0; qi--) if (RT >= queue[qi].at) { var f = queue[qi].f; queue.splice(qi, 1); f(); }
  var fwk = P.fwIntensity / 100;
  if (mode === 'celeb') {
    var rate = celebAge < 18 ? 3.2 * fwk + .6 : (.55 + 1.1 * fwk);
    var endFade = clamp((st.celebMs - st.since) / 6000, 0, 1); rate *= endFade;
    nextCeleb -= dt;
    if (nextCeleb <= 0) { nextCeleb = (.4 + rnd() * .8) / Math.max(.05, rate); var b = rnd() < .2 ? 3 : 1; for (var bi = 0; bi < b; bi++) randomShowLaunch(.75 + rnd() * .55, 0); }
    if (rnd() < dt * 1.2 * P.confetti / 100 * endFade) streamer(W * rnd(), -20 * S, (rnd() - .5) * 50 * S, 60 * S);
    var cr = (6 + 40 * P.confetti / 100) * endFade * (celebAge < 20 ? 2 : 1);
    var cn = cr * dt; while (cn > 0) { if (rnd() < cn) confettiPiece(W * rnd(), -20 * S, (rnd() - .5) * 60 * S, 40 * S); cn -= 1; }
  } else if (P.idleFireworks > 0) {
    nextIdle -= dt;
    if (nextIdle <= 0) { nextIdle = 60 / P.idleFireworks * (.5 + rnd()); if (mode === 'count') { var x = W * (.3 + rnd() * .65); launch(x, HZ || H, x + (rnd() - .5) * 40 * S, H * (.12 + rnd() * .2), .5 + rnd() * .25, 0); } }
  }
  if (mode === 'count') { var dz = .5 * P.confetti / 100 * dt; if (rnd() < dz) confettiPiece(W * (.25 + rnd() * .75), -20 * S, (rnd() - .5) * 30 * S, 30 * S); }

  /* ---- rockets ---- */
  for (var i = rockets.length - 1; i >= 0; i--) {
    var r = rockets[i]; r.t += dt; r.vy += 160 * S * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    if (rnd() < .9) spark(r.x, r.y, (rnd() - .5) * 30 * S, 40 * S + rnd() * 40 * S, .35 + rnd() * .3, 6, 1.5 * S, r.layer, 3, 60 * S);
    if (r.t >= r.T) { shell(r.x, r.y, r.size, r.layer, r.type, r.col); rockets.splice(i, 1); }
  }
  /* ---- sparks ---- */
  for (i = parts.length - 1; i >= 0; i--) {
    var p = parts[i]; p.life -= dt;
    if (p.life <= 0) {
      if (p.kind === 2 && rnd() < .7) for (var c2 = 0; c2 < 2; c2++) { var a2 = rnd() * 6.28, v2 = 40 * S * rnd(); spark(p.x, p.y, Math.cos(a2) * v2, Math.sin(a2) * v2, .18 + rnd() * .15, 5, 1.3 * S, p.layer, 3, 30 * S); }
      parts[i] = parts[parts.length - 1]; parts.pop(); continue;
    }
    var dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 4 && rnd() < .7) spark(p.x, p.y, p.vx * .1, p.vy * .1, .5 + rnd() * .4, 6, 1.4 * S, p.layer, 2, 80 * S);
    if (p.kind === 1 && rnd() < .12) spark(p.x, p.y, 0, 0, .3, 5, 1 * S, p.layer, 2, 40 * S);
  }
  for (i = flashes.length - 1; i >= 0; i--) { flashes[i].life -= dt; if (flashes[i].life <= 0) flashes.splice(i, 1); }
  for (i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; if (rings[i].life <= 0) rings.splice(i, 1); }
  skyFlash = Math.max(0, skyFlash - dt * 1.6); flash = Math.max(0, flash - dt * 1.1); shake = Math.max(0, shake - dt * 1.8);

  /* ---- confetti ---- */
  for (i = conf.length - 1; i >= 0; i--) {
    var q = conf[i]; q.life -= dt;
    var drag = Math.exp(-dt * (q.vy < 0 ? 1.1 : 2.2)); q.vx *= drag; q.vy = q.vy * drag + 420 * S * dt * (q.vy < 90 * S ? 1 : 0.2);
    if (q.vy > 0) q.vx += Math.sin(T * 2.4 + q.ph) * 70 * S * dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.f += q.vf * dt * sp;
    if (q.y > H + 30 * S || q.life <= 0) { conf[i] = conf[conf.length - 1]; conf.pop(); }
  }
  for (i = streams.length - 1; i >= 0; i--) {
    var s = streams[i]; s.life -= dt;
    s.vy += (70 * S - s.vy) * dt * .8; s.vx += Math.sin(T * 1.7 + s.ph) * 40 * S * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    s.pts[0][0] = s.x; s.pts[0][1] = s.y;
    for (var j = 1; j < s.pts.length; j++) { var a = s.pts[j - 1], bb = s.pts[j], dx = bb[0] - a[0], dy = bb[1] - a[1], d = Math.hypot(dx, dy) || 1, L = 9 * S;
      if (d > L) { bb[0] = a[0] + dx / d * L; bb[1] = a[1] + dy / d * L; } bb[1] -= 6 * S * dt; }
    if (s.pts[s.pts.length - 1][1] > H + 20 * S || s.life <= 0) streams.splice(i, 1);
  }
  /* ---- glitter + bubbles ---- */
  var gN = Math.round(P.particles * 2.6 * QSCALE[qLevel]);
  while (glit.length < gN) glit.push({ x: rnd() * W, y: rnd() * H, vy: (6 + rnd() * 18), vx: (rnd() - .5) * 6, ph: rnd() * 6.28, f: .6 + rnd() * 2.2, s: rnd(), band: (rnd() * 16) | 0 });
  if (glit.length > gN) glit.length = gN;
  for (i = 0; i < glit.length; i++) { var g = glit[i]; g.y += g.vy * S * dt * sp; g.x += (g.vx + Math.sin(T * .7 + g.ph) * 6) * S * dt * sp; if (g.y > H + 4) { g.y = -4; g.x = rnd() * W; } }
  var bN = P.scene === 1 ? Math.round(P.particles * 1.1 * QSCALE[qLevel]) : 0;
  while (bubs.length < bN) bubs.push({ x: rnd() * W, y: H + rnd() * H, r: 2 + rnd() * 7, v: 20 + rnd() * 40, ph: rnd() * 6.28, band: (rnd() * 16) | 0 });
  if (bubs.length > bN) bubs.length = bN;
  var ar = P.audioReact / 100;
  for (i = 0; i < bubs.length; i++) { var u = bubs[i]; u.v += 6 * dt; u.y -= u.v * S * dt * sp * (1 + aud.bands[u.band] * ar); u.x += Math.sin(T * 1.6 + u.ph) * 10 * S * dt;
    if (u.y < -20) { u.y = H + 20; u.x = rnd() * W; u.v = 20 + rnd() * 40; } }
  /* flute bubbles */
  if (P.scene === 1) for (var fi = 0; fi < 2; fi++) {
    var fb = fl[fi].bub; if (rnd() < dt * (14 + 30 * ar * aud.level) * (1 + clink * 4)) fb.push({ x: (rnd() - .5) * .07, y: 0, v: .05 + rnd() * .05, r: .003 + rnd() * .004 });
    for (j = fb.length - 1; j >= 0; j--) { fb[j].v += dt * .12; fb[j].y += fb[j].v * dt * sp; if (fb[j].y > .45) fb.splice(j, 1); }
  }
  /* ---- cursor ---- */
  var pk = P.parallax / 100;
  var tx_ = mouse.has ? (mouse.x / W - .5) * 2 : 0, ty_ = mouse.has ? (mouse.y / H - .5) * 2 : 0;
  par.vx += ((tx_ * pk - par.x) * 40 - par.vx * 9) * dt; par.vy += ((ty_ * pk - par.y) * 40 - par.vy * 9) * dt;
  par.x += par.vx * dt; par.y += par.vy * dt;
  aud.beat = Math.max(0, aud.beat - dt * 3.5);

  /* ---- digit slots ---- */
  var units = unitValues(st.celeb ? 0 : st.rem);   /* while the party runs the old countdown fades out at 00, never on next year's numbers */
  ['d', 'h', 'm', 's'].forEach(function (k) {
    var str = units[k] == null ? '' : units[k], sl = slots[k];
    if (sl.length !== str.length) { slots[k] = sl = []; for (var z = 0; z < str.length; z++) sl.push({ c: str[z], p: str[z], t: 1 }); }
    for (z = 0; z < str.length; z++) { if (sl[z].c !== str[z]) { sl[z].p = sl[z].c; sl[z].c = str[z]; sl[z].t = 0; } sl[z].t = Math.min(1, sl[z].t + dt / .62); }
  });
  fpsTick(dt);
}
function unitValues(rem) {
  rem = Math.max(0, rem); var s = Math.floor(rem / 1000), o = {};
  var d = Math.floor(s / 86400), h = Math.floor(s / 3600), m = Math.floor(s / 60);
  if (P.showDays) { o.d = String(d); if (o.d.length < 2) o.d = '0' + o.d; h -= d * 24; }
  if (P.showHours) { o.h = String(h); if (o.h.length < 2) o.h = '0' + o.h; m -= Math.floor(s / 3600) * 60; } else if (P.showDays) m -= d * 1440;
  if (P.showMinutes) { o.m = String(m); if (o.m.length < 2) o.m = '0' + o.m; s -= Math.floor(rem / 60000) * 60; }
  else if (P.showHours) s -= Math.floor(rem / 3600000) * 3600; else if (P.showDays) s -= d * 86400;
  if (P.showSeconds) { o.s = String(s); if (o.s.length < 2) o.s = '0' + o.s; }
  return o;
}

/* ---------------- drawing ---------------- */
function drawSparks(c, layer) {
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  var nC = C.fw.length, buckets = [], i, p;
  for (i = 0; i < nC * 8; i++) buckets.push(null);
  for (i = 0; i < parts.length; i++) {
    p = parts[i]; if (p.layer !== layer) continue;
    var a = p.life / p.max; if (p.kind === 5 && ((RT * 18 + i) | 0) % 3 === 0) continue;
    var al = a > .7 ? 3 : a > .4 ? 2 : a > .18 ? 1 : 0, wi = p.w > 2.2 * S ? 1 : 0, k = (p.col * 4 + al) * 2 + wi;
    (buckets[k] || (buckets[k] = [])).push(p);
  }
  for (k = 0; k < buckets.length; k++) {
    var arr = buckets[k]; if (!arr) continue;
    var col = (k >> 1) >> 2, alv = (k >> 1) & 3;
    c.strokeStyle = C.fws[col][alv]; c.lineWidth = Math.max(1.2, (k & 1 ? 3.4 : 2.3) * S);
    c.beginPath();
    for (i = 0; i < arr.length; i++) { p = arr[i]; var tr = p.kind === 3 ? .09 : p.tr; c.moveTo(p.x - p.vx * tr, p.y - p.vy * tr); c.lineTo(p.x, p.y); }
    c.stroke();
  }
  for (i = 0; i < rockets.length; i++) { var r = rockets[i]; if (r.layer !== layer) continue;
    c.globalAlpha = .9; c.drawImage(dotSpr, r.x - 9 * S, r.y - 9 * S, 18 * S, 18 * S); c.globalAlpha = 1; }
  for (i = 0; i < flashes.length; i++) { var f = flashes[i]; if (f.layer !== layer) continue; var t = f.life / f.max;
    c.globalAlpha = t * .9; c.drawImage(dotSpr, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
  c.globalAlpha = 1;
  if (layer === 1) for (i = 0; i < rings.length; i++) { var g = rings[i], u = 1 - g.life / g.max;
    c.strokeStyle = css(C.fw[g.col], (1 - u) * .8); c.lineWidth = g.w * (1 - u * .6); c.beginPath(); c.arc(g.x, g.y, lerp(g.r0, g.r1, easeOut(u)), 0, 6.283); c.stroke(); }
  c.globalCompositeOperation = 'source-over';
}
/* the New Year ball: a faceted crystal sphere, each facet lit on its own, with sparkles that pop on single facets */
var BALL_LAT = 9, BALL_LON = 18, ballSeed = [];
for (var bi_ = 0; bi_ < BALL_LAT * BALL_LON; bi_++) ballSeed.push(srng(bi_ * 7919 + 13)());
function drawBall(x, y, R, glowK) {
  var k = .45 + glowK, rot = T * .55, ik = P.intensity / 100;
  /* halo: warm and soft, never a hard disc */
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, (.42 + glowK * .6) * (.6 + ik * .5)); var hr = R * (4.2 + glowK * 4);
  ctx.drawImage(haloSpr, x - hr, y - hr, hr * 2, hr * 2); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  /* dark core so the facet seams read */
  ctx.fillStyle = css(shade(C.light, -.82)); ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
  var Lx = -.45, Ly = -.55, Lz = .7, cols = [mixc(C.light, WHITE, .35), mixc(C.accent, WHITE, .5), C.light, mixc(C.fw[0], WHITE, .3), mixc(C.fw[2], WHITE, .3), mixc(C.fw[1], WHITE, .25)];
  var spark = [], edges = new Path2D(), i, j;
  function P3(la, lo) { var cl = Math.cos(la); return [Math.sin(lo + rot) * cl, -Math.sin(la), Math.cos(lo + rot) * cl]; }
  for (i = 0; i < BALL_LAT; i++) {
    var la0 = -Math.PI / 2 + i / BALL_LAT * Math.PI, la1 = la0 + Math.PI / BALL_LAT;
    for (j = 0; j < BALL_LON; j++) {
      var lo0 = j / BALL_LON * 6.2832 + (i % 2) * Math.PI / BALL_LON, lo1 = lo0 + 6.2832 / BALL_LON;
      var a = P3(la0, lo0), b = P3(la0, lo1), c = P3(la1, lo1), d = P3(la1, lo0);
      var cz = (a[2] + b[2] + c[2] + d[2]) / 4; if (cz < -.05) continue;
      var seed = ballSeed[i * BALL_LON + j];
      var tris = [[a, b, c], [a, c, d]];
      for (var t = 0; t < 2; t++) {
        var q = tris[t];
        var nx = (q[0][0] + q[1][0] + q[2][0]) / 3, ny = (q[0][1] + q[1][1] + q[2][1]) / 3, nz = (q[0][2] + q[1][2] + q[2][2]) / 3;
        if (nz < 0) continue;
        var lam = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
        var wave = .5 + .5 * Math.sin(T * .7 - (i * .9 + j * .55) + seed * 6);             /* slow light running over the facets */
        var fl = seed < .3 ? .45 + seed * 1.8 : 0;                                           /* about 1 facet in 3 can flash, each with its own strength */
        var tw = fl * Math.pow(.5 + .5 * Math.sin(T * (.35 + seed * 1.2) + seed * 40 + t * 2), 6);
        var br = clamp(.04 + Math.pow(lam, 1.4) * .78 + wave * .14 * k + tw * .8 * k + glowK * .25, 0, 1.25);
        var base = cols[((seed * 97) | 0) % (seed < .55 ? 2 : cols.length)];
        var col = br > .85 ? mixc(base, WHITE, (br - .85) * 2.6) : shade(base, -(1 - br / .85) * .88);
        ctx.fillStyle = css(col, .96);
        var sx = x + q[0][0] * R, sy = y + q[0][1] * R;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x + q[1][0] * R, y + q[1][1] * R); ctx.lineTo(x + q[2][0] * R, y + q[2][1] * R); ctx.closePath(); ctx.fill();
        edges.moveTo(sx, sy); edges.lineTo(x + q[1][0] * R, y + q[1][1] * R); edges.lineTo(x + q[2][0] * R, y + q[2][1] * R); edges.closePath();
        if (tw > .42 && nz > .35) spark.push([x + nx * R, y + ny * R, tw, seed]);
      }
    }
  }
  ctx.strokeStyle = css(shade(C.light, -.85), .3); ctx.lineWidth = Math.max(.6, R * .03); ctx.stroke(edges);
  /* glassy sheen */
  ctx.globalCompositeOperation = 'lighter';
  var sg = ctx.createRadialGradient(x - R * .42, y - R * .48, 0, x - R * .42, y - R * .48, R * .75);
  sg.addColorStop(0, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
  /* sparkles on single facets */
  spark.sort(function (u, v) { return v[2] - u[2]; });
  for (i = 0; i < Math.min(spark.length, 3 + Math.round(glowK * 2)); i++) {
    var sp = spark[i], ss = R * (.13 + .22 * sp[2]) * (1 + glowK * .6);
    ctx.globalAlpha = Math.min(.95, (sp[2] - .42) * 2.6 * (.45 + sp[3] * 2.2) * (.7 + ik * .5));
    ctx.drawImage(starSpr, sp[0] - ss, sp[1] - ss, ss * 2, ss * 2);
  }
  /* at midnight the ball throws a crown of soft rays */
  if (glowK > .3) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(T * .15);
    ctx.globalAlpha = Math.min(.5, (glowK - .3) * .7);
    for (i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.drawImage(raySpr, -R * .25, -R * 6, R * .5, R * 5.2); }
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
/* the lit drop pole above the tower: bulbs chase down while the ball drops */
function drawMast(x, top, bot, R) {
  ctx.fillStyle = css(shade(C.top, -.3));
  ctx.fillRect(x - R * .14, top - R * 1.3, R * .28, bot - top + R * 3);
  ctx.fillRect(x - R * 1.3, bot + R * 1.02, R * 2.6, R * .28);
  ctx.globalCompositeOperation = 'lighter';
  var n = 14, chase = kFinal > .01 || ballDrop > 0 ? T * 9 : T * 2.2;
  for (var i = 0; i <= n; i++) {
    var yy = lerp(top, bot, i / n), on = .25 + .75 * Math.pow(.5 + .5 * Math.sin(i * 1.3 - chase), 4);
    ctx.globalAlpha = on * .9; var r = R * .32;
    ctx.drawImage(dotSpr, x - r, yy - r, r * 2, r * 2);
  }
  for (i = 0; i < 7; i++) { var px = lerp(x - R * 1.15, x + R * 1.15, i / 6), on2 = .3 + .7 * (.5 + .5 * Math.sin(i * 2 + T * 3)); ctx.globalAlpha = on2 * .8;
    ctx.drawImage(dotSpr, px - R * .28, bot + R * 1.16 - R * .28, R * .56, R * .56); }
  var br = R * .42, bl = .5 + .5 * Math.sin(RT * 2.2);
  ctx.globalAlpha = bl; ctx.drawImage(beaconSpr, x - br, top - R * 1.3 - br, br * 2, br * 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawFlute(x, y, h, tilt, f) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  var bowl = new Path2D();
  bowl.moveTo(0, -.38 * h);
  bowl.bezierCurveTo(.07 * h, -.39 * h, .118 * h, -.53 * h, .112 * h, -.71 * h);
  bowl.bezierCurveTo(.107 * h, -.86 * h, .094 * h, -.95 * h, .1 * h, -h);
  bowl.lineTo(-.1 * h, -h);
  bowl.bezierCurveTo(-.094 * h, -.95 * h, -.107 * h, -.86 * h, -.112 * h, -.71 * h);
  bowl.bezierCurveTo(-.118 * h, -.53 * h, -.07 * h, -.39 * h, 0, -.38 * h);
  /* liquid */
  ctx.save(); ctx.clip(bowl);
  var lev = -.86 * h + Math.sin(T * 2 + x) * .004 * h, lc = mixc([246, 214, 140], C.light, .3);
  ctx.save(); ctx.rotate(-tilt);
  var g = ctx.createLinearGradient(0, -h, 0, -.3 * h); g.addColorStop(0, css(shade(lc, .35), .85)); g.addColorStop(1, css(shade(lc, -.2), .9));
  ctx.fillStyle = g; ctx.fillRect(-h, lev, 2 * h, 2 * h);
  ctx.fillStyle = 'rgba(255,250,235,.75)'; ctx.fillRect(-h, lev - .006 * h, 2 * h, .01 * h);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (var i = 0; i < f.bub.length; i++) { var b = f.bub[i], by = -.39 * h - b.y * h * 1.1; if (by < lev) continue; ctx.beginPath(); ctx.arc(b.x * h + Math.sin(b.y * 40 + i) * .004 * h, by, b.r * h, 0, 6.283); ctx.fill(); }
  ctx.restore();
  /* glass */
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill(bowl);
  ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = Math.max(1, 1.6 * S); ctx.stroke(bowl);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, 3.5 * S); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-.075 * h, -.93 * h); ctx.bezierCurveTo(-.09 * h, -.8 * h, -.095 * h, -.65 * h, -.075 * h, -.52 * h); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, 2 * S);
  ctx.beginPath(); ctx.moveTo(.08 * h, -.9 * h); ctx.bezierCurveTo(.09 * h, -.8 * h, .09 * h, -.7 * h, .08 * h, -.6 * h); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1, 1.2 * S);
  ctx.beginPath(); ctx.ellipse(0, -h, .1 * h, .012 * h, 0, 0, 6.283); ctx.stroke();
  /* stem + foot */
  var sg = ctx.createLinearGradient(-.01 * h, 0, .01 * h, 0); sg.addColorStop(0, 'rgba(255,255,255,.18)'); sg.addColorStop(.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,.15)');
  ctx.fillStyle = sg; ctx.fillRect(-.007 * h, -.385 * h, .014 * h, .375 * h);
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.ellipse(0, 0, .16 * h, .025 * h, 0, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function reflect(hz, squash, alpha) {
  /* copy the scene above the line once, then lay it back flipped and rippled in thin strips */
  var wh = H - hz, srcH = Math.min(hz, Math.ceil(wh / squash)), sh = Math.max(2, Math.round(3 * RS)), amp = 5 * S;
  if (refl.width !== W || refl.height !== srcH) { refl.width = W; refl.height = srcH; }
  rcx.globalCompositeOperation = 'copy'; rcx.drawImage(cv, 0, hz - srcH, W, srcH, 0, 0, W, srcH);
  ctx.globalAlpha = alpha;
  for (var y = 0; y < wh; y += sh) {
    var srcY = srcH - (y + sh) / squash; if (srcY < 0) break;
    var off = Math.sin(y * .09 / S - T * 2.1) * amp * (.4 + y / wh) + Math.sin(y * .031 / S + T * 1.3) * amp * .6;
    ctx.save(); ctx.translate(0, hz + y + sh); ctx.scale(1, -1);
    ctx.drawImage(refl, 0, srcY, W, sh / squash, off, 0, W, sh); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
var __pt = null, __pl = 0, __pn = '';
function PT(n) { if (!__pt) return; var t = performance.now(); if (__pn) __pt[__pn] = (__pt[__pn] || 0) + t - __pl; __pl = t; __pn = n; }
function render() {
  PT('bg');
  var sp = P.speed / 100, ik = P.intensity / 100, ar = P.audioReact / 100;
  var shx = (rnd() - .5) * shake * 18 * S, shy = (rnd() - .5) * shake * 18 * S;
  var px = par.x, py = par.y, M = PM;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  /* background */
  ctx.drawImage(bg, -M - px * M * .25, 0);
  /* twinkling stars */
  PT('twinkling');
  if (P.scene !== 1) {
    ctx.fillStyle = css(mixc(WHITE, C.light, .3), .9);
    for (var i = 0; i < 70; i++) { var sx = ((i * 977.3) % 1) * 0 + ((i * 0.6180339 * W * 1.7) % W), sy = ((i * 0.41421 * H * 2.3) % ((HZ || H) * .7));
      if (sx < W * .3 && sy < H * .4) continue;
      var tw = .5 + .5 * Math.sin(T * (1 + (i % 5) * .4) + i); if (tw < .55) continue;
      var s = (tw - .5) * 4 * RS; ctx.globalAlpha = (tw - .5) * 1.4; ctx.fillRect(sx - s / 2, sy, s, RS); ctx.fillRect(sx, sy - s / 2, RS, s); }
    ctx.globalAlpha = 1;
  }
  /* ballroom sunburst */
  PT('ballroom');
  if (P.scene === 2) {
    ctx.save(); ctx.translate(L0.cx - px * 8 * S, L0.cy); ctx.rotate(T * .03 + kFinal * T * .6);
    var sr = Math.hypot(W, H) * .75; ctx.globalAlpha = .8 + kCeleb * .6 * ik; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sun, -sr, -sr, sr * 2, sr * 2); ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  /* champagne drifting bokeh */
  PT('champagne');
  if (P.scene === 1) {
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 18; i++) { var bx = ((i * .618 + T * .004 * (1 + i % 3)) % 1) * W * 1.1 - W * .05, by = H * (.15 + ((i * .37) % .75)) + Math.sin(T * .3 + i) * 20 * S, br = (30 + (i * 17) % 60) * S;
      if (bx < W * .3 && by < H * .45) continue;
      ctx.globalAlpha = (.08 + .07 * Math.sin(T * .5 + i * 2)) * (1 + aud.bands[i % 16] * ar); ctx.drawImage(bokehSpr, bx - br, by - br, br * 2, br * 2); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  /* searchlights */
  PT('searchlights');
  if (P.searchlights && P.scene !== 1) {
    ctx.globalCompositeOperation = 'lighter';
    var bk = (.18 + .5 * kCeleb + .25 * kFinal) * (.4 + ik * .8);
    for (i = 0; i < (kCeleb > .3 ? 4 : 2); i++) {
      var bx2 = W * [.42, .9, .62, .28][i], ang = Math.sin(T * (.13 + i * .05) * (1 + kCeleb * 2) + i * 2) * .5;
      ctx.save(); ctx.translate(bx2 - px * 10 * S, (HZ || H)); ctx.rotate(ang); ctx.globalAlpha = bk * .35;
      ctx.drawImage(beamSpr, -90 * S, -H * 1.1, 180 * S, H * 1.1); ctx.restore();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  /* the New Year ball, floating free in the sky where the moon would be */
  if (P.scene === 0 && P.timeBall) {
    var sbR = H * .04, sbX = W * .905 - px * M * .12 + Math.sin(T * .23) * 6 * S, sbY = lerp(H * .14, H * .27, ballDrop) + Math.sin(T * .6) * H * .005 - py * 2 * S;
    drawBall(sbX, sbY, sbR, ballGlow + kFinal * .25 + aud.beat * ar * .3);
  }
  /* back fireworks */
  PT('back');
  fbx.setTransform(1, 0, 0, 1, 0, 0); fbx.clearRect(0, 0, W, H); drawSparks(fbx, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(fxB, 0, 0); ctx.globalCompositeOperation = 'source-over';
  /* skyline */
  PT('skyline');
  if (P.scene === 0) {
    var shifts = [.25, .55, 1];
    for (var L = 0; L < 3; L++) {
      var ox = -M - px * M * shifts[L], oy = -py * 4 * S * shifts[L] + shy * shifts[L] * .3;
      ctx.drawImage(LAY[L], ox, oy + Math.max(0, L === 2 ? 0 : 0));
      /* live windows and beacons */
      for (i = 0; i < WIN.length; i++) { var w = WIN[i]; if (w.L !== L) continue;
        var v = .5 + .5 * Math.sin(T * w.sp + w.ph) + aud.bands[w.band] * ar * .8; if (v < .5) { ctx.fillStyle = css(shade(C.top, -.5), .85); ctx.fillRect(w.x + ox, w.y + oy, w.w, w.h); }
        else if (v > 1.1) { ctx.fillStyle = css(mixc(w.c, WHITE, .5), .9); ctx.fillRect(w.x + ox, w.y + oy, w.w, w.h); } }
      for (i = 0; i < BEACON.length; i++) { var bc = BEACON[i]; if (bc.L !== L) continue; var bv = Math.sin(RT * 2.2 + bc.ph);
        if (bv > .2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (bv - .2) * 1.1; var br2 = 10 * S;
          ctx.fillStyle = 'rgba(255,60,60,1)'; ctx.drawImage(dotSpr, bc.x + ox - br2, bc.y + oy - br2, br2 * 2, br2 * 2);
          ctx.fillRect(bc.x + ox - RS, bc.y + oy - RS, 2 * RS, 2 * RS); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
      if (false) {
      }
    }
    if (skyFlash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = css(skyCol, Math.min(.12, skyFlash * .07) * ik); ctx.fillRect(0, 0, W, HZ); ctx.globalCompositeOperation = 'source-over'; }
    if (qLevel > 1) reflect(HZ, .55, .55); else reflect(HZ, .55, .4);
    var wg = ctx.createLinearGradient(0, HZ, 0, H); wg.addColorStop(0, css(shade(C.bot, -.4), .35)); wg.addColorStop(1, css(shade(C.top, -.4), .8));
    ctx.fillStyle = wg; ctx.fillRect(0, HZ, W, H - HZ);
    /* glints on the water */
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = css(C.light, .35 * (.5 + ik)); ctx.lineWidth = Math.max(1, RS);
    ctx.beginPath();
    for (i = 0; i < 60; i++) { var gx = ((i * .618 * 7.3) % 1) * W, gy = HZ + 4 * S + ((i * .414 * 3.1) % 1) * (H - HZ) * .9, gv = Math.sin(T * 1.4 + i * 2.3);
      if (gv > .3) { var gl = (gv - .3) * 30 * S * (1 + (gy - HZ) / (H - HZ)); ctx.moveTo(gx - gl, gy); ctx.lineTo(gx + gl, gy); } }
    ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
  }
  /* ballroom: garlands, mirror ball, light spots, floor reflection */
  PT('ballroom:');
  if (P.scene === 2) {
    ctx.fillStyle = css(C.light, .8);
    ctx.beginPath();
    for (i = 0; i < GARL.length; i++) { var gg = GARL[i], sag = gg.sag * (1 + .08 * Math.sin(T * gg.sp + gg.ph)), sw = Math.sin(T * gg.sp * .7 + gg.ph) * 6 * S;
      var len = gg.x1 - gg.x0, nb = Math.max(6, Math.round(len / (13 * S)));
      for (var bj = 0; bj <= nb; bj++) { var t = bj / nb, xx = gg.x0 + len * t - px * 6 * S, yy = 4 * S + sag * 4 * t * (1 - t), r = (2.4 + (bj % 4 === 0 ? 1.6 : 0)) * S;
        xx += sw * 4 * t * (1 - t); ctx.moveTo(xx + r, yy); ctx.arc(xx, yy, r, 0, 6.283); } }
    ctx.fill();
    if (P.timeBall) {
      var hx = W * .84 - px * 14 * S, hy = lerp(H * .17, H * .34, ballDrop), bR2 = H * .045;
      ctx.strokeStyle = css(C.light, .5); ctx.lineWidth = Math.max(1, 1.2 * S); ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(hx, hy - bR2); ctx.stroke();
      drawBall(hx, hy, bR2, ballGlow + kFinal * .25 + aud.beat * ar * .4);
      /* spots thrown by the mirror ball */
      ctx.globalCompositeOperation = 'lighter';
      var spk = (.12 + .25 * kCeleb + .1 * aud.level * ar) * (.4 + ik);
      for (i = 0; i < 16; i++) { var sxp = ((i * .618 + T * .006 * (1 + (i % 3) * .3)) % 1) * W * 1.2 - W * .1, syp = H * (.08 + ((i * .37) % .8)), rr = (5 + (i % 4) * 2) * S;
        if (sxp < W * .3 && syp < H * .45) continue;
        ctx.globalAlpha = spk * (.25 + ((i * .37) % 1) * .75) * (.6 + .4 * Math.sin(T * (.4 + (i % 4) * .15) + i)); ctx.drawImage(dotSpr, sxp - rr * 2, syp - rr, rr * 4, rr * 2); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    reflect(FLOOR, .5, .22);
  }
  /* champagne flutes */
  PT('champagne');
  if (P.scene === 1) {
    var fh = Math.min(H * .5, W * .42), cl = Math.sin(clink * 14) * clink * .05;
    if (P.timeBall) { var hx2 = W * .84 - px * 14 * S, hy2 = lerp(H * .12, H * .3, ballDrop), bR3 = H * .035;
      ctx.strokeStyle = css(C.light, .45); ctx.lineWidth = Math.max(1, S); ctx.beginPath(); ctx.moveTo(hx2, 0); ctx.lineTo(hx2, hy2 - bR3); ctx.stroke();
      drawBall(hx2, hy2, bR3, ballGlow + kFinal * .25 + aud.beat * ar * .3); }
    drawFlute(W * .775 - px * 22 * S, H * .985, fh, .2 - cl, fl[0]);
    drawFlute(W * .905 - px * 26 * S, H * .985, fh, -.2 + cl, fl[1]);
    if (clink > .9) { for (i = 0; i < 6; i++) { var a3 = -1.57 + (rnd() - .5) * 1.6, v3 = (150 + rnd() * 250) * S; spark(W * .84, H * .985 - fh * .98, Math.cos(a3) * v3, Math.sin(a3) * v3, .8 + rnd() * .5, 6, 2 * S, 1, 1.5, 300 * S); } }
    ctx.globalAlpha = 1;
    for (i = 0; i < bubs.length; i++) { var u = bubs[i], ur = u.r * S * (1 + aud.bands[u.band] * ar * .6); ctx.globalAlpha = .55; ctx.drawImage(bubSpr, u.x - ur, u.y - ur, ur * 2, ur * 2); }
    ctx.globalAlpha = 1;
  }
  /* glitter */
  PT('glitter');
  ctx.globalCompositeOperation = 'lighter';
  var gcol = css(mixc(C.light, WHITE, .35));
  ctx.fillStyle = gcol;
  for (i = 0; i < glit.length; i++) { var g2 = glit[i], tw2 = Math.sin(T * g2.f * 2 + g2.ph); if (tw2 < 0) continue;
    var al = tw2 * (.35 + .65 * ik) * (1 + aud.bands[g2.band] * ar); if (g2.x < W * .3 && g2.y < H * .45) al *= .3;
    ctx.globalAlpha = Math.min(1, al); var gs = (g2.s < .85 ? 1.3 : 2.4) * RS; ctx.fillRect(g2.x, g2.y, gs, gs);
    if (g2.s > .93 && tw2 > .8) { var cs = 7 * S * tw2; ctx.globalAlpha = al * .7; ctx.fillRect(g2.x - cs, g2.y + gs / 2 - .5, cs * 2, 1); ctx.fillRect(g2.x + gs / 2 - .5, g2.y - cs, 1, cs * 2); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  /* confetti (batched by color and side) */
  PT('confetti');
  drawConfetti();
  drawStreamers();
  /* text */
  PT('text');
  drawText(shx, shy, px, py);
  ctx.globalAlpha = 1;
  var pr = 560 * TS * (1 + kFinal * .3);
  ctx.drawImage(plate, L0.cx - pr * 1.3, L0.cy - pr * .75, pr * 2.6, pr * 1.5);
  ctx.drawImage(tx, 0, 0);
  /* front fx */
  PT('front');
  ffx.setTransform(1, 0, 0, 1, 0, 0); ffx.clearRect(0, 0, W, H); drawSparks(ffx, 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(fxF, 0, 0);
  /* bloom */
  PT('bloom');
  var gk = P.glow / 100 * (1 + aud.beat * ar * .6 + aud.level * ar * .3 + kFinal * .3);
  if (gk > 0.01) {
    gcx.setTransform(1, 0, 0, 1, 0, 0); gcx.globalCompositeOperation = 'source-over'; gcx.clearRect(0, 0, glw.width, glw.height);
    gcx.filter = 'blur(' + Math.max(1, Math.round(3 * glw.width / 480)) + 'px)';
    gcx.drawImage(fxB, 0, 0, glw.width, glw.height); gcx.drawImage(fxF, 0, 0, glw.width, glw.height); gcx.drawImage(tx, 0, 0, glw.width, glw.height);
    gcx.filter = 'none';
    ctx.globalAlpha = Math.min(1, gk); ctx.drawImage(glw, 0, 0, W, H);
    if (gk > 1) { ctx.globalAlpha = gk - 1; ctx.drawImage(glw, 0, 0, W, H); }
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'source-over';
  /* vignette + tension */
  PT('vignette');
  var tk = P.tension / 100;
  ctx.globalAlpha = 1; ctx.drawImage(vign, 0, 0);
  if (kFinal > .01) { ctx.globalAlpha = kFinal * tk * (.4 + .25 * Math.exp(-tickAge * 4)); ctx.drawImage(vign, 0, 0); ctx.drawImage(vign, 0, 0); ctx.globalAlpha = 1; }
  if (flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = css(flashCol, flash * flash * .42 * (.4 + ik * .6)); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  PT('');
}
function drawConfetti() {
  if (!conf.length) return;
  var b = {};
  for (var i = 0; i < conf.length; i++) {
    var q = conf[i], fc = Math.cos(q.f), lv = fc > .45 ? 2 : fc > -.2 ? 1 : 0, key = q.c * 3 + lv;
    (b[key] || (b[key] = [])).push(q);
  }
  for (var k in b) {
    var arr = b[k], ci = (k / 3) | 0, lv2 = k % 3;
    ctx.fillStyle = C.confS[ci][lv2]; ctx.beginPath();
    for (i = 0; i < arr.length; i++) {
      var q2 = arr[i], c = Math.cos(q2.r), s = Math.sin(q2.r), hw = q2.w * .5 * Math.abs(Math.cos(q2.f)) + .6, hh = q2.h * .5;
      if (q2.sh) { ctx.moveTo(q2.x + hw, q2.y); ctx.ellipse(q2.x, q2.y, hw, q2.w * .5, q2.r, 0, 6.283); continue; }
      ctx.moveTo(q2.x + c * hw - s * hh, q2.y + s * hw + c * hh);
      ctx.lineTo(q2.x - c * hw - s * hh, q2.y - s * hw + c * hh);
      ctx.lineTo(q2.x - c * hw + s * hh, q2.y - s * hw - c * hh);
      ctx.lineTo(q2.x + c * hw + s * hh, q2.y + s * hw - c * hh); ctx.closePath();
    }
    ctx.fill();
  }
}
function drawStreamers() {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (var i = 0; i < streams.length; i++) {
    var s = streams[i], pts = s.pts; ctx.strokeStyle = C.confS[s.c][(i % 2) + 1]; ctx.lineWidth = s.w; ctx.beginPath();
    for (var j = 0; j < pts.length; j++) {
      var nx = j < pts.length - 1 ? pts[j + 1][1] - pts[j][1] : 0, ny = j < pts.length - 1 ? -(pts[j + 1][0] - pts[j][0]) : 0, nl = Math.hypot(nx, ny) || 1;
      var o = Math.sin(j * .9 + s.ph + T * 3) * 7 * S, x = pts[j][0] + nx / nl * o, y = pts[j][1] + ny / nl * o;
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/* ---------------- text layer ---------------- */
var LABELS = { d: '天', h: '小时', m: '分钟', s: '秒' };
/* 年份前后的“距离 / 年还有”相对年份数字的字号比例：0.55 ≈ 115px（数字 210px 时），
   和下方倒计时（132px）接近；想更大往 0.62 调，更小往 0.4 调。 */
var YEAR_TXT_RATIO = .4;
function foilGrad(c, base, fs) {
  var d = C.digit, g = c.createLinearGradient(0, base - fs * .78, 0, base + fs * .04);
  g.addColorStop(0, css(shade(d, .62))); g.addColorStop(.3, css(d)); g.addColorStop(.49, css(shade(d, -.38)));
  g.addColorStop(.53, css(shade(d, .2))); g.addColorStop(.78, css(shade(d, .55))); g.addColorStop(1, css(shade(d, -.25)));
  return g;
}
function paint(c, ch, x, base, fs, fill) {
  var fin = C.finish;
  if (fin === 1) {
    c.fillStyle = css(shade(C.digit, -.7), .9); c.fillText(ch, x, base + fs * .018);
    c.fillStyle = fill; c.fillText(ch, x, base);
    c.strokeStyle = css(shade(C.digit, .7), .5); c.lineWidth = Math.max(1, fs * .006); c.strokeText(ch, x, base);
  } else if (fin === 2) {
    c.strokeStyle = css(C.digit); c.lineWidth = Math.max(1.5, fs * .028); c.strokeText(ch, x, base);
    c.strokeStyle = css(mixc(C.digit, WHITE, .75)); c.lineWidth = Math.max(1, fs * .009); c.strokeText(ch, x, base);
  } else { c.fillStyle = css(C.digit); c.fillText(ch, x, base); }
}
function glyph(c, sl, x, base, fs, fill, clipTop, clipH, slotW) {
  if (sl.t >= 1 || sl.p === sl.c) { paint(c, sl.c, x, base, fs, fill); return; }
  var t = sl.t, e = easeOut(t), mode = P.transition, a0 = c.globalAlpha;
  c.save(); c.beginPath(); c.rect(x - slotW * .62, clipTop, slotW * 1.24, clipH); c.clip();
  if (mode === 0) {
    var d = fs * .95;
    c.globalAlpha = a0 * (1 - e); paint(c, sl.p, x, base - d * e, fs, fill);
    c.globalAlpha = a0 * Math.min(1, e * 1.4); c.translate(0, d * (1 - easeBack(Math.min(1, t * 1.05)))); paint(c, sl.c, x, base, fs, fill);
  } else if (mode === 1) {
    var mid = base - fs * .36, sc = t < .5 ? 1 - t * 2 : (t - .5) * 2, ch = t < .5 ? sl.p : sl.c;
    c.translate(0, mid); c.scale(1, Math.max(.02, easeOut(sc))); c.translate(0, -mid);
    c.globalAlpha = a0 * (.4 + .6 * sc); paint(c, ch, x, base, fs, fill);
  } else {
    var m2 = base - fs * .36;
    c.globalAlpha = a0 * (1 - e); c.translate(x, m2); c.scale(1 + e * .25, 1 + e * .25); c.translate(-x, -m2); paint(c, sl.p, x, base, fs, fill);
    c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x - slotW * .62, clipTop, slotW * 1.24, clipH); c.clip();
    c.globalAlpha = a0 * e; var s2 = .85 + .15 * e; c.translate(x, m2); c.scale(s2, s2); c.translate(-x, -m2); paint(c, sl.c, x, base, fs, fill);
  }
  c.restore(); c.globalAlpha = a0;
}
function spacedText(c, str, x, base, px, spacing, alpha) {
  c.font = '600 ' + Math.max(1, Math.round(px)) + 'px ' + UIFONT;
  try { c.letterSpacing = Math.round(px * spacing) + 'px'; } catch (e) { }
  c.globalAlpha = alpha; c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = px * .6; c.fillText(str, x + px * spacing * .5, base); c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)';
  try { c.letterSpacing = '0px'; } catch (e) { }
}
function star4(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }

function drawText(shx, shy, px, py) {
  var c = tcx, st = timeState(), S = TS;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  var Sx = S, cx = L0.cx - px * 10 * S + shx, cy = L0.cy - py * 6 * S + shy;
  var fi = P.digitFont, ik = P.intensity / 100;
  var aCount = kCount * (1 - kFinal) * (1 - kCeleb);
  L0.unitPos = {};
  /* ---------- countdown block ---------- */
  if (aCount > .01) {
    var yearFs = 210 * Sx, rowFs = 132 * Sx, topFs = 19 * Sx, labFs = 15 * Sx;
    var hasYear = P.showYear, h = (hasYear ? 30 + 160 : 0) + 100 + (P.showLabels ? 42 : 0);
    var y0 = cy - h * Sx / 2;
    var yearBase = y0 + (hasYear ? 30 * Sx + yearFs * .74 : 0);
    var rowBase = (hasYear ? yearBase + 46 * Sx : y0) + rowFs * .74;
    c.globalAlpha = aCount;
    if (hasYear) {
      /* line above the year */
      var tt = String(P.topText || '').toUpperCase();
      if (tt) {
        c.fillStyle = css(C.accent);
        spacedText(c, tt, cx, y0 + topFs * .8, topFs, .42, aCount * .78);
        c.font = '600 ' + Math.round(topFs) + 'px ' + UIFONT; try { c.letterSpacing = Math.round(topFs * .42) + 'px'; } catch (e) { }
        var tw = c.measureText(tt).width; try { c.letterSpacing = '0px'; } catch (e) { }
        c.strokeStyle = css(C.digit, .55 * aCount); c.lineWidth = Math.max(1, Sx);
        var ly = y0 + topFs * .5, lg = 26 * Sx, ll = 90 * Sx;
        c.beginPath(); c.moveTo(cx - tw / 2 - lg - ll, ly); c.lineTo(cx - tw / 2 - lg, ly); c.moveTo(cx + tw / 2 + lg, ly); c.lineTo(cx + tw / 2 + lg + ll, ly); c.stroke();
        c.fillStyle = css(mixc(C.digit, WHITE, .4), aCount); c.globalAlpha = 1;
        star4(c, cx - tw / 2 - lg - ll - 8 * Sx, ly, 6 * Sx); star4(c, cx + tw / 2 + lg + ll + 8 * Sx, ly, 6 * Sx);
      }
      c.globalAlpha = aCount;
      /* ---------- 距离 2027 年还有 ----------
         年份数字保持大号；前后“距离 / 年还有”按 YEAR_TXT_RATIO 缩小，三段共用一条基线并整体居中。
         需要改文案就改 preTxt / postTxt。 */
      var preTxt = '距离', postTxt = '年还有', ys = String(st.celeb ? st.year : st.next);
      var numFs = yearFs, txtFs = yearFs * YEAR_TXT_RATIO, gapX = yearFs * 0.1;
      setFont(c, fi, numFs);
      try { c.letterSpacing = Math.round(numFs * .03) + 'px'; } catch (e) { }
      var numW = c.measureText(ys).width;
      try { c.letterSpacing = '0px'; } catch (e) { }
      c.font = '600 ' + Math.max(1, Math.round(txtFs)) + 'px ' + UIFONT;
      var preW = c.measureText(preTxt).width, postW = c.measureText(postTxt).width;
      /* 超宽时整行等比缩小，避免顶到屏幕两边 */
      var fit = Math.min(1, (W * .88) / (preW + numW + postW + gapX * 2));
      numFs *= fit; txtFs *= fit; numW *= fit; preW *= fit; postW *= fit; gapX *= fit;
      var totW = preW + numW + postW + gapX * 2, lx0 = cx - totW / 2;
      /* 小字与数字光学居中对齐：数字中线 ≈ base - 0.35*fs */
      var sBase = yearBase - numFs * .35 + txtFs * .35;
      var yg = foilGrad(c, yearBase, numFs), sg2 = foilGrad(c, sBase, txtFs);
      c.globalAlpha = aCount * .95;
      c.font = '600 ' + Math.max(1, Math.round(txtFs)) + 'px ' + UIFONT;
      c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = txtFs * .5;
      c.fillStyle = sg2;
      c.fillText(preTxt, lx0 + preW / 2, sBase);
      c.fillText(postTxt, lx0 + preW + gapX + numW + gapX + postW / 2, sBase);
      c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)';
      c.globalAlpha = aCount;
      setFont(c, fi, numFs);
      try { c.letterSpacing = Math.round(numFs * .03) + 'px'; } catch (e) { }
      paint(c, ys, lx0 + preW + gapX + numW / 2 + numFs * .015, yearBase, numFs, yg);
      try { c.letterSpacing = '0px'; } catch (e) { }
    }
    /* units row */
    var keys = ['d', 'h', 'm', 's'].filter(function (k) { return slots[k].length; });
    setFont(c, fi, rowFs);
    var dw = maxDigitW(fi, rowFs) * 1.04, gap = dw * 1.05, tot = 0;
    keys.forEach(function (k, i) { tot += slots[k].length * dw + (i ? gap : 0); });
    var x = cx - tot / 2, rg = foilGrad(c, rowBase, rowFs), clipTop = rowBase - rowFs * .9, clipH = rowFs * 1.1;
    keys.forEach(function (k, i) {
      if (i) {
        /* diamond separator */
        var sxp = x + gap / 2, syp = rowBase - rowFs * .37, r = 6 * Sx;
        c.globalAlpha = aCount; c.fillStyle = css(mixc(C.digit, WHITE, .2), .85);
        c.beginPath(); c.moveTo(sxp, syp - r * 1.6); c.lineTo(sxp + r, syp); c.lineTo(sxp, syp + r * 1.6); c.lineTo(sxp - r, syp); c.fill();
        x += gap;
      }
      var sl = slots[k], uw = sl.length * dw, ux = x;
      setFont(c, fi, rowFs); c.globalAlpha = aCount;
      for (var j = 0; j < sl.length; j++) glyph(c, sl[j], x + dw * (j + .5), rowBase, rowFs, rg, clipTop, clipH, dw);
      L0.unitPos[k] = { x: ux + uw / 2, y: rowBase - rowFs * .4, w: uw };
      if (k === 'd' && dayFx > 0) {
        c.save(); c.globalCompositeOperation = 'source-atop';
        var sw = ux - uw * .5 + (1 - dayFx) * uw * 2, sg = c.createLinearGradient(sw - uw * .3, 0, sw + uw * .3, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg; c.globalAlpha = 1; c.fillRect(ux - uw, clipTop, uw * 3, clipH); c.restore();
      }
      if (P.showLabels) { c.fillStyle = css(C.accent); spacedText(c, LABELS[k], ux + uw / 2, rowBase + 40 * Sx, labFs, .38, aCount * .62); }
      x += uw;
    });
    if (dayMsg > 0) {
      var dm = Math.sin(Math.min(1, (1 - dayMsg) * 4) * Math.PI / 2) * Math.min(1, dayMsg * 3);
      c.fillStyle = css(mixc(C.digit, WHITE, .35));
      spacedText(c, 'ONE DAY CLOSER', cx, rowBase + (P.showLabels ? 92 : 56) * Sx, 17 * Sx, .5, aCount * dm);
    }
  }
  /* ---------- final 10 s ---------- */
  if (kFinal > .01 && lastFinalN > 0 || (kFinal > .01 && st.rem > 0)) {
    var n = st.celeb ? 1 : clamp(Math.ceil(st.rem / 1000), 1, 10), fs = L0.fs * (n === 10 ? .82 : 1);
    var tk = P.tension / 100, beat = Math.exp(-tickAge * 5);
    var sc = 1 + .16 * beat * (.4 + tk) + (10 - n) * .012 * tk;
    var fcy = cy + fs * .36, a = kFinal * (1 - kCeleb);
    c.save(); c.globalAlpha = a; c.translate(cx, cy); c.scale(sc, sc); c.translate(-cx, -cy);
    setFont(c, fi, fs);
    paint(c, String(n), cx, fcy, fs, foilGrad(c, fcy, fs));
    c.restore();
    /* progress ring of the current second */
    var frac = st.celeb ? 0 : (st.rem % 1000) / 1000, rr = fs * .62;
    c.globalAlpha = a * .25; c.strokeStyle = css(C.digit); c.lineWidth = Math.max(1, 2 * S);
    c.beginPath(); c.arc(cx, cy, rr, 0, 6.283); c.stroke();
    c.globalAlpha = a * .9; c.strokeStyle = css(mixc(C.digit, WHITE, .3)); c.lineWidth = Math.max(2, 5 * S); c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + frac * 6.283); c.stroke();
    var ea = -Math.PI / 2 + frac * 6.283; c.fillStyle = css(WHITE); star4(c, cx + Math.cos(ea) * rr, cy + Math.sin(ea) * rr, 9 * S);
    /* ticks */
    c.globalAlpha = a * .5; c.lineWidth = Math.max(1, 1.5 * S); c.beginPath();
    for (var i = 0; i < 60; i++) { var ta = i / 60 * 6.283, r0 = rr + 14 * S, r1 = rr + (i % 6 === 0 ? 30 : 20) * S; c.moveTo(cx + Math.cos(ta) * r0, cy + Math.sin(ta) * r0); c.lineTo(cx + Math.cos(ta) * r1, cy + Math.sin(ta) * r1); }
    c.stroke();
    c.fillStyle = css(C.accent);
    spacedText(c, "距离" + (st.celeb ? st.year : st.next) + "年还有", cx, cy - rr - 52 * S, 22 * S, .5, a * .85);
  }
  /* ---------- celebration ---------- */
  if (kCeleb > .01) {
    var ca = kCeleb, rv = clamp(revealT / 1.6, 0, 1);
    var tFs = 118 * S, yFs = 270 * S, yb = cy + 175 * S, tb = cy - 125 * S;
    var bob = Math.sin(T * 1.2) * 6 * S;
    /* script line, wiped in from the left */
    c.save();
    c.font = 'italic 400 ' + Math.round(tFs) + 'px ' + SCRIPT;
    var txt = String(P.celebText || 'Happy New Year'), tw2 = c.measureText(txt).width;
    if (tw2 > W * .86) { tFs *= W * .86 / tw2; c.font = 'italic 400 ' + Math.round(tFs) + 'px ' + SCRIPT; tw2 = c.measureText(txt).width; }
    var wipe = cx - tw2 / 2 - 40 * S + (tw2 + 80 * S) * easeOut(rv);
    c.beginPath(); c.rect(0, 0, wipe, H); c.clip();
    c.globalAlpha = ca;
    c.fillStyle = css(shade(C.digit, -.7), .8); c.fillText(txt, cx, tb + bob + tFs * .03);
    var tg = c.createLinearGradient(0, tb - tFs * .8, 0, tb + tFs * .2); tg.addColorStop(0, css(mixc(C.accent, WHITE, .5))); tg.addColorStop(1, css(mixc(C.digit, WHITE, .25)));
    c.fillStyle = tg; c.fillText(txt, cx, tb + bob);
    c.restore();
    if (rv < 1 && rnd() < .8) spark(wipe, tb - tFs * .3 + (rnd() - .5) * tFs * .6, (rnd() - .3) * 120 * S, (rnd() - .5) * 120 * S, .5 + rnd() * .4, rnd() < .5 ? 5 : 6, 1.6 * S, 1, 2, 60 * S);
    /* year */
    var yk = clamp((revealT - .5) / 1.1, 0, 1), ysc = .55 + .45 * easeBack(yk);
    c.save(); c.globalAlpha = ca * Math.min(1, yk * 2); c.translate(cx, yb - yFs * .37); c.scale(ysc, ysc); c.translate(-cx, -(yb - yFs * .37));
    setFont(c, fi, yFs); try { c.letterSpacing = Math.round(yFs * .03) + 'px'; } catch (e) { }
    paint(c, String(celebYear || st.year), cx + yFs * .015, yb + bob, yFs, foilGrad(c, yb + bob, yFs));
    try { c.letterSpacing = '0px'; } catch (e) { }
    c.restore();
  }
  /* shimmer sweep */
  var shk = P.shimmer / 100;
  if (shk > 0) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 1;
    var per = 7 / (P.speed / 100), ph = ((T * P.speed / 100) % 7) / 7, bw = 420 * S;
    var sx = lerp(cx - 900 * S, cx + 900 * S, ph);
    var g = c.createLinearGradient(sx - bw, 0, sx + bw, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,' + (.6 * shk).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.transform(1, 0, -.35, 1, cy * .35, 0);
    c.fillStyle = g; c.fillRect(sx - bw, 0, bw * 2, H);
    c.restore();
  }
}

/* ---------------- diagnostics / perf ---------------- */
var fpsAcc = 0, fpsN = 0, fps = 60, fpsWin = 0, fpsSamples = [];
function fpsTick(dt) {
  if (stepped) return; fpsAcc += dt; fpsN++;
  if (fpsAcc >= 2) {
    fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (!qLocked && fps < 40 && qLevel > 1 && RT > 6) { qLevel--; resize(); }
  }
}
function diag() {
  if (!P.diagnostics || !diagEl) return;
  var st = timeState();
  diagEl.textContent =
    'fps: ' + fps.toFixed(1) + '   quality: ' + ['', 'low', 'medium', 'high'][qLevel] + (qLocked ? ' (locked)' : ' (auto)') +
    '\nmode: ' + (st.celeb ? 'celebration' : st.rem <= 10600 ? 'final 10 s' : 'counting') + (previewing ? ' (preview)' : '') +
    '\nclock: ' + new Date(st.n).toString().slice(0, 24) + '\nremaining: ' + Math.round(st.rem / 1000) + ' s to ' + st.next +
    '\nproperties received: ' + propsSeen +
    '\naudio: ' + (aud.packets ? aud.packets + ' packets, peak ' + aud.maxv.toFixed(2) : 'NEVER ARRIVED') +
    '\nparticles: ' + parts.length + ' sparks, ' + conf.length + ' confetti' +
    '\nerrors: ' + (window.__errs && window.__errs.length ? window.__errs.slice(-2).join(' | ') : 'none');
}

/* ---------------- Lively callbacks ---------------- */
var propsSeen = 0, loadT = performance.now(), lastPropT = -1e9;
window.livelyPropertyListener = function (name, val) {
  propsSeen++;
  var tNow = performance.now();
  if (name === 'previewCeleb' || name === 'previewFinal' || name === 'previewDay') {
    /* Lively may replay every property right after loading: ignore buttons inside that burst */
    var inBurst = tNow - loadT < 1500 || (tNow - lastPropT < 300 && tNow - loadT < 20000);
    if (inBurst && !window.__allowEarlyButtons) return;
    if (name === 'previewCeleb') startPreviewCeleb(); else if (name === 'previewFinal') startPreviewFinal(); else startDayFx();
    return;
  }
  lastPropT = tNow;
  if (!(name in P)) return;
  if (/^(digitColor|skyTop|skyBottom|lightColor|fwColor1|fwColor2)$/.test(name)) val = normHex(val);
  else if (typeof P[name] === 'number') val = +val;
  else if (typeof P[name] === 'boolean') val = val === true || val === 'true' || val === 1;
  else val = val == null ? '' : String(val);
  P[name] = val;
  if (name === 'quality') { if (val > 0) { qLevel = val; qLocked = true; } else { qLocked = false; qLevel = 3; } resize(); return; }
  if (/^(palette|digitColor|skyTop|skyBottom|lightColor|digitFinish|fwColors|fwColor1|fwColor2|scene)$/.test(name)) palDirty = true;
  if (name === 'scene' || name === 'size' || name === 'posX') needBuild = true;
  if (name === 'digitFont' || name === 'size') mwCache = {};
  if (name === 'diagnostics') { if (diagEl) diagEl.style.display = val ? 'block' : 'none'; }
};
var running = true, raf = 0, lastT = performance.now();
window.livelyWallpaperPlaybackChanged = function (d) {
  var s = d; try { if (typeof d === 'string') s = JSON.parse(d); } catch (e) { }
  if (s && s.IsPaused) { running = false; cancelAnimationFrame(raf); }
  else if (!running && !stepped) { running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); }
};

/* ---------------- input（只在卡片内部生效，不劫持整页鼠标） ---------------- */
var hitBox = cv.parentElement || cv;
function localXY(e) {
  var r = cv.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * RS, y: (e.clientY - r.top) * RS,
    inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
  };
}
function onMove(e) {
  var pt = localXY(e);
  if (!pt.inside) { mouse.has = false; return; }
  var x = pt.x, y = pt.y;
  if (mouse.has && P.cursorSparkles) {
    var d = Math.hypot(x - mouse.x, y - mouse.y), n = Math.min(8, d / (14 * S));
    for (var i = 0; i < n; i++) { var t = i / n, a = rnd() * 6.28, v = rnd() * 50 * S;
      spark(lerp(mouse.x, x, t), lerp(mouse.y, y, t), Math.cos(a) * v, Math.sin(a) * v + 20 * S, .5 + rnd() * .6, rnd() < .6 ? 6 : 5, 1.5 * S, 1, 2.5, 60 * S); }
  }
  mouse.x = x; mouse.y = y; mouse.has = true; mouse.lastMove = RT;
}
function onClick(x, y) {
  if (!P.clickFireworks) { for (var i = 0; i < 30; i++) { var a = rnd() * 6.28, v = rnd() * 200 * S; spark(x, y, Math.cos(a) * v, Math.sin(a) * v, .6 + rnd() * .5, 6, 1.6 * S, 1, 2.5, 80 * S); } return; }
  launch(x + (rnd() - .5) * 80 * S, H + 10 * S, x, y, .8 + rnd() * .35, 1);
}
/* 点到应用图标 / home 条 / 摄像头时不算画布点击 */
function onChrome(el) {
  while (el && el !== hitBox) {
    if (el.classList && (el.classList.contains('apps') || el.classList.contains('app') ||
      el.classList.contains('baitiao') || el.classList.contains('hole-camera'))) return true;
    el = el.parentElement;
  }
  return false;
}
var _lastPt = 0;
function guardedMove(e) {
  var now = performance.now();
  if (now - _lastPt < 8) return;   /* mousemove 与 pointermove 去重 */
  _lastPt = now; onMove(e);
}
hitBox.addEventListener(window.PointerEvent ? 'pointermove' : 'mousemove', guardedMove, { passive: true });
hitBox.addEventListener('mouseleave', function () { mouse.has = false; });
hitBox.addEventListener(window.PointerEvent ? 'pointerdown' : 'mousedown', function (e) {
  if (e.button !== 0) return;
  if (onChrome(e.target)) return;
  var pt = localXY(e);
  if (pt.inside) onClick(pt.x, pt.y);
}, { passive: true });
window.addEventListener('resize', resize);
/* 卡片尺寸随窗口/网格变化时重新取尺寸 */
if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(cv);
/* .content 默认 display:none，卡片不可见时停笔，别白烧 CPU/GPU */
var visible = true;
if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = !!en[0].isIntersecting; }, { threshold: 0 }).observe(cv);

/* ---------------- loop ---------------- */
function frame(t) {
  if (!running || stepped) return;
  var dt = Math.min(.05, Math.max(0, (t - lastT) / 1000)); lastT = t;
  if (visible) { update(dt); render(); diag(); }
  raf = requestAnimationFrame(frame);
}
resize(); resolvePalette(); S = Math.min(W / 1920, H / 1080); TS = S;
raf = requestAnimationFrame(frame);

/* ---------------- fixed-step hook for verification ---------------- */
window.__scene = {
  PAL: PAL,
  stop: function () { stepped = true; stepBase = Date.now(); simTime = 0; cancelAnimationFrame(raf); },
  step: function (dt, n) { for (var i = 0; i < n; i++) { simTime += dt; update(dt); } render(); diag(); },
  pointer: function (x, y) { mouse.x = x; mouse.y = y; mouse.has = true; mouse.lastMove = RT; },
  click: function (x, y) { onClick(x, y); },
  setClock: function (ms) { clockOffset = ms - realNow(); previewOffset = 0; previewing = false; lastDays = -1; },
  seed: function (s) { seedV = s; },
  previewCeleb: startPreviewCeleb, previewFinal: startPreviewFinal, previewDay: startDayFx,
  confetti: function (n) { confettiCannon(true, n); confettiCannon(false, n); },
  launch: randomShowLaunch,
  rocket: function (x, y, size, type, col) { launch(x * RS + (rnd() - .5) * 30, HZ || H, x * RS, y * RS, size, 0, type, col); },
  profile: function (on) { if (on) { __pt = {}; __pn = ''; } var r = __pt; if (!on) __pt = null; return r; },
  state: function () { var st = timeState(); return { mode: st.celeb ? 'celeb' : st.rem <= 10600 ? 'final' : 'count', rem: st.rem, next: st.next, year: st.year, kCount: kCount, kFinal: kFinal, kCeleb: kCeleb, parts: parts.length, conf: conf.length, q: qLevel, units: unitValues(st.rem) }; }
};
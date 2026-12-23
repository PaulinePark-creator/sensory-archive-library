/* Sensory Archive Library · 브라우저 판별 엔진 (logic/features.py · astro.py · mapping.py 이식)
   SegFormer-B0 ADE20K(ONNX) → 영역 마스크 → 빛 변수 → 현상 점수 → 단어 규칙 → yes/no/보류/질문 */
(function () {
const LONG = 512;
const REG = {water: [21, 26, 60, 104, 109, 113, 128], sky: [2], tree: [4, 17], veg: [4, 9, 17, 29],
  ground: [3, 6, 9, 11, 13, 29, 46, 52, 91, 94], mountain: [16, 34, 68], built: [0, 1, 25, 48]};
let session = null, loading = null;

async function loadModel(onProgress) {
  if (session) return session;
  if (loading) return loading;
  loading = (async () => {
    const ort = window.ort;
    ort.env.wasm.wasmPaths = new URL('ort/', location.href).href;
    ort.env.wasm.numThreads = 1;
    const man = await (await fetch('model/manifest.json')).json();
    const buf = new Uint8Array(man.bytes); let o = 0;
    for (let i = 0; i < man.parts.length; i++) {
      const p = await (await fetch(man.parts[i])).json();
      const bin = atob(p.b64); for (let j = 0; j < bin.length; j++) buf[o + j] = bin.charCodeAt(j); o += bin.length;
      onProgress && onProgress((i + 1) / man.parts.length);
    }
    session = await ort.InferenceSession.create(buf.buffer, {executionProviders: ['wasm']});
    return session;
  })();
  return loading;
}

/* 이미지 → 긴 변 512 RGB ImageData */
function toImageData(src) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  const k = LONG / Math.max(sw, sh), w = Math.round(sw * k), h = Math.round(sh * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', {willReadFrequently: true});
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
  return x.getImageData(0, 0, w, h);
}

async function segment(id) {
  const ort = window.ort;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d', {willReadFrequently: true});
  const tmp = document.createElement('canvas'); tmp.width = id.width; tmp.height = id.height; tmp.getContext('2d').putImageData(id, 0, 0);
  x.drawImage(tmp, 0, 0, 512, 512);
  const d = x.getImageData(0, 0, 512, 512).data, n = 512 * 512, inp = new Float32Array(3 * n);
  const M = [0.485, 0.456, 0.406], S = [0.229, 0.224, 0.225];
  for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) inp[ch * n + i] = (d[i * 4 + ch] / 255 - M[ch]) / S[ch];
  const out = await session.run({pixel_values: new ort.Tensor('float32', inp, [1, 3, 512, 512])});
  const lab512 = out.labels.data; // Uint8 512x512
  const {width: w, height: h} = id, seg = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const sy = Math.floor(y * 512 / h) * 512; for (let xx = 0; xx < w; xx++) seg[y * w + xx] = lab512[sy + Math.floor(xx * 512 / w)]; }
  return seg;
}

/* ── 이미지 연산 ── */
function boxBlur(src, w, h, r) {           // r=7 → 15x15, 가장자리 반사
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += src[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
    out[y * w + x] = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
  }
  return out;
}
function components(mask, w, h) {          // 8-연결 성분 → {labels, areas[]}
  const lab = new Int32Array(w * h), areas = [0], st = [];
  let id = 0;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || lab[i]) continue;
    id++; let a = 0; lab[i] = id; st.push(i);
    while (st.length) {
      const j = st.pop(); a++; const jx = j % w, jy = (j / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = jx + dx, ny = jy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const k = ny * w + nx;
        if (mask[k] && !lab[k]) { lab[k] = id; st.push(k); }
      }
    }
    areas.push(a);
  }
  return {lab, areas};
}
function percentile(arr, p) {             // numpy 'linear'
  const a = Float32Array.from(arr).sort(); if (!a.length) return 0;
  const k = (a.length - 1) * p / 100, f = Math.floor(k), c = Math.min(f + 1, a.length - 1);
  return a[f] + (a[c] - a[f]) * (k - f);
}

function features(id, seg) {
  const {width: w, height: h, data} = id, n = w * h, f = {};
  const m = {}; for (const k in REG) { const set = new Set(REG[k]); const a = new Uint8Array(n); let s = 0; for (let i = 0; i < n; i++) if (set.has(seg[i])) { a[i] = 1; s++; } m[k] = a; f[k + '_ratio'] = s / n; }
  const L = new Float32Array(n), H = new Float32Array(n), S = new Float32Array(n), V = new Float32Array(n);
  let sumL = 0, clip = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (r === 255 && g === 255 && b === 255) clip++;
    const R = r / 255, G = g / 255, B = b / 255; L[i] = .2126 * R + .7152 * G + .0722 * B; sumL += L[i];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0;
    if (d) { hh = mx === r ? ((g - b) / d) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4); hh *= 60; if (hh < 0) hh += 360; }
    H[i] = Math.round(hh * 256 / 360) % 256 * 360 / 256; S[i] = mx ? d / mx : 0; V[i] = mx / 255;
  }
  f.mean_luma = sumL / n; f.clipped_ratio = clip / n;
  const local = boxBlur(L, w, h, 7);
  // 수면
  const water = m.water; let wn = 0; for (let i = 0; i < n; i++) wn += water[i];
  const glint = new Uint8Array(n), hl = new Uint8Array(n); let hlN = 0;
  for (let i = 0; i < n; i++) { if (water[i] && L[i] - local[i] >= .2 && L[i] > .5) glint[i] = 1; if (water[i] && L[i] > .8) { hl[i] = 1; hlN++; } }
  const gc = components(glint, w, h); let small = 0; for (let k = 1; k < gc.areas.length; k++) if (gc.areas[k] <= 25) small++;
  f.glint_density = wn > 200 ? small / wn * 1e4 : 0;
  f.water_highlight_ratio = wn > 200 ? hlN / wn : 0;
  const hc = components(hl, w, h); const ha = hc.areas.slice(1);
  f.largest_highlight_share = ha.length ? Math.max(...ha) / ha.reduce((a, b) => a + b, 0) : 0;
  if (hlN > 20) { const col = new Float32Array(w); for (let i = 0; i < n; i++) if (hl[i]) col[i % w]++; const bw = Math.max(3, Math.round(w * .15)); let run = 0, best = 0; for (let x = 0; x < w; x++) { run += col[x] - (x >= bw ? col[x - bw] : 0); if (x >= bw - 1) best = Math.max(best, run); } f.highlight_path_share = best / hlN; } else f.highlight_path_share = 0;
  // 하늘
  const sky = m.sky; let sn = 0, sw = 0, sb = 0, sdb = 0, sc = 0, sv = 0, sa = 0, warmAll = 0;
  for (let i = 0; i < n; i++) {
    const warm = (H[i] <= 45 || H[i] >= 330) && S[i] >= .2 && V[i] >= .3; if (warm) warmAll++;
    if (!sky[i]) continue; sn++; sv += V[i];
    if (warm) sw++;
    const blue = H[i] >= 190 && H[i] <= 250 && S[i] >= .2; if (blue) { sb++; if (V[i] < .55) sdb++; }
    if (S[i] < .15 && V[i] > .55) sc++;
    if (((H[i] >= 90 && H[i] <= 170) || (H[i] >= 260 && H[i] <= 300)) && S[i] > .3 && V[i] > .15 && V[i] < .85) sa++;
  }
  if (sn > 200) { f.sky_warm_ratio = sw / sn; f.sky_blue_ratio = sb / sn; f.sky_dark_blue_ratio = sdb / sn; f.sky_cloud_ratio = sc / sn; f.sky_mean_v = sv / sn; f.sky_aurora_ratio = sa / sn; }
  else { Object.assign(f, {sky_warm_ratio: 0, sky_blue_ratio: 0, sky_dark_blue_ratio: 0, sky_cloud_ratio: 0, sky_aurora_ratio: 0}); let v = 0; for (let i = 0; i < n; i++) v += V[i]; f.sky_mean_v = v / n; }
  f.image_warm_ratio = warmAll / n;
  // 수관 틈
  const tree = m.tree; let tN = 0; for (let i = 0; i < n; i++) tN += tree[i];
  const gaps = new Uint8Array(n); for (let i = 0; i < n; i++) if (L[i] > .85 && !m.built[i]) gaps[i] = 1;
  const gp = components(gaps, w, h); const gs = new Uint8Array(n); let gsN = 0;
  for (let i = 0; i < n; i++) if (gp.lab[i] && gp.areas[gp.lab[i]] <= .02 * n) { gs[i] = 1; gsN++; }
  f.gap_count = gp.areas.length - 1;
  if (gsN >= 5 && tN / n > .1) {
    // 11x11 팽창: 가로·세로 분리 최대 필터
    const tmp = new Uint8Array(n), dil = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -5; k <= 5 && !v; k++) { const xx = x + k; if (xx >= 0 && xx < w && gs[y * w + xx]) v = 1; } tmp[y * w + x] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -5; k <= 5 && !v; k++) { const yy = y + k; if (yy >= 0 && yy < h && tmp[yy * w + x]) v = 1; } dil[y * w + x] = v; }
    let band = 0, tb = 0; for (let i = 0; i < n; i++) if (dil[i] && !gs[i]) { band++; if (tree[i]) tb++; }
    f.tree_near_gap_ratio = tb / Math.max(band, 1);
  } else { f.tree_near_gap_ratio = 0; f.gap_count = 0; }
  // 지면 명암 · 경계 방향
  const ground = m.ground, pv = [];
  for (let y = 0; y + 32 <= h; y += 32) for (let x = 0; x + 32 <= w; x += 32) {
    const vals = []; for (let yy = y; yy < y + 32; yy++) for (let xx = x; xx < x + 32; xx++) if (ground[yy * w + xx]) vals.push(L[yy * w + xx]);
    if (vals.length >= 512) pv.push(percentile(vals, 90) - percentile(vals, 10));
  }
  f.ground_contrast = pv.length ? percentile(pv, 50) : 0;
  let gN = 0; for (let i = 0; i < n; i++) gN += ground[i];
  if (gN > 500) {
    const gx = new Float32Array(n), gy = new Float32Array(n), mag = new Float32Array(n), gm = [];
    const P = (x, y) => L[(y < 0 ? -y : y >= h ? 2 * h - y - 2 : y) * w + (x < 0 ? -x : x >= w ? 2 * w - x - 2 : x)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (P(x + 1, y - 1) + 2 * P(x + 1, y) + P(x + 1, y + 1)) - (P(x - 1, y - 1) + 2 * P(x - 1, y) + P(x - 1, y + 1));
      const b = (P(x - 1, y + 1) + 2 * P(x, y + 1) + P(x + 1, y + 1)) - (P(x - 1, y - 1) + 2 * P(x, y - 1) + P(x + 1, y - 1));
      const i = y * w + x; gx[i] = a; gy[i] = b; mag[i] = Math.hypot(a, b); if (ground[i]) gm.push(mag[i]);
    }
    const thr = percentile(gm, 90), hist = new Array(8).fill(0);
    for (let i = 0; i < n; i++) if (ground[i] && mag[i] >= thr && mag[i] > 0) { let a = Math.atan2(gy[i], gx[i]) * 180 / Math.PI % 180; if (a < 0) a += 180; hist[Math.min(7, Math.floor(a / 22.5))]++; }
    const t = hist.reduce((a, b) => a + b, 0) || 1; f.edge_orientation_entropy = -hist.filter(v => v).reduce((s, v) => s + (v / t) * Math.log2(v / t), 0);
  } else f.edge_orientation_entropy = 0;
  let s1 = 0; for (let i = 0; i < n; i++) s1 += (L[i] - f.mean_luma) ** 2; f.image_luma_std = Math.sqrt(s1 / n);
  // 밤의 작은 광원 · 산의 붉은빛
  if (f.mean_luma < .25) { const bm = new Uint8Array(n); for (let i = 0; i < n; i++) if (L[i] > .9 && !water[i]) bm[i] = 1; const bc = components(bm, w, h); f.small_bright_source = bc.areas.slice(1).some(a => a >= 3 && a <= 600) ? 1 : 0; } else f.small_bright_source = 0;
  let mt = 0, mw = 0; for (let i = 0; i < n; i++) if (m.mountain[i]) { mt++; if ((H[i] <= 45 || H[i] >= 330) && S[i] >= .2 && V[i] > .5) mw++; }
  f.mountain_warm_ratio = mt > 200 ? mw / mt : 0;
  return {f, masks: m};
}

function rawScores(f) {
  const dark = f.mean_luma < .25;
  const kA = f.gap_count >= 2 ? f.tree_near_gap_ratio : 0;
  const kB = f.veg_ratio > .2 ? f.ground_contrast * f.edge_orientation_entropy / 3 : 0;
  return {
    water_glints: f.water_ratio >= .03 && !dark ? f.glint_density : 0,
    sunlight_through_trees: dark ? 0 : Math.max(kA, kB),
    sky_glow: f.sky_ratio >= .05 ? f.sky_warm_ratio : 0,
    twilight: f.sky_ratio >= .05 ? f.sky_dark_blue_ratio * (1 - f.sky_warm_ratio) : 0,
    moonlight: dark ? .5 + .5 * f.small_bright_source : 0,
    cloud_break: f.sky_ratio >= .15 && !dark ? Math.min(f.sky_blue_ratio, f.sky_cloud_ratio) : 0,
    reflected_light: f.water_ratio >= .03 ? f.water_highlight_ratio : 0,
    alpine_glow: f.mountain_warm_ratio,
    aurora_borealis: f.mean_luma < .35 ? f.sky_aurora_ratio : 0,
    moonlight_path: dark && f.water_ratio >= .03 ? f.highlight_path_share : 0
  };
}

/* ── 태양·달 (SunCalc) ── */
const RAD = Math.PI / 180, E = RAD * 23.4397;
const days = d => d.getTime() / 864e5 + 2440587.5 - 2451545;
const sid = (d, lw) => RAD * (280.16 + 360.9856235 * d) - lw;
function altAz(ra, dec, d, lat, lon) { const lw = RAD * -lon, phi = RAD * lat, H = sid(d, lw) - ra; const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)); const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)); return [alt / RAD, ((az / RAD) + 180) % 360]; }
function sunC(d) { const M = RAD * (357.5291 + .98560028 * d), C = RAD * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)), L = M + C + RAD * 102.9372 + Math.PI; return [Math.atan2(Math.sin(L) * Math.cos(E), Math.cos(L)), Math.asin(Math.sin(E) * Math.sin(L))]; }
function moonC(d) { const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.229350 * d), l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F); return [Math.atan2(Math.sin(l) * Math.cos(E) - Math.tan(b) * Math.sin(E), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(E) + Math.cos(b) * Math.sin(E) * Math.sin(l)), 385001 - 20905 * Math.cos(M)]; }
const sunPos = (t, lat, lon) => { const d = days(t), [ra, dec] = sunC(d); return altAz(ra, dec, d, lat, lon); };
function moonPos(t, lat, lon) { const d = days(t), [ra, dec] = moonC(d); return altAz(ra, dec, d, lat, lon); }
function moonIllum(t) { const d = days(t), [sra, sdec] = sunC(d), [mra, mdec, md] = moonC(d), sd = 149598000; const phi = Math.acos(Math.max(-1, Math.min(1, Math.sin(sdec) * Math.sin(mdec) + Math.cos(sdec) * Math.cos(mdec) * Math.cos(sra - mra)))); const inc = Math.atan2(sd * Math.sin(phi), md - sd * Math.cos(phi)); return (1 + Math.cos(inc)) / 2; }
function nearestEvent(t, lat, lon) {
  const hz = -.833; let best = null, tt = new Date(t - 14 * 36e5), prev = sunPos(tt, lat, lon)[0] - hz;
  while (tt < t.getTime() + 14 * 36e5) { const t2 = new Date(tt.getTime() + 24e4), cur = sunPos(t2, lat, lon)[0] - hz; if (prev * cur < 0) { const ev = cur > prev ? 'sunrise' : 'sunset', dm = Math.round(Math.abs(t2 - t) / 6e4); if (!best || dm < best[1]) best = [ev, dm]; } prev = cur; tt = t2; }
  return best || [null, null];
}
function context(t, lat, lon) {
  if (!t || lat == null || lon == null) return {known: false};
  const [sa, sz] = sunPos(t, lat, lon), [ma] = moonPos(t, lat, lon), [ev, dm] = nearestEvent(t, lat, lon);
  return {known: true, sun_alt: +sa.toFixed(2), sun_az: +sz.toFixed(1), moon_alt: +ma.toFixed(2), moon_illum: +moonIllum(t).toFixed(3), nearest_solar_event: ev, solar_event_delta_min: dm, lat, lon};
}

/* ── 단어 규칙 (mapping.py) ── */
function checkWhen(when, ctx) {
  if (!when || !Object.keys(when).length) return [true, '조건 없음'];
  if (!ctx.known) return [null, '촬영 시각·위치 없음'];
  const why = [], sa = ctx.sun_alt;
  if ('sun_up' in when) { if ((sa > -.833) !== when.sun_up) return [false, `태양 고도 ${sa}°`]; why.push(`태양 고도 ${sa}°`); }
  if ('sun_alt_max' in when && !(sa <= when.sun_alt_max)) return [false, `태양 고도 ${sa}°`];
  if (when.sun_alt_range) { const [lo, hi] = when.sun_alt_range; if (!(sa >= lo && sa <= hi)) return [false, `태양 고도 ${sa}°가 ${lo}~${hi}° 밖`]; why.push(`태양 고도 ${sa}°`); }
  if (when.sun_side) { const east = ctx.sun_az < 180; if ((when.sun_side === 'east') !== east) return [false, `해가 ${east ? '동쪽' : '서쪽'}`]; why.push('해가 ' + (east ? '동쪽' : '서쪽')); }
  if (when.moon_up && ctx.moon_alt <= 0) return [false, '달이 지평선 아래'];
  if (when.light_source) { const src = sa > -.833 ? 'sun' : ctx.moon_alt > 0 ? 'moon' : null; if (!when.light_source.includes(src)) return [false, '해도 달도 떠 있지 않음']; why.push(src === 'sun' ? '햇빛' : '달빛'); }
  if (when.region_bbox) { const b = when.region_bbox; if (!(ctx.lat >= b.lat[0] && ctx.lat <= b.lat[1] && ctx.lon >= b.lon[0] && ctx.lon <= b.lon[1])) return [false, `${b.name} 지역 밖`]; why.push(b.name); }
  if ('lat_min' in when && ctx.lat < when.lat_min) return [false, '남반구'];
  return [true, why.join(', ') || '조건 충족'];
}
function decide(raw, ctx, rules, th, quality) {
  const out = {};
  if (quality && (quality.clipped_ratio > rules.decision.quality_gate.max_clipped_ratio)) {
    for (const w in rules.words) out[w] = {decision: 'abstain', reason: '과노출로 판별 보류'}; return out;
  }
  for (const w in rules.words) {
    const r = rules.words[w], ph = r.phenomenon, x = raw[ph], t = th[ph] || {};
    let state;
    if (t.accept != null && x >= t.accept) state = 'yes';
    else if (t.reject != null && x <= t.reject) state = 'no';
    else state = 'abstain';
    if (state === 'no') { out[w] = {decision: 'no', phenomenon: ph, raw: x, reason: '측정값이 기준 미만'}; continue; }
    if (state === 'abstain') { out[w] = {decision: 'abstain', phenomenon: ph, raw: x, reason: t.accept == null ? '측정 판별기 미검증' : '측정값이 애매함'}; continue; }
    const [ok, why] = checkWhen(r.when, ctx);
    if (ok === true) out[w] = {decision: 'yes', phenomenon: ph, raw: x, reason: why};
    else if (ok === false) out[w] = {decision: 'no', phenomenon: ph, raw: x, reason: '현상은 맞지만 ' + why};
    else out[w] = {decision: r.unknown_context === 'ask' ? 'ask' : 'yes', phenomenon: ph, raw: x, reason: why};
  }
  for (const c in rules.implies || {}) { if (c.startsWith('_') || out[c]?.decision !== 'yes') continue; for (const p of rules.implies[c]) if (out[p].decision !== 'yes') out[p] = {...out[p], decision: 'yes', reason: `상위어 (${c})`}; }
  return out;
}
/* 규칙 조건만 확인 (AI 후보에도 같은 시간 규칙 적용) */
function ruleCheck(word, ctx, rules) { return checkWhen(rules.words[word].when, ctx); }

/* 영역 시각화 */
function overlay(id, masks) {
  const {width: w, height: h} = id, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), o = x.createImageData(w, h), C = {water: [80, 150, 255], sky: [255, 255, 255], tree: [80, 220, 120], ground: [230, 170, 90], mountain: [190, 140, 255]};
  for (let i = 0; i < w * h; i++) { let col = null; for (const k of ['water', 'sky', 'tree', 'ground', 'mountain']) if (masks[k][i]) { col = C[k]; break; } if (col) { o.data[i * 4] = col[0]; o.data[i * 4 + 1] = col[1]; o.data[i * 4 + 2] = col[2]; o.data[i * 4 + 3] = 120; } }
  x.putImageData(o, 0, 0); return c;
}

window.SAL = {loadModel, toImageData, segment, features, rawScores, context, decide, ruleCheck, overlay, sunPos};
})();

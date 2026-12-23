// The four Mount Everest series in real time, modelled entirely in code: no mesh downloads.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Vector2, Vector3,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, TextureLoader,
  LatheGeometry, ExtrudeGeometry, CircleGeometry, PlaneGeometry, CylinderGeometry, BoxGeometry, SphereGeometry,
  Shape, Path, BufferGeometry, Float32BufferAttribute, PMREMGenerator, DirectionalLight, SRGBColorSpace,
  ACESFilmicToneMapping, AdditiveBlending, TubeGeometry, TorusGeometry, CatmullRomCurve3, BackSide, RepeatWrapping, PCFShadowMap
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const canvas2d = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// A photographer's light tent: graded softboxes, so metal shows gradients rather than flat white.
function studio(renderer) {
  const s = new Scene();
  const [bc, b] = canvas2d(8, 256), g = b.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#aab6c6'); g.addColorStop(.42, '#5d6b80'); g.addColorStop(.56, '#2b3444'); g.addColorStop(1, '#10151f');
  b.fillStyle = g; b.fillRect(0, 0, 8, 256);
  const bt = new CanvasTexture(bc); bt.colorSpace = SRGBColorSpace;
  s.add(new Mesh(new SphereGeometry(20, 32, 24), new MeshBasicMaterial({ map: bt, side: BackSide })));
  const [sc, x] = canvas2d(128), r = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r; x.fillRect(0, 0, 128, 128);
  const soft = new CanvasTexture(sc);
  const light = (w, h, pos, v, tint = [1, 1, 1]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, color: new Color(tint[0] * v, tint[1] * v, tint[2] * v), side: 2 }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  light(16, 9, [0, 11, 6], 5, [1, .985, .95]);
  light(5, 15, [-11, 2, 4], 4.2, [.88, .94, 1]);
  light(3.4, 15, [11, 1, 2], 4.2, [1, .96, .88]);
  light(12, 8, [3, 5, 14], 1.5);
  light(9, 3, [2, -10, 7], 1.2, [.82, .9, 1]);
  light(13, 9, [2, 7, -12], 2.4, [.94, .97, 1]);
  light(5, 14, [-10, 0, -7], 3);
  const p = new PMREMGenerator(renderer), rt = p.fromScene(s, .02);
  p.dispose();
  return rt.texture;
}

// Circular brushing: light fans out from the centre in soft bands.
function fan() {
  const [c, x] = canvas2d(1024, 4), g = x.createLinearGradient(0, 0, 1024, 0);
  [[0, 235], [.07, 150], [.16, 205], [.24, 128], [.33, 238], [.42, 160], [.5, 232], [.58, 140], [.67, 215], [.75, 122], [.84, 240], [.93, 165], [1, 235]].forEach(([o, v]) => g.addColorStop(o, `rgb(${v},${v + 3},${v + 7})`));
  x.fillStyle = g; x.fillRect(0, 0, 1024, 4);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; return t;
}

// A bar with a centre ridge: applied markers and hands catch light on two facets.
function ridge(rows, h, base = 0) {
  const v = [], q = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, w0] = rows[i], [y1, w1] = rows[i + 1], e = base;
    q([w0, y0, e], [w1, y1, e], [0, y1, h], [0, y0, h]);
    q([-w1, y1, e], [-w0, y0, e], [0, y0, h], [0, y1, h]);
    q([w0, y0, 0], [w1, y1, 0], [w1, y1, e], [w0, y0, e]);
    q([-w1, y1, 0], [-w0, y0, 0], [-w0, y0, e], [-w1, y1, e]);
  }
  const [a, wa] = rows[0], [b, wb] = rows[rows.length - 1];
  v.push(-wa, a, base, wa, a, base, 0, a, h, wb, b, base, -wb, b, base, 0, b, h);
  q([-wa, a, 0], [wa, a, 0], [wa, a, base], [-wa, a, base]);
  q([wb, b, 0], [-wb, b, 0], [-wb, b, base], [wb, b, base]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

function summitDial(logoPath) {
  const N = 1024, [c, x] = canvas2d(N), [b, y] = canvas2d(N);
  x.fillStyle = '#f3f4f5'; x.fillRect(0, 0, N, N);
  y.fillStyle = '#808080'; y.fillRect(0, 0, N, N);
  const s = 32;
  for (let i = 0; i < N / s; i++) for (let j = 0; j < N / s; j++) {
    const flat = (i + j) % 2, X = i * s, Y = j * s;
    const g = y.createLinearGradient(X, Y, flat ? X : X + s, flat ? Y + s : Y);
    g.addColorStop(0, '#3a3a3a'); g.addColorStop(.18, '#c8c8c8'); g.addColorStop(.82, '#c8c8c8'); g.addColorStop(1, '#3a3a3a');
    y.fillStyle = g; y.fillRect(X, Y, s, s);
    x.fillStyle = flat ? 'rgba(120,132,150,.07)' : 'rgba(255,255,255,.4)'; x.fillRect(X, Y, s, s);
    x.strokeStyle = 'rgba(100,112,130,.13)'; x.lineWidth = 1.5; x.strokeRect(X, Y, s, s);
  }
  x.translate(N / 2, N / 2); y.translate(N / 2, N / 2);
  x.strokeStyle = '#1b2230';
  for (let i = 0; i < 60; i++) {
    x.save(); x.rotate(i / 60 * TAU); x.lineWidth = i % 5 ? 3 : 4;
    x.beginPath(); x.moveTo(0, -.978 * N / 2); x.lineTo(0, -(i % 5 ? .915 : .93) * N / 2); x.stroke(); x.restore();
  }
  x.fillStyle = '#141b28';
  x.save(); x.translate(0, -200); x.scale(.47, .47); x.translate(232, 0); x.fill(new Path2D(logoPath)); x.restore();
  x.textAlign = 'center';
  const text = (t, py, size, sp) => { x.font = `500 ${size}px Jost, Futura, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = sp + 'px'; x.fillText(t, 0, py); };
  text('MOUNT EVEREST', -152, 39, .5);
  text('AUTOMATIC', 236, 29, 1.5);
  const map = new CanvasTexture(c), bump = new CanvasTexture(b);
  map.colorSpace = SRGBColorSpace; map.anisotropy = bump.anisotropy = 8;
  return { map, bump };
}

function brushed() {
  const [c, x] = canvas2d(256);
  x.fillStyle = '#999'; x.fillRect(0, 0, 256, 256);
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '30,30,30'},${r() * .2})`; x.fillRect(r() * 256 - 60, r() * 256, 80 + r() * 200, 1); }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; return t;
}


const BLACK = 0x17191d, CREAM = 0xd9d6c4;
const poly = p => { const s = new Shape(); s.moveTo(...p[0]); p.slice(1).forEach(q => s.lineTo(...q)); s.closePath(); return s; };
const mirror = p => [...p, ...[...p].reverse().map(([x, y]) => [-x, y])];
const extrude = (shape, depth, bevel = .02, seg = 32) => new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: seg });
const tex = (c, srgb = true) => { const t = new CanvasTexture(c); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const word = (x, t, px, py, size, sp = .5, weight = 500) => { x.textAlign = 'center'; x.font = `${weight} ${size}px Jost, Futura, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = sp + 'px'; x.fillText(t, px, py); };

/* ---------- Shared parts ---------- */
function kit(logo, base) {
  const br = brushed(), S = o => new MeshStandardMaterial({ metalness: 1, ...o }), f = fan();
  const m = {
    steel: S({ color: 0xc3c8ce, roughness: .36, roughnessMap: br, bumpMap: br, bumpScale: .25 }), steelPol: S({ color: 0xdde1e6, roughness: .1 }), steelRing: S({ color: 0xe6e9ec, map: f, roughness: .38 }),
    gold: S({ color: 0xe3b04b, roughness: .16 }), goldSoft: S({ color: 0xe0ad4a, roughness: .28 }), goldRing: S({ color: 0xffc866, map: f, roughness: .34 }),
    black: S({ color: 0x5a5f69, roughness: .4, roughnessMap: br, bumpMap: br, bumpScale: .3 }), blackPol: S({ color: 0x747a86, roughness: .2 }),
    dark: S({ color: 0x14181f, roughness: .7, metalness: .4 }), lume: new MeshStandardMaterial({ color: 0xf6f8f4, roughness: .5, emissive: 0x7dffc0, emissiveIntensity: 0 }),
    cream: new MeshStandardMaterial({ color: CREAM, roughness: .62 }),
    glass: new MeshPhysicalMaterial({ color: 0, roughness: .02, metalness: 0, blending: AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: .22, specularIntensity: .7 })
  };
  const add = (g, mat, p, z = 0) => { const o = new Mesh(g, mat); o.position.z = z; p.add(o); return o; };
  const cast = o => { o.castShadow = true; return o; };
  const k = { m, add, cast, S, logo, base };
  k.lathe = (parent, p, mat, seg = 128) => { const g = new LatheGeometry(p.map(a => new Vector2(...a)), seg); g.rotateX(Math.PI / 2); return add(g, mat, parent); };
  k.rings = (parent, p, mats) => { for (let i = 0; i < p.length - 1; i++) k.lathe(parent, [p[i], p[i + 1]], mats[i]); };
  k.crystal = (p, r, z) => { const R = r * 5.7, g = new SphereGeometry(R, 64, 12, 0, TAU, 0, Math.asin(r / R)); g.rotateX(Math.PI / 2); g.translate(0, 0, z - R + .02); add(g, m.glass, p).renderOrder = 3; };
  k.hand = (p, rows, h, z, metal, inlay) => { const g = new Group(); p.add(g); g.position.z = z; cast(add(ridge(rows, h, .008), metal, g)); if (inlay) add(ridge(inlay, h + .004, .012), m.lume, g); return g; };
  k.crown = (p, x, z, r, len, mats, teeth = 30, stem = m.steelPol) => {
    const crown = new Group(), spin = new Group(), gear = new Shape(); crown.position.set(x, 0, z); p.add(crown); crown.add(spin);
    for (let i = 0; i <= teeth * 4; i++) { const a = i / (teeth * 4) * TAU, q = i % 4 < 2 ? r : r * .91; gear[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const g = new ExtrudeGeometry(gear, { depth: len, bevelEnabled: true, bevelThickness: r * .13, bevelSize: r * .11, bevelOffset: -r * .09, bevelSegments: 3 }); g.rotateY(Math.PI / 2); g.translate(r * .13, 0, 0); add(g, mats[0], spin);
    add(new CylinderGeometry(r * .71, r * .71, .02, 48).rotateZ(Math.PI / 2).translate(len + r * .28, 0, 0), mats[1], spin);
    [0, 1, 2].forEach(i => { const b = add(new BoxGeometry(.012, r * .08, r * [.86, .56, .34][i]), mats[0], spin); b.position.set(len + r * .28 + .011, (i - 1) * r * .26, 0); });
    add(new CylinderGeometry(r * .32, r * .32, .42, 24).rotateZ(Math.PI / 2).translate(-.18, 0, 0), stem, crown);
    return (pull, a) => { crown.position.x = x + pull * .115; spin.rotation.x = a; };
  };
  // Metal bracelet: tapering rows wrapped round a wrist
  k.bracelet = (p, { y0, z0, w, ratio, mid, side, pin, rows = 9, pitch = .335, a0 = .16 }) => {
    const t = new Object3D(), G = (h, d) => new RoundedBoxGeometry(1, h, d, 3, .035);
    const M = (g, mat, n) => { const o = new InstancedMesh(g, mat, n); o.frustumCulled = false; p.add(o); return o; };
    const im = M(G(pitch - .022, .2), mid, rows * 2), is = M(G(pitch - .02, .19), side, rows * 4), ip = M(new RoundedBoxGeometry(1, .05, .13, 2, .02), pin, rows * 2), iu = M(new BoxGeometry(1, pitch * 1.02, .06), m.dark, rows * 2);
    [1, -1].forEach((dir, d) => {
      let y = y0, z = z0, a = a0;
      const at = (o, i, x, yy, zz, ww, off = 0) => { t.position.set(x, dir * yy, zz); t.rotation.set(-dir * a, 0, 0); t.translateZ(off); t.scale.set(ww, 1, 1); t.updateMatrix(); o.setMatrixAt(i, t.matrix); };
      for (let r = 0; r < rows; r++) {
        const hy = Math.cos(a) * pitch / 2, hz = Math.sin(a) * pitch / 2, cy = y + hy, cz = z - hz, W = w - r * .017, c = W * ratio, n = d * rows + r, sw = W - c - .012;
        at(im, n, 0, cy, cz, c * 2 - .02, .012); at(is, n * 2, (W + c) / 2, cy + hy, cz - hz, sw, -.004); at(is, n * 2 + 1, -(W + c) / 2, cy + hy, cz - hz, sw, -.004);
        at(ip, n, 0, cy + hy, cz - hz, c * 2 - .02, -.01); at(iu, n, 0, cy, cz, W * 1.9, -.05);
        y += hy * 2; z -= hz * 2; a += .165;
      }
    });
  };
  // Soft strap: one rounded section swept round the wrist
  k.strap = (p, { y0, z0, w0, w1, th, mat, a0 = .1, len = 3.1, turn = 1.55 }) => {
    const N = 48, C = 28, pos = [], uv = [], idx = [], e = .06;
    for (let d = 0; d < 2; d++) {
      const dir = d ? -1 : 1, off = pos.length / 3; let y = y0, z = z0;
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = a0 + turn * u, w = w0 + (w1 - w0) * Math.min(1, u * 1.5), T = th * (i === N ? .3 : 1), ny = Math.sin(a), nz = Math.cos(a);
        for (let j = 0; j <= C; j++) {
          const q = j / C * TAU, cx = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .28, sy = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** .5, x = cx * w, h = sy * T / 2;
          pos.push(x, dir * (y + ny * h), z + nz * h); uv.push(cx / 2 + .5, u * len / 1.6);
        }
        y += Math.cos(a) * len / N; z -= Math.sin(a) * len / N;
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < C; j++) { const a = off + i * (C + 1) + j, b = a + C + 1; dir > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = add(g, mat, p); o.frustumCulled = false; return o;
  };
  return k;
}
const dateWheel = (w, h, size, bg = '#fbfbf9') => { const [c, x] = canvas2d(w, h), t = tex(c); return { t, set(n) { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#10151e'; word(x, n, w / 2, h / 2 + size * .36, size, 0, 600); t.needsUpdate = true; } }; };

/* ---------- Summit 41 ---------- */
function summit(k) {
  const g = new Group(), { m, add, cast } = k;
  const sh = poly(mirror([[.77, 1.6], [1.2, .78], [1.37, .42], [1.37, -.42], [1.2, -.78], [.77, -1.6]])); sh.holes.push(new Path().absarc(0, 0, 1.03, 0, TAU, true));
  add(new ExtrudeGeometry(sh, { depth: .36, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelOffset: -.05, bevelSegments: 3, curveSegments: 64 }), [m.steel, m.steelPol], g, -.4);
  k.rings(g, [[1.4, -.06], [1.4, .07], [1.355, .13], [1.185, .175], [1.165, .16]], [m.steelPol, m.steelPol, m.steelRing, m.steelPol]);
  k.rings(g, [[1.165, .15], [1.145, .2], [1.08, .205], [1.045, .17], [1.0, .0]], [m.gold, m.gold, m.gold, m.goldSoft]);
  const ear = new Shape(), a0 = Math.asin(.37 / 1.15);
  ear.moveTo(1.15 * Math.cos(a0), -.37); ear.lineTo(1.35, -.37); ear.quadraticCurveTo(1.415, -.36, 1.42, -.29); ear.lineTo(1.42, .29); ear.quadraticCurveTo(1.415, .36, 1.35, .37); ear.lineTo(1.15 * Math.cos(a0), .37); ear.absarc(0, 0, 1.15, a0, -a0, true);
  const eg = new ExtrudeGeometry(ear, { depth: .24, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 3, curveSegments: 24 });
  add(eg, m.goldSoft, g, -.07); add(eg, m.goldSoft, g, -.07).rotation.z = Math.PI;
  const { map, bump } = summitDial(k.logo);
  add(new CircleGeometry(1.01, 96), new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: .42, metalness: .12, envMapIntensity: .75 }), g).receiveShadow = true;
  const mk = ridge([[.66, .036], [.95, .046]], .062, .03), mkS = ridge([[.845, .036], [.95, .042]], .062, .03), mkL = ridge([[.952, .044], [.982, .046]], .045, .03);
  for (let i = 0; i < 12; i++) { const q = new Group(); q.rotation.z = -i / 12 * TAU; g.add(q); cast(add(i === 3 ? mkS : mk, m.gold, q)); add(mkL, m.lume, q); }
  const fr = poly([[-.135, -.115], [.135, -.115], [.135, .115], [-.135, .115]]); fr.holes.push(new Path(poly([[-.1, -.08], [-.1, .08], [.1, .08], [.1, -.08]]).getPoints()));
  cast(add(new ExtrudeGeometry(fr, { depth: .012, bevelThickness: .012, bevelSize: .01, bevelSegments: 1 }), m.gold, g, .006)).position.x = .69;
  const dw = dateWheel(160, 128, 104); add(new PlaneGeometry(.21, .168), new MeshStandardMaterial({ map: dw.t, roughness: .6 }), g, .004).position.x = .69;
  const W = r => r.map(([y, w]) => [y, w * 1.3]);
  const hour = k.hand(g, W([[-.17, .034], [0, .05], [.16, .036], [.44, .062], [.62, .012]]), .03, .075, m.gold, W([[.2, .02], [.44, .033], [.54, .012]]));
  const min = k.hand(g, W([[-.17, .032], [0, .046], [.16, .034], [.62, .05], [.93, .009]]), .028, .11, m.gold, W([[.2, .018], [.62, .027], [.8, .01]]));
  const sec = k.hand(g, W([[-.24, .02], [-.12, .013], [.95, .0045]]), .012, .142, m.gold);
  cast(add(new CylinderGeometry(.048, .055, .05, 32).rotateX(Math.PI / 2), m.gold, g, .14));
  k.crystal(g, 1.09, .25);
  const crown = k.crown(g, 1.44, -.1, .232, .15, [m.gold, m.goldSoft]);
  k.bracelet(g, { y0: 1.47, z0: -.14, w: .745, ratio: .49, mid: m.steel, side: m.steel, pin: m.steelPol });
  // Caseback, with your own movement photograph behind the glass
  const b = new Group(); b.rotation.y = Math.PI; b.position.z = -.4; g.add(b);
  k.rings(b, [[1.36, 0], [1.33, .1], [1.2, .125], [1.185, .11], [1.07, .118], [1.03, .06]], [m.steelPol, m.steelRing, m.steelPol, m.steelRing, m.steelPol]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 2, n = add(new CylinderGeometry(.055, .055, .02, 24).rotateX(Math.PI / 2), m.dark, b, .108); n.position.x = Math.cos(a) * 1.275; n.position.y = Math.sin(a) * 1.275; }
  const L = new TextureLoader(), R = 1.045 * 216 / 203, rotor = new Group(); b.add(rotor); rotor.position.z = .078;
  const load = u => L.loadAsync(k.base + u).then(t => { t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; });
  const ready = Promise.all([load('img/movement.webp'), load('img/rotor.webp')]).then(([a, r]) => {
    const c = new CircleGeometry(1.05, 96), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + (uv.getX(i) - .5) * 1.05 / R, .5 + (uv.getY(i) - .5) * 1.05 / R);
    add(c, new MeshStandardMaterial({ map: a, roughness: .5, metalness: .35, emissive: 0xffffff, emissiveMap: a, emissiveIntensity: .22 }), b, .058);
    add(new PlaneGeometry(R * 2, R * 2), new MeshStandardMaterial({ map: r, transparent: true, roughness: .34, metalness: .6, emissive: 0xffffff, emissiveMap: r, emissiveIntensity: .2 }), rotor);
  }).catch(() => {});
  add(new CircleGeometry(1.06, 64), m.glass, b, .1).renderOrder = 3;
  return { g, hour, min, sec, crown, ready, date: dw.set, rotor: a => { rotor.rotation.z = a; }, anchors: { case: [-1.0, 1.02, .02], bezel: [-1.3, 0, .2], crown: [1.62, 0, -.02], date: [.69, 0, .03], marker: [-.69, .4, .06], bracelet: [0, 2.0, -.2] } };
}

/* ---------- Ice Peak ---------- */
function ice(k) {
  const g = new Group(), { m, add, cast } = k;
  const oct = (r, c = .42) => { const h = r * c; return mirror([[h, r], [r, h], [r, -h], [h, -r]]); };
  const holed = (p, r) => { const s = poly(p); s.holes.push(new Path().absarc(0, 0, r, 0, TAU, true)); return s; };
  add(extrude(holed(mirror([[.76, 1.42], [1.06, .86], [1.2, .64], [1.3, .5], [1.3, -.5], [1.2, -.64], [1.06, -.86], [.76, -1.42]]), 1.02), .26, .045, 64), [m.steel, m.steelPol], g, -.27);
  add(extrude(holed(oct(1.19), 1.03), .07, .035, 64), [m.steel, m.steelPol], g, .0);
  add(extrude(holed(oct(1.115, .5), 1.03), .045, .022, 64), [m.steel, m.steelPol], g, .085);
  k.rings(g, [[1.045, .15], [1.02, .15], [1.0, 0]], [m.steelPol, m.steelPol]);
  // Fluted dial
  const N = 1024, [bc, b] = canvas2d(4, N), F = 26; for (let y = 0; y < N; y++) { const u = y / N * F % 1, v = u < .16 ? 40 : 150 + 105 * Math.sin((u - .16) / .84 * Math.PI); b.fillStyle = `rgb(${v},${v},${v})`; b.fillRect(0, y, 4, 1); }
  const [c, x] = canvas2d(N), map = tex(c), bump = tex(bc, false);
  const COL = { green: ['#23493c', '#14302a', '#0b1c18', '#e9eeec'], white: ['#f3f4f3', '#dfe2e2', '#a9aeb0', '#1a2230'], turquoise: ['#33bfcf', '#1fa3b6', '#0f7587', '#10222b'] };
  const paint = n => { const [a, d, e, ink] = COL[n], gr = x.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, a); gr.addColorStop(1, d); x.fillStyle = gr; x.fillRect(0, 0, N, N); x.fillStyle = e; for (let i = 0; i < F; i++) x.fillRect(0, i * N / F, N, N / F * .14);
    x.save(); x.translate(N / 2, N / 2); x.fillStyle = ink; x.save(); x.translate(0, -196); x.scale(.42, .42); x.translate(232, 0); x.fill(new Path2D(k.logo)); x.restore(); word(x, 'MOUNT EVEREST', 0, -152, 36); x.restore(); map.needsUpdate = true; };
  paint('green');
  add(new CircleGeometry(1.01, 96), new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.5, roughness: .4, metalness: .25 }), g).receiveShadow = true;
  const mk = ridge([[.69, .016], [.95, .018]], .045, .02);
  for (let i = 0; i < 12; i++) for (const o of i ? [0] : [-.028, .028]) { const q = new Group(); q.rotation.z = -i / 12 * TAU; g.add(q); cast(add(mk, m.steelPol, q)).position.x = o; }
  const hour = k.hand(g, [[-.13, .02], [0, .06], [.6, .004]], .032, .06, m.steelPol), min = k.hand(g, [[-.14, .02], [0, .055], [.92, .004]], .03, .095, m.steelPol);
  cast(add(new CylinderGeometry(.035, .04, .03, 32).rotateX(Math.PI / 2), m.steelPol, g, .125));
  k.crystal(g, 1.03, .17);
  const crown = k.crown(g, 1.31, -.12, .13, .11, [m.steelPol, m.steelPol], 18);
  k.bracelet(g, { y0: 1.3, z0: -.13, w: .74, ratio: .66, mid: m.steelPol, side: m.steel, pin: m.steel });
  return { g, hour, min, crown, variant: paint, anchors: { case: [-1.05, .9, 0], bezel: [-.86, .72, .13], crown: [1.44, 0, -.1], dial: [.3, -.42, .02], marker: [-.72, .41, .05], bracelet: [0, 1.95, -.2] } };
}

/* ---------- Night Summit ---------- */
function night(k) {
  const g = new Group(), { m, add, cast, S } = k, r = rng(41);
  const metal = S({ color: 0xe3b04b, roughness: .18 }), soft = S({ color: 0xffd48a, map: m.steelRing.map, roughness: .33 }), trim = S({ color: 0xe3b04b, roughness: .16 });
  k.lathe(g, [[1.0, -.38], [1.14, -.36], [1.2, -.24], [1.2, -.06], [1.18, .03]], metal);
  k.lathe(g, [[1.18, .03], [1.17, .09], [1.135, .14], [1.08, .16], [1.03, .15]], soft); k.lathe(g, [[1.03, .15], [1.01, .145], [1.0, 0]], metal);
  const lug = poly([[.63, .88], [.63, 1.43], [.7, 1.46], [.8, 1.4], [.93, 1.12], [1.16, .56], [.9, .5]]), lg = extrude(lug, .27, .045);
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const h = new Group(); h.rotation.x = -b * .13; h.rotation.y = 0; g.add(h); const o = add(lg, metal, h, -.33 + .13); o.rotation.z = a * b > 0 ? (a > 0 ? 0 : Math.PI) : 0; if (a * b < 0) { const q = lg.clone(); q.scale(a, b, 1); const id = q.index; if (id) { const A = id.array; for (let i = 0; i < A.length; i += 3) { const t = A[i]; A[i] = A[i + 1]; A[i + 1] = t; } } else { const P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i += 3) { const v = [P.getX(i), P.getY(i), P.getZ(i)], w = [U.getX(i), U.getY(i)]; P.setXYZ(i, P.getX(i + 1), P.getY(i + 1), P.getZ(i + 1)); P.setXYZ(i + 1, ...v); U.setXY(i, U.getX(i + 1), U.getY(i + 1)); U.setXY(i + 1, ...w); } } q.computeVertexNormals(); o.geometry = q; } });
  // Pleated outer dial
  const N = 1024, [c, x] = canvas2d(N), [bc, bx] = canvas2d(N), map = tex(c), bump = tex(bc, false);
  bx.fillStyle = '#777'; bx.fillRect(0, 0, N, N); bx.translate(N / 2, N / 2);
  for (let i = 0; i < 180; i++) { bx.fillStyle = i % 2 ? '#222' : '#ddd'; bx.beginPath(); bx.moveTo(0, 0); bx.arc(0, 0, N * .455, i / 180 * TAU, (i + 1) / 180 * TAU); bx.fill(); }
  const paint = blue => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = blue ? '#0a2a8a' : '#4a4d55'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(0,0,0,${.06 + .24 * Math.abs(Math.sin(i * 1.9))})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, N * .455, i / 90 * TAU, (i + .5) / 90 * TAU); x.fill(); }
    x.strokeStyle = blue ? '#0b1f5c' : '#0c0d10'; x.lineWidth = N * .05; x.beginPath(); x.arc(0, 0, N * .481, 0, TAU); x.stroke();
    x.strokeStyle = x.fillStyle = '#fff'; for (let i = 0; i < 240; i++) { x.save(); x.rotate(i / 240 * TAU); i % 20 ? (x.lineWidth = i % 4 ? 1.2 : 2.4, x.beginPath(), x.moveTo(0, -N * .492), x.lineTo(0, -N * (i % 4 ? .478 : .47)), x.stroke()) : x.fillRect(-7, -N * .492, 14, 14); x.restore(); }
    map.needsUpdate = true;
  };
  add(new CircleGeometry(1.01, 96), new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: .4, metalness: .45 }), g).receiveShadow = true;
  // Star field
  const [sc, s] = canvas2d(N); const sg = s.createRadialGradient(N * .5, N * .4, 40, N / 2, N / 2, N / 2); sg.addColorStop(0, '#0d1650'); sg.addColorStop(1, '#03051a'); s.fillStyle = sg; s.fillRect(0, 0, N, N);
  for (let i = 0; i < 620; i++) { const R = r() ** 3 * 3.4 + .7; s.fillStyle = ['#fff', '#cfe0ff', '#9fb8ff', '#ffe9c8'][r() * 4 | 0]; s.globalAlpha = .35 + r() * .65; s.beginPath(); s.arc(r() * N, r() * N, R, 0, TAU); s.fill(); }
  s.globalAlpha = 1; s.fillStyle = '#fff'; word(s, 'MOUNT EVEREST', N / 2, N * .2, 58);
  const st = tex(sc); const D = .71; add(new CircleGeometry(D, 96), new MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: .35, roughness: .22, metalness: .2 }), g, .004).receiveShadow = true;
  add(new TorusGeometry(D, .012, 10, 128), trim, g, .008);
  // The raised mountain: white faces, polished edges
  const white = new MeshStandardMaterial({ color: 0xf4f5f4, roughness: .55 });
  const P = [
    [[0, .5], [.32, .11], [.4, .01], [.46, .05], [.6, -.18], [.64, -.16], [.77, -.34], [.56, -.21], [.24, .04], [.31, -.06], [.14, 0], [.02, -.02], [-.1, .1], [-.04, .26], [.04, .18], [-.03, .3], [-.09, .3], [-.03, .43], [-.13, .38]],
    [[-.28, .32], [-.17, .24], [-.12, .1], [-.08, 0], [-.21, -.12], [-.29, -.07], [-.44, -.16], [-.48, -.12], [-.37, -.01], [-.36, .02], [-.39, .05], [-.3, .1], [-.36, .1], [-.31, .17]],
    [[-.35, .2], [-.44, .15], [-.5, .04], [-.5, -.04], [-.57, -.13], [-.52, -.1], [-.475, -.02], [-.475, .04], [-.42, .125]],
    [[-.5, -.14], [-.38, -.23], [-.55, -.32], [-.62, -.28]], [[-.88, -.2], [-.82, -.24], [-.76, -.21], [-.69, -.25], [-.8, -.28], [-.93, -.27]],
    [[.1, -.02], [.17, -.08], [.43, -.4], [.26, -.39], [.3, -.43], [.11, -.4], [-.05, -.24], [0, -.19], [.05, -.1]],
    [[.48, -.2], [.79, -.48], [.7, -.46], [.73, -.52], [.61, -.55], [.34, -.22], [.59, -.4], [.55, -.32]],
    [[-.93, -.43], [-.79, -.42], [-.7, -.37], [-.39, -.62], [-.24, -.48], [-.17, -.45], [-.09, -.29], [.24, -.84], [-.14, -.6], [-.22, -.62], [-.39, -.76], [-.66, -.55], [-.8, -.66], [-.9, -.53]],
    [[.03, -.38], [.38, -.69], [.66, -.57], [.62, -.67], [.8, -.5], [.88, -.48], [.9, -.38], [.8, -.27], [.89, -.2], [.95, -.27], [.93, -.42], [.86, -.6], [.7, -.73], [.4, -.85], [.31, -.76]]
  ];
  P.forEach(p => { const q = p.map(([a, b]) => [a * D * 1.02, (b + .08) * D * 1.02]); cast(add(new ExtrudeGeometry(poly(q), { depth: .02, bevelEnabled: true, bevelThickness: .008, bevelSize: .007, bevelSegments: 2 }), [white, trim], g, .006)); });
  const cres = new Shape(); cres.absarc(0, 0, D * .985, Math.PI * 1.17, Math.PI * 1.83, false); cres.absarc(0, .05, D * .97, Math.PI * 1.83, Math.PI * 1.17, true); add(extrude(cres, .012, 0), white, g, .006);
  const mk = ridge([[.755, .008], [.79, .028], [.92, .034]], .05, .02);
  for (let i = 0; i < 12; i++) { const q = new Group(); q.rotation.z = -i / 12 * TAU; g.add(q); if (i === 6) { cast(add(new SphereGeometry(.022, 16, 12), trim, q, .02)).position.y = .84; } else cast(add(mk, trim, q)); }
  const dw = dateWheel(128, 128, 78), dg = new Group(); g.add(dg); dg.position.set(.585, 0, .012); add(new CircleGeometry(.085, 40), new MeshStandardMaterial({ map: dw.t, roughness: .6 }), dg, .002); add(new TorusGeometry(.086, .01, 8, 48), trim, dg, .004);
  const hour = k.hand(g, [[-.05, .03], [.1, .03], [.2, .066], [.62, .006]], .03, .075, trim, [[.2, .042], [.5, .012]]), min = k.hand(g, [[-.05, .028], [.1, .028], [.2, .058], [.93, .005]], .028, .11, trim, [[.2, .036], [.74, .01]]);
  const sec = k.hand(g, [[-.24, .016], [-.05, .012], [.96, .005]], .012, .142, trim);
  cast(add(new CylinderGeometry(.05, .06, .05, 32).rotateX(Math.PI / 2), trim, g, .14));
  k.crystal(g, 1.03, .2);
  const crown = k.crown(g, 1.22, -.12, .2, .14, [metal, metal], 26);
  // Straps
  const strapTex = kind => {
    const [a, y] = canvas2d(256, 512), [e, z] = canvas2d(256, 512), q = rng(9); z.fillStyle = '#888'; z.fillRect(0, 0, 256, 512);
    if (kind === 'stripe') {
      [[0, 24, '#9aa0a8'], [24, 72, '#16254f'], [96, 5, '#e8e8e8'], [101, 54, '#b51f2b'], [155, 5, '#e8e8e8'], [160, 72, '#16254f'], [232, 24, '#9aa0a8']].forEach(([p, w, col]) => { y.fillStyle = col; y.fillRect(p, 0, w, 512); });
      for (let j = 0; j < 512; j += 8) for (let i = 0; i < 256; i += 8) { z.fillStyle = (i + j) / 8 % 2 ? '#d8d8d8' : '#3a3a3a'; z.fillRect(i, j, 8, 7); y.fillStyle = `rgba(0,0,0,${(i + j) / 8 % 2 ? 0 : .16})`; y.fillRect(i, j, 8, 7); }
    } else {
      y.fillStyle = kind; y.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 2600; i++) { const px = q() * 256, py = q() * 512, R = 3 + q() * 5; const v = 120 + q() * 130 | 0; z.strokeStyle = `rgb(${v / 3},${v / 3},${v / 3})`; z.fillStyle = `rgb(${v},${v},${v})`; z.lineWidth = 1.4; z.beginPath(); z.ellipse(px, py, R, R * .7, q() * 3, 0, TAU); z.fill(); z.stroke(); }
      for (const px of [20, 236]) for (let j = 6; j < 512; j += 20) { y.strokeStyle = kind === '#15161a' ? '#3c3e45' : '#e2c9a6'; y.lineWidth = 4; y.beginPath(); y.moveTo(px, j); y.lineTo(px, j + 12); y.stroke(); }
    }
    const t = tex(a), b = tex(e, false); for (const o of [t, b]) { o.wrapS = o.wrapT = RepeatWrapping; } return { map: t, bumpMap: b };
  };
  const sm = new MeshStandardMaterial({ roughness: .72, bumpScale: .7 }); k.strap(g, { y0: 1.02, z0: -.16, w0: .6, w1: .52, th: .17, mat: sm });
  const cache = {};
  const V = { tan: [0, '#a07c5e'], steel: [1, '#15161a'], stripe: [0, 'stripe'] };
  const variant = n => { const [silver, strap] = V[n]; paint(silver); metal.color.set(silver ? 0xd5d9df : 0xe3b04b); trim.color.set(silver ? 0xdfe3e8 : 0xe3b04b); soft.color.set(silver ? 0xe8ebee : 0xffd48a); Object.assign(sm, cache[strap] ||= strapTex(strap)); sm.needsUpdate = true; };
  variant('tan');
  return { g, hour, min, sec, crown, date: dw.set, variant, anchors: { case: [-1.12, .52, .05], crown: [1.37, 0, -.1], date: [.585, 0, .03], marker: [-.73, .42, .05], mountain: [.12, .2, .04], sky: [-.42, .3, .02], strap: [0, 1.7, -.15] } };
}

/* ---------- Himalayan Openwork ---------- */
function himalayan(k) {
  const g = new Group(), { m, add, cast, S } = k;
  const key = (R, w, y1, C = Shape) => { const s = new C(), a = Math.asin(w * 1.45 / R), x0 = R * Math.sin(a), y0 = -R * Math.cos(a); s.moveTo(w, y1); s.quadraticCurveTo(w, y0 - .16, x0, y0); s.absarc(0, 0, R, -Math.PI / 2 + a, Math.PI * 1.5 - a, false); s.quadraticCurveTo(-w, y0 - .16, -w, y1); s.closePath(); return s; };
  const hole = (R, w, y1) => new Path(key(R, w, y1).getPoints(48).reverse());
  const body = poly(mirror([[.76, 1.52], [.86, 1.3], [1.18, .8], [1.29, .4], [1.29, -.4], [1.18, -.8], [.84, -1.3], [.74, -1.54]])); body.holes.push(hole(1.03, .44, -1.4));
  add(extrude(body, .42, .05, 48), [m.black, m.blackPol], g, -.42);
  add(extrude(body, .05, .02, 48), [m.steelPol, m.blackPol], g, -.02).scale.set(.985, .985, .4);
  const bez = key(1.29, .73, -1.47); bez.holes.push(hole(1.02, .46, -1.36)); add(extrude(bez, .11, .035, 64), [m.black, m.blackPol], g, .03);
  const fl = key(1.03, .47, -1.37); fl.holes.push(hole(.93, .37, -1.28)); add(extrude(fl, .05, 0, 64), m.cream, g, -.03);
  const ink = new MeshBasicMaterial({ color: 0x15171b });
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; if (Math.cos(a) < -.72) continue; const t = add(new BoxGeometry(i % 5 ? .007 : .014, .05, .004), ink, g, .022); t.position.x = Math.sin(a) * .975; t.position.y = Math.cos(a) * .975; t.rotation.z = -a; }
  // Movement seen through the dial
  add(new CircleGeometry(1.0, 64), S({ color: 0x0e1014, roughness: .6, metalness: .6 }), g, -.34); add(new PlaneGeometry(.95, .8), S({ color: 0x0e1014, roughness: .6, metalness: .6 }), g, -.341).position.y = -1.05;
  const brass = S({ color: 0xb98a3c, roughness: .3 }), gun = S({ color: 0x565b64, roughness: .32 });
  const gear = (R, teeth, holes, d = .035) => { const s = new Shape(); for (let i = 0; i <= teeth * 4; i++) { const a = i / (teeth * 4) * TAU, q = i % 4 < 2 ? R : R * .92; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } for (let i = 0; i < holes; i++) { const a = i / holes * TAU, w = TAU / holes * .72, h = new Path(); h.absarc(0, 0, R * .78, a, a + w, false); h.absarc(0, 0, R * .3, a + w, a, true); s.holes.push(h); } return extrude(s, d, .006, 12); };
  const gears = [[-.12, .42, .34, 40, 5, brass, .02], [.3, .16, .24, 30, 4, gun, -.028], [-.5, -.05, .26, 32, 4, gun, .026], [.58, -.2, .3, 36, 5, brass, -.02], [-.28, -.42, .17, 22, 3, brass, -.05], [.62, .45, .22, 26, 4, gun, .03], [-.68, .42, .2, 24, 4, brass, -.03]].map(([x, y, R, t, h, mat, v], i) => { const o = add(gear(R, t, h), mat, g, -.3 + (i % 3) * .035); o.position.x = x; o.position.y = y; return [o, v]; });
  // Bridges
  const bar = (a, b, w, z, mat, d = .05) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = cast(add(new RoundedBoxGeometry(L, w, d, 2, Math.min(w, d) * .3), mat, g, z)); o.position.x = (a[0] + b[0]) / 2; o.position.y = (a[1] + b[1]) / 2; o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return o; };
  const screw = (x, y, z, R, mat = m.steelPol) => { const s = new Group(); s.position.set(x, y, z); g.add(s); add(new CylinderGeometry(R, R, .035, 28).rotateX(Math.PI / 2), mat, s); add(new BoxGeometry(R * 1.35, R * .3, .012), ink, s, .014); return s; };
  for (const s of [1, -1]) {
    const hx = [[.3, -.22], [.62, .1], [.88, -.02], [.82, -.4], [.56, -.62], [.32, -.42]].map(([x, y]) => [x * s, y]), c = [.6 * s, -.24], sc = f => hx.map(([x, y]) => [c[0] + (x - c[0]) * f, c[1] + (y - c[1]) * f]), fr = (o, i) => { const q = poly(sc(o)); q.holes.push(new Path(poly(sc(i)).getPoints().reverse())); return q; };
    cast(add(extrude(fr(1, .7), .05, .012), m.black, g, -.16)); add(extrude(fr(.82, .75), .012, 0), m.lume, g, -.1);
    hx.filter((_, i) => i % 2).forEach(([x, y]) => screw(x * .99, y, -.09, .035, brass));
  }
  // Time ring, high on the dial
  const T = new Group(); T.position.set(0, .35, 0); g.add(T);
  const N = 768, [c, x] = canvas2d(N), rm = tex(c); x.fillStyle = '#1c1e22'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2);
  for (let i = 0; i < 240; i++) { x.strokeStyle = `rgba(255,255,255,${.02 + .05 * (i % 3)})`; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, N * (.3 + i / 1200), 0, TAU); x.stroke(); }
  x.strokeStyle = '#dfe6ee'; for (let i = 0; i < 60; i++) { x.save(); x.rotate(i / 60 * TAU); x.lineWidth = i % 5 ? 2 : 4; x.beginPath(); x.moveTo(0, -N * .335); x.lineTo(0, -N * .31); x.stroke(); x.restore(); }
  const ann = new Shape(); ann.absarc(0, 0, .58, 0, TAU, false); ann.holes.push(new Path().absarc(0, 0, .32, 0, TAU, true));
  const ag = extrude(ann, .035, .01, 64), auv = ag.attributes.uv, ap = ag.attributes.position; for (let i = 0; i < auv.count; i++) auv.setXY(i, ap.getX(i) / 1.18 + .5, ap.getY(i) / 1.18 + .5);
  const rO = cast(add(ag, [new MeshStandardMaterial({ map: rm, roughness: .4, metalness: .7 }), m.blackPol], T, -.09)); rO.receiveShadow = true;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 6, o = cast(add(new RoundedBoxGeometry(.3, .06, .03, 2, .01), m.black, T, -.075)); o.position.x = Math.cos(a) * .18; o.position.y = Math.sin(a) * .18; o.rotation.z = a; }
  const mk = ridge([[.42, .022], [.565, .026]], .035, .015), ml = ridge([[.435, .013], [.55, .016]], .04, .02);
  for (let i = 0; i < 12; i++) { const q = new Group(); q.rotation.z = -i / 12 * TAU; q.position.z = -.045; T.add(q); cast(add(mk, m.steelPol, q)); add(ml, m.lume, q); }
  const hour = k.hand(T, [[-.06, .02], [.06, .02], [.1, .034], [.31, .03], [.35, .006]], .022, .0, m.steelPol, [[.12, .02], [.3, .018]]), min = k.hand(T, [[-.07, .018], [.06, .018], [.1, .03], [.47, .026], [.52, .005]], .022, .03, m.steelPol, [[.12, .018], [.46, .014]]);
  cast(add(new CylinderGeometry(.035, .04, .04, 28).rotateX(Math.PI / 2), m.steelPol, T, .05));
  // Balance wheel at six
  const B = new Group(), wheel = new Group(); B.position.set(0, -.62, -.16); g.add(B); B.add(wheel);
  cast(add(new TorusGeometry(.27, .02, 10, 72), m.gold, wheel)); for (let i = 0; i < 3; i++) { const o = add(new BoxGeometry(.54, .022, .018), m.gold, wheel); o.rotation.z = i / 3 * Math.PI; } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, o = add(new CylinderGeometry(.016, .016, .03, 12).rotateX(Math.PI / 2), m.gold, wheel, .012); o.position.x = Math.cos(a) * .27; o.position.y = Math.sin(a) * .27; }
  const sp = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU * 5, q = .04 + i / 160 * .13; sp.push(new Vector3(Math.cos(a) * q, Math.sin(a) * q, 0)); }
  const spring = add(new TubeGeometry(new CatmullRomCurve3(sp), 260, .0035, 4), S({ color: 0x6d86b8, roughness: .3 }), B, .025);
  const arm = s => new TubeGeometry(new CatmullRomCurve3([new Vector3(.42 * s, -.36, 0), new Vector3(.3 * s, -.12, .02), new Vector3(.1 * s, -.02, .03), new Vector3(0, 0, .03), new Vector3(-.05 * s, .14, .02), new Vector3(-.26 * s, .28, 0)]), 40, .02, 8);
  cast(add(arm(1), m.steelPol, B, .07)); cast(add(arm(-1), m.steelPol, B, .07)); add(new CylinderGeometry(.05, .055, .04, 28).rotateX(Math.PI / 2), m.steelPol, B, .1); add(new SphereGeometry(.024, 16, 12), new MeshStandardMaterial({ color: 0xb5124a, roughness: .08, metalness: .1 }), B, .12);
  // Name plate
  const [pc, px] = canvas2d(512, 128); px.fillStyle = '#8b9098'; px.fillRect(0, 0, 512, 128); px.fillStyle = '#14171c'; word(px, 'MOUNT EVEREST', 256, 62, 46, 2); word(px, 'AUTOMATIC', 256, 102, 28, 3);
  const pl = cast(add(new RoundedBoxGeometry(.62, .16, .03, 2, .01), m.steel, g, .0)); pl.position.y = -1.16; add(new PlaneGeometry(.5, .125), new MeshStandardMaterial({ map: tex(pc), roughness: .35, metalness: .7 }), g, .017).position.y = -1.16; [-.28, .28].forEach(q => screw(q, -1.16, .01, .022));
  [[1.09, .55], [1.0, -.68], [-1.09, .55], [-1.0, -.68], [0, 1.16]].forEach(([a, b], i) => { const s = screw(a * 1.03, b, .185, .08, m.steel); add(new BoxGeometry(.024, .108, .012), ink, s, .014); s.rotation.z = i * .7; });
  k.crystal(g, 1.0, .1);
  const crown = k.crown(g, 1.36, -.14, .27, .24, [m.cream, m.black], 34, m.blackPol);
  const [rc, rx] = canvas2d(256, 512); rx.fillStyle = '#ccc'; rx.fillRect(0, 0, 256, 512); rx.fillStyle = '#222'; for (let j = 20; j < 512; j += 84) for (const p of [34, 178]) { rx.beginPath(); rx.moveTo(p, j); rx.lineTo(p + 44, j + 8); rx.lineTo(p + 44, j + 46); rx.lineTo(p, j + 38); rx.fill(); } const rb = tex(rc, false); rb.wrapS = rb.wrapT = RepeatWrapping;
  k.strap(g, { y0: 1.38, z0: -.18, w0: .72, w1: .56, th: .22, mat: new MeshStandardMaterial({ color: CREAM, roughness: .62, bumpMap: rb, bumpScale: 5 }), a0: .18 });
  return { g, hour, min, crown, tick(t) { wheel.rotation.z = Math.sin(t * TAU * 1.5) * 2.1; const s = 1 + Math.sin(t * TAU * 1.5) * .045; spring.scale.set(s, s, 1); gears.forEach(([o, v]) => { o.rotation.z = t * v * 4; }); }, anchors: { case: [-1.12, .78, .05], crown: [1.7, 0, -.1], ring: [-.4, .62, 0], balance: [.24, -.6, 0], bridge: [.72, -.05, -.05], plate: [-.24, -1.16, .03], strap: [0, 1.95, -.2], flange: [-.95, -.1, 0] } };
}

const BUILD = { 'summit-41': summit, 'ice-peak': ice, 'night-summit': night, 'himalayan-openwork': himalayan };
export async function createScene(canvas, { logo, base, models }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 1, 60), HALF = Math.tan(13 * Math.PI / 180), DIST = 10.4, UNIT = 2 * HALF * DIST;
  scene.environment = studio(renderer);
  const key = new DirectionalLight(0xfff4e2, 1.35), back = new DirectionalLight(0xffffff, 1.3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3; key.shadow.bias = -.0012; Object.assign(key.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 2, far: 9 });
  const k = kit(logo, base), list = []; let lit = null; const v = new Vector3(), st = { w: 1, h: 1, S: 1 };
  const light = w => { if (lit === w) return; lit = w; key.position.set(-1.6, 3.2, 5); back.position.set(2, 3, -6); w.g.add(key, key.target, back, back.target); };
  const api = {
    renderer, list,
    async add(name) { const w = BUILD[name](k); w.name = name; w.date?.(new Date().getDate()); scene.add(w.g); list.push(w); if (!lit) light(w); await new Promise(r => setTimeout(r)); return w; },
    resize(w, h) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.75 : 2)); renderer.setSize(w, h, false); const s = Math.min(h, w * 1.25); Object.assign(st, { w, h, S: s }); camera.aspect = w / h; camera.fov = 2 * Math.atan(HALF * h / s) * 180 / Math.PI; camera.position.z = DIST; camera.updateProjectionMatrix(); },
    // One watch: x, y place the point (fx, fy) of the watch on screen
    pose(w, p) { w.g.rotation.set(p.rx, p.ry, p.rz); v.set(p.fx || 0, p.fy || 0, 0).applyEuler(w.g.rotation); w.g.position.set(-v.x, -v.y, -v.z); camera.zoom = p.zoom; camera.setViewOffset(st.w, st.h, (.5 - p.x) * st.w, (.5 - p.y) * st.h, st.w, st.h); },
    // Several watches share the frame: x, y in screen fractions
    place(w, p) { w.g.visible = p.x > -.6 && p.x < 1.6 && p.y > -.9 && p.y < 1.9; w.g.rotation.set(p.rx, p.ry, p.rz); w.g.scale.setScalar(p.s); w.g.position.set((p.x - .5) * st.w / st.S * UNIT, (.5 - p.y) * st.h / st.S * UNIT, 0); },
    time(w, s, tick) { w.hour.rotation.z = -(s / 43200) * TAU; w.min.rotation.z = -(s / 3600 % 1) * TAU; if (w.sec) w.sec.rotation.z = -tick / 60 * TAU; },
    dark(d) { scene.environmentIntensity = 1 - d * .955; key.intensity = 1.35 * (1 - d); back.intensity = 1.3 * (1 - d); k.m.lume.emissiveIntensity = d * 1.15; },
    light,
    project(w, n) { const h = { hour: [w.hour, .44], minute: [w.min, w.name[0] === 'h' ? .4 : .66], seconds: [w.sec, .85] }[n]; if (h) { v.set(0, w.name[0] === 'h' && n === 'hour' ? .24 : h[1], .02); h[0].localToWorld(v); } else { v.set(...w.anchors[n]); w.g.localToWorld(v); } v.project(camera); return [(v.x + 1) / 2 * st.w, (1 - v.y) / 2 * st.h]; },
    render() { renderer.render(scene, camera); }
  };
  for (const m of models) await api.add(m);
  return api;
}

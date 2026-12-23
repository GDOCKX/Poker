// The other art styles. Each one brings its own room, table, people, cards, chips and colours for the buttons.
// scene.js owns the animation and calls: look.room(k) and look.person(k, who). k is the kit of building tools.
(function () {
  const { PI, sin, cos, abs, max, min, hypot } = Math, T = window.THREE; if (!T) return;
  const V = a => new T.Vector3(...a);
  // Suits drawn in squares, for the voxel cards
  const PIXEL = [
    ['0001000', '0011100', '0111110', '1111111', '1101011', '0011100'], ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'],
    ['0001000', '0011100', '0111110', '0011100', '0001000', '0000000'], ['0011100', '0011100', '1101011', '1111111', '0001000', '0011100']];

  // ---------- People built from simple rounded parts (noir and woodblock print) ----------
  // q: skin, coat, hair, w (width), hw (head width), mad (brow angle), collar, chair, glove, x(body, head) for the extras
  function doll(k, q) {
    const { add, ball, cap, box, mat } = k, f = k.frame(1.43), { body, head } = f, skin = k.own(q.skin), w = q.w || 1, hw = q.hw || .95;
    if (q.chair) {
      const c = mat(q.chair); add(f.root, box(.6, .08, .56), c, 0, .48, 0);
      for (const x of [-.26, .26]) { for (const z of [-.24, .24]) add(f.root, box(.055, .48, .055), c, x, .24, z); add(f.root, box(.055, .72, .055), c, x, .84, -.29); }
      for (const y of [.75, .95, 1.13]) add(f.root, box(.56, .09, .04), c, 0, y, -.29);
      for (const s of [-1, 1]) { k.limb(f.root, mat(q.coat), .1, [s * .13, .57, 0], [s * .14, .56, .42]); k.limb(f.root, mat(q.coat), .075, [s * .14, .55, .42], [s * .14, .12, .44]); add(f.root, box(.11, .08, .24), mat('#0c0c10'), s * .14, .05, .5); }
    }
    add(body, cap(.25, .32), mat(q.coat), 0, .84, 0, [1.05 * w, 1, .82 * (w > 1 ? 1.1 : 1)]); add(body, cap(.075, .08), skin, 0, 1.18, 0);
    add(head, ball(.225), skin, 0, 0, 0, [hw, 1.08, .98]);
    const eyes = [], brows = [];
    for (const s of [-1, 1]) {
      add(head, ball(.05), skin, s * .215 * hw, -.01, 0, [.6, 1.1, .8]); if (q.noeye) continue;
      const e = k.free(head, s * .085, .03, .188); add(e, ball(.04), mat('#ffffff'), 0, 0, 0, [1, 1.1, .6]); add(e, ball(.022), mat('#17131a'), 0, -.004, .025); eyes.push(e);
      const b = k.free(head, s * .088, .1, .2); add(b, box(.095, .02, .03), mat(q.hair || '#17131a')); b.rot = s * (q.mad ?? .15); brows.push(b);
    }
    if (!q.nonose) add(head, ball(.042), skin, 0, -.035, .225, [.8, 1.1, 1]);
    let mouth = null; if (!q.nomouth) { mouth = k.free(head, 0, -.115, .2); const m = add(mouth, new T.TorusGeometry(.04, .009, 6, 12, PI), mat(q.lip || '#3a2024'), 0, .008, 0); m.rotation.z = PI; }
    if (q.collar) for (const s of [-1, 1]) add(body, box(.17, .24, .03), mat(q.collar), s * .09, 1.06, .2).rotation.set(-.2, s * .25, s * -.42);
    q.x?.(body, head, skin);
    return f.done({ eyes, brows, mouth, skins: [skin], x: .24 * w, y: .49, up: cap(.082, .27), lo: q.sleeve || cap(.072, .27), arm: mat(q.coat), hand: () => add(new T.Group(), ball(.075), q.glove ? mat(q.glove) : skin, 0, 0, 0, [1, .75, 1.2]), top: q.top });
  }
  function hat(k, h, c, band, o = {}) {
    const n = 30, r = o.r || .4, up = o.up ?? .035, H = o.h || .22;
    k.add(h, k.lathe([[.001, 0], [.2, 0], [r * .8, -.012], [r, up], [r, up + .018], [r * .8, .012], [.2, .024], [.001, .024]], n), k.mat(c), 0, .12, 0, [1, 1, 1.05]);
    k.add(h, k.cyl(.2 * (o.tp || .85), .232, H, n), k.mat(c), 0, .12 + H / 2, 0); k.add(h, k.cyl(.238, .24, .05, n), k.mat(band), 0, .155, 0);
    if (o.dent) k.add(h, k.ball(.1), k.mat(o.dent), 0, .13 + H, 0, [.55, .12, 1.3]);
  }
  // An oval table: body, raised rim, an optional thin inlay, and the cloth at playing height
  function table(k, o) {
    const { add, oval, cyl, mat, A, B, TOP } = k, disc = (r, h, m, top) => add(k.home, oval(cyl(1, 1, h, 96)), m, 0, top - h / 2, 0, [A * r, 1, B * r]);
    disc(1.04, .14, mat(o.rim), TOP - .006); add(k.home, k.ring(1.01, TOP - .01, .055), mat(o.rim)); if (o.inlay) disc(.985, .02, mat(o.inlay), TOP - .003);
    const c = add(k.home, oval(new T.CircleGeometry(1, 96), true), mat('#fff', .95, 0, { map: k.paint(1536, 1024, (g, w, h) => {
      g.fillStyle = o.cloth; g.fillRect(0, 0, w, h); g.strokeStyle = o.line; for (const [q, lw] of [[.7, 6], [.675, 2.5]]) { g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= 180; i++) { const t = i / 90 * PI, b = k.bulge(t) * q / 2; g.lineTo(w / 2 + cos(t) * b * w, h / 2 + sin(t) * b * h); } g.stroke(); }
    }) }), 0, TOP, 0, [A * .965, B * .965, 1]); c.rotation.x = -PI / 2;
  }

  const LOOKS = {
    classic: { name: 'Back room', note: 'Warm lamps and snow outside' },

    // ==================================================================== Voxel dungeon
    voxel: {
      name: 'Voxel dungeon', note: 'Blocks, crystals and treasure', bg: '#0d0b16', exposure: 1, square: true,
      ui: { ground: '#151225', panel: '#241f3d', line: '#4d4478', cream: '#f6f0dc', ink: '#1a1530', brass: '#ffc53d', teal: '#7fe0a0', dealer: '#4d3a96', gone: '#b5aebf', did: '#6a3a2a' },
      card: { bg: '#f6f0dc', edge: '#2a2438', ink: ['#2a2438', '#d9342b'], back: ['#b8332f', '#8a2320'], pixel: true },
      chips: [['#ffc53d', '#7a4a10'], ['#7b3fc0', '#f3ecd8'], ['#2a2438', '#f3ecd8'], ['#f3ecd8', '#3a6fd8'], ['#d9342b', '#f3ecd8'], ['#3a6fd8', '#f3ecd8']], deck: '#f3ecd8',
      room(k) {
        const { R, pick, home, A, B, TOP, bulge } = k, C = V([0, 2, 0]), W = k.blocks(.5, { inward: C });
        const rock = ['#4b4a63', '#55546f', '#3f3e54', '#5d5b78'];
        for (let x = -13; x <= 13; x++) for (let z = -11; z <= 15; z++) W.put(x, -.5, z, hypot(x * .85, z * 1.05) < 8.6 ? ((x + z) % 2 ? '#8a5f38' : '#7a5230') : pick(['#4a4a5c', '#55556a', '#40404f']));
        for (let y = 0; y < 11; y++) {
          for (let x = -13; x <= 13; x++) { const d = (sin(x * .9) + sin(y * 1.3 + x)) > .9 ? 1 : 0; if (abs(x) > 2 || y > 5) { W.put(x, y + .5, -10, pick(rock)); if (d) W.put(x, y + .5, -9, pick(rock)); } W.put(x, y + .5, 15, pick(rock)); }
          for (const s of [-1, 1]) for (let z = -10; z < 15; z++) { W.put(s * 13, y + .5, z, pick(rock)); if (sin(z * 1.1 + y * .8 + s) > .75) W.put(s * 12, y + .5, z, pick(rock)); }
        }
        for (let x = -3; x <= 3; x++) for (let y = 0; y < 7; y++) W.put(x, y + .5, -13, '#2c2a3d');
        for (const s of [-1, 1]) for (let z = -12; z < -10; z++) for (let y = 0; y < 7; y++) W.put(s * 3, y + .5, z, '#37354c');
        for (let x = -2; x <= 2; x++) for (let z = -12; z < -10; z++) W.put(x, -.5, z, '#4a4a5c'); home.add(W.mesh());
        const gold = k.blocks(.125, { jitter: .06 }); for (let i = 0; i < 520; i++) { const x = R(-1.15, 1.15), h = max(0, 1.25 - abs(x) * .95); gold.put(Math.round(x * 8), Math.round(R(0, h) * 8) + .5, Math.round((-5.75 + R(0, .7)) * 8), pick(['#ffcf3f', '#f2a81d', '#ffe27a'])); } home.add(gold.mesh());
        k.pt('#ffc04a', 24, 0, 1.6, -4.7, 6);
        const lit = k.glow('#fff', 1, true), cry = k.blocks(.14, { mat: lit, jitter: .09 });
        for (const [cx, cz, c, n] of [[-5.2, -4.0, '#35e0ff', 9], [5.2, -4.1, '#c65bff', 10], [-5.7, 1.4, '#c65bff', 7], [5.7, .6, '#35e0ff', 7], [-5, 5.6, '#35e0ff', 7], [5, 5.8, '#c65bff', 7]]) {
          for (let i = 0; i < n; i++) { const a = R(0, 6), r = R(0, .45), h = (1 - r) * R(5, 12) | 0; for (let y = 0; y < h; y++) cry.put(Math.round((cx + cos(a) * r) / .14), y + .5, Math.round((cz + sin(a) * r) / .14), c); }
          if (cz < 3) k.pt(c, 18, cx * .95, 1.2, cz + .4, 6);
        } home.add(cry.mesh());
        const fire = k.blocks(.085, { mat: lit, jitter: .02 }), torch = []; for (const x of [-1.9, 1.9]) { for (let y = 0; y < 5; y++) k.add(home, k.box(.1, .1, .1), k.mat('#6b4423'), x, 1.9 + y * .1, -4.25); for (let i = 0; i < 16; i++) fire.put(Math.round(x / .085) + i % 3 - 1, 28.5 + (i / 3 | 0) + (i % 2), -50 + i % 2, pick(['#ffd24a', '#ff8a1f', '#fff0a0'])); torch.push(k.pt('#ff9a3c', 16, x, 2.7, -3.8, 7)); } home.add(fire.mesh());
        // table from blocks, its top exactly at playing height
        const t = k.blocks(.1, { jitter: .02 }); for (let x = -28; x <= 28; x++) for (let z = -18; z <= 18; z++) {
          const a = Math.atan2(z * .1 / B, x * .1 / A), e = hypot(x * .1 / A, z * .1 / B) / bulge(a); if (e > 1.07) continue; const rim = e > .965;
          t.put(x, rim ? 8 : 7.5, z, rim ? ((x + z) % 4 ? '#8b5a2b' : '#a36b35') : abs(e - .68) < .028 ? '#d8e07a' : '#3f9b4b'); if (rim) t.put(x, 7, z, '#6e4420'); if (e < .3) for (let y = 0; y < 7; y++) if (e > .17) t.put(x, y + .5, z, '#7a4c25');
        } home.add(t.mesh());
        k.sun('#a8b4ff', '#5a4038', 1.25); k.spot('#ffd9a0', 115, .6, 6, 1.5, .8);
        let n = 0; return { tick(d) { n += d; torch.forEach((l, i) => { l.intensity = 16 + sin(n * 9 + i * 2) * 1.6 + sin(n * 23 + i) * 1.2; }); } };
      },
      person(k, who) {
        const Z = .075, f = k.frame(15.6 * Z), b = k.blocks(Z, { jitter: .025 }), h = k.blocks(Z, { jitter: .025 }), dy = -15.6, glow = k.blocks(Z, { mat: k.glow('#fff', 1, true) });
        const fill = (t, o) => (x0, x1, y0, y1, z0, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const q = typeof c === 'function' ? c(x, y, z) : c; if (q) t.put(x + .5, y + .5 + o, z + .5, q); } };
        const Bo = fill(b, 0), H = fill(h, dy), P = (x, y, z, c, g) => (g ? glow : h).put(x + .5, y + .5 + dy, z + .5, c);
        Bo(-4, 3, 5, 6, -4, 3, '#5b3a1e'); Bo(-4, 3, 6, 13, -5, -5, '#6b4423'); for (const x of [-4, 3]) for (const z of [-4, 3]) Bo(x, x, 0, 4, z, z, '#4a2f18');
        const suit = (c, belt = '#3a2a1c', leg = '#3b3550') => { Bo(-4, 3, 7, 14, -3, 1, (x, y) => y === 8 ? belt : c); Bo(-3, -1, 6, 7, 1, 5, leg); Bo(0, 2, 6, 7, 1, 5, leg); };
        const eyes = [], eye = (w = '#ffffff', p = '#241c2c') => { for (const x of [-2, 2]) { const e = k.free(f.head, x * Z, (20.1 + dy) * Z, 4 * Z); k.add(e, k.box(Z * 2, Z * 2, Z * .5), k.mat(w), 0, 0, Z * .2); k.add(e, k.box(Z, Z * 1.3, Z * .5), k.mat(p), Z * .3, 0, Z * .32); eyes.push(e); } };
        const brows = [], brow = c => { for (const x of [-2, 2]) { const e = k.free(f.head, x * Z, (21.9 + dy) * Z, 4.3 * Z); k.add(e, k.box(Z * 2.4, Z * .6, Z * .6), k.mat(c)); brows.push(e); } };
        const mouth = c => { const m = k.free(f.head, 0, (17.6 + dy) * Z, 4.1 * Z); k.add(m, k.box(Z * 2.6, Z * .8, Z * .4), k.mat(c)); return m; };
        const face = s => H(-4, 3, 16, 23, -4, 3, s); let arm = '#888', hand = '#e2b48c', m = null, top = 1.95;
        const specs = c => { for (const s of [-1, 1]) k.add(f.head, new T.TorusGeometry(Z * 1.45, Z * .22, 4, 4), k.mat(c), s * 2 * Z, (20.1 + dy) * Z, 4.75 * Z).rotation.z = PI / 4; k.add(f.head, k.box(Z * 1.6, Z * .4, Z * .3), k.mat(c), 0, (20.4 + dy) * Z, 4.75 * Z); };
        ({
          player() { suit(arm = '#2f8f5b'); hand = '#d9a27c'; face(hand); eye(); H(-5, 4, 16, 24, -5, 1, (x, y, z) => x === -5 || x === 4 || y === 24 || z === -5 ? '#267a4c' : 0); H(-3, 2, 25, 25, -5, 0, '#267a4c'); Bo(-3, 2, 8, 13, -6, -4, '#8a5a2c'); Bo(-2, 1, 9, 11, -7, -7, '#a8713a'); Bo(-1, 0, 12, 12, -7, -7, '#ffcf3f'); m = mouth('#7a3b30'); },
          granny() { suit(arm = '#5b3fa8', '#ffcf3f', '#46307f'); hand = '#e2b48c'; face(hand); eye(); H(-5, 4, 15, 23, -5, 0, (x, y, z) => x === -5 || x === 4 || z === -5 ? '#dcdce6' : 0); specs('#ffcf3f'); H(-6, 5, 24, 24, -6, 5, '#4a3190'); H(-4, 3, 25, 26, -4, 3, (x, y) => y === 25 ? '#ffcf3f' : '#5b3fa8'); H(-3, 2, 27, 28, -4, 1, '#5b3fa8'); H(-2, 1, 29, 30, -5, -2, '#5b3fa8'); H(-1, 0, 31, 31, -7, -4, '#5b3fa8'); m = mouth('#8a3a4a'); top = 2.4; },
          cowboy() { suit(arm = '#e4e0d0', '#8a8578'); hand = '#f4f0e2'; Bo(-4, 3, 9, 14, 2, 2, (x, y) => y % 2 ? '#e4e0d0' : '#2a2632'); H(-4, 3, 16, 23, -4, 3, '#f1eddd'); H(-3, 2, 16, 17, 4, 4, x => x % 2 ? '#1c1826' : '#f1eddd'); eye('#1c1826', '#ff4a3a'); P(-1, 18, 4, '#1c1826'); P(0, 18, 4, '#1c1826'); H(-6, 5, 23, 23, -5, 5, '#8f2420'); H(-5, 4, 24, 25, -4, 3, '#b8332f'); H(-2, 1, 26, 26, -3, 2, '#b8332f'); P(-1, 25, 4, '#f1eddd'); P(0, 25, 4, '#f1eddd'); top = 2.12; },
          bob() { suit(arm = '#aab4c4', '#b8332f', '#6d7688'); hand = '#6d7688'; H(-5, 4, 16, 24, -5, 4, '#aab4c4'); H(-4, 3, 20, 20, 5, 5, '#1c1826'); H(-1, 0, 16, 19, 5, 5, '#6d7688'); for (const x of [-3, 2]) { const e = k.free(f.head, (x + .5) * Z, (20.5 + dy) * Z, 6.1 * Z); k.add(e, k.box(Z * 1.4, Z, Z * .3), k.glow('#ffd24a', 1.3)); eyes.push(e); } for (let y = 25; y < 30; y++) for (let z = -5; z < 2; z++) if (y - 25 < 4 - abs(z + 2) * .6) { P(0, y, z, '#d9342b'); P(-1, y, z, '#c42c24'); } top = 2.3; },
          beard() { suit(arm = '#c8553d'); hand = '#f0a9a0'; face(hand); eye(); brow('#b5532a'); H(-2, 1, 17, 19, 4, 5, '#e08a86'); P(-2, 18, 6, '#a04a4a'); P(1, 18, 6, '#a04a4a'); for (const x of [-5, 3]) H(x, x + 1, 24, 25, 0, 1, '#e08a86'); H(-3, 2, 24, 24, -3, 1, '#3b3550'); H(-2, 1, 25, 27, -2, 0, (x, y) => y === 25 ? '#d9342b' : '#3b3550'); top = 2.2; },
          beanie() { suit(arm = '#7a4a2a'); hand = '#6fb04a'; face(hand); eye('#fff27a', '#a01818'); brow('#46762c'); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (const y of [0, -1]) P(s < 0 ? -5 - j : 4 + j, 20 + (j >> 1) + y, 0, y ? '#5c983b' : '#6fb04a'); H(-1, 0, 18, 18, 4, 5, '#5c983b'); H(-3, 2, 16, 16, 4, 4, '#3a1c1c'); P(-2, 17, 4, '#fff'); P(1, 17, 4, '#fff'); H(-5, 4, 23, 24, -5, 4, '#8a4f2a'); H(-3, 2, 25, 25, -3, 2, '#8a4f2a'); P(-1, 24, 5, '#ffcf3f'); P(0, 24, 5, '#ffcf3f'); top = 2.05; },
          curls() { suit(arm = '#d84f8a', '#ffcf3f', '#7a2f5a'); hand = '#a8683f'; face(hand); eye('#ffffff', '#2a7a4a'); H(-5, 4, 12, 24, -5, 1, (x, y, z) => x === -5 || x === 4 || y === 24 || z === -5 ? '#ff7ab0' : 0); H(-4, 3, 23, 23, 4, 4, '#ff7ab0'); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) P(s < 0 ? -6 - j : 5 + j, 20 + j, 0, '#a8683f'); H(-4, 3, 22, 22, 4, 4, (x) => x === -1 || x === 0 ? '#35e0ff' : '#ffcf3f'); m = mouth('#c02a5a'); },
          boss() { suit(arm = '#8f1f1a', '#ffcf3f', '#6a1512'); hand = '#d9402c'; Bo(-2, 1, 9, 13, 2, 2, '#f0b04a'); face('#d9402c'); H(-3, 2, 16, 18, 4, 6, '#e8553a'); P(-2, 18, 7, '#5a1010'); P(1, 18, 7, '#5a1010'); for (const x of [-3, -1, 1]) P(x, 15, 6, '#f6f0dc'); eye('#ffd24a', '#200808'); brow('#6a1512'); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) P((s < 0 ? -5 : 4) + s * (j > 2 ? 1 : 0), 22 + j, -1 - (j > 3 ? 1 : 0), '#f3e2b8'); H(-4, 3, 24, 24, -4, 3, (x, y, z) => x === -4 || x === 3 || z === -4 || z === 3 ? '#ffcf3f' : '#a82a1e'); for (const x of [-4, -1, 0, 3]) P(x, 25, 3, '#ffcf3f'); P(-1, 24, 4, '#35e0ff'); P(0, 24, 4, '#35e0ff');
            for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let y = 0; y < 9 - i; y++) Bo(s < 0 ? -5 - i : 4 + i, s < 0 ? -5 - i : 4 + i, 11 + (i >> 1) + y, 11 + (i >> 1) + y, -6, -6, i % 3 === 0 || y === 8 - i ? '#6a1512' : '#f08a3a'); top = 2.15; },
          dealer() { suit(arm = '#7d8a96', '#4a545e', '#5a6670'); hand = '#8f9ca8'; Bo(-2, 1, 9, 14, 2, 2, '#f3ecd8'); H(-2, 1, 14, 15, 3, 3, '#d9342b'); H(-5, 4, 16, 23, -4, 4, (x, y, z) => (x * 7 + y * 3 + z * 5) % 11 === 0 ? '#5f8a4a' : '#8f9ca8'); for (const x of [-2, 2]) { const e = k.free(f.head, x * Z, (20 + dy) * Z, 5.1 * Z); k.add(e, k.box(Z * 1.6, Z * 1.6, Z * .3), k.glow('#7df3ff', 1.3)); eyes.push(e); } H(-6, 5, 22, 22, -5, 5, '#267a4c'); H(-5, 4, 22, 22, 6, 8, '#2f9b62'); H(-3, 2, 24, 24, -3, 2, '#7d8a96'); m = mouth('#4a545e'); top = 2.05; },
        })[who.style]();
        f.head.scale.setScalar(.74); top = 1.17 + (top - 1.17) * .78; f.body.add(b.mesh()); f.head.add(h.mesh()); if (glow.size) f.head.add(glow.mesh()); const sk = k.own(hand);
        return f.done({ eyes, brows, mouth: m, skins: [sk], x: .375, y: .43, up: k.box(.15, .4, .15), lo: k.box(.142, .36, .142), arm: k.mat(arm), hand: () => k.add(new T.Group(), k.box(.15, .11, .17), sk), top });
      },
    },

    // ==================================================================== Film noir comic: black, white, dots and one red
    noir: {
      name: 'Film noir comic', note: 'Black ink, dots and one red', bg: '#050506', exposure: 1, post: 'noir',
      ui: { ground: '#08080a', panel: '#121215', line: '#55555c', cream: '#f4f1ea', ink: '#0a0a0d', brass: '#ff4d55', teal: '#ffffff', dealer: '#2c2c32', gone: '#a5a5aa', did: '#8a0f18' },
      card: { bg: '#ffffff', edge: '#0a0a0d', thick: 13, ink: ['#0a0a0d', '#d4101f'], back: ['#d4101f', '#0a0a0d'] },
      chips: [['#f4f4f6', '#e0101c'], ['#6a6a70', '#f4f4f6'], ['#101013', '#f4f4f6'], ['#f4f4f6', '#101013'], ['#e0101c', '#f4f4f6'], ['#a4a4aa', '#101013']], deck: '#f4f4f6',
      room(k) {
        const { add, box, cyl, mat, home, paint, R } = k, plane = (w, h) => new T.PlaneGeometry(w, h), flat = (c, o) => new T.MeshBasicMaterial({ color: c || '#fff', ...o });
        const ft = paint(512, 512, g => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#8a8a8e' : '#26262a'; g.fillRect(i * 64, j * 64, 64, 64); } }); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(2, 1.75);
        add(home, plane(15, 13.2), mat('#fff', .6, 0, { map: ft }), 0, 0, .9).rotation.x = -PI / 2;
        const Zw = -4.8, back = k.free(home, 0, 0, 0);
        for (const [x, y, w, h] of [[-5.4, 2.9, 3.4, 5.8], [5.65, 2.9, 3.3, 5.8], [.15, .7, 7.7, 1.4], [.15, 5.25, 7.7, 1.1]]) add(back, plane(w, h), mat('#3a3a40'), x, y, Zw);
        for (const [x, z, w, r] of [[-7, .9, 13, PI / 2], [7, .9, 13, -PI / 2], [0, 7.2, 15, PI]]) add(home, plane(w, 5.8), mat('#3a3a40'), x, 2.9, z).rotation.y = r;
        for (const s of [-1, 1]) for (const [z, t] of [[-1.6, 'WANTED'], [1.8, 'FIGHT NIGHT']]) add(home, plane(1.15, 1.6), flat('#fff', { map: paint(230, 320, g => { g.fillStyle = '#e8e8ea'; g.fillRect(0, 0, 230, 320); g.fillStyle = '#0a0a0c'; g.textAlign = 'center'; g.font = `900 ${t.length > 7 ? 32 : 46}px Georgia`; g.fillText(t, 115, 54); g.beginPath(); g.arc(115, 150, 48, 0, 7); g.fill(); g.fillRect(45, 200, 140, 74); g.fillRect(50, 104, 130, 14); g.fillStyle = '#e0101c'; g.fillRect(40, 288, 150, 14); }) }), s * 6.96, 2.75, z).rotation.y = -s * PI / 2;
        const city = paint(2048, 1024, g => {
          const G = g.createLinearGradient(0, 0, 0, 1024); G.addColorStop(0, '#1c1c22'); G.addColorStop(1, '#77777f'); g.fillStyle = G; g.fillRect(0, 0, 2048, 1024); g.fillStyle = '#fff'; g.beginPath(); g.arc(1500, 250, 120, 0, 7); g.fill();
          for (let l = 0; l < 3; l++) for (let x = -40; x < 2048;) { const w = R(90, 200), h = R(260, 560) - l * 90 + (l ? 0 : 170); g.fillStyle = ['#4a4a52', '#2a2a30', '#0b0b0e'][l]; g.fillRect(x, 1024 - h, w, h); if (R() < .35) g.fillRect(x + w * .45, 1024 - h - 70, 8, 70); if (l) { g.fillStyle = '#f2f2f2'; for (let i = x + 14; i < x + w - 18; i += 26) for (let j = 1044 - h; j < 1010; j += 36) if (R() < .3) g.fillRect(i, j, 13, 19); } x += w + R(0, 14); }
        });
        add(back, plane(9.6, 4.8), flat('#fff', { map: city }), .15, 3.0, Zw - 1);
        for (const x of [-3.7, -1.05, 1.5, 4]) add(back, box(.14, 3.4, .26), mat('#c8c8cc'), x, 3.05, Zw); for (const y of [1.4, 4.7]) add(back, box(7.9, .14, .34), mat('#c8c8cc'), .15, y, Zw);
        for (const [x, n] of [[-2.37, 15], [2.75, 10]]) for (let i = 0; i < n; i++) add(back, box(2.4, .02, .11), mat('#e4e4e6'), x, 4.55 - i * .16, Zw + .17).rotation.x = .5;
        add(back, box(.8, 2.4, .08), flat('#08080a'), .7, 3.1, Zw - .55); add(back, plane(.62, 2.3), flat('#fff', { map: paint(200, 740, g => { g.fillStyle = '#08080a'; g.fillRect(0, 0, 200, 740); g.fillStyle = '#ff1524'; g.font = '900 210px Arial'; g.textAlign = 'center';[...'BAR'].forEach((c, i) => g.fillText(c, 100, 205 + i * 235)); }) }), .7, 3.1, Zw - .5);
        add(back, box(1.35, 3, .1), mat('#18181b'), -5.35, 1.5, Zw + .05); add(back, plane(1, 1.35), flat('#fff', { map: paint(400, 540, g => { g.fillStyle = '#d5d5da'; g.fillRect(0, 0, 400, 540); g.fillStyle = '#0a0a0c'; g.textAlign = 'center'; g.font = '900 74px Georgia'; g.fillText('PRIVATE', 200, 200); g.fillText('GAME', 200, 290); g.fillRect(60, 330, 280, 8); g.font = '700 44px Georgia'; g.fillText('KEEP OUT', 200, 400); }) }), -5.35, 2.05, Zw + .11);
        add(back, box(.95, 2, .7), mat('#5a5a60'), 5.4, 1, -4.4); for (let i = 0; i < 4; i++) { add(back, box(.84, .42, .03), mat('#77777e'), 5.4, .29 + i * .48, -4.03); add(back, box(.26, .04, .05), mat('#e4e4e6'), 5.4, .33 + i * .48, -4); } add(back, cyl(.05, .09, .35, 14), mat('#1a1a1d'), 5.2, 2.17, -4.4); add(back, cyl(.04, .05, .2, 14), mat('#1a1a1d'), 5.2, 2.42, -4.4); k.bake(back);
        // rain outside the glass
        const n = 170, p = new Float32Array(n * 6), rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.LineBasicMaterial({ color: '#cfcfd6' })), drops = Array.from({ length: n }, () => [R(-4, 4.4), R(1.4, 4.8), R(.1, .28)]); rain.layers.set(1); rain.frustumCulled = false; back.add(rain);
        const hang = k.free(home, 0, 0, 0); add(hang, cyl(.014, .014, 2, 8), mat('#111'), 0, 4.75, 0); add(hang, new T.CylinderGeometry(.12, .72, .34, 36, 1, true), mat('#1c1c20', .4, .3, { side: T.DoubleSide }), 0, 3.72, 0).castShadow = false; add(hang, k.ball(.13), k.glow('#fff', 1.5), 0, 3.58, 0).castShadow = false;
        table(k, { rim: '#17171a', cloth: '#131316', line: '#8a8a92' }); add(home, cyl(.25, .6, .7, 24), mat('#1a1a1d'), 0, .35, 0);
        k.sun('#fff', '#777', .34); k.spot('#fff', 175, 0, 3.75, .05, 1.13, .35); k.dir('#fff', .6, 5, 3, 6); k.dir('#fff', .7, -3, 5.6, -8);
        return { hang, tick(d, cam) { back.visible = cam.position.z > Zw + .3; drops.forEach((q, i) => { q[1] -= d * 5; if (q[1] < 1.3) q[1] = 4.8; p.set([q[0], q[1], Zw - .3, q[0] - q[2] * .25, q[1] + q[2], Zw - .3], i * 6); }); rain.geometry.attributes.position.needsUpdate = true; } };
      },
      person(k, who) {
        const RED = '#e0101c', { add, ball, box, cyl, cap, mat, limb, tor } = k, P = q => doll(k, { chair: '#1c1c20', lip: '#1c1c20', hair: '#17131a', ...q });
        const cig = h => { limb(h, mat('#fff'), .011, [.07, -.12, .2], [.14, -.13, .34]); add(h, ball(.018), k.glow(RED, 1.6), .143, -.13, .35); }, pearls = b => { for (let i = 0; i < 9; i++) { const a = -1.1 + i * .275; add(b, ball(.024), mat('#fff'), sin(a) * .17, 1.13 - cos(a) * .05, cos(a) * .17 + .05); } };
        const bow = (b, c) => { for (const s of [-1, 1]) add(b, new T.ConeGeometry(.06, .12, 4), mat(c), s * .065, 1.13, .26).rotation.z = s * PI / 2; };
        const peak = (h, c, y, z) => { add(h, cyl(.21, .21, .02, 26), mat(c), 0, y, z).rotation.x = .17; };
        return ({
          player: () => P({ skin: '#c9c9cd', coat: '#a4a4aa', collar: '#c2c2c8', top: 1.9, x: (b, h) => { hat(k, h, '#d0d0d4', RED, { dent: '#86868c', r: .41, h: .24 }); add(b, tor(.262, .026), mat('#3c3c42'), 0, .72, 0, [1.05, .86, 1]).rotation.x = PI / 2; for (const s of [-1, 1]) add(b, box(.2, .17, .06), mat('#c2c2c8'), s * .1, 1.15, -.17).rotation.set(.25, s * .3, s * .2); } }),
          cowboy: () => P({ skin: '#b9b9bd', coat: '#6d6d74', collar: '#8a8a92', mad: .3, top: 1.93, x: (b, h) => { hat(k, h, '#4a4a50', '#0c0c0e', { dent: '#1c1c20', r: .4, h: .24 }); cig(h); add(b, box(.07, .34, .03), mat('#0c0c0e'), 0, .95, .235); } }),
          bob: () => P({ skin: '#e6e6ea', coat: RED, glove: '#0d0d10', mad: -.15, nomouth: true, x: (b, h) => { const c = mat('#0d0d10'); add(h, ball(.255), c, 0, .06, -.05, [1.05, 1.02, 1]); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) add(h, ball(.1 - j * .008), c, s * (.22 + (j % 2) * .035), -.02 - j * .105, -.02); add(h, ball(.14), c, -.11, .17, .13, [1.2, .6, .8]).rotation.z = .4; add(h, ball(.04), mat(RED), 0, -.115, .2, [1.2, .55, .6]); pearls(b); } }),
          beard: () => P({ skin: '#cfcfd3', coat: '#101013', collar: '#ededf0', w: 1.32, hw: 1.15, mad: .35, top: 1.9, x: (b, h, s) => { hat(k, h, '#131316', '#8a8a90', { r: .34, h: .17, tp: 1.08, up: .05 }); add(h, ball(.17), s, 0, -.15, .05, [1.35, .6, 1]); limb(h, mat('#3a3a3e'), .03, [.05, -.12, .2], [.17, -.13, .44]); add(h, ball(.032), k.glow(RED, 1.6), .177, -.13, .455); add(b, cyl(.06, .06, .04, 5), mat(RED), -.23, 1.06, .21).rotation.x = 1.3; bow(b, '#050506'); add(h, tor(.055, .008), mat('#fff'), .09, .03, .235); } }),
          beanie: () => P({ skin: '#86868c', coat: '#e4e4e8', w: 1.12, hw: 1.05, mad: .3, x: (b, h) => { add(h, ball(.232), mat('#2c2c31'), 0, .07, -.03, [1.05, .9, 1.04]); peak(h, '#2c2c31', .13, .13); for (const s of [-1, 1]) limb(b, mat('#101013'), .022, [s * .13, 1.14, .13], [s * .15, .75, .23]); add(h, box(.1, .03, .01), mat('#fff'), -.13, -.05, .2).rotation.set(0, -.5, .4); } }),
          curls: () => P({ skin: '#8f8f96', coat: '#26262b', mad: -.15, nomouth: true, x: (b, h) => { for (let i = 0; i < 40; i++) { const y = 1 - i / 39 * 1.5, q = Math.sqrt(max(0, 1 - y * y)), a = i * 2.4, x = cos(a) * q, z = sin(a) * q; if (z > .3 && y < .6) continue; add(h, ball(.085), mat('#0d0d10'), x * .24, .04 + y * .245, z * .22 - .04); } for (let j = 0; j < 5; j++) add(h, ball(.045), mat(RED), .2 + cos(j * 1.257) * .05, .15 + sin(j * 1.257) * .05, .14); add(h, ball(.03), mat('#fff'), .2, .15, .17); add(h, ball(.04), mat(RED), 0, -.115, .2, [1.2, .55, .6]); pearls(b); } }),
          granny: () => P({ skin: '#e2e2e6', coat: '#9a9aa2', hair: '#f4f4f6', mad: -.1, x: (b, h) => { const c = mat('#f0f0f3'); add(h, ball(.24), c, 0, .06, -.05, [1.03, 1.02, 1]); add(h, ball(.13), c, 0, .28, -.07); for (const s of [-1, 1]) add(h, tor(.062, .009), mat('#101013'), s * .085, .03, .235); add(h, box(.05, .012, .012), mat('#101013'), 0, .035, .24); pearls(b); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(b, ball(.1), mat('#26262b'), cos(a) * .21, 1.05, sin(a) * .15, [1, .8, 1]); } } }),
          boss: () => P({ skin: '#f4f4f6', coat: '#0c0c0f', glove: '#f4f4f6', collar: '#1c1c20', nomouth: true, mad: .4, x: (b, h) => { // Mr. Ash: bald, pale, one scar and a red scarf
            add(h, box(.012, .15, .02), mat(RED), .1, .07, .205).rotation.z = .25; add(h, box(.1, .012, .02), mat('#0c0c0f'), 0, -.12, .205); for (const s of [-1, 1]) add(h, ball(.07), mat('#8a8a90'), s * .09, .02, .15, [1, .8, .7]);
            add(b, tor(.17, .055), mat(RED), 0, 1.15, .02).rotation.x = PI / 2; add(b, box(.11, .36, .05), mat(RED), .09, .98, .24).rotation.z = .08; for (const s of [-1, 1]) add(b, box(.24, .06, .3), mat('#1c1c20'), s * .24, 1.08, 0).rotation.z = -s * .3; add(b, cyl(.02, .02, 1.1, 10), mat('#0c0c0f'), .46, .8, .1); add(b, ball(.05), mat('#f4f4f6'), .46, 1.37, .1); } }),
          dealer: () => P({ skin: '#a8a8ae', coat: '#f0f0f3', mad: -.05, x: (b, h) => { add(h, ball(.235), mat('#131316'), 0, .05, -.05, [1.02, 1, 1]); add(h, tor(.225, .02), mat('#131316'), 0, .11, 0).rotation.x = PI / 2 - .1; peak(h, '#5a5a62', .12, .13); add(b, cap(.256, .2), mat('#1c1c20'), 0, .78, -.005, [1.04, 1, .83]); bow(b, RED); add(b, ball(.028), mat(RED), 0, 1.13, .27); } }),
        })[who.style]();
      },
    },

    // ==================================================================== Pirates under the sea
    sea: {
      name: 'Pirates under the sea', note: 'A crab captain and his crew', bg: '#0c5f7c', exposure: 1, fog: ['#0f6d8a', .05],
      ui: { ground: '#062c3c', panel: '#0b4055', line: '#2c7d92', cream: '#fff4d8', ink: '#0a2a38', brass: '#ffc23c', teal: '#8ff0cf', dealer: '#a83f3a', gone: '#9fb9bb', did: '#8a3a22' },
      card: { bg: '#fff4d8', ink: ['#1a2430', '#d92f3a'], back: ['#c23a4a', '#ffd9a0'] },
      chips: [['#ffc23c', '#8a4a10'], ['#7a4ab8', '#fff4d8'], ['#1d3a4a', '#fff4d8'], ['#fff4d8', '#17808a'], ['#ff5a5a', '#fff4d8'], ['#35c0b0', '#fff4d8']], deck: '#fff4d8',
      room(k) {
        const { add, box, cyl, ball, tor, limb, mat, home, R, pick, A, B, TOP } = k, wood = '#7a4a2b', gold = mat('#ffc23c', .25, .75), iron = mat('#454f56', .4, .7);
        const sand = add(home, new T.PlaneGeometry(44, 44, 70, 70), mat('#e9cf94', 1), 0, 0, 0), p = sand.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = hypot(x, y); p.setZ(i, sin(x * 1.7 + sin(y * .9)) * .04 + max(0, d - 6) * .1 + sin(x * .5) * .12 * max(0, min(1, d - 5))); } sand.geometry.computeVertexNormals(); sand.rotation.x = -PI / 2;
        // the wreck behind the table
        const ship = k.free(home, -.8, 0, -6); ship.rotation.set(0, .2, -.1);
        for (let i = 0; i < 11; i++) { const x = -4.2 + i * .84, h = 2.5 + (abs(i - 5) / 5) ** 2 * 1.4; add(ship, new T.TubeGeometry(new T.QuadraticBezierCurve3(V([x, 0, .9]), V([x, h * .4, -.7]), V([x, h, -.35])), 14, .1, 7), mat('#4a2b1a')); }
        for (let r = 0; r < 8; r++) for (let i = 0; i < 5; i++) if ((r * 5 + i * 3) % 8) { const y = .2 + r * .33; add(ship, box(1.72, .29, .09), mat(pick(['#6d3f24', '#7d4b2c', '#5d351e'])), -3.4 + i * 1.7, y, .55 - sin(y * 1.1) * .75).rotation.set(-.25, 0, R(-.02, .02)); }
        for (const x of [-1.7, 0, 1.7]) { add(ship, box(.62, .62, .12), mat('#a3622f'), x, 1.35, -.02); add(ship, box(.46, .46, .14), k.glow('#08222e'), x, 1.35, 0); add(ship, cyl(.12, .15, .7), iron, x, 1.32, .25).rotation.x = PI / 2; }
        limb(ship, mat('#5d351e'), .15, [.9, 1.5, -.6], [1.5, 7, -.9]); limb(ship, mat('#5d351e'), .08, [-.8, 4.1, -.7], [3.3, 4.6, -.9]);
        const flag = add(ship, new T.PlaneGeometry(2.2, 1.55, 16, 6), mat('#fff', 1, 0, { side: T.DoubleSide, map: k.paint(512, 360, g => { g.fillStyle = '#15181f'; g.fillRect(0, 0, 512, 360); g.fillStyle = '#f3ead2'; g.beginPath(); g.ellipse(256, 140, 82, 74, 0, 0, 7); g.fill(); g.fillRect(212, 190, 88, 48); g.lineWidth = 22; g.lineCap = 'round'; g.strokeStyle = '#f3ead2'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 - d * 150, 240); g.lineTo(256 + d * 150, 325); g.stroke(); } g.fillStyle = '#15181f'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(256 + d * 34, 140, 21, 25, 0, 0, 7); g.fill(); g.fillRect(256 + d * 18 - 3, 205, 6, 33); } }) }), 1.25, 3.55, -.55); flag.userData.free = true; const fp = flag.geometry.attributes.position; k.bake(ship);
        const branch = (x, z, c, s) => { const M = mat(c, .8), go = (q, a, b, l, r, d) => { const e = [q[0] + sin(a) * l, q[1] + cos(a) * l, q[2] + b * l]; limb(home, M, r, q, e); if (d) for (const t of [-.45, .4]) go(e, a + t + R(-.15, .15), b + R(-.3, .3), l * .75, r * .78, d - 1); }; for (const a of [-.4, .05, .45]) go([x, 0, z], a, 0, .42 * s, .085 * s, 3); };
        branch(-5, -2.8, '#ff5a7a', 1.25); branch(5.2, -3.4, '#ff8a3c', 1.35); branch(3.6, -4.8, '#c75bff', 1.1); branch(-5.7, 1.3, '#ffb13c', .9); branch(5.6, 2.6, '#ff5a7a', .8); branch(-4.6, 5.4, '#c75bff', .8);
        for (let i = 0; i < 44; i++) { const a = R(0, 6.3), r = R(5.2, 8), x = cos(a) * r, z = sin(a) * r; if (z > 3 && abs(x) < 4.5) continue; const h = R(.9, 2.6) * (z > 2 ? .5 : 1); add(home, new T.TubeGeometry(new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(j => V([x + sin(j * 1.5 + i) * .16, j * h / 4, z]))), 12, .05, 5), mat(pick(['#2fa86a', '#1f8a62', '#5fbf4f']))); }
        for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28 + R(-.1, .1), r = R(5.3, 7.5); add(home, new T.IcosahedronGeometry(R(.2, .55), 1), mat('#4f6f7f', 1), cos(a) * r, .1, sin(a) * r, [1, .7, 1]); }
        const chest = new T.Group(); chest.position.set(4.35, 0, -2.7); chest.rotation.y = -.6; home.add(chest); add(chest, box(1.05, .5, .65), mat('#8a4f28'), 0, .27, 0); for (const x of [-.42, 0, .42]) add(chest, box(.09, .53, .68), gold, x, .27, 0); add(chest, new T.CylinderGeometry(.33, .33, 1.05, 18, 1, false, 0, PI), mat('#8a4f28'), 0, .62, -.42).rotation.set(-.5, 0, PI / 2);
        for (let i = 0; i < 60; i++) add(chest, cyl(.065, .065, .018, 10), gold, R(-.45, .45), .52 + R(0, .2), R(-.24, .26)).rotation.set(R(0, 3), R(0, 3), 0); for (const [x, c] of [[-.25, '#ff3d6a'], [.2, '#35e0b0']]) add(chest, new T.OctahedronGeometry(.1), mat(c, .1, .2, { emissive: c, emissiveIntensity: .35 }), x, .78, .05);
        for (const [x, z, c] of [[-3.6, 3, '#ff7a4a'], [4.1, 2.4, '#ff5a7a'], [2.2, 3.7, '#ffc23c']]) for (let i = 0; i < 5; i++) { const a = i * PI * .4 + x; limb(home, mat(c), .055, [x, .05, z], [x + cos(a) * .22, .04, z + sin(a) * .22]); }
        // fish that swim, bubbles that rise
        const fish = []; const school = (n, c, s, y, z, v) => { for (let i = 0; i < n; i++) { const g = new T.Group(); g.userData.free = true; g.scale.setScalar(s); home.add(g); add(g, ball(.16), mat(c), 0, 0, 0, [1.5, 1, .5]); add(g, new T.ConeGeometry(.13, .2, 4), mat(c), -.29, 0, 0, [1, 1, .3]).rotation.z = -PI / 2; for (const e of [-1, 1]) add(g, ball(.025), mat('#111'), .15, .04, e * .06); add(g, box(.05, .27, .13), mat('#fff'), .03, 0, 0); k.bake(g); fish.push({ g, x: i * .5 + R(-.1, .1), y: y + (i % 3) * .33 + R(-.1, .1), z: z + R(-.3, .3), v }); } }; school(8, '#ffb13c', .8, 2.6, -4.1, -.35); school(5, '#ff6a5a', .7, 2.2, -3.6, .28); school(4, '#8ad0ff', .8, 3, 5.2, .3);
        const N = 70, bub = new T.InstancedMesh(ball(1), mat('#cff6ff', .05, 0, { transparent: true, opacity: .38 }), N), at = Array.from({ length: N }, (_, i) => [...pick([[-3, -1.3], [3, .3], [-4.6, -3], [1.5, -3.4], [4.8, 2]]), R(1.2, 5), R(.018, .06)]), M = new T.Matrix4(); bub.frustumCulled = false; bub.userData.free = true; home.add(bub);
        for (let i = 0; i < 6; i++) { const c = add(home, new T.CylinderGeometry(.15, .65, 9, 20, 1, true), new T.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: .05, side: T.DoubleSide, depthWrite: false, fog: false, blending: T.AdditiveBlending }), -4 + i * 1.7, 3.4, -3.4 - (i % 2) * .8); c.rotation.z = .32; c.castShadow = c.receiveShadow = false; }
        // table: a ship's wheel around teal cloth
        table(k, { rim: wood, cloth: '#17808a', line: '#e8c77a' }); add(home, k.ring(1.02, TOP + .015, .085), mat('#a3622f', .35));
        for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * PI * 2, b = k.bulge(a), x = A * b * cos(a), z = B * b * sin(a), ux = cos(a), uz = sin(a); limb(home, mat('#a3622f', .35), .055, [x, TOP - .02, z], [x + ux * .28, TOP - .02, z + uz * .28]); add(home, cyl(.045, .045, .03, 14), gold, x * 1.02, TOP + .098, z * 1.02); }
        add(home, cyl(.5, .58, .72, 20), mat('#6d3f24'), 0, .36, 0); for (const y of [.15, .55]) add(home, tor(.56, .03), iron, 0, y, 0).rotation.x = PI / 2;
        k.sun('#a8ecff', '#4a6a5a', 1.5); const L = k.spot('#dffaff', 185, -1.6, 8, 1.8, .85, .9); k.dir('#fff0d0', .9, 3, 4, 6); k.pt('#ffd06a', 10, 4.2, 1.3, -2.1, 3);
        L.map = k.paint(1024, 1024, g => { g.fillStyle = '#8f9ca0'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; const q = []; for (let i = 0; i <= 32; i++) for (let j = 0; j <= 32; j++) q[i * 33 + j] = [i * 32 + R(-15, 15), j * 32 + R(-15, 15)]; for (const [w, a] of [[9, .1], [5, .2], [2, .45]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const o = q[i * 33 + j], e = q[i * 33 + 33 + j], r = q[i * 33 + j + 1]; g.beginPath(); g.moveTo(...o); g.quadraticCurveTo((o[0] + e[0]) / 2, (o[1] + e[1]) / 2 + 7, ...e); g.moveTo(...o); g.quadraticCurveTo((o[0] + r[0]) / 2 + 7, (o[1] + r[1]) / 2, ...r); g.stroke(); } } });
        let n = 0; return { tick(d, cam) {
          n += d; ship.visible = cam.position.z > -3.6; L.position.x = -1.6 + sin(n * .45) * .35; L.position.z = 1.8 + cos(n * .37) * .35;
          for (const f of fish) { f.x += d * f.v; if (abs(f.x) > 7) f.x = -Math.sign(f.v) * 7; f.g.position.set(f.x, f.y + sin(n * 1.3 + f.x * 2) * .06, f.z); f.g.rotation.y = (f.v < 0 ? PI : 0) + sin(n * 7 + f.z * 9) * .16; }
          at.forEach((q, i) => { q[2] += d * .55; if (q[2] > 5.2) q[2] = 1; M.makeScale(q[3], q[3], q[3]).setPosition(q[0] + sin(q[2] * 3 + i) * .16, q[2], q[1] + cos(q[2] * 2 + i) * .1); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < fp.count; i++) fp.setZ(i, sin(fp.getX(i) * 3 - n * 1.6) * .1); fp.needsUpdate = true;
        } };
      },
      person(k, who) {
        const { add, ball, box, cyl, cap, tor, limb, mat, lathe } = k, gold = mat('#ffc23c', .25, .75), iron = mat('#454f56', .4, .7), cone = (r, h, n = 12) => new T.ConeGeometry(r, h, n);
        const f0 = y => { const f = k.frame(y); add(f.root, cyl(.32, .3, .52, 20), mat('#7a4a2b'), 0, .26, 0); for (const q of [.1, .42]) add(f.root, tor(.32, .022), iron, 0, q, 0).rotation.x = PI / 2; return f; };
        const eyes = [], eye = (p, x, y, z, r, lid) => { const e = k.free(p, x, y, z); add(e, ball(r), mat('#fff', .2)); add(e, ball(r * .55), mat('#141820', .1), 0, -.004, r * .6); add(e, ball(r * .16), k.glow('#fff'), r * .2, r * .25, r * 1.08); eyes.push(e); if (lid) add(p, new T.SphereGeometry(r * 1.08, 16, 10, 0, PI * 2, 0, PI * .42), lid, x, y, z).rotation.x = .25; };
        const smile = (p, r, c, y, z) => { const m = k.free(p, 0, y, z); add(m, new T.TorusGeometry(r, r * .14, 6, 16, PI), mat(c), 0, r * .1, 0).rotation.z = PI; return m; };
        const tri = (p, y, s, c = '#26222c') => { const g = new T.Group(); g.position.y = y; g.scale.setScalar(s); p.add(g); add(g, ball(.24), mat(c), 0, .04, 0, [1, .85, 1]); for (const [r0, r1, m, dy] of [[.2, .46, mat(c, .7, 0, { side: T.DoubleSide }), 0], [.44, .475, mat('#ffc23c', .3, .6, { side: T.DoubleSide }), .004]]) { const G = new T.RingGeometry(r0, r1, 60, 6), q = G.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getY(i), r = hypot(x, z), a = Math.atan2(z, x), t = (r - .2) / .26, u = (1 - cos(3 * (a + PI / 2))) / 2, e = r * (1 - .28 * u * t); q.setXYZ(i, cos(a) * e, .02 + dy + .24 * u * t, -sin(a) * e); } G.computeVertexNormals(); add(g, G, m); } return g; };
        const fin = m => () => add(new T.Group(), ball(.08), m, 0, 0, 0, [1, .5, 1.35]);
        return ({
          cowboy() { // the captain is a crab
            const f = f0(1.12), c = k.own('#e8412f', .35), b = f.body, h = f.head; add(b, ball(.42), c, 0, .9, 0, [1.12, .78, .85]); add(b, ball(.4), mat('#ffb48a'), 0, .84, .06, [1, .66, .8]);
            for (const s of [-1, 1]) { limb(h, c, .035, [s * .14, 0, .12], [s * .16, .25, .16]); eye(h, s * .16, .31, .17, .085, c); for (let j = 0; j < 3; j++) { limb(b, c, .035, [s * .38, .72, -.05 + j * .1], [s * .6, .6, -.1 + j * .14]); limb(b, c, .028, [s * .6, .6, -.1 + j * .14], [s * .64, .3, -.1 + j * .16]); } }
            const hatG = tri(h, .1, .95); hatG.position.z = -.1; const m = smile(b, .1, '#5a1410', .96, .345);
            return f.done({ eyes, mouth: m, skins: [c], x: .4, y: .36, up: cap(.06, .27), lo: cap(.065, .25), arm: c, top: 1.92, hand: s => { const g = new T.Group(); add(g, ball(.14), c, 0, .03, 0, [.9, .75, 1.1]); for (const e of [-1, 1]) add(g, cone(.065, .24), mat('#ff6a4a', .35), e * .062, .03, .19).rotation.set(PI / 2, 0, e * .18); return g; } });
          },
          beanie() { // a young shark in a bandana
            const f = f0(1.42), c = k.own('#7f9db3', .4), w = mat('#eef4f6'), b = f.body, h = f.head, red = mat('#d92f3a'); add(b, cap(.27, .36), c, 0, .86, 0, [1.08, 1, .9]); add(b, cap(.2, .3), w, 0, .86, .095, [1.05, 1, .85]); add(b, cone(.2, .5, 4), c, 0, 1.1, -.34, [.35, 1, 1]).rotation.x = -.75; add(b, box(.62, .1, .52), mat('#3a2a22'), 0, .72, 0); add(b, box(.13, .13, .04), gold, 0, .72, .27);
            add(h, ball(.26), c, 0, .02, .06, [1, .88, 1.4]); add(h, ball(.235), w, 0, -.05, .08, [.98, .7, 1.3]); const m = k.free(h, 0, -.1, .345); add(m, box(.24, .03, .1), mat('#401822')); for (let i = 0; i < 7; i++) add(h, cone(.018, .05, 4), mat('#fff'), -.105 + i * .035, -.1, .4 - abs(i - 3) * .012).rotation.x = PI; for (const s of [-1, 1]) eye(h, s * .165, .06, .26, .048, c);
            add(h, new T.SphereGeometry(.285, 26, 14, 0, PI * 2, 0, PI * .42), red, 0, .02, .02, [1, .95, 1.26]); add(h, ball(.055), red, -.24, .1, -.18); for (const e of [0, 1]) add(h, box(.05, .2, .02), red, -.27 + e * .05, -.02, -.22).rotation.z = .25 - e * .4; add(h, tor(.04, .009), gold, .265, -.07, .05);
            return f.done({ eyes, mouth: m, skins: [c], x: .27, y: .46, up: cap(.075, .27), lo: cap(.07, .27), arm: c, hand: fin(c), top: 1.82 });
          },
          granny() { // an old turtle with glasses
            const f = f0(1.5), c = k.own('#8fbf5a', .55), b = f.body, h = f.head; add(b, ball(.42), mat('#5d6b2c'), 0, .92, -.16, [1.08, 1.1, .72]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(b, ball(.1), mat('#7f8d3c'), cos(a) * .4, .92 + sin(a) * .42, -.1, [1, 1, .5]); } add(b, ball(.34), mat('#ecd896'), 0, .88, .03, [1, 1.12, .62]); add(b, cap(.1, .16), c, 0, 1.24, .04);
            add(h, ball(.215), c, 0, 0, .06, [1, 1.02, 1.08]); for (const s of [-1, 1]) { eye(h, s * .085, .05, .225, .047, c); add(h, tor(.075, .011), gold, s * .087, .045, .285); } add(h, box(.03, .01, .01), gold, 0, .05, .288); add(h, new T.SphereGeometry(.235, 24, 12, 0, PI * 2, 0, PI * .5), mat('#c86a9a'), 0, .03, .03); add(h, tor(.232, .03), mat('#f7dce8'), 0, .03, .03).rotation.x = PI / 2; for (const s of [-1, 1]) add(b, cone(.07, .12, 4), mat('#c86a9a'), s * .07, 1.2, .2).rotation.z = s * PI / 2;
            return f.done({ eyes, mouth: smile(h, .07, '#3e5a24', -.075, .262), skins: [c], x: .3, y: .45, up: cap(.08, .27), lo: cap(.075, .27), arm: c, hand: fin(c), top: 1.86 });
          },
          beard() { // a round puffer with an eye patch
            const f = f0(1.05), c = k.own('#ffc23c', .4), h = f.head, dark = mat('#15181f'); add(h, ball(.46), c, 0, 0, 0, [1.02, 1, 1]); add(h, ball(.44), mat('#fff4d8', .5), 0, -.07, .05, [1, .86, .96]);
            for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + .5) / 70, r = Math.sqrt(1 - y * y), a = i * 2.4, v = V([cos(a) * r, y, sin(a) * r]); if (v.z > .55 && y < .65) continue; add(h, cone(.026, .1, 6), mat('#e88a2a'), v.x * .49, v.y * .48, v.z * .48).quaternion.setFromUnitVectors(V([0, 1, 0]), v); }
            eye(h, -.17, .15, .37, .1, c); add(h, ball(.1), dark, .17, .15, .385, [1, 1, .45]); limb(h, dark, .012, [.1, .22, .41], [-.2, .4, .2]); limb(h, dark, .012, [.25, .15, .38], [.46, .12, 0]); const m = k.free(h, 0, -.02, .47); add(m, ball(.075), mat('#e0604a'), 0, 0, 0, [1.2, .8, .7]); add(m, ball(.045), mat('#5a1a1a'), 0, 0, .035, [1.2, .7, .6]); add(h, cone(.14, .2, 4), mat('#ffa52a'), 0, .52, -.05, [.4, 1, 1]);
            return f.done({ eyes, mouth: m, skins: [c], x: .4, y: .36, up: cap(.05, .29), lo: cap(.05, .29), arm: mat('#ffa52a'), hand: fin(mat('#ffa52a')), top: 1.72 });
          },
          bob() { // an anglerfish with its own lamp
            const f = f0(1.36), c = k.own('#5a4a8a', .45), h = f.head; add(f.body, cap(.29, .25), c, 0, .84, 0); add(f.body, tor(.24, .035), gold, 0, 1.08, .02).rotation.x = PI / 2; add(h, ball(.33), c, 0, .04, 0, [1.05, .95, 1]); const j = k.free(h, 0, -.12, .07); add(j, ball(.31), mat('#46386e', .45), 0, 0, 0, [1.05, .55, 1.05]); add(h, ball(.29), mat('#1c1230'), 0, -.03, .09, [1, .35, 1]);
            for (let i = 0; i < 9; i++) { const a = -1 + i * .25; add(h, cone(.022, .13, 5), mat('#f6f2dc'), sin(a) * .31, -.03, cos(a) * .31 + .05); add(h, cone(.02, .1, 5), mat('#f6f2dc'), sin(a + .12) * .31, .045, cos(a + .12) * .31 + .04).rotation.x = PI; } for (const s of [-1, 1]) eye(h, s * .15, .17, .24, .075, c);
            add(h, new T.TubeGeometry(new T.CatmullRomCurve3([[0, .34, 0], [0, .56, -.03], [0, .66, .2], [0, .5, .44]].map(V)), 20, .02, 7), c); add(h, ball(.07), k.glow('#c8ff7a', 1.7), 0, .45, .46).castShadow = false; add(h, cone(.16, .36, 4), mat('#7a62b8'), 0, .18, -.33, [.3, 1, 1]).rotation.x = -1;
            return f.done({ eyes, skins: [c], x: .28, y: .43, up: cap(.075, .27), lo: cap(.068, .27), arm: c, hand: fin(c), top: 2.05 });
          },
          curls() { // a singing seahorse
            const f = f0(1.44), c = k.own('#ff7fae', .45), l = mat('#ffd9a8'), b = f.body, h = f.head; add(b, cap(.21, .42), c, 0, .82, -.02, [1.05, 1, .95]); for (let i = 0; i < 6; i++) add(b, tor(.19 - abs(i - 2) * .012, .028), l, 0, .62 + i * .085, .03, [1, 1, 1]).rotation.x = PI / 2; add(b, cap(.09, .14), c, 0, 1.23, -.03);
            add(h, ball(.19), c, 0, .03, 0, [.95, 1.05, 1.05]); add(h, cyl(.045, .075, .22, 16), c, 0, -.045, .25).rotation.x = PI / 2 + .1; add(h, tor(.043, .016), l, 0, -.055, .36); for (let i = 0; i < 6; i++) add(h, cone(.05, .17, 6), mat('#ffc23c'), 0, .23 - max(0, i - 2) * .07, .1 - i * .075, [.6, 1, 1]).rotation.x = -.1 - i * .42; for (const s of [-1, 1]) { eye(h, s * .12, .07, .125, .062, c); add(h, cone(.08, .2, 4), l, s * .2, .02, -.06, [.35, 1, 1]).rotation.z = -s * 1.1; add(h, ball(.026), mat('#fff'), s * .185, -.08, .02); }
            for (let i = 0; i < 11; i++) { const a = -1.3 + i * .26; add(b, ball(.024), mat('#fff', .2), sin(a) * .13, 1.17 - cos(a) * .03, cos(a) * .13 + .01); }
            return f.done({ eyes, skins: [c], x: .22, y: .48, up: cap(.055, .29), lo: cap(.05, .29), arm: c, hand: fin(l), top: 1.9 });
          },
          boss() { // a swordfish in uniform
            const f = f0(1.42), c = k.own('#4a6fa8', .35), w = mat('#e8f0f4'), navy = mat('#1a2a5a'), b = f.body, h = f.head; add(b, cap(.27, .36), navy, 0, .86, 0, [1.08, 1, .9]); add(b, cap(.14, .3), w, 0, .88, .13, [1, 1, .85]); for (const s of [-1, 1]) { add(b, ball(.1), gold, s * .27, 1.1, 0, [1.1, .4, 1]); for (let j = 0; j < 5; j++) add(b, cyl(.012, .012, .08, 6), gold, s * (.32 + (j % 2) * .02), 1.05, -.07 + j * .035); for (let j = 0; j < 3; j++) add(b, ball(.02), gold, s * .11, .98 - j * .09, .235); } add(b, cyl(.045, .045, .015, 10), gold, -.16, .98, .21).rotation.x = PI / 2;
            add(h, ball(.24), c, 0, 0, .02, [.92, 1, 1.15]); add(h, ball(.2), w, 0, -.07, .06, [.9, .75, 1.1]); add(h, cone(.05, .62, 10), c, 0, -.01, .55, [1, 1, .6]).rotation.x = PI / 2; add(h, cone(.13, .3, 4), c, 0, .12, -.27, [.3, 1, 1]).rotation.x = -1.1; for (const s of [-1, 1]) eye(h, s * .17, .06, .17, .055, c);
            add(h, new T.SphereGeometry(.3, 26, 12, 0, PI * 2, 0, PI * .5), navy, 0, .13, -.01, [1.35, .75, .5]); add(h, tor(.3, .018, PI), gold, 0, .14, .12, [1.33, .72, 1]); add(h, cyl(.06, .06, .02, 12), gold, 0, .23, .145).rotation.x = PI / 2;
            return f.done({ eyes, mouth: smile(h, .05, '#23365a', -.15, .25), skins: [c], x: .27, y: .46, up: cap(.078, .27), lo: cap(.07, .27), arm: navy, hand: fin(c), top: 1.95 });
          },
          dealer() { // an octopus deals, naturally
            const f = f0(1.36), c = k.own('#ff8a5a', .35), l = mat('#ffd3b8'), b = f.body, h = f.head; add(h, ball(.31), c, 0, .06, -.04, [1, 1.12, 1]); add(b, ball(.25), c, 0, .92, 0);
            for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, q = i >> 1; add(b, new T.TubeGeometry(new T.CatmullRomCurve3([[s * .15, .85, .05], [s * (.36 + q * .08), .7, .1 - q * .12], [s * (.42 + q * .08), .4, .1 - q * .16], [s * (.32 + q * .14), .08, .2 - q * .22], [s * (.5 + q * .1), .05, .3 - q * .24]].map(V)), 20, .05, 9), c); }
            for (const s of [-1, 1]) { eye(h, s * .12, 0, .24, .075, c); add(b, cone(.05, .1, 4), mat('#0a2a38'), s * .055, 1.09, .24).rotation.z = s * PI / 2; } add(h, tor(.305, .02), mat('#0a2a38'), 0, .15, -.035).rotation.x = PI / 2 - .08; add(h, cyl(.24, .24, .016, 26), mat('#2f9b62', .3), 0, .15, .16).rotation.x = .2;
            return f.done({ eyes, mouth: smile(h, .05, '#7a2a1a', -.14, .245), skins: [c], x: .2, y: .42, up: cap(.058, .29), lo: cap(.05, .29), arm: c, hand: () => add(new T.Group(), ball(.06), l, 0, 0, 0, [1, .6, 1.2]), top: 1.9 });
          },
          player() { // you are the diver
            const f = f0(1.42), suit = mat('#d8b06a', .9), br = mat('#d98a2e', .28, .75), sk = k.own('#d9a27c'), b = f.body, h = f.head; add(b, cap(.28, .32), suit, 0, .85, 0, [1.08, 1, .88]); add(b, ball(.3), br, 0, 1.13, 0, [1.05, .42, .95]); add(h, ball(.285), br); add(b, tor(.22, .03), br, 0, 1.24, 0).rotation.x = PI / 2;
            for (const a of [PI / 2, -PI / 2, 0]) { add(h, tor(.12, .025), br, sin(a) * .265, .02, cos(a) * .265).rotation.y = a; add(h, ball(.115), mat('#0e3a4a', .08, .2), sin(a) * .225, .02, cos(a) * .225); } add(h, cyl(.05, .06, .1, 14), br, 0, 0, -.3).rotation.x = PI / 2;
            add(b, new T.TubeGeometry(new T.CatmullRomCurve3([[.13, 1.1, -.38], [.24, 1.05, -.7], [.34, .3, -.85], [.8, .05, -1.3], [2.2, .05, -1.9]].map(V)), 30, .032, 8), mat('#d92f3a')); for (const s of [-1, 1]) { add(b, cyl(.105, .105, .42, 18), mat('#e8a13c', .3, .6), s * .12, .9, -.29); add(b, ball(.105), mat('#e8a13c', .3, .6), s * .12, 1.11, -.29); }
            return f.done({ eyes, skins: [sk], x: .29, y: .48, up: cap(.09, .26), lo: cap(.08, .26), arm: suit, hand: () => add(new T.Group(), ball(.08), mat('#8a3a22'), 0, 0, 0, [1, .75, 1.15]), top: 1.86 });
          },
        })[who.style]();
      },
    },

    // ==================================================================== Japanese woodblock print
    print: {
      name: 'Japanese woodblock print', note: 'Ink lines and a great wave', bg: '#efe2c4', flat: true, toon: true, post: 'print',
      ui: { ground: '#17233c', panel: '#1f3052', line: '#4a6592', cream: '#f7edd3', ink: '#1d2a44', brass: '#f0b04a', teal: '#a9cfb0', dealer: '#b0382a', gone: '#cdbf9f', did: '#9a3020' },
      card: { bg: '#fbf3df', edge: '#1d2a44', ink: ['#1d2a44', '#c8402c'], back: ['#24508a', '#f3e8cc'] },
      chips: [['#d8a13a', '#1d2a44'], ['#7a3a5a', '#fbf3df'], ['#1d2a44', '#fbf3df'], ['#fbf3df', '#24508a'], ['#c8402c', '#fbf3df'], ['#24508a', '#fbf3df']], deck: '#fbf3df',
      room(k) {
        const { add, box, cyl, limb, mat, home, R, pick } = k, INK = '#1d2a44', RED = '#c8402c', BL = '#24508a';
        const view = k.paint(3072, 1380, (g, W, H) => {
          const G = g.createLinearGradient(0, 0, 0, H);[[0, '#2c5a8c'], [.12, '#7fa6b8'], [.32, '#ecdcb8'], [.52, '#f0b98a'], [.62, '#f3dcb8']].forEach(([a, c]) => G.addColorStop(a, c)); g.fillStyle = G; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK;
          g.fillStyle = RED; g.beginPath(); g.arc(2050, 480, 115, 0, 7); g.fill();
          g.fillStyle = '#4a6f96'; g.lineWidth = 6; g.beginPath(); g.moveTo(1010, 900); g.quadraticCurveTo(1370, 700, 1500, 440); g.quadraticCurveTo(1540, 420, 1590, 442); g.quadraticCurveTo(1730, 700, 2110, 900); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#fbf3df'; g.beginPath(); g.moveTo(1500, 440); g.quadraticCurveTo(1540, 420, 1590, 442); g.quadraticCurveTo(1635, 550, 1695, 636);[[1660, 600], [1640, 670], [1600, 595], [1565, 700], [1530, 600], [1490, 680], [1465, 605], [1398, 648]].forEach(q => g.lineTo(...q)); g.quadraticCurveTo(1470, 530, 1500, 440); g.fill(); g.stroke();
          g.fillStyle = '#f3e8cc'; for (const [x, y, w] of [[300, 330, 520], [640, 390, 430], [2350, 560, 560], [2600, 300, 420], [1750, 780, 480], [880, 770, 380]]) { g.beginPath(); g.roundRect(x, y, w, 38, 19); g.roundRect(x + 90, y + 34, w * .7, 34, 17); g.fill(); }
          const sea = (y, c, a, q) => { const f = x => y + sin(x * .006 + q) * a + sin(x * .017 + q * 2) * a * .35; g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); g.lineWidth = 5; g.stroke(); for (let j = 1; j < 5; j++) { g.strokeStyle = 'rgba(243,232,204,.75)'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= W; x += 12) (x / 12 + j * 13) % 60 < 42 ? g.lineTo(x, f(x) + j * 24) : g.moveTo(x, f(x) + j * 24); g.stroke(); g.strokeStyle = INK; } };
          const wave = (ox, oy, s, f) => {
            g.save(); g.translate(ox, oy); g.scale(s * f, s); g.fillStyle = BL; g.beginPath(); g.moveTo(-700, 520); g.bezierCurveTo(-560, 60, -330, -330, 60, -400); g.bezierCurveTo(330, -440, 540, -290, 560, -70); g.bezierCurveTo(470, -190, 300, -210, 200, -120); g.bezierCurveTo(60, 10, 150, 330, 560, 520); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke();
            g.strokeStyle = '#8fb9cc'; g.lineWidth = 20; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-560 + i * 78, 520); g.bezierCurveTo(-420 + i * 66, 120 + i * 18, -250 + i * 62, -190 + i * 34, 90 + i * 24, -300 + i * 38); g.stroke(); } g.strokeStyle = INK; g.fillStyle = '#fbf3df'; g.lineWidth = 6;
            const b = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d, pts = Array.from({ length: 23 }, (_, i) => [b(i / 22, -60, 220, 540, 560), b(i / 22, -385, -460, -300, -60)]), dot = (x, y, r, l) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (l) g.stroke(); };
            pts.forEach(([x, y], i) => dot(x, y, 26 + (i % 3) * 9 + i * .7, 1)); pts.forEach(([x, y], i) => dot(x - 6, y + 10, 22 + (i % 3) * 8 + i * .6)); for (let i = 0; i < 13; i++) { const t = i / 12, x = 250 + t * 310, y = -150 - sin(t * 3) * 70 + t * 100; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x + 4, y + 30, x - 4, y + 70 + (i % 3) * 20); g.quadraticCurveTo(x + 30, y + 40, x + 24, y); g.fill(); g.stroke(); } g.lineWidth = 4; for (let i = 0; i < 34; i++) dot(420 + R(0, 330), -330 + R(0, 430), R(5, 14), 1); g.restore();
          };
          sea(880, '#8fb4bc', 16, 0); sea(960, '#4f86a4', 26, 1.4); wave(640, 900, 1.05, 1); sea(1130, BL, 30, 3); wave(2700, 1120, .62, -1); sea(1230, '#1d3f70', 26, 5);
        });
        view.wrapS = T.MirroredRepeatWrapping; view.repeat.x = -2; view.offset.x = 1.5; const pano = add(home, new T.CylinderGeometry(9, 9, 12.7, 72, 1, true), new T.MeshBasicMaterial({ map: view, side: T.BackSide }), 0, 2.35, 0); pano.castShadow = pano.receiveShadow = false; pano.layers.set(1);
        // open pavilion on the water: tatami, rails, lanterns, a cherry branch
        add(home, box(12.6, .3, 10.2), mat('#d9c688'), 0, -.15, .9); const G = mat('#3c5a4a'); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) add(home, box(2.4, .02, .07), G, -5 + i * 2.5 + (j % 2) * .1, .005, -3.4 + j * 2.1); for (let i = 0; i < 5; i++) add(home, box(.07, .02, 2.1), G, -5 + i * 2.5, .006, -.25);
        const red = mat(RED), ink = mat(INK); for (const y of [.52, .95]) { add(home, box(12.4, .1, .12), red, 0, y, -4.1); for (const x of [-6.2, 6.2]) add(home, box(.12, .1, 10), red, x, y, .9); } for (let i = 0; i < 9; i++) add(home, box(.11, .95, .11), red, -6.2 + i * 1.55, .47, -4.1); for (const x of [-6.2, 6.2]) for (let i = 1; i < 7; i++) add(home, box(.11, .95, .11), red, x, .47, -4.1 + i * 1.65);
        const roof = k.free(home, 0, 0, 0); for (const x of [-4.9, 4.9]) { add(roof, cyl(.17, .17, 5, 18), red, x, 2.5, -4.1); add(roof, cyl(.22, .24, .3, 18), ink, x, .15, -4.1); } add(roof, box(12.6, .28, .3), red, 0, 4.85, -4.1); add(roof, box(12.6, .16, .42), ink, 0, 5.07, -4.1);
        for (const x of [-3.5, 3.5]) { add(roof, cyl(.012, .012, .7, 6), ink, x, 4.4, -3.9); for (let i = 0; i < 7; i++) { const a = (i - 3) / 3.6, r = .3 * Math.sqrt(1 - a * a * .7); add(roof, cyl(r, r, .1, 24), mat(i === 3 ? RED : '#f7e3b0'), x, 3.75 + (i - 3) * .105, -3.9); } for (const y of [-.4, .4]) add(roof, cyl(.15, .15, .07, 20), ink, x, 3.75 + y, -3.9); }
        const J = [[6.2, 4.3, -3.4], [4.7, 3.9, -3.4], [3.6, 4.05, -3.4], [2.5, 3.6, -3.4]], tw = [[4.7, 3.9, 4.1, 3.2], [3.6, 4.05, 3, 4.5], [4, 4, 3.4, 3.4]], bark = mat('#4a3428'); for (let i = 0; i < 3; i++) limb(roof, bark, .09 - i * .022, J[i], J[i + 1]); for (const [x, y, u, v] of tw) limb(roof, bark, .035, [x, y, -3.4], [u, v, -3.4]);
        const petal = new T.CircleGeometry(.055, 10); for (let i = 0; i < 44; i++) { const t = R(), q = pick([[4.7, 3.9, 2.5, 3.6], ...tw]), x = q[0] + (q[2] - q[0]) * t + R(-.14, .14), y = q[1] + (q[3] - q[1]) * t + R(-.12, .12); for (let j = 0; j < 5; j++) { const a = j * 1.257 + i; add(roof, petal, mat(i % 3 ? '#f2b8b4' : '#fbe3dc', 1, 0), x + cos(a) * .055, y + sin(a) * .055, -3.24 + i * .002).castShadow = false; } } k.bake(roof);
        const N = 40, fall = new T.InstancedMesh(petal, mat('#f2b8b4', 1, 0, { side: T.DoubleSide }), N), at = Array.from({ length: N }, () => [R(-5, 5), R(0, 4.5), R(-3.6, 4), R(0, 6), R(.2, .4)]), O = new T.Object3D(); fall.userData.free = true; fall.frustumCulled = false; home.add(fall);
        table(k, { rim: '#2a2230', inlay: '#c8a040', cloth: '#5f8f74', line: '#f3e8cc' }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; limb(home, mat('#2a2230'), .09, [cos(a) * 1.8, .68, sin(a) * 1.05], [cos(a) * 2, .05, sin(a) * 1.2]); }
        k.amb('#fff', 1.75); k.dir('#fff6e4', 1.9, -3.5, 6.5, 5, true);
        let n = 0; const tick = (d, cam) => { n += d; roof.visible = cam.position.z > -3.3; at.forEach((q, i) => { q[1] -= d * q[4]; q[3] += d * 1.6; if (q[1] < .03) q[1] = 4.5; O.position.set(q[0] + sin(q[3]) * .25, q[1], q[2]); O.rotation.set(q[3], q[3] * .6, 0); O.scale.set(1, .7, 1); O.updateMatrix(); fall.setMatrixAt(i, O.matrix); }); fall.instanceMatrix.needsUpdate = true; }; tick(.01, { position: { z: 5 } }); return { tick };
      },
      person(k, who) {
        const { add, ball, box, cyl, cap, mat, limb, tor } = k, INK = '#1d2a44', RED = '#c8402c', BL = '#24508a', CR = '#f3e8cc', DK = '#1c2030', cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n);
        const P = q => doll(k, { sleeve: cyl(.145, .085, .32, 16), hair: INK, lip: '#7a2b2b', ...q, x(b, h, sk) { // a kimono: skirt, sash, crossed collar and dots
          add(b, box(.8, .1, .7), mat(q.mat || RED), 0, .38, 0); add(b, box(.7, .34, .6), mat(q.mat || RED), 0, .17, 0); add(b, cyl(.28, .44, .42, 26), mat(q.coat), 0, .62, .02, [1, 1, .9]); add(b, cyl(.272, .285, .17, 26), mat(q.sash), 0, .8, 0, [1.02, 1, .86]);
          for (const s of [-1, 1]) add(b, box(.07, .4, .03), mat(q.trim || CR), s * .075, 1.06, .205).rotation.set(-.12, s * .2, s * .36); for (let j = 0; j < 8; j++) add(b, ball(.045), mat(q.dot || CR), sin(j * 2.4) * .33, .55 + (j % 4) * .05, cos(j * 2.4) * .31); q.y?.(b, h, sk);
        } });
        return ({
          player: () => P({ skin: '#d9a878', coat: BL, sash: CR, dot: '#8fb9cc', top: 1.9, y: (b, h) => { for (let i = 0; i < 6; i++) add(h, cyl(.02 + i * .078, .1 + i * .078, .055, 32), mat(i % 2 ? '#dcbc74' : '#e8cc88'), 0, .335 - i * .05, 0); add(b, box(.34, .3, .1), mat(CR), 0, .86, -.29); add(b, box(.14, .38, .12), mat(RED), 0, .86, -.3); } }),
          cowboy: () => P({ skin: '#e8c49a', coat: '#3a4a6a', sash: RED, trim: '#d8a13a', mad: .35, dot: '#d8a13a', top: 1.88, y: (b, h) => { const g = mat('#d8a13a'); add(h, ball(.232), mat(DK), 0, .045, -.045, [1, .98, 1]); add(h, cone(.38, .2, 30), mat('#7a2a22'), 0, .24, 0); add(h, cyl(.385, .385, .02, 30), g, 0, .14, 0); add(h, cyl(.05, .05, .03, 16), g, 0, .22, .17).rotation.x = 1.1; add(h, ball(.05), mat(DK), 0, -.21, .17, [.8, 1, .7]); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) add(b, box(.27 - j * .02, .1, .3), mat(j % 2 ? '#d8a13a' : RED), s * (.34 + j * .045), 1.1 - j * .085, 0).rotation.z = -s * (.4 + j * .12); limb(b, mat(DK), .024, [-.4, .72, -.1], [-.62, 1.15, -.42]); } }),
          curls: () => P({ skin: '#fbf0e0', coat: '#a83a5a', sash: '#d8a13a', dot: '#f2b8b4', mad: -.1, nomouth: true, top: 1.95, y: (b, h) => { const c = mat(DK); add(h, ball(.24), c, 0, .07, -.06, [1.05, 1, 1]); add(h, ball(.14), c, 0, .32, -.06, [1.25, .8, 1]); for (const s of [-1, 1]) { add(h, ball(.12), c, s * .21, .08, -.04, [.8, 1.15, 1]); limb(h, mat('#d8a13a'), .013, [s * .05, .3, 0], [s * .36, .42, .03]); add(h, ball(.032), mat(RED), s * .37, .425, .03); } for (let j = 0; j < 5; j++) add(h, ball(.036), mat('#f2b8b4'), .17 + cos(j * 1.257) * .045, .23 + sin(j * 1.257) * .045, .13); add(h, ball(.032), mat(RED), 0, -.11, .205, [1.1, .7, .5]); } }),
          beanie: () => P({ skin: RED, coat: '#33465a', sash: CR, hair: '#fbf3df', nonose: true, nomouth: true, mad: .45, dot: '#8fb9cc', y: (b, h, sk) => { limb(h, sk, .04, [0, -.02, .2], [0, .03, .5]); const w = mat('#fbf3df'); for (const s of [-1, 1]) { for (let j = 0; j < 5; j++) add(b, box(.13, .62 - j * .07, .03), mat(j % 2 ? DK : '#3a4a6a'), s * (.36 + j * .12), 1.2 - j * .02, -.26).rotation.z = -s * (.25 + j * .2); for (let j = 0; j < 4; j++) add(h, ball(.075), w, s * (.21 - j * .02), .12 - j * .1, -.02); limb(h, w, .028, [0, -.09, .21], [s * .12, -.14, .17]); } add(h, cyl(.085, .085, .12, 6), mat(DK), 0, .25, .09); add(h, cone(.09, .26), w, 0, -.29, .13).rotation.x = PI + .1; } }),
          bob: () => P({ skin: '#fbf3df', coat: '#d8a13a', sash: BL, trim: RED, noeye: true, nonose: true, nomouth: true, dot: RED, top: 1.92, y: (b, h, w) => { const r = mat(RED); add(h, cone(.125, .3, 18), w, 0, -.045, .27).rotation.x = PI / 2; add(h, ball(.032), mat(DK), 0, -.045, .425); for (const s of [-1, 1]) { add(h, cone(.09, .3, 12), w, s * .135, .28, -.02, [1, 1, .55]).rotation.z = -s * .18; add(h, cone(.052, .2, 12), r, s * .135, .265, .025, [1, 1, .4]).rotation.z = -s * .18; limb(h, mat(DK), .014, [s * .055, .03, .21], [s * .14, .075, .175]); limb(h, r, .013, [s * .06, 0, .218], [s * .15, .035, .18]); for (let j = 0; j < 2; j++) limb(h, r, .009, [s * .1, -.06 - j * .04, .23], [s * .2, -.05 - j * .06, .15]); } add(h, ball(.03), r, 0, .13, .2, [.7, 1.5, .5]); for (let j = 0; j < 3; j++) { add(b, new T.TubeGeometry(new T.CatmullRomCurve3([[0, .5, -.25], [(j - 1) * .3, .6, -.55], [(j - 1) * .55, 1.05, -.6], [(j - 1) * .6, 1.35, -.45]].map(V)), 18, .085, 9), w); add(b, ball(.1), r, (j - 1) * .6, 1.36, -.45, [.9, 1.3, .9]); } } }),
          beard: () => P({ skin: '#7fa85a', coat: '#4a7a86', sash: '#a83a5a', nonose: true, nomouth: true, dot: CR, mad: -.2, y: (b, h) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; add(h, cone(.055, .17, 6), mat(DK), cos(a) * .19, .14, sin(a) * .19).rotation.set(sin(a) * -2.4, 0, cos(a) * 2.4); } add(h, cyl(.15, .12, .05, 22), mat(CR), 0, .225, 0); add(h, cyl(.125, .125, .012, 22), mat('#8fb9cc'), 0, .252, 0); add(h, cone(.1, .19), mat('#d8a13a'), 0, -.07, .27, [1.15, 1, .6]).rotation.x = PI / 2; add(b, ball(.36), mat('#5a5a34'), 0, .92, -.2, [.95, 1.1, .6]); for (const [x, y] of [[0, .95], [-.17, 1.12], [.17, 1.12], [-.17, .78], [.17, .78]]) add(b, cyl(.09, .09, .03, 6), mat('#8a8a4a'), x, y, -.4).rotation.x = PI / 2; } }),
          granny: () => P({ skin: '#f0d0ac', coat: '#6d5a8a', sash: '#c8a040', hair: '#d8d4cc', dot: '#e8dff0', mad: -.15, y: (b, h) => { const c = mat('#e6e2d8'); add(h, ball(.238), c, 0, .06, -.055, [1.03, 1, 1]); add(h, ball(.12), c, 0, .28, -.08); limb(h, mat(RED), .013, [-.2, .3, -.08], [.2, .3, -.08]); for (const s of [-1, 1]) add(h, tor(.06, .01), mat(DK), s * .085, .03, .235); add(h, box(.05, .012, .012), mat(DK), 0, .035, .24); } }),
          boss: () => P({ skin: '#e8c49a', coat: '#2a2230', sash: '#d8a13a', trim: RED, mad: .5, dot: '#d8a13a', nomouth: true, top: 2.12, y: (b, h) => { // the Shogun: horned helmet, iron mask, lacquered plates
            const g = mat('#d8a13a'), r = mat(RED), d = mat(DK); add(h, ball(.25), d, 0, .07, -.02, [1, .95, 1.02]); add(h, cyl(.27, .37, .1, 24), r, 0, .03, -.05); add(h, cyl(.37, .385, .025, 24), g, 0, -.03, -.05); add(h, cyl(.17, .17, .02, 20), d, 0, .13, .16).rotation.x = .25; for (const s of [-1, 1]) add(h, new T.TubeGeometry(new T.CatmullRomCurve3([[s * .04, .2, .2], [s * .2, .32, .22], [s * .3, .52, .16], [s * .27, .66, .1]].map(V)), 14, .024, 7), g); add(h, ball(.055), g, 0, .21, .21, [1, 1, .4]);
            add(h, ball(.15), r, 0, -.12, .1, [1.05, .75, .95]); add(h, box(.12, .02, .02), d, 0, -.11, .243); for (const s of [-1, 1]) { limb(h, mat('#fbf3df'), .02, [s * .02, -.07, .245], [s * .13, -.1, .2]); for (let j = 0; j < 4; j++) add(b, box(.3 - j * .01, .085, .34), mat(j % 2 ? '#d8a13a' : RED), s * (.36 + j * .04), 1.12 - j * .08, 0).rotation.z = -s * (.35 + j * .1); } for (let j = 0; j < 3; j++) add(b, box(.34, .07, .05), mat(j % 2 ? '#d8a13a' : RED), 0, 1.04 - j * .08, .24); } }),
          dealer: () => P({ skin: '#fbf3df', coat: '#fbf3df', sash: RED, trim: RED, hair: DK, dot: '#e8a13c', nonose: true, mad: -.1, top: 1.85, y: (b, h, w) => { // the lucky cat
            for (const s of [-1, 1]) { add(h, cone(.1, .17, 10), w, s * .14, .23, 0, [1, 1, .6]).rotation.z = -s * .25; add(h, cone(.06, .11, 10), mat(RED), s * .14, .225, .035, [1, 1, .5]).rotation.z = -s * .25; for (let j = 0; j < 3; j++) limb(h, mat(DK), .006, [s * .11, -.05 - j * .03, .19], [s * .27, -.03 - j * .05, .13]); } add(h, ball(.1), mat('#e8a13c'), -.13, .15, .08, [1, .7, .8]); add(h, ball(.024), mat(RED), 0, -.05, .232); add(b, tor(.15, .03), mat(RED), 0, 1.19, .02).rotation.x = PI / 2; add(b, ball(.06), mat('#d8a13a'), 0, 1.12, .2); add(b, cyl(.1, .1, .02, 6), mat('#d8a13a'), 0, .92, .24).rotation.x = PI / 2;
          } }),
        })[who.style]();
      },
    },
  };
  window.Looks = { LOOKS, PIXEL };
})();

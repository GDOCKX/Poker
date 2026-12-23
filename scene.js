// The room, the table, the players, cards and chips. Knows nothing about poker rules. Other art styles come from looks.js.
(function () {
  const T = THREE, { PI, sin, cos, max, min, abs } = Math;
  const V = (x, y, z) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOP = .8, A = 2.46, B = 1.5; // table height and half-axes
  // The table outline: a casino oval with long, nearly straight sides (a superellipse). bulge(t) is its reach at angle t.
  const SQ = 2.8, bulge = t => (abs(cos(t)) ** SQ + abs(sin(t)) ** SQ) ** (-1 / SQ);
  const oval = (geo, flat) => { // bend a round geometry of radius ~1 to that outline
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = flat ? p.getY(i) : p.getZ(i), k = bulge(Math.atan2(y, x)); p.setX(i, x * k); flat ? p.setY(i, y * k) : p.setZ(i, y * k);
      if (flat) uv.setXY(i, .5 + x * k / 2, .5 + y * k / 2);
    }
    geo.computeVertexNormals(); return geo;
  };

  function make(canvas, style = 'classic') {
    const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
    const scene = new T.Scene(); scene.background = new T.Color('#2a1219');
    const cam = new T.PerspectiveCamera(42, 1, .1, 60);

    const mat = (color, rough = .8, metal = 0, more) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more });
    let home = new T.Group(); scene.add(home); // everything that belongs to the current art style
    const UP = V(0, 1, 0), mesh = (geo, m, x = 0, y = 0, z = 0, par = home, shadow = true) => {
      const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; par.add(o); return o;
    };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, s = 24) => new T.CylinderGeometry(a, b, h, s), ball = (r, s = 24) => new T.SphereGeometry(r, s, Math.ceil(s * .7));
    const paint = (w, h, fn) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
    };

    // ---------- Building tools for the other styles ----------
    const wood = mat('#6b3a24', .55), darkWood = mat('#43221a', .5), brass = mat('#d9a441', .3, .85);
    const ell = (k, y) => new T.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => { const t = i / 48 * PI, b = bulge(t) * k; return V(A * b * cos(t), y, B * b * sin(t)); }), true);
    let look = Looks.LOOKS.classic, seed = 7, mats = new Map();
    const R = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
    const once = (key, fn) => { if (!mats.has(key)) mats.set(key, fn()); return mats.get(key); };
    const steps = new T.DataTexture(new Uint8Array([165, 165, 255, 255]), 4, 1, T.RedFormat); steps.needsUpdate = true; // two flat tones for prints
    const styled = (color, rough = .7, metal = 0, more) => look.toon ? new T.MeshToonMaterial({ color, gradientMap: steps, ...more }) : mat(color, rough, metal, more);
    const few = (r, lo, hi, k = 120) => max(lo, min(hi, Math.round(r * k)));
    const kit = {
      A, B, TOP, bulge, oval, paint, box, cyl, R, pick: a => a[R(0, a.length) | 0], get home() { return home; },
      ball: (r, n = few(r, 8, 30)) => new T.SphereGeometry(r, n, max(6, n * .7 | 0)), cap: (r, l) => new T.CapsuleGeometry(r, l, 5, few(r, 8, 20, 130)),
      tor: (r, t, a = PI * 2) => new T.TorusGeometry(r, t, 8, few(r, 14, 40), a), lathe: (p, n = 32) => new T.LatheGeometry(p.map(a => new T.Vector2(...a)), n), ring: (q, y, r) => new T.TubeGeometry(ell(q, y), 160, r, 10, true),
      mat: (c, rough, metal, more) => more ? styled(c, rough, metal, more) : once(`${c},${rough},${metal}`, () => styled(c, rough, metal)),
      own: (c, rough) => styled(c, rough), // a colour that can blush
      glow: (c, q = 1, vertexColors = false) => once(`glow${c},${q},${vertexColors}`, () => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(q), vertexColors })),
      add: (par, geo, m, x, y, z, s) => { const o = mesh(geo, m, x, y, z, par); if (s) o.scale.set(...s); return o; },
      free: (par, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); g.userData.free = true; par.add(g); return g; }, // stays movable when the rest is baked
      limb: (par, m, r, a, b) => { const p = V(...a), q = V(...b), o = mesh(kit.cap(r, max(.01, p.distanceTo(q) - r)), m, 0, 0, 0, par); o.position.lerpVectors(p, q, .5); o.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); return o; },
      sun: (a, b, i) => home.add(new T.HemisphereLight(a, b, i)), amb: (c, i) => home.add(new T.AmbientLight(c, i)), pt: (c, i, x, y, z, d) => { const l = new T.PointLight(c, i, d, 1.8); l.position.set(x, y, z); home.add(l); return l; },
      spot: (c, i, x, y, z, a = .9, pen = .6) => { const l = new T.SpotLight(c, i, 30, a, pen, 1.6); l.position.set(x, y, z); l.target.position.set(0, .6, 0); shade(l, 4); home.add(l, l.target); return l; },
      dir: (c, i, x, y, z, cast) => { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); if (cast) { shade(l, 3); Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5 }); } home.add(l); return l; },
      bake, blocks, frame,
    };
    function shade(l, radius) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0005; l.shadow.normalBias = .02; l.shadow.radius = radius; }
    function bake(g) { // join everything that shares a material, so detailed models stay quick to draw
      g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), sets = new Map(), m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = V(0, 0, 0);
      const walk = o => { for (const c of o.children) { if (c.userData.free) continue; if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.layers.mask === 1) { const key = c.material.uuid + c.castShadow; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(c); } walk(c); } }; walk(g);
      for (const list of sets.values()) {
        const pos = [], nor = [], uv = [], idx = [], { material, castShadow } = list[0];
        for (const o of list) {
          const { position: p, normal: n, uv: u } = o.geometry.attributes, ix = o.geometry.index, base = pos.length / 3; m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4);
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
          for (let i = 0, c = ix ? ix.count : p.count; i < c; i++) idx.push(base + (ix ? ix.getX(i) : i));
        }
        for (const o of list) o.parent.remove(o);
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); if (material.map) geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); mesh(geo, material, 0, 0, 0, g, castShadow);
      }
      return g;
    }
    function blocks(size, o = {}) { // cubes on a grid; faces between two cubes are left out
      const cells = new Map(), hsl = {}, col = new T.Color(), SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      return {
        put: (x, y, z, c) => cells.set(`${x},${y},${z}`, [x, y, z, c]), get size() { return cells.size; },
        mesh() {
          const pos = [], nor = [], rgb = [], idx = [], j = o.jitter ?? .025;
          for (const [x, y, z, c] of cells.values()) {
            col.set(c).getHSL(hsl); col.setHSL(hsl.h, hsl.s, min(1, max(0, hsl.l + R(-j, j))));
            for (const [a, b, d] of SIDES) {
              if (cells.has(`${x + a},${y + b},${z + d}`)) continue;
              if (o.inward && a * (o.inward.x - x * size) + b * (o.inward.y - y * size) + d * (o.inward.z - z * size) <= 0) continue; // never seen from inside the room
              const n = pos.length / 3, u = a ? [0, 1, 0] : [1, 0, 0], w = [b * u[2] - d * u[1], d * u[0] - a * u[2], a * u[1] - b * u[0]];
              for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push((x + (a + u[0] * p + w[0] * q) / 2) * size, (y + (b + u[1] * p + w[1] * q) / 2) * size, (z + (d + u[2] * p + w[2] * q) / 2) * size); nor.push(a, b, d); rgb.push(col.r, col.g, col.b); }
              idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
            }
          }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3)); g.setIndex(idx);
          const m = new T.Mesh(g, o.mat || once('blocks', () => styled('#fff', .95, 0, { vertexColors: true }))); m.castShadow = !o.mat; m.receiveShadow = true; m.userData.free = true; return m;
        },
      };
    }
    function frame(headY) { // an empty figure: body is measured from the floor, head turns around its own middle
      const root = new T.Group(), up = new T.Group(), body = new T.Group(), head = new T.Group(); up.userData.free = true; up.position.y = .55; body.position.y = -.55; head.position.y = headY - .55; root.add(up); up.add(body, head); scene.add(root);
      return { root, body, head, done(o) {
        bake(root); bake(body); bake(head);
        const arms = [-1, 1].map(s => { const rest = V(s * .2, .33, .54), hand = o.hand(s); up.add(hand); bake(hand); return { s, sh: V(s * o.x, o.y, 0), up: mesh(o.up, o.arm, 0, 0, 0, up), lo: mesh(o.lo, o.arm, 0, 0, 0, up), hand, rest, at: rest.clone(), to: rest.clone() }; });
        return rig({ root, up, head, arms, eyes: o.eyes || [], brows: o.brows || [], mouth: o.mouth, skins: o.skins, top: o.top });
      } };
    }

    // ---------- The back room ----------
    function backRoom() {
      // ---------- Light ----------
      home.add(new T.HemisphereLight('#ffd9c0', '#4a1f28', 1.05));
      const lamp = new T.SpotLight('#ffe2b8', 46, 14, 1.02, .55, 1.7);
      lamp.position.set(0, 4.3, .2); lamp.target.position.set(0, .6, 0); lamp.castShadow = true;
      lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .02; lamp.shadow.radius = 5;
      home.add(lamp, lamp.target);
      const front = new T.DirectionalLight('#ffd6bd', .9); front.position.set(2, 4, 6); home.add(front);
      for (const x of [-4.4, 4.4]) { const l = new T.PointLight('#ff9a5c', 14, 8, 1.8); l.position.set(x, 2.5, -3.9); home.add(l); }

      // ---------- Room ----------
      
      const floorTex = paint(512, 512, (g, w) => {
        for (let i = 0; i < 8; i++) { g.fillStyle = ['#5c3322', '#67392a', '#542d1f', '#613626'][i * 3 % 4]; g.fillRect(i * 64, 0, 64, w); g.fillStyle = '#2f1711'; g.fillRect(i * 64, 0, 2, w); g.fillRect(i * 64, (i * 197) % 512, 64, 3); }
      });
      floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(5, 5);
      const floor = mesh(new T.PlaneGeometry(14, 14), mat('#fff', .6, 0, { map: floorTex }), 0, 0, 0, home, false); floor.rotation.x = -PI / 2;
      const rug = mesh(new T.CircleGeometry(1, 64), mat('#fff', 1, 0, {
        map: paint(512, 512, g => { [['#8f2b35', 256], ['#e9c9a0', 236], ['#8f2b35', 228], ['#31545c', 190], ['#e9c9a0', 150], ['#8f2b35', 143]].forEach(([c, r]) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); }); }),
      }), 0, .01, 0, home, false); rug.rotation.x = -PI / 2; rug.scale.set(4.3, 3.5, 1);

      const wallTex = paint(256, 256, (g) => {
        g.fillStyle = '#8c3440'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#7d2b37';
        for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, 256);
      });
      wallTex.wrapS = wallTex.wrapT = T.RepeatWrapping; wallTex.repeat.set(7, 1);
      const wall = (w, x, z, ry) => {
        const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; home.add(g);
        mesh(new T.PlaneGeometry(w, 5.4), mat('#fff', .95, 0, { map: wallTex }), 0, 2.7, 0, g, false);
        const pan = mesh(new T.PlaneGeometry(w, 1.25), wood, 0, .62, .02, g, false); pan.receiveShadow = true;
        mesh(new T.PlaneGeometry(w, .09), darkWood, 0, 1.27, .04, g, false);
        for (let i = -w / 2 + .6; i < w / 2; i += 1.2) mesh(new T.PlaneGeometry(.94, .8), darkWood, i, .62, .03, g, false);
        return g;
      };
      const back = wall(14, 0, -4.8, 0); wall(12, -6.4, 0, PI / 2); wall(12, 6.4, 0, -PI / 2); wall(14, 0, 6.6, PI);

      // Snowy windows
      const sky = paint(256, 320, (g, w, h) => {
        const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#24406b'); s.addColorStop(1, '#8fa9c9'); g.fillStyle = s; g.fillRect(0, 0, w, h);
        g.fillStyle = '#f5f0d8'; g.beginPath(); g.arc(186, 70, 20, 0, 7); g.fill();
        [['#5d7ba4', 210], ['#3c5a80', 245]].forEach(([c, y], k) => { g.fillStyle = c; for (let i = -1; i < 9; i++) { const x = i * 36 + k * 15; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 18, y - 34 + (i * 13) % 22); g.lineTo(x + 40, h); g.fill(); } });
        g.fillStyle = '#e8f0f7'; g.beginPath(); g.ellipse(128, 330, 190, 48, 0, 0, 7); g.fill();
      });
      const flakes = [];
      for (const x of [-2.55, 2.55]) {
        const g = new T.Group(); g.position.set(x, 2.75, .05); back.add(g);
        mesh(new T.PlaneGeometry(1.7, 2.1), new T.MeshBasicMaterial({ map: sky }), 0, 0, 0, g, false);
        const pos = new Float32Array(150).map((_, i) => i % 3 === 0 ? rnd(-.82, .82) : i % 3 === 1 ? rnd(-1, 1) : .03);
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.add(new T.Points(geo, new T.PointsMaterial({ color: '#fff', size: .045 }))); flakes.push(geo);
        for (const [w, h, px, py] of [[1.94, .12, 0, 1.08], [2.1, .16, 0, -1.1], [.12, 2.2, -.88, 0], [.12, 2.2, .88, 0], [.06, 2.1, 0, 0], [1.7, .06, 0, .25]]) mesh(box(w, h, .12), darkWood, px, py, .06, g, false);
        for (const s of [-1, 1]) { // curtains
          const c = mesh(new T.PlaneGeometry(.62, 2.7, 12, 1), mat('#2f6169', .95, 0, { side: T.DoubleSide }), s * 1.15, -.1, .22, g, false), p = c.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 32) * .05); c.geometry.computeVertexNormals();
        }
        const rod = mesh(cyl(.03, .03, 3), brass, 0, 1.3, .25, g, false); rod.rotation.z = PI / 2;
      }
      // Shelf with bottles and books, between the windows
      const shelf = new T.Group(); shelf.position.set(0, 1.4, .2); back.add(shelf);
      const cols = ['#c8553d', '#2f6169', '#e0b25c', '#7a3b52', '#eadfca', '#4b7f6b'];
      mesh(box(2.3, 2.7, .06), darkWood, 0, 1.2, -.1, shelf, false);
      for (let r = 0; r < 3; r++) {
        mesh(box(2.3, .07, .34), wood, 0, r * .85, .05, shelf, false);
        for (let x = -1.02, i = 0; x < 1.05; i++) {
          const c = mat(cols[(i * 5 + r * 2) % 6], .35);
          if ((r + Math.floor(i / 4)) % 2) { const h = rnd(.4, .52), y = r * .85 + .03; mesh(cyl(.06, .065, h * .65, 12), c, x + .05, y + h * .33, .06, shelf, false); mesh(cyl(.022, .04, h * .35, 10), c, x + .05, y + h * .82, .06, shelf, false); x += .17; }
          else { const w = rnd(.06, .1), h = rnd(.38, .56); mesh(box(w, h, .22), c, x + w / 2, r * .85 + .03 + h / 2, .06, shelf, false); x += w + .012; }
        }
      }
      // String lights along the back wall
      const bulbs = [];
      for (let i = 0; i <= 26; i++) {
        const x = -6 + i * 12 / 26, y = 4.35 - abs(sin(i / 26 * PI * 4)) * .3, c = ['#ffd27a', '#ff8f70', '#8fe0d0'][i % 3];
        bulbs.push(mesh(ball(.05, 10), new T.MeshBasicMaterial({ color: c }), x, y, .16, back, false));
      }
      // Pictures on the side walls
      for (const [x, z, ry, c] of [[-6.3, -2, PI / 2, '#e0b25c'], [-6.3, 1, PI / 2, '#8fb8b0'], [6.3, -2, -PI / 2, '#c8553d'], [6.3, 1, -PI / 2, '#eadfca']]) {
        const g = new T.Group(); g.position.set(x, 2.7, z); g.rotation.y = ry; home.add(g);
        mesh(box(1.3, 1.6, .08), brass, 0, 0, 0, g, false); mesh(new T.PlaneGeometry(1.12, 1.42), mat(c, .9), 0, 0, .05, g, false);
        const s = new T.Shape(); s.moveTo(0, .4); s.bezierCurveTo(.5, 0, .4, -.3, .08, -.15); s.lineTo(.14, -.42); s.lineTo(-.14, -.42); s.lineTo(-.08, -.15); s.bezierCurveTo(-.4, -.3, -.5, 0, 0, .4);
        mesh(new T.ShapeGeometry(s), mat('#43221a', .9), 0, 0, .06, g, false);
      }
      // Hanging lamp
      const pend = new T.Group(); pend.position.set(0, 3.55, 0); home.add(pend);
      mesh(cyl(.02, .02, 2), brass, 0, 1.2, 0, pend, false);
      mesh(new T.CylinderGeometry(.16, .8, .42, 40, 1, true), mat('#2f6169', .4, .2, { side: T.DoubleSide, emissive: '#2a1a08' }), 0, .12, 0, pend, false);
      const rim = mesh(new T.TorusGeometry(.8, .025, 8, 48), brass, 0, -.09, 0, pend, false); rim.rotation.x = PI / 2;
      mesh(ball(.17), new T.MeshBasicMaterial({ color: '#fff0cf' }), 0, -.02, 0, pend, false);

      // ---------- Table ----------
      const feltTex = paint(1536, 1024, (g, w, h) => {
        g.fillStyle = '#1f7a7a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
        const ring = (k, lw) => { g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= 180; i++) { const t = i / 90 * PI, b = bulge(t) * k / 2; g.lineTo(w / 2 + cos(t) * b * w, h / 2 + sin(t) * b * h); } g.stroke(); };
        g.strokeStyle = '#f2d9a4'; ring(.7, 5); ring(.68, 2);
      });
      const felt = mesh(oval(new T.CircleGeometry(1, 128), true), mat('#fff', .95, 0, { map: feltTex }), 0, TOP, 0, home, false); felt.rotation.x = -PI / 2; felt.scale.set(A, B, 1);
      mesh(new T.TubeGeometry(ell(1.02, TOP + .015), 160, .1, 14, true), mat('#7a2f2a', .42));
      mesh(new T.TubeGeometry(ell(.965, TOP + .01), 160, .025, 8, true), brass, 0, 0, 0, home, false);
      const under = mesh(oval(cyl(1, .8, .2, 96)), darkWood, 0, TOP - .11, 0); under.scale.set(A, 1, B);
      mesh(cyl(.45, .7, .7, 32), wood, 0, .35, 0); mesh(cyl(1, 1.1, .1, 32), darkWood, 0, .06, 0);
      return { hang: pend, flakes };
    }

    // ---------- Cards ----------
    const CW = .27, CH = .378, ink = ['#1b1a22', '#c62b34', '#c62b34', '#1b1a22'];
    let phone = false; // small screen: bigger cards with one large number and suit
    const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const suitOf = c => [c & 3, Poker.RANKS[c >> 2] === 'T' ? '10' : Poker.RANKS[c >> 2]];
    const drawFace = c => paint(256, 358, (g, w, h) => {
      const [s, t] = suitOf(c), suit = Poker.SUITS[s] + '\ufe0e', q = look.card, red = s === 1 || s === 2;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (q?.pixel) {
        g.fillStyle = q.edge; g.fillRect(0, 0, w, h); g.fillStyle = q.bg; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = q.ink[+red];
        Looks.PIXEL[s].forEach((l, y) => [...l].forEach((b, x) => { if (+b) g.fillRect(38 + x * 26, 176 + y * 26, 26, 26); }));
        const m = document.createElement('canvas'); m.width = 26; m.height = 16; const d = m.getContext('2d'); d.font = 'bold 18px monospace'; d.textBaseline = 'middle'; d.fillStyle = q.ink[+red]; d.fillText(t, 1, 9); g.imageSmoothingEnabled = false; g.drawImage(m, 28, 22, 208, 128); return;
      }
      g.fillStyle = q?.edge || q?.bg || '#fffdf6'; round(g, 0, 0, w, h, 24); g.fill(); if (q) { g.fillStyle = q.bg; const e = q.edge ? q.thick || 7 : 0; round(g, e, e, w - 2 * e, h - 2 * e, 19); g.fill(); }
      g.fillStyle = q ? q.ink[+red] : ink[s];
      if (phone) { g.font = `700 ${t === '10' ? 190 : 220}px Georgia, serif`; g.fillText(t, t === '10' ? 122 : 128, 106); g.font = '200px Georgia, serif'; g.fillText(suit, 128, 256); return; }
      g.font = `700 ${t === '10' ? 104 : 124}px Georgia, serif`; g.fillText(t, 70, 74); g.font = '78px Georgia, serif'; g.fillText(suit, 70, 164);
      g.font = '190px Georgia, serif'; g.fillText(suit, 158, 252);
    });
    const drawBack = () => paint(256, 358, (g, w, h) => {
      const q = look.card, [a, b] = q?.back || ['#b8333c', '#f0c9a8']; g.fillStyle = q?.edge || '#fffdf6'; q?.pixel ? g.fillRect(0, 0, w, h) : (round(g, 0, 0, w, h, 24), g.fill()); g.fillStyle = q?.bg || '#fffdf6'; q?.pixel ? 0 : (round(g, 6, 6, w - 12, h - 12, 20), g.fill()); g.fillStyle = a;
      if (q?.pixel) { g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = b; for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) if ((x + y) % 2) g.fillRect(12 + x * 26, 12 + y * 26, 24, 24); return; }
      round(g, 14, 14, w - 28, h - 28, 14); g.fill(); g.save(); g.clip();
      g.strokeStyle = b; g.lineWidth = 4; for (let i = -h; i < w + h; i += 30) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); } g.restore();
    });
    const print = map => new T.MeshBasicMaterial({ toneMapped: false, color: '#f3ebdf', alphaTest: .5, map }); // unlit, so the print stays easy to read
    const faceTex = {}, faceMat = c => faceTex[c] ||= print(drawFace(c)), backMat = print(drawBack());
    const plane = new T.PlaneGeometry(CW, CH);
    const DECK = V(.34, TOP + .08, -1.08);
    const cards = new T.Group(); scene.add(cards);
    function card(c) { // starts on the deck, face down
      const g = new T.Group(), f = new T.Group(); g.add(f); g.flip = f; f.rotation.z = PI;
      const a = new T.Mesh(plane, c == null ? backMat : faceMat(c)), b = new T.Mesh(plane, backMat);
      a.rotation.x = -PI / 2; b.rotation.x = PI / 2; a.position.y = .002; b.position.y = -.002; a.castShadow = b.castShadow = true; a.receiveShadow = true;
      g.setFace = v => { a.material = faceMat(v); };
      f.add(a, b); g.position.copy(DECK); cards.add(g); return g;
    }
    const redraw = () => { for (const c in faceTex) { faceTex[c].map.dispose(); faceTex[c].map = drawFace(+c); } };
    const setPhone = v => { if (v === phone) return; phone = v; redraw(); pot.position.z = v ? -.6 : -.47; };
    const deckMesh = new T.Group(); scene.add(deckMesh); deckMesh.position.set(DECK.x, 0, DECK.z);
    const deckSide = mesh(box(CW * .94, .07, CH * .95), mat('#f4ecdc', .7), 0, TOP + .037, 0, deckMesh);
    const dt = mesh(plane, backMat, 0, TOP + .075, 0, deckMesh, false); dt.rotation.x = -PI / 2;

    // ---------- Chips ----------
    const CR = .066, CT = .021;
    const WORTH = [1000, 500, 100, 25, 5, 1], CLASSIC = [['#e0b25c', '#7a3b1f'], ['#6d3a78', '#f4ecdc'], ['#26242e', '#f4ecdc'], ['#f4ecdc', '#2f6169'], ['#c8403a', '#f4ecdc'], ['#8fb8d0', '#26242e']];
    const denoms = () => WORTH.map((v, i) => {
      const [a, b] = (look.chips || CLASSIC)[i];
      const side = paint(256, 16, g => { g.fillStyle = a; g.fillRect(0, 0, 256, 16); g.fillStyle = b; for (let i = 0; i < 6; i++) g.fillRect(i * 43, 0, 16, 16); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, 256, 2); });
      side.wrapS = side.wrapT = T.RepeatWrapping;
      const top = paint(128, 128, g => {
        g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.fillStyle = b;
        for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.fillRect(-9, 44, 18, 24); }
        g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(0, 0, 29, 0, 7); g.fill();
      });
      return [v, [styled('#fff', .5, 0, { map: side }), styled('#fff', .5, 0, { map: top }), styled('#fff', .5, 0, { map: top })]];
    });
    let DENOM = denoms();
    let colGeo = {}; const column = n => colGeo[n] ||= (() => {
      let g = look.square ? cyl(CR * 1.3, CR * 1.3, CT * n, 4) : cyl(CR, CR, CT * n, 24); g.translate(0, CT * n / 2, 0); const u = g.attributes.uv, ends = look.square ? 10 : 50;
      for (let i = 0; i < ends; i++) u.setY(i, u.getY(i) * n); if (look.square) { const m = g.groups; g = g.toNonIndexed(); g.groups = m; g.computeVertexNormals(); } return g;
    })();
    function chips(g, amount, cols = 4) { // fill group g with stacks worth `amount`
      g.cols = cols; g.clear(); g.amount = amount; let left = amount; const list = [];
      for (const [v, m] of DENOM) {
        let n = Math.floor(left / v);
        if (v === 1000 && amount < 6000) n = 0; else if (v >= 25 && n > 1 && left - n * v < v) n--; // keep some change on show
        left -= n * v; while (n > 0) { list.push([min(n, 12), m]); n -= 12; }
      }
      list.slice(0, 10).forEach(([n, m], i) => {
        const o = mesh(column(n), m, (i % cols - (min(cols, list.length) - 1) / 2) * .145, 0, -Math.floor(i / cols) * .145, g); o.rotation.y = look.square ? PI / 4 : i * 1.7;
      });
      return g;
    }
    const pot = new T.Group(); pot.amount = 0; pot.position.set(0, TOP + .003, -.47); scene.add(pot);
    const btn = mesh(cyl(.085, .085, .025, 32), [mat('#fffdf6', .4), mat('#fff', .4, 0, { map: paint(128, 128, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1a22'; g.font = '700 84px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(64, 64); g.rotate(-PI / 2); g.fillText('D', 0, 6); }) }), mat('#fffdf6')], 0, TOP + .015, -9, scene);

    // ---------- People ----------
    const L = .35;
    function person(who) { return look.person ? look.person(kit, who) : sitter(who); }
    function sitter(look) {
      const root = new T.Group(), up = new T.Group(), head = new T.Group(); root.add(up); up.position.y = .55; scene.add(root);
      const skin = mat(look.skin, .7), top = mat(look.top, .85), hair = mat(look.hair, .85), dark = mat('#221a20', .6), white = mat('#fff', .4), w = look.wide || 1;
      // chair
      const leather = mat(look.chair || '#5a2430', .5);
      mesh(cyl(.33, .3, .12, 28), leather, 0, .47, 0, root); mesh(cyl(.05, .05, .42, 10), darkWood, 0, .22, 0, root); mesh(cyl(.3, .32, .04, 24), darkWood, 0, .02, 0, root);
      const cb = mesh(new T.CylinderGeometry(.4, .36, .42, 28, 1, true, PI * .62, PI * .76), mat(look.chair || '#5a2430', .5, 0, { side: T.DoubleSide }), 0, .8, .02, root);
      const cr = mesh(new T.TorusGeometry(.4, .025, 8, 24, PI * .76), brass, 0, 1.01, .02, root); cr.rotation.set(PI / 2, 0, PI * 1.12);
      // legs
      const pants = mat(look.pants || '#2c2a3a', .9);
      for (const s of [-1, 1]) { const l = mesh(new T.CapsuleGeometry(.1, .3, 4, 12), pants, s * .13, .56, .24, root); l.rotation.x = PI / 2; mesh(new T.CapsuleGeometry(.075, .3, 4, 12), pants, s * .13, .32, .42, root); mesh(box(.12, .08, .24), dark, s * .13, .05, .47, root); }
      // torso
      const prof = [[.001, 0], [.2, 0], [.235, .1], [.23, .25], [.25, .42], [.235, .52], [.16, .61], [.08, .65], [.001, .66]].map(([x, y]) => new T.Vector2(x * w, y));
      const torso = mesh(new T.LatheGeometry(prof, 28), top, 0, 0, 0, up); torso.scale.z = .74;
      if (look.shirt) { const s = mesh(new T.LatheGeometry(prof.map(p => p.clone()), 10, -.42, .84), mat(look.shirt, .85), 0, .005, .012, up, false); s.scale.z = .74; }
      mesh(cyl(.07, .08, .14, 16), skin, 0, .68, 0, up);
      // head
      up.add(head); head.position.y = .9;
      const sk = mesh(ball(.185, 32), skin, 0, 0, 0, head); sk.scale.set(.93, 1.08, .97);
      mesh(ball(.03, 12), skin, 0, -.025, .19, head); for (const s of [-1, 1]) mesh(ball(.04, 12), skin, s * .172, -.01, 0, head);
      const eyes = [], brows = [];
      for (const s of [-1, 1]) {
        const e = new T.Group(); e.position.set(s * .068, .03, .152); head.add(e); eyes.push(e);
        const o = mesh(ball(.034, 14), white, 0, 0, 0, e, false); o.scale.z = .6; mesh(ball(.018, 10), dark, 0, 0, .016, e, false);
        const b = mesh(new T.CapsuleGeometry(.009, .05, 3, 8), look.bald ? dark : hair, s * .068, .092, .168, head, false); b.rot = PI / 2; brows.push(b);
      }
      const mouth = mesh(new T.TorusGeometry(.045, .009, 6, 14, PI), mat('#7a2b2b', .7), 0, -.075, .165, head, false); mouth.rotation.z = PI; mouth.position.y = -.07;
      const cap = (r, th, m = hair, y = .012) => { const o = mesh(new T.SphereGeometry(r, 32, 16, 0, PI * 2, 0, th), m, 0, y, -.012, head); o.rotation.x = -.32; return o; };
      const glasses = (m, lens) => { for (const s of [-1, 1]) { const g = mesh(new T.TorusGeometry(.05, .008, 8, 22), m, s * .068, .03, .19, head, false); if (lens) { const l = mesh(new T.CircleGeometry(.05, 20), lens, s * .068, .03, .192, head, false); } mesh(box(.006, .008, .17), m, s * .15, .035, .11, head, false); } mesh(box(.04, .008, .008), m, 0, .035, .195, head, false); };
      ({
        granny() { cap(.2, 1.75); mesh(ball(.095, 18), hair, 0, .2, -.09, head); glasses(brass); for (const s of [-1, 1]) mesh(ball(.018, 10), white, s * .18, -.055, .01, head); for (let i = 0; i < 11; i++) { const a = -1 + i * .2; mesh(ball(.017, 10), white, sin(a) * .13, .6 - cos(a) * .035, cos(a) * .12 + .035, up, false); } },
        cowboy() { cap(.195, 1.7); const f = mat('#a9713f', .8); const b = mesh(cyl(.35, .35, .02, 40), f, 0, .125, 0, head); b.scale.z = .82; mesh(cyl(.145, .195, .17, 28), f, 0, .21, 0, head); mesh(cyl(.197, .2, .035, 28), dark, 0, .147, 0, head); for (const s of [-1, 1]) { const m = mesh(new T.CapsuleGeometry(.021, .06, 4, 10), hair, s * .042, -.058, .185, head); m.rotation.z = PI / 2 + s * .42; } const k = mesh(new T.ConeGeometry(.11, .13, 4), mat('#c8403a', .8), 0, .56, .125, up); k.rotation.set(PI - .25, PI / 4, 0); },
        bob() { cap(.205, 1.72); for (const s of [-1, 1]) { const m = mesh(new T.CapsuleGeometry(.055, .16, 4, 14), hair, s * .165, -.07, -.03, head); m.scale.z = 1.5; } const m = mesh(new T.CapsuleGeometry(.11, .12, 4, 14), hair, 0, -.06, -.1, head); m.scale.x = 1.4; glasses(dark, mat('#1a1420', .15, .4)); },
        beard() { const m = mesh(new T.SphereGeometry(.178, 28, 16, 0, PI * 2, PI * .56, PI * .44), hair, 0, -.018, .022, head); m.scale.set(1, 1.28, 1.03); for (const s of [-1, 1]) { const q = mesh(new T.CapsuleGeometry(.018, .05, 4, 8), hair, s * .035, -.052, .19, head); q.rotation.z = PI / 2 + s * .25; } mouth.position.set(0, -.085, .198); },
        beanie() { cap(.198, 1.8); const m = mat('#e0b25c', .95); cap(.212, 1.35, m, .03); const r = mesh(new T.TorusGeometry(.197, .03, 10, 32), m, 0, .072, -.03, head); r.rotation.x = PI / 2 - .32; mesh(ball(.055, 14), white, 0, .245, -.09, head); mesh(new T.TorusGeometry(.13, .055, 10, 24), top, 0, .63, -.02, up).rotation.x = PI / 2; },
        curls() { // big round curls, headband and hoop earrings
          cap(.2, 1.7); for (let i = 0; i < 46; i++) { const y = 1 - i / 45 * 1.55, q = Math.sqrt(max(0, 1 - y * y)), a = i * 2.4, x = cos(a) * q, z = sin(a) * q; if (z > .35 && y < .62) continue; mesh(ball(.07, 10), hair, x * .205, .04 + y * .215, z * .19 - .04, head); }
          const b = mesh(new T.TorusGeometry(.192, .02, 8, 32), mat('#f0bd62', .7), 0, .105, .012, head); b.rotation.x = PI / 2 - .25;
          for (const s of [-1, 1]) mesh(new T.TorusGeometry(.042, .007, 8, 20), brass, s * .19, -.1, .03, head);
          mesh(new T.TorusGeometry(.12, .016, 8, 28), brass, 0, .61, .03, up).rotation.x = PI / 2 + .25;
        },
        boss() { // Sal owns the place: slick hair, big moustache, bow tie, gold chain and a cigar
          cap(.2, 1.7); const f = mesh(ball(.1), hair, .04, .165, .07, head); f.scale.set(1.35, .5, 1); for (const s of [-1, 1]) { const m = mesh(new T.CapsuleGeometry(.026, .075, 4, 10), hair, s * .046, -.052, .18, head); m.rotation.z = PI / 2 + s * .3; }
          const chin = mesh(ball(.12, 18), skin, 0, -.13, .03, head); chin.scale.set(1.35, .7, 1); const c = mesh(cyl(.014, .018, .16, 10), mat('#5a3018', .8), .08, -.085, .24, head); c.rotation.set(PI / 2, 0, -.35); mesh(ball(.017, 8), new T.MeshBasicMaterial({ color: '#ff7a3a' }), .108, -.085, .32, head);
          for (const s of [-1, 1]) { const k = mesh(new T.ConeGeometry(.05, .1, 4), mat('#c8403a', .6), s * .05, .61, .16, up, false); k.rotation.z = s * PI / 2; } const g = mesh(new T.TorusGeometry(.11, .009, 8, 24, PI), brass, 0, .4, .2, up); g.rotation.set(-.15, 0, PI); mesh(cyl(.035, .035, .012, 16), brass, -.1, .33, .19, up).rotation.x = PI / 2;
        },
        dealer() { // short hair, green eyeshade, black waistcoat over a white shirt
          cap(.198, 1.8); const m = mesh(new T.SphereGeometry(.2, 28, 14, 0, PI * 2, PI * .4, PI * .3), hair, 0, 0, -.03, head); m.scale.set(1, 1.05, .88);
          const band = mesh(new T.TorusGeometry(.19, .018, 8, 32), dark, 0, .1, -.01, head); band.rotation.x = PI / 2 - .12;
          const v = mesh(cyl(.2, .2, .014, 32), mat('#2f9b62', .25, 0, { transparent: true, opacity: .85 }), 0, .1, .12, head); v.scale.set(1, 1, .85); v.rotation.x = .2;
          const vest = mat('#241f2b', .8); for (const s of [-1, 1]) { const q = mesh(new T.LatheGeometry(prof.map(p => p.clone().multiplyScalar(1.03)).slice(1, 6), 14, s > 0 ? .3 : PI + .02, PI - .32), vest, 0, 0, 0, up); q.scale.z = .76; }
          for (const s of [-1, 1]) { const k = mesh(new T.ConeGeometry(.045, .09, 4), mat('#c8403a', .7), s * .045, .6, .15, up, false); k.rotation.z = s * PI / 2; } mesh(ball(.022, 10), mat('#c8403a', .7), 0, .6, .155, up, false);
          for (const s of [-1, 1]) mesh(ball(.018, 10), brass, s * .185, -.06, .01, head);
        },
        player() { cap(.2, 1.85); const m = mesh(new T.SphereGeometry(.2, 28, 14, 0, PI * 2, PI * .4, PI * .32), hair, 0, 0, -.025, head); m.scale.set(1, 1.05, .9); const c = mat('#2f7f86', .8); cap(.216, 1.25, c, .03); const b = mesh(cyl(.15, .15, .018, 24), c, 0, .085, .17, head); b.scale.set(1, 1, .9); b.rotation.x = .12; mesh(ball(.018, 8), c, 0, .235, -.075, head); mesh(new T.TorusGeometry(.13, .045, 10, 24), top, 0, .62, -.01, up).rotation.x = PI / 2; },
      })[look.style]();
      // arms, bent at the elbow each frame
      const arms = [-1, 1].map(s => {
        const bone = r => mesh(new T.CapsuleGeometry(r, L - .04, 4, 12), top, 0, 0, 0, up);
        const hand = mesh(ball(.06, 14), skin, 0, 0, 0, up); hand.scale.set(.85, .7, 1.15);
        const rest = V(s * .2, .33, .54);
        return { s, sh: V(s * .235 * w, .5, 0), up: bone(.066), lo: bone(.055), hand, rest, at: rest.clone(), to: rest.clone() };
      });
      return rig({ root, up, head, arms, eyes, brows, mouth, skins: [skin] });
    }
    // Everything that moves on a person: arms that bend at the elbow, blinking, looking around, gestures and moods
    function rig({ root, up, head, arms, eyes, brows, mouth, skins, top = 1.86 }) {
      const put = (m, a, b) => { m.position.lerpVectors(a, b, .5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
      const me = { root, up, head, top, lean: 0, leanTo: 0, nod: 0, nodTo: 0, yaw: 0, yawTo: 0, lop: 0, mood: 0, act: null, t: rnd(0, 9), blink: rnd(1, 4) };
      me.do = (kind, dur) => { me.act = { kind, t: 0, dur: dur || { bet: .75, allin: 1.4, check: .65, fold: .9, win: 2.6, lose: 2.2, peek: 1.1, deal: .3, sweep: .9, face: 1.7, hat: 1.7, lean: 2, drum: 1.8, glance: 1.8, nod: 1, tap: 1.1, blink: 1, tilt: 1.3, swell: 1.6, think: 1e9 }[kind] }; };
      me.stop = k => { if (!k || me.act?.kind === k) me.act = null; };
      me.tick = d => {
        me.t += d; const a = me.act, R = arms[1], N = arms[0];
        for (const m of arms) m.to.copy(m.rest); me.leanTo = 0; me.nodTo = 0; me.turn = 0; let mood = me.mood, fast = 9, wink = false, lop = 0, puff = 0;
        if (a) {
          a.t += d; const k = a.t / a.dur, hump = sin(min(1, k) * PI);
          if (a.kind === 'bet') { R.to.set(.08, .36, .54 + hump * .16); me.leanTo = .16 * hump; }
          if (a.kind === 'allin') { for (const m of arms) m.to.set(m.s * .14, .36, .54 + hump * .18); me.leanTo = .34 * hump; mood = 1; }
          if (a.kind === 'check') { R.to.set(.14, .34 + abs(sin(k * PI * 2)) * .09, .56); fast = 22; }
          if (a.kind === 'fold') { R.to.set(.05, .38, .54 + hump * .15); me.leanTo = -.14 * k; mood = -.6; }
          if (a.kind === 'win') { for (const m of arms) m.to.set(m.s * .3, .98 + (calm ? 0 : sin(a.t * 11) * .05), .16); me.leanTo = -.08; mood = 1; }
          if (a.kind === 'lose') { me.nodTo = .5; me.leanTo = .1; mood = -1; }
          if (a.kind === 'peek') { for (const m of arms) m.to.set(m.s * .09, .36, .57); me.nodTo = .42; me.leanTo = .1; }
          // Habits: small things people do right after betting
          if (a.kind === 'face') { N.to.set(-.1, .8, .22); mood = -.2; }
          if (a.kind === 'hat') { N.to.set(-.13, 1.0, .17); me.nodTo = .12; }
          if (a.kind === 'lean') { me.leanTo = -.2 * min(1, hump * 2); }
          if (a.kind === 'drum') { R.to.set(.16, .34 + abs(sin(a.t * 14)) * .045, .56); fast = 30; }
          if (a.kind === 'glance') { me.nodTo = .3; me.turn = .75 * min(1, hump * 2); }
          // The bosses give away much less
          if (a.kind === 'nod') me.nodTo = .1 * hump;
          if (a.kind === 'tap') { R.to.set(.2, .33 + (k > .4 && k < .65 ? .035 : 0), .54); fast = 26; }
          if (a.kind === 'blink') wink = a.t % .5 < .16;
          if (a.kind === 'tilt') lop = .13 * min(1, hump * 2);
          if (a.kind === 'swell') puff = .022 * hump;
          if (a.kind === 'deal') { R.to.set(.02, .4, .5 + hump * .2); fast = 24; }
          if (a.kind === 'sweep') { for (const m of arms) m.to.set(m.s * .22, .36, .54 + hump * .2); me.leanTo = .22 * hump; }
          if (a.kind === 'think') { R.to.set(.04, .74, .25); me.nodTo = .16 + (calm ? 0 : sin(a.t * 1.3) * .08); mood = -.3; }
          if (k >= 1) me.act = null;
        }
        const q = 1 - Math.exp(-d * fast), z = 1 - Math.exp(-d * 6);
        me.lean += (me.leanTo - me.lean) * z; me.nod += (me.nodTo - me.nod) * z; me.yaw += ((me.turn || me.yawTo) - me.yaw) * z * .7;
        up.rotation.x = me.lean; up.position.y = .55 + puff + (calm ? 0 : sin(me.t * 1.7) * .004);
        head.rotation.set(me.nod - me.lean * .6, me.yaw, me.lop += (lop - me.lop) * z); if (!calm) head.rotation.z += sin(me.t * .7) * .025;
        me.blink -= d; const shut = me.blink < .12 || wink; if (me.blink < 0) me.blink = rnd(2, 5); eyes.forEach(e => { e.scale.y = shut ? .12 : 1; });
        if (mouth) mouth.scale.y += ((mood > .5 ? 1.15 : mood < -.5 ? -.7 : .35) - mouth.scale.y) * z; if (mouth && abs(mouth.scale.y) < .05) mouth.scale.y = .05;
        brows.forEach((b, i) => { b.rotation.z = (b.rot || 0) + (i ? -1 : 1) * (mood < 0 ? -.28 : .12) * abs(mood || .5); });
        for (const m of arms) {
          m.at.lerp(m.to, q); const dir = m.at.clone().sub(m.sh); let l = dir.length(); if (l > L * 1.98) { m.at.copy(m.sh).addScaledVector(dir, L * 1.98 / l); l = L * 1.98; } dir.normalize();
          const pole = V(m.s * .8, -1, -.25); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
          const el = m.sh.clone().addScaledVector(dir, l / 2).addScaledVector(pole, Math.sqrt(max(0, L * L - l * l / 4)));
          put(m.up, m.sh, el); put(m.lo, el, m.at); m.hand.position.copy(m.at);
        }
      };
      const calmSkin = skins.map(m => m.color.clone()), hot = new T.Color('#d8281e'); me.hot = 0; me.heat = k => { me.hot = k; skins.forEach((m, i) => m.color.copy(calmSkin[i]).lerp(hot, k * .55)); }; // red in the face
      me.tick(.5); return me;
    }

    // ---------- Seats ----------
    let seats = [];
    // The dealer sits straight across from you, for good.
    const ROSA = { style: 'dealer', skin: '#b87850', hair: '#2a1a18', top: '#f4efe4', chair: '#2f6169' };
    const dealer = { who: person(ROSA), pos: V(0, 0, -1.98), face: 0 };
    dealer.who.root.position.copy(dealer.pos);
    // You and the dealer sit in the exact middle of the two long sides. Going round either way, everyone sits the
    // same straight-line distance from the next chair. With an odd number, the extra opponent is on your right.
    const RX = 2.96, RZ = 1.98, rimAt = t => { const b = bulge(t); return V(-sin(t) * b * RX, 0, cos(t) * b * RZ); };
    function side(n) { // n opponents between you (angle 0) and the dealer (angle PI)
      const walk = d => { const out = []; let t = 0, p = rimAt(0); for (let u = 0; u <= PI && out.length < n + 1; u += .001) { const q = rimAt(u); if (q.distanceTo(p) >= d) { out.push(u); p = q; } } return out; };
      let lo = .3, hi = 6; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2; walk(d).length > n ? lo = d : hi = d; }
      return walk(lo).slice(0, n);
    }
    function spread(m) {
      const left = side(Math.floor(m / 2)), right = side(Math.ceil(m / 2)).map(t => 2 * PI - t).reverse();
      return Object.assign([0, ...left, ...right], { dealer: PI });
    }
    function seat(looks) { // looks[0] is you; the rest run clockwise from your left
      for (const s of seats) { scene.remove(s.who.root, s.chips, s.bet); s.who.root.traverse(o => o.geometry?.dispose()); }
      const spots = spread(looks.length - 1); dealer.pos.copy(rimAt(spots.dealer));
      dealer.who.root.position.copy(dealer.pos); DECK.x = dealer.pos.x + .34; DECK.z = dealer.pos.z * .545; deckMesh.position.set(DECK.x, 0, DECK.z);
      seats = looks.map((look, i) => { // look: how this person is drawn
        const t = spots[i];
        const pos = rimAt(t), dir = V(pos.x / RX, 0, pos.z / RZ), aimAt = V(pos.x * (abs(pos.z) < .5 ? 0 : .72), 0, 0), f = aimAt.sub(pos).normalize(), P = (k, y = TOP + .004, side = 0) => { return V(dir.x * A * k - f.z * side, y, dir.z * B * k + f.x * side); };
        const who = person(look), face = Math.atan2(f.x, f.z);
        who.root.position.copy(pos); who.root.rotation.y = face; who.face = face;
        const s = { who, look, pos, face, card: P(.8), stack: P(.79, TOP + .003, .5), betAt: P(i ? .55 : .4, TOP + .003, i ? 0 : .42), btnAt: P(.68, TOP + .015, -.42), chips: new T.Group(), bet: new T.Group(), cards: [] };
        s.chips.position.copy(s.stack); s.chips.rotation.y = face + PI; s.bet.position.copy(s.betAt); scene.add(s.chips, s.bet); return s;
      });
      cards.clear(); pot.clear(); btn.position.set(0, TOP + .015, -9);
    }

    // ---------- Clock and tweens ----------
    let tweens = [], waits = [], speed = 1;
    const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    const tween = (dur, fn) => new Promise(done => { tweens.push({ t: 0, dur: calm ? min(dur, .12) : dur, fn, done }); });
    const wait = s => new Promise(done => waits.push({ t: s, done }));
    const move = (o, to, dur, arc = 0, ry = null) => { const a = o.position.clone(), r = o.rotation.y; return tween(dur, k => { o.position.lerpVectors(a, to, k); o.position.y += sin(k * PI) * arc; if (ry != null) o.rotation.y = r + (ry - r) * k; }); };
    const flip = (c, dur = .35) => { const y = c.position.y, a = c.flip.rotation.z; return tween(dur, k => { c.flip.rotation.z = a * (1 - k); c.position.y = y + sin(k * PI) * .2; }); };
    const cancel = () => { tweens = []; waits = []; };

    // ---------- Camera: over your shoulder, drag to look around ----------
    const VIEWS = { 'Behind you': [.16, 1.04, 6.3], 'Across the table': [-.62, 1.02, 6.1], 'Close up': [.12, .8, 4.7], 'From above': [0, .16, 6] };
    const c = { a: .16, p: 1.04, r: 6.3, at: .16, pt: 1.04, rt: 6.3 }, aim = V(0, .95, -.1);
    let W = 1, H = 1, sharp = 2;
    const lighten = () => { sharp = max(.75, sharp > 1 ? 1 : .75); resize(W, H); }; // for slow graphics
    const setView = n => { [c.at, c.pt, c.rt] = VIEWS[n]; };
    let held = null; // move in for an all-in, then go back to where the player had the camera
    const closeUp = on => { if (on && !held) { held = [c.at, c.pt, c.rt]; c.pt = min(c.pt, .82); c.rt *= .74; } else if (!on && held) { [c.at, c.pt, c.rt] = held; held = null; } };
    const ptr = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      const o = ptr.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; ptr.set(e.pointerId, n);
      if (ptr.size === 1) { c.at -= (n[0] - o[0]) * .005; c.pt = min(1.3, max(.08, c.pt - (n[1] - o[1]) * .005)); }
      else { const [p, q] = [...ptr.values()], dd = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(pinch / dd); pinch = dd; }
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
    const zoom = k => { c.rt = min(8, max(2.6, c.rt * k)); };
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
    function resize(w, h) {
      W = w; H = h; gl.setPixelRatio(min(devicePixelRatio || 1, sharp)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fitPost();
    }
    const point = (v, y) => { const p = v.clone(); if (y != null) p.y = y; p.project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, off: p.z > 1 }; };

    const bits = new T.InstancedMesh(new T.PlaneGeometry(.07, .045), new T.MeshBasicMaterial({ side: T.DoubleSide }), 220), bitsAt = []; bits.count = 0; bits.frustumCulled = false; scene.add(bits);
    ['#f0bd62', '#c8403a', '#7fd0c8', '#fff3df', '#c2477f'].forEach((q, k) => { for (let i = k; i < 220; i += 5) bits.setColorAt(i, new T.Color(q)); });
    const confetti = () => { if (calm) return; bitsAt.length = 0; for (let i = 0; i < 220; i++) bitsAt.push([rnd(-3, 3), rnd(3.2, 6.5), rnd(-2, 2.4), rnd(0, 6), rnd(.7, 1.3)]); bits.count = 220; };
    const flutter = new T.Object3D(), fall = d => { if (!bits.count) return; let up = 0; bitsAt.forEach((b, i) => { b[1] -= d * b[4]; b[3] += d * 5; if (b[1] > .03) up++; flutter.position.set(b[0] + sin(b[3]) * .12, max(.03, b[1]), b[2]); flutter.rotation.set(b[3], b[3] * .7, 0); flutter.updateMatrix(); bits.setMatrixAt(i, flutter.matrix); }); bits.instanceMatrix.needsUpdate = true; if (!up) bits.count = 0; };
    let focus = -1; const lookAt = i => { focus = i; };

    // ---------- Comic ink and woodblock print: drawn over the finished picture ----------
    // One pass for colour, one for shape (surface direction and distance). Lines go where the shape breaks.
    let ink3 = null;
    function postKit(kind) {
      const colour = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }), shape = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      const form = new T.ShaderMaterial({ side: T.DoubleSide,
        vertexShader: `varying vec3 vN; varying float vD; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
          #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
          #endif
          vec4 m=modelViewMatrix*p; vN=normalMatrix*n; vD=-m.z; gl_Position=projectionMatrix*m; }`,
        fragmentShader: 'varying vec3 vN; varying float vD; void main(){ vec3 n=normalize(vN); gl_FragColor=vec4(gl_FrontFacing?n:-n,vD); }' });
      const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { c: { value: colour.texture }, s: { value: shape.texture }, px: { value: new T.Vector2() }, dpr: { value: 1 } },
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `uniform sampler2D c, s; uniform vec2 px; uniform float dpr; varying vec2 v;
          float brk(vec2 p){ vec2 o=px*max(1.,dpr*.75); vec4 m=texture2D(s,p), l=texture2D(s,p-vec2(o.x,0.)), r=texture2D(s,p+vec2(o.x,0.)), u=texture2D(s,p+vec2(0.,o.y)), d=texture2D(s,p-vec2(0.,o.y));
            float z=abs(l.w+r.w-2.*m.w)+abs(u.w+d.w-2.*m.w), n=dot(abs(l.xyz-r.xyz),vec3(1.))+dot(abs(u.xyz-d.xyz),vec3(1.));
            return max(smoothstep(.05,.09,z-.004*m.w), smoothstep(1.,1.5,n)); }
          float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
          float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
          void main(){
            gl_FragColor=texture2D(c,v);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            vec3 q=clamp(gl_FragColor.rgb,0.,1.); vec2 at=gl_FragCoord.xy; vec2 h=px*.5; float e=(brk(v+h)+brk(v-h)+brk(v+vec2(h.x,-h.y))+brk(v+vec2(-h.x,h.y)))*.25; e=min(1.,e*1.3);
            ${kind === 'noir' ? `
            float P=3.6*dpr, l=dot(q,vec3(.3333)), dots=(cos((at.x+at.y)*4.443/P)+cos((at.x-at.y)*4.443/P))*.25+.5, soften=max(.1,.9/P);
            #define INK(k) smoothstep(-soften,soften,(k)-dots)
            float w=l<.13?0.:l>.62?1.:INK((l-.13)/.49), rl=q.r; vec3 o=mix(vec3(.04,.04,.051),vec3(.957,.945,.918),w);
            if(q.r-q.b>.1) o=mix(vec3(.18,0.,.03),vec3(.87,.08,.133),rl>.5?1.:INK((rl-.1)/.4));
            gl_FragColor=vec4(mix(o,vec3(.031,.031,.043),e),1.);` : `
            vec2 g=at/dpr; float paper=(soft(g*vec2(.16,.5))-.5)*.05+(soft(g*vec2(.9,.7))-.5)*.035;
            gl_FragColor=vec4(mix(q,vec3(.114,.165,.267),e*.92)*.96+vec3(.039,.031,.008)+paper,1.);`}
          }` }));
      quad.frustumCulled = false; const flat = new T.Scene(); flat.add(quad);
      return { colour, shape, form, flat, u: quad.material.uniforms, end() { colour.dispose(); shape.dispose(); form.dispose(); quad.material.dispose(); quad.geometry.dispose(); } };
    }
    const none = new T.Color(0, 0, 0), eye2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); cam.layers.enable(1);
    function fitPost() { if (!ink3) return; const d = gl.getPixelRatio(), w = max(1, W * d | 0), h = max(1, H * d | 0); ink3.colour.setSize(w, h); ink3.shape.setSize(w, h); ink3.u.px.value.set(1 / w, 1 / h); ink3.u.dpr.value = d; }
    function render() {
      if (!ink3) return gl.render(scene, cam);
      gl.setRenderTarget(ink3.colour); gl.render(scene, cam);
      const bg = scene.background; scene.background = null; scene.overrideMaterial = ink3.form; cam.layers.disable(1); gl.shadowMap.autoUpdate = false; gl.setClearColor(none, 0); gl.setRenderTarget(ink3.shape); gl.render(scene, cam);
      scene.background = bg; scene.overrideMaterial = null; cam.layers.enable(1); gl.shadowMap.autoUpdate = true; gl.setRenderTarget(null); gl.render(ink3.flat, eye2);
    }

    // ---------- Changing the art style, also in the middle of a hand ----------
    let room = {};
    const trash = g => { g.parent?.remove(g); g.traverse(o => { o.geometry?.dispose(); o.shadow?.dispose?.(); o.map?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } }); };
    const swap = (s, how) => { const a = s.who, b = person(how); b.root.position.copy(a.root.position); b.root.rotation.copy(a.root.rotation); b.root.visible = a.root.visible; b.mood = a.mood; b.act = a.act; b.yaw = a.yaw; b.heat(a.hot); trash(a.root); s.who = b; };
    function setLook(id) {
      look = Looks.LOOKS[id] || Looks.LOOKS.classic; trash(home); home = new T.Group(); scene.add(home); mats = new Map(); seed = 7;
      scene.background = new T.Color(look.bg || '#2a1219'); scene.fog = look.fog ? new T.FogExp2(...look.fog) : null; gl.toneMapping = look.flat ? T.NoToneMapping : T.ACESFilmicToneMapping; gl.toneMappingExposure = look.exposure || 1.05;
      ink3?.end(); ink3 = look.post ? postKit(look.post) : null; fitPost();
      room = look.room ? look.room(kit) : backRoom(); if (look.room) bake(home);
      redraw(); backMat.map.dispose(); backMat.map = drawBack();
      deckSide.material.dispose(); deckSide.material = styled(look.deck || '#f4ecdc', .7); btn.material = btn.material.map(m => styled('#fffdf6', .4, 0, m.map ? { map: m.map } : undefined));
      DENOM.forEach(([, m]) => m.forEach(q => { q.map.dispose(); q.dispose(); })); DENOM = denoms(); for (const n in colGeo) colGeo[n].dispose(); colGeo = {};
      for (const g of [pot, ...seats.flatMap(s => [s.chips, s.bet])]) if (g.amount) chips(g, g.amount, g === pot ? 5 : g.cols);
      swap(dealer, ROSA); for (const s of seats) swap(s, s.look);
    }
    function tick(real, draw = true) {
      const d = min(.1, real) * speed;
      for (const t of tweens.slice()) { t.t += d; const k = min(1, t.t / t.dur); t.fn(ease(k)); if (k >= 1) { tweens.splice(tweens.indexOf(t), 1); t.done(); } }
      for (const w of waits.slice()) if ((w.t -= d) <= 0) { waits.splice(waits.indexOf(w), 1); w.done(); }
      [...seats, dealer].forEach((s, i) => {
        if (!s.who.root.visible) return;
        const f = seats[focus]; let y = 0;
        if (f && focus !== i) { y = Math.atan2(f.pos.x - s.pos.x, f.pos.z - s.pos.z) - s.face; y = Math.atan2(sin(y), cos(y)); y = max(-.95, min(.95, y)); }
        s.who.yawTo = y; s.who.tick(min(.1, real) * min(speed, 2.5));
      });
      if (!calm && room.flakes) for (const g of room.flakes) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - real * (.12 + i % 5 * .03); if (y < -1.02) y = 1.02; p.setY(i, y); } p.needsUpdate = true; }
      fall(min(.1, real)); room.tick?.(calm ? 0 : min(.1, real), cam); const k = 1 - Math.exp(-real * 7); c.a += (c.at - c.a) * k; c.p += (c.pt - c.p) * k; c.r += (c.rt - c.r) * k;
      const fit = max(1, min(2.3, 1.48 / (W / max(1, H)))), r = c.r * fit, p = max(.08, c.p - (fit - 1) * .24); // steeper on tall screens
      cam.position.set(aim.x + sin(c.a) * sin(p) * r, aim.y + cos(p) * r, aim.z + cos(c.a) * sin(p) * r); cam.lookAt(aim);
      if (room.hang) room.hang.visible = cam.position.y < 3.2 || cos(p) * r < 3.4 && fit < 1.15 && p > .85; cam.updateMatrixWorld(); if (scene.fog) scene.fog.density = look.fog[1] / fit;
      if (draw) render();
    }
    setLook(style);
    return { gl, dealer, seat, get seats() { return seats; }, card, cards, chips, pot, btn, tween, wait, move, flip, cancel, confetti, closeUp, resize, setPhone, get phone() { return phone; }, lighten, point, tick, look: lookAt, setLook, setView, VIEWS, V, TOP, set speed(v) { speed = v; }, get speed() { return speed; } };
  }
  window.Stage = { make };
})();

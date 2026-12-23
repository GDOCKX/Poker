// Every sound is made on the spot: no files. Each table has its own background, instruments and chip noise.
(function () {
  const hz = n => 440 * 2 ** ((n - 69) / 12), any = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
  // chip, card: how they rattle. win: notes. wave: the instrument. knock: pitch of a tap on the table.
  const KIT = {
    classic: { chip: [2900, 900, 'triangle', .05, 5200], card: 2600, knock: 150, win: [72, 76, 79], wave: 'triangle', turn: 660 },
    voxel: { chip: [1250, 500, 'square', .018, 3800], card: 1700, knock: 110, win: [69, 73, 76, 81], wave: 'square', turn: 880 },
    noir: { chip: [2100, 500, 'triangle', .045, 3600], card: 1900, knock: 95, win: [62, 65, 69, 74], wave: 'sine', turn: 440 },
    sea: { chip: [900, 700, 'sine', .07, 1500, 1.7], card: 1100, knock: 130, win: [67, 71, 74, 79], wave: 'sine', turn: 523, bubbles: true },
    print: { chip: [1500, 350, 'triangle', .06, 2600], card: 3200, knock: 240, win: [74, 75, 79, 81], wave: 'triangle', turn: 587 },
  };
  function make(ac) { // works with a live or an offline audio context
    const out = ac.createGain(), fx = ac.createGain(), amb = ac.createGain(); fx.connect(out); amb.connect(out); out.connect(ac.destination);
    let id = 'classic', bed = null;
    const tone = (f, dur, vol, type = 'sine', t = ac.currentTime, o = {}) => {
      const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      g.gain.value = 0; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.in || .004)); if (o.hold) g.gain.setValueAtTime(vol, t + o.hold); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      let end = g; if (o.low) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.low; g.connect(q); end = q; } s.connect(g); end.connect(o.on || fx); s.start(t); s.stop(t + dur + .02);
    };
    const noise = []; const hush = secs => noise[secs] ||= (() => { const b = ac.createBuffer(1, ac.sampleRate * secs | 0, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
    const hiss = (dur, vol, freq, t = ac.currentTime, on = fx, type = 'bandpass') => {
      const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush(2); q.type = type; q.frequency.value = freq; g.gain.value = 0; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(q).connect(g).connect(on); s.start(t, rnd(0, 1.5), dur + .02);
    };
    const K = () => KIT[id], now = () => ac.currentTime;
    const SFX = {
      card: () => hiss(.09, .11, K().card),
      chip: () => { const [f, r, w, v, h, up] = K().chip; for (const a of [0, .05, .09]) { const p = f + rnd(0, r); tone(p, .05, v, w, now() + a, up ? { to: p * up } : {}); hiss(.03, .13, h, now() + a); } },
      knock: () => [0, .13].forEach(a => tone(K().knock, .09, .3, 'sine', now() + a)),
      heart: () => [0, .22].forEach(a => tone(58, .16, .5, 'sine', now() + a)),
      trophy: () => [659, 880, 1109].forEach((f, i) => tone(f, .35, .07, 'triangle', now() + i * .09)),
      turn: () => tone(K().turn, .16, K().wave === 'square' ? .025 : .07, K().wave),
      win: () => K().win.forEach((n, i) => tone(hz(n), .34, K().wave === 'square' ? .03 : .08, K().wave, now() + i * .1)),
      lose: () => [K().win[0], K().win[0] - 2, K().win[0] - 5].forEach((n, i) => tone(hz(n - 12), .4, .07, K().wave === 'square' ? 'triangle' : K().wave, now() + i * .16)),
      boss: () => { [38, 45, 50].forEach((n, i) => tone(hz(n), 1.6, .07, 'sawtooth', now() + i * .12, { low: 420, in: .06 })); hiss(1.1, .06, 160, now(), fx, 'lowpass'); },
      fold: () => hiss(.16, .12, K().card * .45),
    };

    // ---------- Background: a steady bed of noise, and a few quiet notes that come and go ----------
    // Each world: noise [filter, frequency, volume, swell per second, swell depth], beat length, and what happens on beat n at time t.
    const every = (n, k, o = 0) => n % k === o, plays = (n, bar, on, of) => Math.floor(n / bar) % of < on;
    const WORLD = {
      classic: { noise: ['lowpass', 220, .05, .07, .4], beat: .72, on(n, t, q) { // fireplace and a tired piano
        for (let i = 0; i < 3; i++) if (Math.random() < .5) hiss(rnd(.008, .03), rnd(.03, .1), rnd(1800, 5200), t + rnd(0, .7), q);
        if (!plays(n, 4, 8, 13)) return; const c = [[50, 60, 64, 65], [43, 59, 64, 65], [48, 59, 62, 64], [45, 55, 61, 64]][Math.floor(n / 4) % 4];
        if (every(n, 4)) c.slice(1).forEach((m, i) => tone(hz(m), 2.7, .016, 'triangle', t + i * .025, { on: q, low: 1500, in: .012 })); if (every(n, 2)) tone(hz(n % 4 ? c[0] - 5 : c[0] - 12), .9, .035, 'sine', t, { on: q, in: .012 }); if (Math.random() < .3) tone(hz(any(c.slice(1)) + 12), 1.2, .014, 'triangle', t + .36, { on: q, low: 1800 });
      } },
      voxel: { noise: ['lowpass', 160, .07, .05, .5], beat: .27, on(n, t, q) { // dripping cave and a little arcade tune
        if (Math.random() < .07) { const f = rnd(900, 1700); for (let e = 0; e < 4; e++) tone(f, .09, .03 / (e * 1.6 + 1), 'sine', t + e * .23, { on: q, to: f * 1.6 }); }
        if (!plays(n, 16, 4, 7)) return; const c = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]][Math.floor(n / 16) % 4], up = [0, 1, 2, 3, 2, 1, 2, 3];
        if (n % 8 !== 3) tone(hz(c[up[n % 8]] + 12), .16, .007, 'square', t, { on: q, low: 2200 }); if (every(n, 8)) tone(hz(c[0] - 12), .5, .03, 'triangle', t, { on: q });
      } },
      noir: { noise: ['highpass', 1900, .011, .13, .25], beat: .56, on(n, t, q) { // rain, a walking bass and a far saxophone
        if (Math.random() < .5) hiss(.02, rnd(.01, .03), rnd(2500, 5000), t + rnd(0, .5), q);
        if (!plays(n, 8, 6, 9)) return; const w = [38, 41, 45, 44, 43, 46, 50, 49, 45, 43, 41, 40, 38, 45, 41, 37]; tone(hz(w[n % 16]), .5, .045, 'triangle', t, { on: q, low: 500, in: .01 }); if (n % 2) hiss(.11, .014, 5200, t, q);
        if (n % 8 === 2 && Math.random() < .75) { const m = any([62, 65, 67, 69, 72]); tone(hz(m), 1.9, .02, 'sawtooth', t, { on: q, low: 850, in: .18, hold: .9 }); tone(hz(m - any([2, 3, 5])), 1.5, .016, 'sawtooth', t + 1.7, { on: q, low: 750, in: .14, hold: .6 }); }
      } },
      sea: { noise: ['lowpass', 260, .11, .11, .55], beat: .42, on(n, t, q) { // the deep, bubbles, a whale and a shanty from far away
        if (Math.random() < .22) for (let i = 0, k = rnd(2, 6) | 0; i < k; i++) { const f = rnd(260, 620); tone(f, .08, .022, 'sine', t + i * rnd(.05, .1), { on: q, to: f * 2.1 }); }
        if (every(n, 40, 17)) { const f = rnd(150, 210); tone(f, 2.4, .028, 'sine', t, { on: q, to: f * .62, in: .5, hold: 1.2 }); tone(f * .62, 2.2, .022, 'sine', t + 2.3, { on: q, to: f * 1.1, in: .4, hold: 1 }); }
        const m = [62, 62, 65, 64, 62, 60, 57, 0, 57, 60, 62, 65, 64, 60, 62, 0, 69, 69, 67, 65, 67, 64, 60, 0, 62, 65, 64, 60, 57, 60, 62, 0][n % 32]; if (m && plays(n, 32, 1, 3)) { tone(hz(m), .46, .011, 'sawtooth', t, { on: q, low: 700, in: .05, hold: .25 }); if (every(n, 4)) tone(hz(50), .9, .012, 'sawtooth', t, { on: q, low: 420, in: .06 }); }
      } },
      print: { noise: ['lowpass', 620, .05, .09, .85], beat: .5, on(n, t, q) { // waves on the shore, a koto and a bamboo fountain
        if (every(n, 46, 20)) { tone(430, .09, .09, 'triangle', t, { on: q, to: 330 }); hiss(.05, .05, 900, t, q); }
        if (!plays(n, 8, 5, 8)) return; const scale = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74], busy = n % 8 === 0 || Math.random() < .33; if (!busy) return;
        this.at = Math.max(0, Math.min(9, (this.at ?? 4) + any([-2, -1, -1, 1, 1, 2]))); const m = scale[this.at]; tone(hz(m), 1.5, .03, 'triangle', t, { on: q, low: 2600, in: .003 }); tone(hz(m + 12), .5, .009, 'sine', t, { on: q }); if (n % 8 === 0) tone(hz(m - 12), 2, .022, 'triangle', t, { on: q, low: 900 }); if (Math.random() < .2) tone(hz(scale[Math.min(9, this.at + 1)]), .9, .02, 'triangle', t + .12, { on: q, low: 2400 });
      } },
    };
    function world(name) { // fade to another background
      const t = now(); if (bed) { const b = bed; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + .8); for (const s of b.stop) s.stop(t + .9); setTimeout(() => b.g.disconnect(), 1200); }
      id = KIT[name] ? name : 'classic'; const w = WORLD[id], g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.5); g.connect(amb);
      const [type, f, vol, rate, depth] = w.noise, s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(), l = ac.createOscillator(), d = ac.createGain(); s.buffer = hush(5); s.loop = true; q.type = type; q.frequency.value = f; v.gain.value = vol; l.frequency.value = rate; d.gain.value = vol * depth; l.connect(d).connect(v.gain); s.connect(q).connect(v).connect(g); s.start(t); l.start(t);
      bed = { g, stop: [s, l], w, n: 0, next: t + .6 };
    }
    return {
      play: k => SFX[k]?.(), world, get id() { return id; },
      ahead(until) { if (!bed) return; if (bed.next < now()) bed.next = now() + .05; while (bed.next < until) { bed.w.on(bed.n++, bed.next, bed.g); bed.next += bed.w.beat; } },
      level(all, back) { out.gain.value = (all / 70) ** 2; amb.gain.value = (back / 50) ** 2; },
    };
  }
  window.Sound = { make, WORLDS: Object.keys(KIT) };
})();

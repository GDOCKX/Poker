// Hold'em rules and NPC decisions. No drawing in here, so it also runs in Node for tests.
// A card is 0..51: rank = c >> 2 (0 is a two, 12 is an ace), suit = c & 3 (spades, hearts, diamonds, clubs).
(function (root) {
  const RANKS = '23456789TJQKA', SUITS = '♠♥♦♣';
  const NAMES = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
  const plural = r => NAMES[r] + (r === 4 ? 'es' : 's');
  const cardText = c => (RANKS[c >> 2] === 'T' ? '10' : RANKS[c >> 2]) + SUITS[c & 3];

  // ---------- Hand scoring ----------
  const straightTop = m => {
    for (let r = 12; r >= 4; r--) if (((m >> (r - 4)) & 31) === 31) return r;
    return (m & 0x100f) === 0x100f ? 3 : -1; // ace to five
  };
  const pack = (cat, k) => {
    let s = cat;
    for (let i = 0; i < 5; i++) s = s * 13 + (k[i] || 0);
    return s;
  };
  // Any 5 to 7 cards to one number; the higher number wins and equal numbers split.
  function score(cards) {
    const n = new Array(13).fill(0), sm = [0, 0, 0, 0], sc = [0, 0, 0, 0];
    let m = 0;
    for (const c of cards) { const r = c >> 2, s = c & 3; n[r]++; sm[s] |= 1 << r; sc[s]++; m |= 1 << r; }
    const tops = (mask, k, skip = []) => {
      const o = [];
      for (let r = 12; r >= 0 && o.length < k; r--) if (mask >> r & 1 && !skip.includes(r)) o.push(r);
      return o;
    };
    const f = sc.findIndex(x => x >= 5);
    if (f >= 0) { const t = straightTop(sm[f]); if (t >= 0) return pack(8, [t]); }
    const by = k => { const o = []; for (let r = 12; r >= 0; r--) if (n[r] === k) o.push(r); return o; };
    const q = by(4), t = by(3), p = by(2);
    if (q.length) return pack(7, [q[0], ...tops(m, 1, [q[0]])]);
    if (t.length && (t.length > 1 || p.length)) return pack(6, [t[0], Math.max(t[1] ?? -1, p[0] ?? -1)]);
    if (f >= 0) return pack(5, tops(sm[f], 5));
    const st = straightTop(m);
    if (st >= 0) return pack(4, [st]);
    if (t.length) return pack(3, [t[0], ...tops(m, 2, [t[0]])]);
    if (p.length > 1) return pack(2, [p[0], p[1], ...tops(m, 1, [p[0], p[1]])]);
    if (p.length) return pack(1, [p[0], ...tops(m, 3, [p[0]])]);
    return pack(0, tops(m, 5));
  }
  function describe(s) {
    const k = [];
    for (let i = 0; i < 5; i++) { k.unshift(s % 13); s = Math.floor(s / 13); }
    const cap = NAMES[k[0]];
    return [
      () => `${cap[0].toUpperCase() + cap.slice(1)} high`,
      () => `Pair of ${plural(k[0])}`,
      () => `Two pair, ${plural(k[0])} and ${plural(k[1])}`,
      () => `Three ${plural(k[0])}`,
      () => `Straight to the ${cap}`,
      () => `Flush, ${cap} high`,
      () => `Full house, ${plural(k[0])} over ${plural(k[1])}`,
      () => `Four ${plural(k[0])}`,
      () => k[0] === 12 ? 'Royal flush' : `Straight flush to the ${cap}`,
    ][s]();
  }
  function bestFive(cards) {
    const want = score(cards), n = cards.length;
    if (n <= 5) return cards.slice();
    for (let a = 0; a < n; a++) for (let b = n === 7 ? a + 1 : a; b < n; b++) {
      const five = cards.filter((_, i) => i !== a && i !== b);
      if (five.length === 5 && score(five) === want) return five;
    }
    return cards.slice(0, 5);
  }
  // A whole number from 0 to n-1 from the system's cryptographic generator. No seed, nothing to predict.
  // Values above the last full multiple of n are thrown away, so every result is exactly as likely.
  const word = new Uint32Array(1);
  function fair(n) {
    const lim = Math.floor(2 ** 32 / n) * n;
    do crypto.getRandomValues(word); while (word[0] >= lim);
    return word[0] % n;
  }
  function newDeck() { // Fisher-Yates over a fresh 52-card deck every hand
    const d = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = fair(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  // Casino tournament "dead button": the big blind always moves on by one player and nobody pays it twice in a row
  // or skips it. The small blind and button follow behind it, even onto a seat that just emptied.
  function positions(prev, stacks) {
    const n = stacks.length, step = (s, d) => { do s = (s + d + n) % n; while (!stacks[s]); return s; };
    const two = stacks.filter(x => x).length === 2;
    if (!prev) { let b = fair(n); while (!stacks[b]) b = fair(n); const sb = two ? b : step(b, 1); return { button: b, sbSeat: sb, bbSeat: step(sb, 1) }; }
    const bbSeat = step(prev.bbSeat, 1);
    if (two) { const o = step(bbSeat, 1); return { button: o, sbSeat: o, bbSeat }; } // heads-up: the button is the small blind
    const sbSeat = prev.bbSeat; let button = prev.sbSeat;
    if (button === bbSeat || button === sbSeat) button = step(sbSeat, -1);
    return { button, sbSeat, bbSeat };
  }

  // ---------- One hand, from blinds to payout ----------
  class Hand {
    // stacks: chips per seat, 0 for an empty seat. button: seat index with chips.
    constructor({ stacks, button, sbSeat, bbSeat, sb, bb, deck }) {
      this.n = stacks.length; this.button = button; this.sb = sb; this.bb = bb;
      this.deck = deck ? deck.slice() : newDeck();
      this.p = stacks.map(s => ({ stack: s, in: s > 0, folded: s <= 0, allin: false, bet: 0, total: 0, hole: [], acted: false, actedAt: 0 }));
      this.board = []; this.street = 0; this.cur = 0; this.lastRaise = bb; this.raises = 0; this.aggressor = -1; this.lead = -1; this.preRaised = false;
      const live = this.p.filter(p => p.in).length;
      this.sbSeat = sbSeat ?? (live === 2 ? button : this.next(button)); // may be an empty seat: then no small blind
      this.bbSeat = bbSeat ?? this.next(this.sbSeat);
      if (this.p[this.sbSeat].in) this.put(this.sbSeat, sb); this.put(this.bbSeat, bb);
      this.cur = bb;
      this.order = [];
      for (let i = 0, s = button; i < live; i++) { s = this.next(s); this.order.push(s); }
      for (let r = 0; r < 2; r++) for (const s of this.order) this.p[s].hole.push(this.deck.pop());
      this.turn = this.find(this.bbSeat);
    }
    next(s) { do s = (s + 1) % this.n; while (!this.p[s].in); return s; }
    put(s, amt) {
      const p = this.p[s], a = Math.min(amt, p.stack);
      p.stack -= a; p.bet += a; p.total += a;
      if (!p.stack) p.allin = true;
      return a;
    }
    get pot() { return this.p.reduce((a, p) => a + p.total, 0); }
    get left() { return this.p.filter(p => !p.folded).length; }
    canAct(s) { const p = this.p[s]; return p.in && !p.folded && !p.allin; }
    find(from) { // next seat that owes a decision, or -1 when the round is closed
      if (this.left < 2) return -1;
      const act = this.p.filter((_, i) => this.canAct(i));
      if (!act.length) return -1;
      if (act.length === 1) {
        const others = Math.max(...this.p.filter(p => p !== act[0] && !p.folded).map(p => p.bet));
        if (act[0].bet >= others) return -1;
      }
      for (let i = 1; i <= this.n; i++) {
        const s = (from + i) % this.n, p = this.p[s];
        if (this.canAct(s) && (!p.acted || p.bet < this.cur)) return s;
      }
      return -1;
    }
    legal() {
      const s = this.turn, p = this.p[s], max = p.bet + p.stack;
      const rivals = this.p.some((_, i) => i !== s && this.canAct(i));
      const open = !p.acted || this.cur - p.actedAt >= this.lastRaise;
      return {
        toCall: Math.min(p.stack, this.cur - p.bet), canCheck: p.bet >= this.cur,
        canRaise: rivals && open && max > this.cur,
        minTo: Math.min(max, this.cur + this.lastRaise), maxTo: max,
      };
    }
    // kind: 'fold' | 'check' | 'call' | 'raise' (to is the total bet this round)
    act(kind, to) {
      const s = this.turn, p = this.p[s], L = this.legal();
      if (kind === 'check' && !L.canCheck) throw Error('cannot check');
      if (kind === 'raise' && !L.canRaise) kind = L.canCheck ? 'check' : 'call';
      let paid = 0, was = this.cur;
      if (kind === 'fold') p.folded = true;
      else if (kind === 'call') paid = this.put(s, L.toCall);
      else if (kind === 'raise') {
        to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(to)));
        paid = this.put(s, to - p.bet);
        const by = p.bet - this.cur;
        if (by >= this.lastRaise) this.lastRaise = by;
        this.cur = p.bet; this.raises++; this.aggressor = s;
        if (!this.street) this.preRaised = true;
      }
      p.acted = true; p.actedAt = this.cur;
      this.turn = this.find(s);
      return { seat: s, kind, paid, to: p.bet, allin: p.allin, opened: kind === 'raise' && was === 0 };
    }
    // Close the betting round: give back a bet nobody matched.
    settle() {
      const o = this.p.map((p, i) => [p.bet, i]).sort((a, b) => b[0] - a[0]);
      const extra = o[0][0] - (o[1] ? o[1][0] : 0);
      let refund = null;
      if (extra > 0) {
        const p = this.p[o[0][1]];
        p.stack += extra; p.bet -= extra; p.total -= extra; p.allin = p.stack === 0;
        refund = { seat: o[0][1], amount: extra };
      }
      return refund;
    }
    deal() { // next street
      for (const p of this.p) { p.bet = 0; p.acted = false; p.actedAt = 0; }
      this.lead = this.aggressor; // who bet last on the street before
      this.cur = 0; this.lastRaise = this.bb; this.raises = 0; this.aggressor = -1; this.street++;
      this.deck.pop();
      const c = [];
      for (let i = 0; i < (this.street === 1 ? 3 : 1); i++) c.push(this.deck.pop());
      this.board.push(...c);
      this.turn = this.find(this.button);
      return c;
    }
    pots() {
      const alive = this.p.filter(p => !p.folded), lv = [...new Set(alive.map(p => p.total))].sort((a, b) => a - b), out = [];
      let prev = 0;
      lv.forEach((l, k) => {
        const top = k === lv.length - 1 ? Infinity : l;
        const amount = this.p.reduce((a, p) => a + Math.max(0, Math.min(p.total, top) - prev), 0);
        const who = this.p.map((p, i) => i).filter(i => !this.p[i].folded && this.p[i].total >= l);
        const last = out[out.length - 1];
        if (last && last.who.length === who.length) last.amount += amount;
        else if (amount) out.push({ amount, who });
        prev = l;
      });
      return out;
    }
    // Showdown order: the last player to bet on the river first, else the first seat left of the button.
    // With anyone all in, every hand is turned up. Otherwise a beaten hand may be mucked unseen.
    showOrder() {
      const o = this.order.filter(i => !this.p[i].folded), k = Math.max(0, o.indexOf(this.aggressor)), turn = [...o.slice(k), ...o.slice(0, k)];
      const all = turn.some(i => this.p[i].allin); let best = -1;
      return turn.map(seat => { const s = score([...this.p[seat].hole, ...this.board]), show = all || s >= best; best = Math.max(best, s); return { seat, show }; });
    }
    finish() {
      const showdown = this.left > 1, scores = {}, won = this.p.map(() => 0);
      if (showdown) this.p.forEach((p, i) => { if (!p.folded) scores[i] = score([...p.hole, ...this.board]); });
      const pots = this.pots().map(pot => {
        let win = pot.who;
        if (showdown) { const b = Math.max(...pot.who.map(i => scores[i])); win = pot.who.filter(i => scores[i] === b); }
        win = this.order.filter(i => win.includes(i)); // odd chips go left of the button first
        const each = Math.floor(pot.amount / win.length); let odd = pot.amount - each * win.length;
        for (const i of win) { const a = each + (odd-- > 0 ? 1 : 0); won[i] += a; this.p[i].stack += a; }
        return { amount: pot.amount, win, contested: pot.who.length > 1 };
      });
      return { showdown, scores, pots, won };
    }
  }

  // ---------- NPC thinking ----------
  // Starting hands ranked 0 (worst) to 1 (best).
  const PF = (() => {
    const raw = (a, b, suited) => {
      const hi = Math.max(a, b), lo = Math.min(a, b), v = r => [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 10][r];
      if (hi === lo) return Math.max(5, v(hi) * 2) + hi * .01;
      const gap = hi - lo - 1;
      return v(hi) + (suited ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap > 3 ? 1 : 0) + (gap < 2 && hi < 10 ? 1 : 0) + lo * .12;
    };
    const all = [];
    for (let i = 0; i < 52; i++) for (let j = 0; j < i; j++) all.push([raw(i >> 2, j >> 2, (i & 3) === (j & 3)), i * 52 + j]);
    all.sort((x, y) => x[0] - y[0]);
    const t = new Float32Array(2704);
    for (let i = 0; i < all.length;) {
      let j = i; while (j < all.length && all[j][0] === all[i][0]) j++;
      for (let k = i; k < j; k++) t[all[k][1]] = (i + j) / 2 / all.length;
      i = j;
    }
    return (a, b) => t[a > b ? a * 52 + b : b * 52 + a];
  })();

  // Win chance against `foes` unknown hands, by dealing out random finishes.
  function equity(hole, board, foes, floor = 0, runs = 260, rng = Math.random) {
    const seen = new Set([...hole, ...board]), rest = [];
    for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c);
    let won = 0;
    for (let r = 0; r < runs; r++) {
      let top = rest.length;
      const draw = () => { const j = Math.floor(rng() * top--), c = rest[j]; rest[j] = rest[top]; rest[top] = c; return c; };
      const opp = [];
      for (let f = 0; f < foes; f++) {
        let a, b, tries = 0;
        do { if (tries) top += 2; a = draw(); b = draw(); } while (PF(a, b) < floor && ++tries < 12);
        opp.push([a, b]);
      }
      const full = board.slice(); while (full.length < 5) full.push(draw());
      const me = score([...hole, ...full]); let ties = 1, lost = false;
      for (const o of opp) { const s = score([...o, ...full]); if (s > me) { lost = true; break; } if (s === me) ties++; }
      if (!lost) won += 1 / ties;
    }
    return won / runs;
  }

  // Share of the pot each of these known hands wins on average, all played to the river.
  // A null hand is unknown and dealt at random. Counts every finish from the flop on; samples before the flop or with unknowns.
  function chances(hands, board, runs = 6000) {
    const known = hands.filter(Boolean), blind = hands.length - known.length, seen = new Set([...known.flat(), ...board]), rest = [], sum = hands.map(() => 0); let n = 0;
    for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c);
    const count = (extra, dealt = hands) => {
      const s = dealt.map(h => score([...h, ...board, ...extra])), b = Math.max(...s), k = s.filter(x => x === b).length;
      s.forEach((x, i) => { if (x === b) sum[i] += 1 / k; }); n++;
    };
    if (blind) for (let r = 0; r < runs; r++) {
      const more = 5 - board.length, need = more + blind * 2;
      for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
      let at = more; count(rest.slice(0, more), hands.map(h => h || [rest[at++], rest[at++]]));
    }
    else if (board.length === 5) count([]);
    else if (board.length === 4) for (const c of rest) count([c]);
    else if (board.length === 3) for (let i = 0; i < rest.length; i++) for (let j = 0; j < i; j++) count([rest[i], rest[j]]);
    else for (let r = 0; r < runs; r++) {
      for (let k = 0; k < 5; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
      count(rest.slice(0, 5));
    }
    return sum.map(x => x / n);
  }

  // Public reputation per seat, 0 (only bets the goods) to 1 (always firing). Built from actions everyone saw.
  const newReads = n => new Array(n).fill(.3);
  const noteAction = (reads, s, kind) => { reads[s] += ((kind === 'raise' ? 1 : 0) - reads[s]) * .07; };
  const noteShown = (reads, s, bluff) => { reads[s] = bluff ? Math.min(1, reads[s] + .2) : Math.max(0, reads[s] - .12); }; // cards turned up after betting
  const isBluff = (hole, board) => board.length < 3 ? PF(hole[0], hole[1]) < .75 : hasNothing(hole, board);
  const hasNothing = (hole, board) => board.length >= 3 && Math.floor(score([...hole, ...board]) / 371293) <= (board.length === 5 ? Math.floor(score(board) / 371293) : new Set(board.map(c => c >> 2)).size < board.length ? 1 : 0);

  // How promising an unfinished hand is: flush draw .9, open straight draw .8, gutshot .4.
  function draw(hole, board) {
    if (board.length < 3 || board.length > 4) return 0;
    const all = [...hole, ...board];
    for (const c of hole) if (all.filter(x => (x & 3) === (c & 3)).length === 4) return .9;
    const bits = a => a.reduce((m, c) => m | 1 << (c >> 2), 0), m = bits(all), b = bits(board); let outs = 0;
    if (straightTop(m) >= 0) return 0;
    for (let r = 0; r < 13; r++) if (straightTop(m | 1 << r) >= 0 && straightTop(b | 1 << r) < 0) outs++;
    return outs > 1 ? .8 : outs ? .4 : 0;
  }

  // What a seat may know: its own cards, the board and the betting. Never another hand.
  function viewOf(h, s, reads) {
    const p = h.p[s], after = h.order.indexOf(s) / Math.max(1, h.order.length - 1);
    return {
      hole: p.hole.slice(), board: h.board.slice(), ...h.legal(), pot: h.pot, stack: p.stack, bet: p.bet, cur: h.cur, bb: h.bb,
      foes: h.left - 1, table: h.order.length, raises: h.raises, preRaised: h.preRaised, late: after, invested: p.total,
      led: h.lead === s, quiet: h.street > 1 && h.lead < 0, image: reads && h.aggressor >= 0 ? reads[h.aggressor] : .3,
    };
  }
  // who: { loose, aggr, bluff, sticky } each 0..1. skill: 0 easy, 1 normal, 2 tough.
  function decide(v, who, skill = 1, rng = Math.random) {
    // Tough players keep their style but play it with more discipline; easy ones call too much and rarely push.
    const lean = (x, to, k) => x + (to - x) * k;
    if (skill === 2) who = { loose: lean(who.loose, .3, .6), aggr: lean(who.aggr, .95, .7), bluff: lean(who.bluff, .25, .6), sticky: who.sticky * .3 };
    if (skill === 0) who = { ...who, aggr: who.aggr * .6 };
    const noise = [.17, .07, .025][skill], jit = (rng() + rng() - 1) * noise;
    const step = Math.max(5, Math.round(v.bb / 20) * 5), round = x => Math.round(x / step) * step;
    const raiseTo = x => {
      let to = Math.max(v.minTo, round(x));
      if (to > v.maxTo * .75) to = v.maxTo; // committed anyway
      return { kind: 'raise', to };
    };
    const passive = () => v.canCheck ? { kind: 'check' } : { kind: 'fold' };
    const stay = () => v.canCheck ? { kind: 'check' } : { kind: 'call' };

    if (!v.board.length) {
      const wide = [2.4, 2.4, 2.4, 1.7, 1.35, 1.15, 1, .92][v.table] || 1;
      let range = Math.min(.95, (.14 + who.loose * .36) * wide * (.75 + v.late * .5));
      if (skill === 0) range = Math.min(.95, range * 1.35);
      const h = PF(v.hole[0], v.hole[1]) + jit * .5 + (rng() - .5) * .06, depth = (v.stack + v.bet) / v.bb;
      if (depth < 9 && v.canRaise && h > 1 - range * (v.raises ? .6 : 1)) return { kind: 'raise', to: v.maxTo };
      if (!v.raises) {
        if (h > 1 - range) {
          if (v.canRaise && rng() < .25 + who.aggr * .6 + (h > .93 ? .3 : 0)) return raiseTo(v.bb * (2.3 + rng() * 1.2) + (v.pot - v.bb * 1.5) * .8);
          return stay();
        }
        if (v.canCheck) return { kind: 'check' };
        return v.toCall <= v.bb / 2 && h > .35 && rng() < .6 ? { kind: 'call' } : { kind: 'fold' };
      }
      const cost = v.toCall / Math.max(1, v.stack), odds = v.toCall / (v.pot + v.toCall);
      const top = Math.min(.5, .045 * wide * (1 + who.aggr));
      if (v.canRaise && h > 1 - top / Math.max(1, v.raises - 1) && rng() < .55 + who.aggr * .4) return raiseTo(v.cur * (2.6 + rng() * .8));
      if (v.canRaise && v.raises === 1 && rng() < .01 + who.bluff * .16) return raiseTo(v.cur * (2.6 + rng() * .8));
      let call = range * (.85 - .16 * v.raises) * (1 + who.sticky * .5) * (1 - cost * .75) * (odds < .25 ? 1.5 : 1) * (.8 + v.image * .67);
      call = Math.max(call, .05 * wide);
      return h > 1 - call ? stay() : passive();
    }

    // After the flop: estimate the chance to win, then mix. The same hand is not always played the same way.
    const river = v.board.length === 5, wet = draw(v.hole, v.board);
    let eq = equity(v.hole, v.board, v.foes, skill ? (v.preRaised ? .5 : .12) : 0, [140, 260, 420][skill], rng);
    const press = v.toCall / Math.max(1, v.pot - v.toCall);
    // A bet usually means something, but much less from someone who bets all the time.
    if (skill && v.toCall) eq -= Math.min(.13, .05 + press * .08) * (1 + .5 * (v.raises - 1)) * Math.max(.1, 1.45 - v.image * 1.5);
    eq += jit;
    const fair = 1 / (v.foes + 1), good = fair + (1 - fair) * .24, great = fair + (1 - fair) * .55;
    // One set of bet sizes for strong hands and bluffs alike, so the size gives nothing away.
    const size = big => { const x = rng(); return x < .25 || !big && x < .5 ? .35 + rng() * .2 : x < .8 || !big ? .55 + rng() * .3 : x < .95 ? .9 + rng() * .35 : 1.4 + rng() * .6; };
    if (v.canCheck) {
      if (!v.canRaise) return { kind: 'check' };
      if (eq > good) return rng() < .45 + who.aggr * .47 ? raiseTo(v.cur + v.pot * size(eq > great)) : { kind: 'check' };
      // Bluff: likelier to carry on a story, after everyone checked, with a draw, or against few players.
      const story = v.led ? 1.7 : v.quiet ? 1.35 : .75;
      let p = (.045 + who.bluff * .5) * story * (1 + wet * .8) / v.foes ** 1.1;
      if (eq > fair) p *= .4; // some showdown value: rather check
      if (rng() < Math.min(.75, p)) return raiseTo(v.cur + v.pot * size(true));
      return { kind: 'check' };
    }
    const odds = v.toCall / (v.pot + v.toCall);
    if (v.canRaise && eq > great && v.raises < 4 && rng() < .25 + who.aggr * .5) return raiseTo(v.cur + (v.pot + v.toCall) * (.55 + rng() * .5));
    if (v.canRaise && eq <= good && v.raises < 3 && v.cur < v.stack * .4) { // bluff raise
      if (rng() < (.012 + who.bluff * .13) * (1 + wet * 1.5) / v.foes / v.raises) return raiseTo(v.cur + (v.pot + v.toCall) * (.55 + rng() * .5));
    }
    // Float: call one bet with little, planning to take the pot away later.
    if (!river && v.foes === 1 && press < .85 && v.toCall < v.stack * .25 && rng() < .03 + who.bluff * .16) return stay();
    // Calls are a probability around the break-even price, not a hard line.
    const margin = .035 - who.sticky * .13 - (skill ? 0 : .08) - (river ? 0 : .02), soft = .035 + who.bluff * .02 + (skill ? 0 : .02);
    return rng() < 1 / (1 + Math.exp((odds + margin - eq) / soft)) ? stay() : passive();
  }

  const api = { RANKS, SUITS, cardText, score, describe, bestFive, chances, newDeck, fair, positions, Hand, equity, decide, viewOf, newReads, noteAction, noteShown, isBluff, draw, PF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Poker = api;
})(typeof self !== 'undefined' ? self : globalThis);

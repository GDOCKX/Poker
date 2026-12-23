// The career (bankroll, tables, bosses) and what every opponent remembers about you. No drawing in here.
(function (root) {
  // look: art style. foes, skill: the tournament. fee: to enter it. bossFee: to play the boss one on one, winner takes both.
  const TABLES = [
    { look: 'classic', foes: 3, skill: 0, fee: 100, boss: 'Sal', bossFee: 200, bossSkill: 1 },
    { look: 'voxel', foes: 4, skill: 1, fee: 200, boss: 'Ember', bossFee: 400, bossSkill: 1 },
    { look: 'noir', foes: 5, skill: 1, fee: 500, boss: 'Mr. Ash', bossFee: 1000, bossSkill: 2 },
    { look: 'sea', foes: 5, skill: 2, fee: 1000, boss: 'Admiral Thorn', bossFee: 2000, bossSkill: 2 },
    { look: 'print', foes: 6, skill: 2, fee: 2000, boss: 'The Shogun', bossFee: 5000, bossSkill: 2 },
  ];
  const START = 500, KEY = 'holdem-career-1', count = x => Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
  const prizes = (fee, players) => (players < 3 ? [1] : players < 5 ? [.65, .35] : [.5, .3, .2]).map(p => Math.round(fee * players * p / 10) * 10);

  function career(store) {
    const fresh = () => ({ bank: START, debt: 0, won: TABLES.map(() => 0), beaten: TABLES.map(() => 0), played: 0, best: START });
    let s = fresh();
    try { const o = JSON.parse(store.getItem(KEY)); if (o && Array.isArray(o.won) && Array.isArray(o.beaten)) s = { bank: count(o.bank), debt: count(o.debt), won: TABLES.map((_, i) => count(o.won[i])), beaten: TABLES.map((_, i) => count(o.beaten[i])), played: count(o.played), best: count(o.best) }; } catch { }
    const keep = () => { try { store.setItem(KEY, JSON.stringify(s)); } catch { } };
    const open = t => t === 0 || s.beaten[t - 1] > 0, bossOpen = t => open(t) && s.won[t] > 0;
    const cost = (t, boss) => boss ? TABLES[t].bossFee : TABLES[t].fee, can = (t, boss) => (boss ? bossOpen(t) : open(t)) && s.bank >= cost(t, boss);
    return {
      get s() { return s; }, open, bossOpen, cost, can,
      get next() { const i = s.beaten.findIndex(b => !b); return i < 0 ? TABLES.length - 1 : i; }, get champion() { return s.beaten.every(b => b); },
      enter(t, boss) { if (!can(t, boss)) return false; s.bank -= cost(t, boss); s.played++; keep(); return true; },
      finish(t, boss, place) { // pays out, and says what it opened
        const pay = prizes(cost(t, boss), boss ? 2 : TABLES[t].foes + 1)[place - 1] || 0, back = Math.min(s.debt, pay), first = place === 1 && !(boss ? s.beaten : s.won)[t];
        s.debt -= back; s.bank += pay - back; s.best = Math.max(s.best, s.bank); if (place === 1) (boss ? s.beaten : s.won)[t]++; keep(); return { pay, back, first };
      },
      broke: () => s.bank < TABLES[0].fee, borrow() { const x = TABLES[0].fee - s.bank; if (x > 0) { s.bank += x; s.debt += x; keep(); } return x; }, // Rosa never leaves you without a seat
      reset() { s = fresh(); keep(); },
    };
  }

  // One entry per opponent: what you know of them, what they think of your bets (read), and how sore they are (grudge).
  const RKEY = 'holdem-rivals-1', SEEN = { n: 0, vpip: 0, acts: 0, raises: 0, shows: 0, won: 0, bluffs: 0, tells: 0, tellBluff: 0, tellReal: 0 }, unit = (x, d) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : d;
  function memory(store) {
    let all = {}; const make = (o = {}) => ({ games: count(o.games), youOut: count(o.youOut), themOut: count(o.themOut), read: unit(o.read, .3), grudge: unit(o.grudge, 0), seen: Object.fromEntries(Object.keys(SEEN).map(k => [k, count(o.seen?.[k])])) });
    try { const o = JSON.parse(store.getItem(RKEY)); if (o && typeof o === 'object') for (const n in o) all[n] = make(o[n]); } catch { }
    const of = n => all[n] ||= make(), sore = (n, x) => { const r = of(n); r.grudge = Math.min(1, r.grudge + x); };
    return {
      of, keep() { try { store.setItem(RKEY, JSON.stringify(all)); } catch { } },
      meet(n) { const r = of(n); r.games++; r.grudge *= .9; r.read = .3 + (r.read - .3) * .7; return r; }, // time heals a little
      hurt: n => sore(n, .3), fooled: n => sore(n, .25), knockedOut(n) { of(n).themOut++; sore(n, .45); }, revenge(n) { const r = of(n), had = r.grudge > .35; r.youOut++; r.grudge *= .25; return had; }, evened(n) { of(n).grudge *= .7; },
      saw(n, kind) { const r = of(n); r.read += ((kind === 'raise' ? 1 : 0) - r.read) * .07; }, shown(n, bluff) { const r = of(n); r.read = bluff ? Math.min(1, r.read + .2) : Math.max(0, r.read - .12); },
      forget() { for (const n in all) delete all[n]; try { store.removeItem(RKEY); } catch { } },
    };
  }
  const api = { TABLES, START, prizes, career, memory }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Career = api;
})(typeof self !== 'undefined' ? self : globalThis);

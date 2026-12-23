// Your lifetime numbers and trophies, kept in this browser. No drawing in here.
(function (root) {
  const P = root.Poker || (typeof require !== 'undefined' ? require('./engine.js') : null), CAT = 371293;
  const EMPTY = { hands: 0, played: 0, won: 0, shows: 0, showsWon: 0, bluffs: 0, bigPot: 0, best: 0, knockouts: 0, games: 0, titles: 0, got: {} };
  // e: what just happened. s: totals including it.
  const TROPHIES = [
    ['first', 'First pot', 'Win a hand', e => e.won],
    ['air', 'Nothing at all', 'Win 10 big blinds or more on a bluff', e => e.bluff && e.pot >= e.bb * 10],
    ['face', 'Told you so', 'Show the table a bluff', e => e.showed],
    ['hero', 'I see you', "Call a bluff on the river and win", e => e.hero],
    ['straight', 'In a row', 'Win a showdown with a straight or better', e => e.won && e.score >= 4 * CAT],
    ['house', 'Full house', 'Win a showdown with a full house or better', e => e.won && e.score >= 6 * CAT],
    ['quads', 'Four of them', 'Win a showdown with four of a kind or better', e => e.won && e.score >= 7 * CAT],
    ['sflush', 'Once in a lifetime', 'Win a showdown with a straight flush', e => e.won && e.score >= 8 * CAT],
    ['ko', 'Out you go', 'Knock an opponent out', e => e.knockouts > 0],
    ['two', 'Two in one', 'Knock out two opponents in one hand', e => e.knockouts > 1],
    ['big', 'Heavy pockets', 'Win a pot of 5,000 or more', e => e.won && e.pot >= 5000],
    ['hundred', 'Regular', 'Play 100 hands', (e, s) => s.hands >= 100],
    ['title', 'Last one sitting', 'Win a tournament against at least three opponents', e => e.title && e.foes >= 3],
    ['tough', 'Tough room', 'Win a tournament on Tough against at least three opponents', e => e.title && e.foes >= 3 && e.skill === 2],
    ['brink', 'Back from the brink', 'Win a tournament after falling below five big blinds', e => e.title && e.low],
    ['clean', 'One bullet', 'Win a tournament against at least three without buying back in', e => e.title && e.foes >= 3 && !e.buys],
    ['boss', 'New management', 'Beat a career boss', e => e.title && e.boss],
    ['champ', 'Champion', 'Beat all five career bosses', e => e.title && e.boss && e.champion],
  ];
  function club(store, key = 'holdem-club-1') {
    let s = { ...EMPTY, got: {} };
    try { const o = JSON.parse(store.getItem(key)); if (o && typeof o === 'object') s = { ...s, ...o, got: { ...o.got } }; } catch { }
    const add = e => {
      if (e.hand) {
        s.hands++; if (e.played) s.played++; if (e.won) { s.won++; s.bigPot = Math.max(s.bigPot, e.pot); if (e.bluff) s.bluffs++; }
        if (e.score != null) { s.shows++; if (e.won) { s.showsWon++; s.best = Math.max(s.best, e.score); } } s.knockouts += e.knockouts || 0;
      }
      if (e.start) s.games++; if (e.title) s.titles++;
      const fresh = TROPHIES.filter(([id, , , test]) => !s.got[id] && test(e, s)); for (const t of fresh) s.got[t[0]] = 1;
      try { store.setItem(key, JSON.stringify(s)); } catch { } return fresh;
    };
    return { add, get s() { return s; }, TROPHIES };
  }
  // What the table has seen of one opponent, in words. Needs a few hands before it says anything.
  function style(o) {
    if (o.n < 8) return 'Too early to tell';
    const loose = o.vpip / o.n, wild = o.raises / Math.max(1, o.acts);
    return `${loose > .42 ? 'Plays many hands' : loose < .24 ? 'Picks hands carefully' : 'Plays a fair share of hands'} and ${wild > .3 ? 'bets hard' : wild < .14 ? 'mostly calls' : 'mixes bets and calls'}`;
  }
  // A hint for the hand in front of you, from what you can see.
  function advise(v) {
    const pct = x => Math.round(x * 100) + '%', need = v.toCall / Math.max(1, v.pot + v.toCall), fair = 1 / (v.foes + 1);
    if (!v.board.length) {
      const top = 1 - P.PF(v.hole[0], v.hole[1]), open = Math.min(.75, [2.6, 2.6, 2.6, 1.8, 1.4, 1.2, 1, .9][v.table] * (.16 + v.late * .12)), rank = top > .5 ? "This is in the weaker half of starting hands." : `This is a top ${pct(Math.max(.01, top))} starting hand.`;
      if (!v.raises) return top < open ? `${rank} Good enough to raise to about ${Math.round(v.bb * 2.5 + v.pot - v.bb * 1.5)}.` : v.canCheck ? `${rank} Check and see the flop for free.` : `${rank} Fold it and wait for better.`;
      const share = v.toCall / Math.max(1, v.stack), call = open * .6 * (1 - share * .75); return top < open * .18 ? `${rank} Strong enough to raise again.` : top < call ? `${rank} Fine to call ${v.toCall}.` : v.canCheck ? `${rank} Check.` : `${rank} Not enough against a raise. Fold.`;
    }
    let eq = P.equity(v.hole, v.board, v.foes, v.preRaised ? .5 : .12, 700); const outs = P.draw(v.hole, v.board);
    if (v.toCall) eq = Math.max(.01, eq - Math.min(.1, .04 + v.toCall / Math.max(1, v.pot) * .07));
    const say = `You win about ${pct(eq)} of the time against ${v.foes === 1 ? 'likely hands' : `${v.foes} likely hands`}.`, good = fair + (1 - fair) * .24;
    if (v.canCheck) return eq > good ? `${say} You are probably ahead: bet about ${Math.round(v.pot * .6 / 5) * 5}.` : `${say} ${outs > .5 ? 'You have a strong draw, so a bluff is an option. Otherwise check.' : 'Check.'}`;
    const cost = `The call costs ${pct(need)} of the final pot.`;
    return eq > Math.max(good, need + .18) ? `${say} ${cost} Raise, or at least call.` : eq > need + .02 ? `${say} ${cost} Calling pays off.` : `${say} ${cost} Fold, unless you want to bluff.`;
  }
  const api = { club, style, advise }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Club = api;
})(typeof self !== 'undefined' ? self : globalThis);

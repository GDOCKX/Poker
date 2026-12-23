// Runs the game: turns, buttons, talk, sound and saving.
{
  const $ = id => document.getElementById(id), P = window.Poker, START = 2000, KEY = 'holdem-save-1';
  const num = n => n.toLocaleString('en-US'), pick = a => a[Math.floor(Math.random() * a.length)];
  const YOU = { name: 'You', style: 'player', skin: '#d9a27c', hair: '#3a2219', top: '#d9853b', chair: '#5a2430' };
  // loose: how many hands they play. aggr: raises over calls. bluff, sticky: hates folding. show: chance to turn up a bluff, or a real hand, after everyone folds.
  const CAST = [
    { name: 'Mabel', habit: 'face', habitText: 'touches the glasses', temper: 0.3, style: 'granny', skin: '#f0c4a4', hair: '#e9e4e0', top: '#8a5fa0', wide: .95, loose: .1, aggr: .3, bluff: .05, sticky: .2, show: [0.05, 0.6], talk: { showBluff: ['Forgive me, dears.'], showGood: ['See? I never fib.'], sawBluff: ['Oh my, you naughty thing.'], sawGood: ['Honest as the day, dear.'], raise: ["I've got the goods, dear."], allin: ['Oh, why not. All of it.'], fold: ['Not with these, sweetheart.', "I'll sit this one out."], win: ['Thank you, dears.', 'That pays for the yarn.'], lose: ['Well, I never.'] } },
    { name: 'Duke', habit: 'hat', habitText: 'reaches for the hat', temper: 0.8, style: 'cowboy', skin: '#c98d63', hair: '#6b3f22', top: '#3f5f8f', shirt: '#eadfca', wide: 1.1, loose: .75, aggr: .8, bluff: .5, sticky: .4, show: [0.45, 0.3], talk: { showBluff: ['Not a dang thing!'], showGood: ['Told ya, partner.'], sawBluff: ['You sly dog!'], sawGood: ['Glad I got off that horse.'], raise: ["Let's make it interesting.", 'Costs more to stay, partner.'], allin: ['The whole ranch!'], fold: ['This horse is dead.'], win: ['Yeehaw!', 'Come to papa.'], lose: ['Dang river.'] } },
    { name: 'Vera', habit: 'lean', habitText: 'leans back', temper: 0.3, style: 'bob', skin: '#e8b795', hair: '#1f1a24', top: '#262330', shirt: '#c8403a', wide: .92, loose: .32, aggr: .8, bluff: .3, sticky: .1, show: [0.12, 0.25], talk: { showBluff: ['Remember this.'], showGood: ['You were right to fold.'], sawBluff: ['Interesting. I will remember that.'], sawGood: ['Good fold, then.'], raise: ['Raise.', 'You look nervous.'], allin: ['All in. Your move.'], fold: ['Next.'], win: ['As expected.', 'Predictable.'], lose: ['Hm. Noted.'] } },
    { name: 'Otto', habit: 'drum', habitText: 'drums on the table', temper: 0.4, style: 'beard', bald: true, skin: '#eab08c', hair: '#b5532a', top: '#4b7f6b', wide: 1.2, loose: .8, aggr: .1, bluff: .05, sticky: .95, show: [0.3, 0.4], talk: { showBluff: ['Ha! Nothing!'], showGood: ['Look, look!'], sawBluff: ['Ach! I should have paid!'], sawGood: ['Ha, I believed you.'], raise: ['Even I raise with this one.'], allin: ['Ach, all of it!'], call: ['I want to see it.', 'I pay, I pay.'], fold: ['No, no, no.'], win: ['Ha! Wunderbar!'], lose: ['I had to look.'] } },
    { name: 'Kit', habit: 'hat', habitText: 'scratches under the hat', temper: 0.9, style: 'beanie', skin: '#8a5a3c', hair: '#1d1512', top: '#c8553d', loose: .95, aggr: 1, bluff: .8, sticky: .5, show: [0.65, 0.15], talk: { showBluff: ['Pure air, baby!'], showGood: ['For once, real.'], sawBluff: ['Okay, respect!'], sawGood: ['Yawn. You always have it.'], raise: ['Boom.', 'Again!', 'Too slow!'], allin: ['Send it!'], fold: ['Boring.'], win: ["Let's go!", 'Too easy.'], lose: ['Worth it.'] } },
    { name: 'June', habit: 'glance', habitText: 'looks away', temper: 0.5, style: 'curls', skin: '#7d4c33', hair: '#3b1a16', top: '#c2477f', wide: .95, loose: .45, aggr: .55, bluff: .45, sticky: .3, show: [.3, .3], talk: { showBluff: ['Smile, it was nothing.'], showGood: ['I did warn you, sugar.'], sawBluff: ['Ooh, you are trouble.'], sawGood: ['Mm-hm. Thought so.'], raise: ['Let me sweeten that.', 'Catch me if you can.'], allin: ['Everything on this tune!'], call: ['I like this song.'], fold: ['Not my rhythm.'], win: ['Smooth as jazz.', 'Sing it with me!'], lose: ['Off key, that one.'] } },
  ];
  // One waits at every career table. Their habit is small, and less honest than the others'.
  const BOSSES = [
    { name: 'Sal', habit: 'nod', habitText: 'gives a tiny nod', skin: '#dca27e', hair: '#8f8a86', top: '#23212c', shirt: '#eadfca', wide: 1.25, loose: .4, aggr: .6, bluff: .4, sticky: .3, show: [.2, .4] },
    { name: 'Ember', habit: 'tap', habitText: 'taps one finger', loose: .5, aggr: .85, bluff: .45, sticky: .3, show: [.3, .3] },
    { name: 'Mr. Ash', habit: 'blink', habitText: 'blinks twice', loose: .4, aggr: .8, bluff: .5, sticky: .2, show: [.05, .2] },
    { name: 'Admiral Thorn', habit: 'tilt', habitText: 'tilts the head a little', loose: .5, aggr: .85, bluff: .5, sticky: .2, show: [.15, .3] },
    { name: 'The Shogun', habit: 'swell', habitText: 'takes a deep breath', loose: .5, aggr: .95, bluff: .6, sticky: .2, show: [.1, .2] },
  ].map(b => ({ temper: .25, style: 'boss', boss: true, honest: .5, ...b }));
  const findWho = n => CAST.find(c => c.name === n) || BOSSES.find(c => c.name === n);
  // The dealer speaks after three in ten plays worth talking about, and only about cards everyone has seen.
  const DEALER = 'Rosa', CHATTY = .3, REMARKS = {
    bluff: ['A stone-cold bluff. Nicely done, {n}.', 'Well, {n} had nothing at all. Nice play.'],
    hero: ['What a call, {n}. Nice play.', '{n} saw right through that one.'],
    monster: ['{h}. Nice play, {n}.', "You don't see that every hand. Well played, {n}."],
    beat: ['Ouch, {n}. You were {p} to win {s}.', 'Brutal, {n}. {p} {s}, and still no luck.'],
    bad: ['Ouch, {n}. That was a bad play.', '{n}, you probably thought that would go differently.', 'Only {p} {s}, {n}. That was an expensive look.'],
    air: ['Ouch, {n}. That call needed a hand.', '{n}, you probably thought that would go differently.'],
    lucky: ['Not from the textbook, {n}, but it counts.', '{p} {s}, and it got there. Lucky you, {n}.'],
    big: ['{c} chips. Nice play, {n}.', 'That is a lovely stack, {n}. Nicely played.', '{c} chips to {n}. Somebody is having a good night.'],
    out: ['Good game, {n}. Mind the step on the way out.', 'That is all for {n}. Thank you for playing.'],
  };
  const REPLY = { good: ['Thank you, Rosa.', 'All skill, of course.', 'You flatter me.'], bad: ["Don't remind me.", 'Just deal, Rosa.', 'It looked good at the time.'] };
  // habit: what they tend to do after betting with nothing. temper: how badly a big loss gets to them.
  const HONEST = [.75, .6, .4], FALSE = .12; // how often the habit shows on a bluff (by difficulty), and on a real hand
  const MODES = { tour: 8, turbo: 4, cash: 0, career: 6, duel: 5 };
  const LEVELS = [10, 15, 25, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000];
  let S = null, G = null, run = 0, hand = null, answer = null, quick = 1, tags = [], shown = {}, liveBar = 0;

  // ---------- Sound ----------
  let ac = null, snd = null;
  const set = { vol: 70, auto: false, drama: true, speed: 1.1, look: 'classic', ask: true, cards: 0, amb: 40, last: 'free' }; try { Object.assign(set, JSON.parse(localStorage.getItem('holdem-set-1'))); } catch { }
  let shelf = null; try { shelf = localStorage; } catch { }
  const club = Club.club(shelf);
  const keep = () => { try { localStorage.setItem('holdem-set-1', JSON.stringify(set)); } catch { } snd?.level(set.vol, set.amb); };
  const play = k => { if (set.vol && ac?.state === 'running') snd.play(k); };
  addEventListener('pointerdown', () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); snd = Sound.make(ac); keep(); snd.world(lookId()); } ac.resume(); } catch { } });
  setInterval(() => { if (ac?.state === 'running' && set.vol && set.amb) snd.ahead(ac.currentTime + 1); }, 300);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); else ac?.resume(); });

  // ---------- Career and memory ----------
  const picture = id => window.PACKED?.[id] || `style-${id}.jpg`; // PACKED: pictures inside the offline copy
  const career = Career.career(shelf), rivals = Career.memory(shelf), TABLES = Career.TABLES, CKEY = 'holdem-save-career';
  const event = () => G?.opt.career ?? null, lookId = () => { const c = event(); return c ? TABLES[c.t].look : set.look; }; // a career table comes with its own style

  // ---------- Small helpers ----------
  const STOP = Symbol('stopped');
  const guard = me => Object.assign(async p => { const v = await p; if (run !== me) throw STOP; return v; }, { me });
  const cardI = c => { const e = document.createElement('i'); e.textContent = P.cardText(c); if ((c & 3) === 1 || (c & 3) === 2) e.className = 'r'; return e; };
  const bigCard = c => { const e = document.createElement('div'); e.className = 'card'; if (c == null) { e.classList.add('none'); return e; } const t = P.cardText(c), s = document.createElement('s'); e.append(t.slice(0, -1)); s.textContent = t.slice(-1); e.append(s); if ((c & 3) === 1 || (c & 3) === 2) e.classList.add('r'); return e; };
  const msg = t => { $('msg').textContent = t; };
  const log = (t, h) => { const li = document.createElement('li'); li.textContent = t; if (h) li.className = 'h'; $('log').append(li); while ($('log').children.length > 400) $('log').firstChild.remove(); };
  const say = (i, kind, odds = .4) => { const n = G.who[i].name, l = Lines.of(lookId(), n)[kind] || (lookId() === 'classic' && G.who[i].talk?.[kind]); if (!i || !l || Math.random() > odds) return; const e = tags[i].say; e.textContent = pick(l); clearTimeout(e.t); e.t = setTimeout(() => { e.textContent = ''; }, 2600 + e.textContent.length * 25); };
  const did = (i, t) => { if (tags[i]) tags[i].did.textContent = t; };
  const save = () => { const s = { seats: 6, stacks: G.stacks, pos: G.pos, no: G.no, places: G.places, opt: G.opt, buys: G.buys, reads: G.reads, tilt: G.tilt, low: G.low, cast: G.who.slice(1).map(w => w.name) }; G.saved = JSON.parse(JSON.stringify(s)); rivals.keep(); try { localStorage.setItem(event() ? CKEY : KEY, JSON.stringify(s)); } catch { } };
  const blind = () => LEVELS[Math.min(LEVELS.length - 1, G.opt.mode === 'cash' ? 0 : Math.floor(Math.max(0, G.no - 1) / (MODES[G.opt.mode] || 8)))];
  const pace = () => { S.speed = +set.speed * quick; };

  function info() { // top left: hand, blinds and how you stand
    const sb = blind(), every = G.opt.mode === 'cash' ? 0 : MODES[G.opt.mode] || 8, me = G.stacks[0], net = me - START * (1 + G.buys), place = G.stacks.filter(x => x > me).length + 1, left = every - Math.max(0, G.no - 1) % every;
    $('info').textContent = `Hand ${G.no || 1}, blinds ${num(sb)}/${num(sb * 2)}` + (every ? `, up in ${left}. ` + (me && G.stacks.filter(x => x).length > 1 ? `You are ${place}${['th', 'st', 'nd', 'rd'][place] || 'th'} of ${G.stacks.filter(x => x).length}` : '') : `. ${net < 0 ? 'Down' : 'Up'} ${num(Math.abs(net))}`);
  }
  const toasts = []; let toasting = false;
  async function toast(list) { // one trophy at a time
    toasts.push(...list); if (toasting) return; toasting = true;
    while (toasts.length) { const [, n, t] = toasts.shift(), b = document.createElement('b'); b.textContent = `Trophy: ${n}`; $('toast').replaceChildren(b, t); $('toast').hidden = false; play('trophy'); log(`Trophy: ${n}`); await new Promise(d => setTimeout(d, 3200)); $('toast').hidden = true; } toasting = false;
  }
  const mood = i => { const w = G.who[i], mad = hand && !hand.p[0].folded ? rivals.of(w.name).grudge * .5 : 0, t = Math.min(1, G.tilt[i] + mad), // a grudge only shows while you are in the hand
      up = (x, k) => Math.min(1, x + k * t); return t < .05 ? w : { ...w, loose: up(w.loose, .35), aggr: up(w.aggr, .3), bluff: up(w.bluff, .35), sticky: up(w.sticky, .35) }; };
  const cards = l => l.map(([v, t]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = v; d.append(b, t); return d; });
  function profile(i) { // only what you could have seen at the table
    const w = G.who[i], o = G.seen[i], pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '–'; $('wName').textContent = w.name;
    $('wStyle').textContent = `${Club.style(o)}.${G.tilt[i] > .35 ? ' Still angry about a big loss, and playing worse for it.' : ''}`;
    const m = rivals.of(w.name), times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`, ko = [m.themOut && `You knocked ${w.name} out ${times(m.themOut)}`, m.youOut && `${m.themOut ? 'got knocked out by them' : `${w.name} knocked you out`} ${times(m.youOut)}`].filter(Boolean).join(', and ');
    $('wPast').textContent = `${m.games > 1 ? `You have met ${times(m.games)}.` : 'This is your first meeting.'}${ko ? ` ${ko}.` : ''}${m.grudge > .35 ? ' Holds a grudge: expect more calls and bluffs against you.' : ''}${m.read > .42 ? ' Thinks you bluff a lot.' : m.read < .2 ? ' Thinks you only bet good hands.' : ''}`;
    $('wNums').replaceChildren(...cards([[pc(o.vpip, o.n), 'hands played'], [pc(o.raises, o.acts), 'turns betting or raising'], [`${o.won} of ${o.shows}`, 'showdowns won'], [num(G.stacks[i]), 'chips'], [String(o.bluffs), 'bluffs you have seen'], [num(o.n), 'hands together']]));
    $('wHabit').textContent = o.tells ? `Habit: ${Lines.habit(lookId(), w.name) || w.habitText} after betting. You have seen it ${o.tells} time${o.tells > 1 ? 's' : ''}${o.tellBluff + o.tellReal ? `. When the cards were shown, it was a bluff ${o.tellBluff} time${o.tellBluff === 1 ? '' : 's'} and a real hand ${o.tellReal} time${o.tellReal === 1 ? '' : 's'}` : ', but never the cards behind it'}.` : 'No habit noticed yet. Watch what they do right after they bet.';
    $('dWho').showModal();
  }

  // ---------- Labels that follow the 3D scene ----------
  function buildTags() {
    $('tags').replaceChildren(); const el = (c, p = $('tags')) => { const e = document.createElement('div'); e.className = c; p.append(e); return e; };
    tags = G.who.map((w, i) => {
      const o = { bet: el('amt') }; o.bet.hidden = true;
      o.box = el(i ? 'tag' : 'tag me'); const n = document.createElement('b'); n.textContent = w.name; o.stack = document.createElement('span'); o.did = document.createElement('span'); o.did.className = 'did'; o.box.append(n, o.stack, o.did); o.mini = el('mini', o.box); o.say = el('say', o.box); if (i) o.box.onclick = () => profile(i);
      return o;
    });
    const d = tags.dealer = { box: el('tag dealer') }, dn = document.createElement('b'); dn.textContent = `${DEALER}, dealer`; d.box.append(dn); d.say = el('say', d.box);
    tags.pot = el('amt pot'); tags.pot.hidden = true;
  }
  const at = (e, p, dy = 0) => { e.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y + dy)}px) translate(-50%,-50%)`; };
  function placeTags() {
    if (!G) return; const W = innerWidth, top = document.querySelector('header').offsetHeight, bottom = innerHeight - liveBar;
    const placed = [];
    [...S.seats, S.dealer].forEach((s, i) => {
      const t = s === S.dealer ? tags.dealer : tags[i]; if (!t) return;
      if (!t.bet) { t.box.classList.toggle('quiet', !t.say.textContent); } else if (s.bet.amount) { t.bet.hidden = false; const v = num(s.bet.amount); if (t.bet.textContent !== v) t.bet.textContent = v; at(t.bet, S.point(s.bet.position, S.TOP), 17); } else t.bet.hidden = true;
      const near = s.pos.z > 1.3, p = S.point(s.pos, near ? .5 : s.who.top), w = t.box.offsetWidth / 2 + 4, h = t.box.offsetHeight;
      t.box.hidden = p.off; p.x = Math.max(w, Math.min(W - w, p.x)); p.y = Math.max(h / 2 + top, Math.min(bottom - h / 2 - 4, p.y - (near ? 0 : h / 2))); placed.push({ t, p, w, h });
    });
    placed.sort((a, b) => a.p.y - b.p.y).forEach(({ t, p, w, h }, k) => { // keep plates off each other
      for (const o of placed.slice(0, k)) if (Math.abs(o.p.x - p.x) < w + o.w - 6 && p.y - o.p.y < (h + o.h) / 2 + 4) p.y = o.p.y + (h + o.h) / 2 + 4;
      p.y = Math.min(p.y, bottom - h / 2 - 2); // never over the buttons
      at(t.box, p); if (t.say.textContent) { const s = t.say.offsetWidth / 2 + 6; t.say.style.marginLeft = Math.max(s, Math.min(W - s, p.x)) - p.x + 'px'; }
    });
    if (S.pot.amount) { tags.pot.hidden = false; const v = 'Pot ' + num(S.pot.amount); if (tags.pot.textContent !== v) tags.pot.textContent = v; at(tags.pot, S.point(S.pot.position, S.TOP), -26); } else tags.pot.hidden = true;
  }
  function stacks() {
    G.who.forEach((w, i) => {
      const v = hand ? hand.p[i].stack : G.stacks[i], s = S.seats[i];
      if (s.chips.amount !== v) S.chips(s.chips, v, 3);
      tags[i].stack.textContent = v ? num(v) : hand && !hand.done && !hand.p[i].folded ? 'All in' : 'Out';
      if (!i) $('chips').textContent = `${num(v)} chips`;
    });
  }
  function mine() {
    const me = hand?.p[0]; $('mine').replaceChildren(...(me?.hole.length && shown.mine ? me.hole : [null, null]).map(bigCard)); $('mine').classList.toggle('out', !!me?.folded);
    const b = shown.board || []; $('board').replaceChildren(...b.map(cardI));
    let t = 'Your cards';
    if (me?.hole.length && shown.mine) t = b.length ? P.describe(P.score([...me.hole, ...b])) : me.hole[0] >> 2 === me.hole[1] >> 2 ? P.describe(P.score(me.hole)) : `${P.describe(P.score(me.hole))}${(me.hole[0] & 3) === (me.hole[1] & 3) ? ', suited' : ''}`;
    if (me?.folded) t = 'Folded';
    $('made').textContent = t;
  }

  // ---------- Your turn ----------
  function buttons(list) { // simple choices such as "Next hand"
    $('extra').hidden = !list; if (list) $('extra').replaceChildren(...list.map(([t, fn, c]) => { const b = document.createElement('button'); b.className = c || 'raise'; b.textContent = t; b.onclick = fn; return b; })); layout();
  }
  function ask() {
    const L = hand.legal(), sl = $('slide'), step = Math.max(5, Math.round(hand.bb / 4 / 5) * 5);
    $('play').hidden = false; $('size').hidden = !L.canRaise || L.minTo >= L.maxTo; $('bRaise').disabled = !L.canRaise; $('bFold').disabled = L.canCheck;
    $('bCall').textContent = L.canCheck ? 'Check' : L.toCall === hand.p[0].stack ? `Call all in, ${num(L.toCall)}` : `Call ${num(L.toCall)}`;
    let to = L.minTo; const verb = hand.cur ? 'Raise to' : 'Bet';
    $('bHint').hidden = false; $('bHint').onclick = () => { $('tip').textContent = Club.advise(P.viewOf(hand, 0, G.reads)); $('tip').hidden = false; };
    const show = () => { $('bRaise').textContent = !L.canRaise ? 'Raise' : to >= L.maxTo ? `All in, ${num(L.maxTo)}` : `${verb} ${num(to)}`; };
    sl.min = 0; sl.max = Math.max(1, Math.ceil((L.maxTo - L.minTo) / step)); sl.value = 0;
    const set = x => { to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(x))); show(); };
    sl.oninput = () => set(L.minTo + sl.value * step);
    $('size').querySelectorAll('button').forEach(b => { b.onclick = () => { const f = +b.dataset.f; set(f === 9 ? L.maxTo : f ? Math.round((hand.cur + (hand.pot + L.toCall) * f) / 5) * 5 : L.minTo); sl.value = Math.round((to - L.minTo) / step); }; });
    show(); msg(L.canCheck ? 'Your turn. Nothing to call.' : `Your turn. ${num(L.toCall)} to call into a pot of ${num(hand.pot)}.`); layout();
    return new Promise(done => {
      answer = (kind) => {
        if (kind === 'fold' && L.canCheck || kind === 'raise' && !L.canRaise) return;
        answer = null; $('play').hidden = $('size').hidden = $('bHint').hidden = $('tip').hidden = true; msg(''); layout(); done({ kind: kind === 'call' && L.canCheck ? 'check' : kind, to });
      };
    });
  }
  $('bFold').onclick = () => answer?.('fold'); $('bCall').onclick = () => answer?.('call'); $('bRaise').onclick = () => answer?.('raise');
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
    if (k === 'v') $('bView').click(); else if (answer) { if (k === 'f') answer('fold'); if (k === 'c') answer('call'); if (k === 'r') answer('raise'); }
  });

  // A phone, or a window just as small: the cards on the table are drawn larger. Checked at the start of every hand.
  const onPhone = () => Math.min(innerWidth, innerHeight) < 520 && (innerWidth < 520 || matchMedia('(pointer: coarse)').matches);
  // Card size: 1 is the smallest table size that reads well on a computer. set.cards is your own choice, 0 means automatic.
  const cardK = () => set.cards || (S?.phone ? 1.9 : 1);
  const boardAt = j => { const k = cardK() - 1; return S.V((j - 2) * (.3 + k * .267), S.TOP + .062 + k * .06, .02 + k * .045); };
  const holeAt = (s, r, open) => { // face down in front of the player, or open and turned toward the camera
    const to = s.card.clone(), k = cardK() - 1; if (open) { to.x = (to.x + (r ? .15 : -.15) * (1 + k * .6)) * .93; to.y = S.TOP + .05 + k * .033; to.z *= s === S.seats[0] ? .97 : .93; return to; }
    const side = (r ? .1 : -.1) * (1 + k * .4); to.x += Math.cos(s.face) * side; to.z -= Math.sin(s.face) * side; to.y += r * .004; return to;
  };
  const place = (c, part, at) => { c.part = part; c.at = at; c.scale.setScalar(1 + (cardK() - 1) * part); return c; }; // part: how much of the extra size this card gets
  function sizeCards() { // also moves what already lies on the table
    if (!S) return; S.pot.position.z = -.47 - (cardK() - 1) * .145;
    for (const c of S.cards.children) if (c.at) { c.scale.setScalar(1 + (cardK() - 1) * c.part); c.position.copy(c.at()); if (c.lift) { c.position.y += .05; c.position.z += .07; } }
  }
  // ---------- One hand on the table ----------
  async function playHand(me) {
    const ok = guard(me); save(); G.pos = P.positions(G.pos, G.stacks); const b = G.pos.button; G.no++; G.canShow = false; $('odds').hidden = true; tags.dealer.say.textContent = ''; let lastFold = 0; const start = G.stacks.slice(), told = {}, inPot = {}; const big = {}; // each player's biggest gamble this hand quick = 1; pace();
    S.setPhone(onPhone()); sizeCards(); const sb = blind(); S.cards.clear(); S.pot.clear(); S.pot.amount = 0; shown = { board: [] };
    hand = new P.Hand({ stacks: G.stacks, ...G.pos, sb, bb: sb * 2 });
    info(); log(`Hand ${G.no}, blinds ${num(sb)}/${num(sb * 2)}`, true); msg(G.no > 1 && LEVELS.includes(sb) && sb !== G.lastBlind && G.lastBlind ? `Blinds are now ${num(sb)}/${num(sb * 2)}.` : ''); buttons();
    S.seats.forEach((s, i) => { s.who.mood = 0; s.who.stop(); s.cards = []; S.chips(s.bet, 0); { tags[i].mini.replaceChildren(); tags[i].box.classList.remove('win', 'gone'); did(i, ''); if (!G.stacks[i]) { s.who.root.visible = false; tags[i].box.classList.add('gone'); } } });
    G.lastBlind = sb; if (G.stacks[0] < sb * 10) G.low = true;
    G.who.forEach((w, i) => { if (i && G.stacks[i]) { G.seen[i].n++; G.tilt[i] *= .78; S.seats[i].who.heat(G.tilt[i]); if (G.tilt[i] > .35) { S.seats[i].who.mood = -1; did(i, 'Steaming'); } } });
    stacks(); mine(); await ok(S.move(S.btn, S.seats[b].btnAt, .5, .15));
    if (G.no === 1) { // who remembers you?
      const by = G.who.map((w, i) => [i, i ? rivals.of(w.name).grudge : 0]).slice(1).sort((x, y) => y[1] - x[1]), boss = G.who.findIndex(w => w.boss);
      const talk = boss > 0 ? [[boss, by[0][1] > .35 ? 'grudge' : 'hello']] : by.filter(x => x[1] > .35).slice(0, 2).map(x => [x[0], 'grudge']); if (!talk.length) talk.push([pick(by)[0], 'hello']);
      for (const [i, kind] of talk) { S.look(i); S.dealer.who.stop(); say(i, kind, 1); if (kind === 'grudge') S.seats[i].who.mood = -1; await ok(S.wait(1.6)); } S.look(-1);
    }
    const bets = async (i, paid) => { // chips slide from the stack to the betting spot
      const s = S.seats[i], g = S.chips(s.bet, (s.bet.amount || 0) + paid); g.position.copy(s.stack); stacks(); play('chip'); await S.move(g, s.betAt, .4, .12);
    };
    for (const i of [hand.sbSeat, hand.bbSeat].filter(i => hand.p[i].in)) { did(i, i === hand.bbSeat ? 'Big blind' : 'Small blind'); log(`${G.who[i].name} post${i ? 's' : ''} ${num(hand.p[i].bet)}`); bets(i, hand.p[i].bet); }
    await ok(S.wait(.5));
    const flying = [];
    for (let r = 0; r < 2; r++) for (const i of hand.order) {
      const s = S.seats[i], c = place(S.card(hand.p[i].hole[r]), .4, null); s.cards.push(c); if (i) c.setHidden = true;
      const at = () => holeAt(s, r), to = at(); play('card'); S.dealer.who.do('deal');
      flying.push(S.move(c, to, .4, .25, s.face + Math.PI + (r ? -.12 : .12)).then(() => { c.at = at; c.position.copy(at()); })); await ok(S.wait(.09));
    }
    await ok(Promise.all(flying)); shown.mine = true; mine(); S.seats[0].who.do('peek');

    for (;;) {
      while (hand.turn >= 0) {
        const i = hand.turn, w = S.seats[i].who; S.look(i); let a;
        if (i) {
          tags[i].box.classList.add('turn'); did(i, 'Thinking'); w.do('think');
          const v = P.viewOf(hand, i, [rivals.of(G.who[i].name).read, ...G.reads.slice(1)]); a = P.decide(v, mood(i), +G.opt.skill); const hard = a.kind === 'raise' || v.toCall > v.pot * .3;
          await ok(S.wait((hard ? .9 : .5) + Math.random() * (hard ? 1.1 : .6))); w.stop('think'); tags[i].box.classList.remove('turn');
        } else { play('turn'); tags[0].box.classList.add('turn'); did(0, 'Your turn'); a = await ok(ask()); tags[0].box.classList.remove('turn'); }
        const potWas = hand.pot, r = hand.act(a.kind, a.to); P.noteAction(G.reads, i, r.kind); if (!i) G.who.forEach((w, k) => { if (k && G.stacks[k]) rivals.saw(w.name, r.kind); });
        const o = G.seen[i]; o.acts++; if (r.kind === 'raise') o.raises++; if (!hand.street && (r.kind === 'call' || r.kind === 'raise') && !inPot[i]) { inPot[i] = true; o.vpip++; } const you = !i, name = G.who[i].name, s = you ? '' : 's'; let t;
        if (r.kind === 'fold') {
          t = `fold${s}`; if (i) lastFold = i; w.do('fold'); say(i, 'fold', .25); play('fold'); did(i, 'Folded'); tags[i].box.classList.add('gone');
          for (const c of S.seats[i].cards) c.at = null, S.move(c, S.V(S.dealer.pos.x - .42 + Math.random() * .12, S.TOP + .004 + Math.random() * .02, S.dealer.pos.z * .545 + Math.random() * .08), .5, .12, Math.random() * 3).then(() => { });
          if (you) { mine(); if (hand.left > 1) { quick = 1.8; pace(); buttons([['Skip to the end', () => { quick = 14; pace(); buttons(); }, 'fold']]); msg('You folded.'); } }
        } else if (r.kind === 'check') { t = `check${s}`; w.do('check'); play('knock'); did(i, 'Check'); }
        else {
          const all = r.allin; t = r.kind === 'call' ? `call${s} ${num(r.paid)}` : r.opened ? `bet${s} ${num(r.to)}` : `raise${s} to ${num(r.to)}`; if (all) t += ' and ' + (you ? 'are' : 'is') + ' all in';
          w.do(all ? 'allin' : 'bet'); say(i, all ? 'allin' : r.kind, all ? .9 : .4); did(i, all ? 'All in' : r.kind === 'call' ? `Call ${num(r.paid)}` : r.opened ? `Bet ${num(r.to)}` : `Raise to ${num(r.to)}`); await ok(S.wait(.18)); await ok(bets(i, r.paid));
          if (i && r.kind === 'raise' && (hand.street || r.paid > hand.bb * 4) && Math.random() < (P.isBluff(hand.p[i].hole, hand.board) ? G.who[i].honest ?? HONEST[+G.opt.skill] : FALSE)) { await ok(S.wait(.25)); w.do(G.who[i].habit); if (!told[i]) o.tells++; told[i] = true; await ok(S.wait(.8)); }
        }
        if (r.paid >= Math.max(hand.bb * 5, potWas * .4) && r.paid >= (big[i]?.paid || 0)) big[i] = { paid: r.paid, street: hand.street, kind: r.kind };
        log(`${name} ${t}`); await ok(S.wait(.35));
      }
      S.look(-1); const back = hand.settle();
      if (back) { const s = S.seats[back.seat]; S.chips(s.bet, s.bet.amount - back.amount); stacks(); if (hand.left > 1) log(`${num(back.amount)} goes back to ${back.seat ? G.who[back.seat].name : 'you'}`); }
      if (S.seats.some(s => s.bet.amount)) { // sweep bets into the pot
        play('chip'); S.dealer.who.do('sweep'); await ok(Promise.all(S.seats.filter(s => s.bet.amount).map(s => S.move(s.bet, S.pot.position, .45, .08)))); S.seats.forEach(s => { S.chips(s.bet, 0); s.bet.position.copy(s.betAt); }); S.chips(S.pot, hand.pot, 5);
      }
      if (hand.left < 2 || hand.street === 3) break;
      const idle = hand.p.filter((p, i) => hand.canAct(i)).length < 2; 
      if (idle) { if (set.drama) S.closeUp(true); await reveal(ok); } // all in: cards face up
      const chance = () => { const l = hand.p.map((_, i) => i).filter(i => !hand.p[i].folded), c = P.chances(l.map(i => hand.p[i].hole), hand.board, 2500); l.forEach((i, k) => did(i, `${Math.round(c[k] * 100)}% to win`)); };
      if (idle) { chance(); play('heart'); await ok(S.wait(1.1)); } else G.who.forEach((w, i) => { if (!hand.p[i].folded) did(i, hand.p[i].allin ? 'All in' : ''); });
      const from = hand.board.length, cs = hand.deal(); log(`${['', 'Flop', 'Turn', 'River'][hand.street]}: ${hand.board.map(P.cardText).join(' ')}`);
      for (let k = 0; k < cs.length; k++) { const j = from + k, c = place(S.card(cs[k]), 1, null); play('card'); S.dealer.who.do('deal'); c.flip.rotation.x = .3; await ok(S.move(c, boardAt(j), .38, .2)); c.at = () => boardAt(j); c.position.copy(c.at()); await ok(S.flip(c, .3)); c.board = cs[k]; shown.board.push(cs[k]); }
      mine(); if (idle && hand.board.length < 5) chance(); await ok(S.wait(idle ? .8 : .45));
    }

    const live = hand.p.map((p, i) => i).filter(i => !hand.p[i].folded), before = hand.pot;
    const mucked = new Set();
    if (live.length > 1) {
      for (const { seat, show } of hand.showOrder()) {
        if (show) { await reveal(ok, seat); await ok(S.wait(.35)); }
        else { mucked.add(seat); did(seat, 'Mucks'); log(`${G.who[seat].name} muck${seat ? 's' : ''}`); await ok(S.wait(.3)); }
      }
      await ok(S.wait(.4));
    }
    const res = hand.finish(); hand.done = true; const winners = res.won.map((w, i) => i).filter(i => res.won[i]);
    const main = [...new Set(res.pots.filter(p => p.contested || !res.showdown).flatMap(p => p.win))], top = main.length ? main : winners;
    if (res.showdown) {
      for (const i of live) if (!mucked.has(i)) did(i, P.describe(res.scores[i])); for (const i of live) if (!mucked.has(i)) log(`${G.who[i].name} show${i ? 's' : ''} ${hand.p[i].hole.map(P.cardText).join(' ')}, ${P.describe(res.scores[i]).toLowerCase()}`);
      const used = new Set(top.flatMap(i => P.bestFive([...hand.p[i].hole, ...hand.board]))); // lift the winning cards
      for (const c of S.cards.children) if (c.board != null && used.has(c.board)) { c.lift = true; const y = c.position.y, z = c.position.z; S.tween(.4, k => { c.position.y = y + .05 * k; c.position.z = z + .07 * k; }); }
    }
    for (const i of live) { const w = S.seats[i].who; w.mood = top.includes(i) ? 1 : -1; if (top.includes(i)) { w.do('win'); say(i, 'win', .8); tags[i].box.classList.add('win'); } else { w.do('lose'); say(i, 'lose', .5); } }
    const line = top.map(i => `${G.who[i].name} win${i ? 's' : ''} ${num(res.won[i])}`).join(', ') + (res.showdown && top.length === 1 ? ` with ${P.describe(res.scores[top[0]]).toLowerCase().replace(/^(pair|flush|straight|full)/, 'a $1')}` : top.length > 1 ? ', a split pot' : '');
    msg(line + '.'); log(line); if (top.includes(0)) play('win'); else if (!hand.p[0].folded) play('lose'); await ok(S.wait(.3)); S.pot.clear(); S.pot.amount = 0; play('chip');
    await ok(Promise.all(winners.map(async i => { const s = S.seats[i]; S.chips(s.bet, res.won[i]); s.bet.position.copy(S.pot.position); await S.move(s.bet, s.stack, .7, .1); S.chips(s.bet, 0); s.bet.position.copy(s.betAt); })));
    G.stacks = hand.p.map(p => p.stack);
    if (res.showdown) { if (hand.aggressor >= 0 && !mucked.has(hand.aggressor)) noted(hand.aggressor, P.isBluff(hand.p[hand.aggressor].hole, hand.board)); }
    else if (!top[0]) G.canShow = true;
    else if (hand.preRaised || hand.board.length) { // an NPC won because everyone folded: show or keep it secret
      const w = top[0], bluff = P.isBluff(hand.p[w].hole, hand.board);
      if (Math.random() < G.who[w].show[bluff ? 0 : 1]) { quick = 1; pace(); await ok(S.wait(.4)); await show(ok, w, bluff); msg(`${line}, and shows ${bluff ? 'a bluff' : 'a real hand'}.`); } else did(w, "Doesn't show");
    }
    const outs = G.who.map((_, i) => i).filter(i => !G.stacks[i] && hand.p[i].in).sort((x, y) => hand.p[y].total - hand.p[x].total);
    G.above = outs.includes(0) ? outs.filter(i => i && start[i] > start[0]).length : 0; stacks(); for (const i of outs) { did(i, ''); tags[i].box.classList.remove('win'); tags[i].box.classList.add('gone'); log(`${G.who[i].name} ${i ? 'is' : 'are'} out of chips`); }
    if (outs.some(i => i)) msg(`${line}. ${outs.filter(i => i).map(i => G.who[i].name).join(' and ')} ${outs.filter(i => i).length > 1 ? 'are' : 'is'} out.`);
    after(res, top, before, outs, start, told, big, inPot); G.lastFold = lastFold; showOdds(lastFold); info(); S.closeUp(false); remark(res, top, big, outs, before); save(); quick = 1; pace(); return line;
  }
  // Bookkeeping: what everyone saw, who is angry, and your own record.
  function after(res, top, pot, outs, start, told, big, inPot) {
    hand.p.forEach((p, i) => {
      if (!p.in) return; const o = G.seen[i], open = shown['r' + i], bluff = P.isBluff(p.hole, hand.board), acted = big[i] || told[i];
      if (open && res.showdown) { o.shows++; if (res.won[i]) o.won++; }
      if (i && open && told[i]) bluff ? o.tellBluff++ : o.tellReal++; if (i && open && bluff && (told[i] || hand.aggressor === i)) o.bluffs++;
      const lost = p.total - res.won[i]; if (i && G.stacks[i] && lost > start[i] * .35 && lost > hand.bb * 10) G.tilt[i] = Math.min(1, G.tilt[i] + G.who[i].temper);
      if (i && top[0] === 0 && top.length === 1) { if (!G.stacks[i]) rivals.knockedOut(G.who[i].name); else if (lost > start[i] * .35 && lost > hand.bb * 5) rivals.hurt(G.who[i].name); }
    });
    if (hand.p[0].in && top.length === 1 && top[0]) { const n = G.who[top[0]].name; if (!G.stacks[0]) { if (rivals.revenge(n)) setTimeout(() => G.who[top[0]]?.name === n && say(top[0], 'even', 1), 1500); } else if (hand.p[0].total > start[0] * .35) rivals.evened(n); }
    const me = hand.p[0]; if (!me.in) return; const won = top.includes(0), nothing = P.isBluff(me.hole, hand.board), foe = hand.aggressor;
    toast(club.add({
      hand: true, played: !!inPot[0], won, pot: res.won[0], bb: hand.bb, score: res.showdown && !me.folded ? res.scores[0] : null, bluff: won && !res.showdown && nothing && !!(hand.board.length || hand.preRaised),
      hero: won && res.showdown && hand.street === 3 && foe > 0 && shown['r' + foe] && P.isBluff(hand.p[foe].hole, hand.board) && big[0]?.street === 3 && big[0].kind === 'call', knockouts: won ? outs.filter(i => i).length : 0,
    }));
  }
  // Was that hand worth a word? Picks the most telling thing about it, or nothing.
  function remark(res, top, big, outs, pot) {
    const seen = hand.p.map((_, i) => i).filter(i => !hand.p[i].folded && shown['r' + i]), w = top[0], found = [];
    if (pot >= hand.bb * 10 && res.showdown && seen.length > 1 && top.length === 1 && seen.includes(w)) {
      const at = n => P.chances(seen.map(i => hand.p[i].hole), hand.board.slice(0, n)), size = [0, 3, 4, 5], names = ['before the flop', 'on the flop', 'on the turn', 'on the river'], memo = {};
      const odds = (i, st) => (memo[st] ??= at(size[st]))[seen.indexOf(i)], per = x => x >= .99 ? 'over 99%' : `${Math.max(1, Math.round(x * 100))}%`, fair = 1 / seen.length;
      for (const i of seen) if (big[i]) {
        const { street, kind } = big[i], o = street < 3 ? odds(i, street) : null, x = o == null ? {} : { p: per(o), s: names[street] };
        if (i !== w) {
          const late = [2, 1].find(q => q >= street && odds(i, q) >= .75); // well ahead with cards to come, and lost
          if (late) found.push([5, 'beat', i, { p: per(odds(i, late)), s: names[late] }]);
          else if (o != null && o < fair * .45) found.push([4, 'bad', i, x]);
          else if (street === 3 && kind === 'call' && P.isBluff(hand.p[i].hole, hand.board)) found.push([4, 'air', i, {}]);
        } else {
          if (o != null && o < fair * .5) found.push([4.5, 'lucky', i, x]);
          const foe = hand.aggressor;
          if (street === 3 && kind === 'call' && foe !== i && seen.includes(foe) && P.isBluff(hand.p[foe].hole, hand.board)) found.push([6, 'hero', i, {}]);
        }
      }
      if (res.scores[w] >= 6 * 371293) found.push([3, 'monster', w, { h: P.describe(res.scores[w]) }]);
    }
    if (!res.showdown && shown['r' + w] && pot >= hand.bb * 6 && P.isBluff(hand.p[w].hole, hand.board)) found.push([5, 'bluff', w, {}]);
    for (const i of top) if (res.won[i] > 800) found.push([1, 'big', i, { c: num(res.won[i]) }]);
    for (const i of outs) if (i) found.push([2, 'out', i, {}]);
    G.relevant = found.length > 0; if (!found.length || Math.random() >= CHATTY) return;
    comment(found.sort((a, b) => b[0] - a[0])[0]);
  }
  function comment([, kind, i, x]) {
    const own = Lines.rosa(lookId(), kind), lines = [...REMARKS[kind], ...own, ...own].filter(l => !/\{p\}/.test(l) || x.p), name = i ? G.who[i].name : 'my friend';
    let t = pick(lines).replace(/\{n\}/g, name).replace('{p}', x.p).replace('{s}', x.s).replace('{h}', x.h).replace('{c}', x.c); t = t[0].toUpperCase() + t.slice(1);
    const hush = (e, text, ms) => { e.textContent = text; clearTimeout(e.t); e.t = setTimeout(() => { e.textContent = ''; }, ms); }, d = tags.dealer.say; G.said = (G.said || 0) + 1;
    S.look(i); hush(d, t, 7000); log(`${DEALER}: ${t}`);
    const good = /bluff|hero|monster|lucky|big/.test(kind); S.dealer.who.mood = good ? 1 : -.6;
    if (i && kind !== 'out' && Math.random() < .6) { const g = G, no = G.no; setTimeout(() => { if (G === g && G.no === no) { const a = pick(REPLY[good ? 'good' : 'bad']); hush(tags[i].say, a, 4000); log(`${G.who[i].name}: ${a}`); } }, 2200); }
  }
  // After the hand: your real chance at each stage, next to whoever stayed in to the end.
  // If everyone folded to you, that is the last one to fold. An NPC who kept their cards secret stays secret:
  // no numbers for them, and yours are then worked out against unknown cards, so they give nothing away.
  function showOdds(lastFold) {
    const end = hand.p.map((_, i) => i).filter(i => i && !hand.p[i].folded), foes = end.length ? end : lastFold ? [lastFold] : []; if (!foes.length) return;
    const who = [0, ...foes], open = i => !i || shown['r' + i], secret = who.some(i => !open(i)), cols = [['Pre-flop', 0], ['Flop', 3], ['Turn', 4], ['River', 5]].filter(c => c[1] <= hand.board.length);
    const vals = cols.map(([, n]) => P.chances(who.map(i => open(i) ? hand.p[i].hole : null), hand.board.slice(0, n)));
    const pct = x => x > 0 && x < .01 ? '<1%' : x < 1 && x > .99 ? '>99%' : Math.round(x * 100) + '%';
    const row = (cells, tag) => { const tr = document.createElement('tr'); tr.append(...cells.map((c, k) => { const e = document.createElement(tag || (k ? 'td' : 'th')); e.textContent = c[0] ?? c; if (c[1]) e.className = 'top'; return e; })); return tr; };
    $('oddsRows').replaceChildren(row([['Chance to win'], ...cols.map(c => [c[0]])], 'th'), ...who.map((i, r) => row([[G.who[i].name + (hand.p[i].folded ? ' (folded)' : '')], ...vals.map(v => open(i) ? [pct(v[r]), !secret && v[r] >= Math.max(...v) - 1e-9] : ['?'])])));
    $('oddsNote').hidden = !secret; $('oddsNote').textContent = secret ? `Cards not shown by ${foes.filter(i => !open(i)).map(i => G.who[i].name).join(' and ')}, so yours is against unknown cards.` : '';
    $('odds').hidden = false; who.forEach((i, r) => open(i) && log(`${G.who[i].name}: ${cols.map((c, k) => `${c[0].toLowerCase()} ${pct(vals[k][r])}`).join(', ')}${secret ? ' (against unknown cards)' : ''}`));
  }
  const noted = (i, bluff) => { P.noteShown(G.reads, i, bluff); if (!i) G.who.forEach((w, k) => { if (k && G.stacks[k]) rivals.shown(w.name, bluff); }); }; // everyone keeps their own opinion of you
  // The winner turns their cards up by choice, and everyone at the table remembers it.
  async function show(ok, i, bluff) {
    noted(i, bluff); await reveal(ok, i); const h = hand.p[i].hole, what = P.describe(P.score([...h, ...hand.board])).toLowerCase();
    did(i, bluff ? 'Shows a bluff' : 'Shows it'); say(i, bluff ? 'showBluff' : 'showGood', 1); log(`${G.who[i].name} show${i ? 's' : ''} ${h.map(P.cardText).join(' ')}, ${what}${bluff ? ', a bluff' : ''}`);
  }
  async function reveal(ok, only) {
    const todo = [];
    hand.p.forEach((p, i) => {
      if (p.folded || only != null && only !== i || shown['r' + i]) return; shown['r' + i] = true; const s = S.seats[i];
      s.cards.forEach((c, r) => { // turn toward the camera so you can read them
        const at = () => holeAt(s, r, true), to = at(); place(c, .6, null); c.flip.rotation.x = .24; todo.push(S.move(c, to, .4, .1, 0).then(() => { c.at = at; c.position.copy(at()); return S.flip(c, .35); }));
      }); if (i) tags[i].mini.replaceChildren(...p.hole.map(cardI)); play('card');
    });
    await ok(Promise.all(todo));
  }

  // ---------- The whole game ----------
  async function loop(me) {
    const ok = guard(me), press = (list) => new Promise(d => buttons(list.map(([t, v, c]) => [t, () => { buttons(); d(v); }, c])));
    try {
      for (;;) {
        if (G.opt.mode === 'cash') G.stacks.forEach((c, i) => { if (i && !c) { G.stacks[i] = START; G.npcBuys++; G.tilt[i] *= .5; S.seats[i].who.root.visible = true; tags[i].box.classList.remove('gone'); log(`${G.who[i].name} buys back in`); } });
        const left = G.stacks.filter(x => x).length;
        if (event() && (!G.stacks[0] || left === 1)) { if (await finale(ok, press, left) === 'left') return; continue; }
        if (!G.stacks[0]) {
          msg(`You are out of chips, ${left} player${left > 1 ? 's' : ''} left.`); const v = await ok(press([['New game', 'new', 'call'], [`Buy back in for ${num(START)}`, 'buy']]));
          if (v === 'new') { newGame(); $('dNew').addEventListener('close', () => { if (run === me) loop(me); }, { once: true }); return; }
          G.stacks[0] = START; G.buys++; save(); stacks();
        } else if (left === 1) {
          msg(`You cleaned out the table in ${G.no} hands${G.buys ? ` and ${G.buys + 1} buy-ins` : ''}. Well played.`); play('win'); S.confetti(); toast(club.add({ title: true, foes: G.who.length - 1, skill: +G.opt.skill, low: G.low, buys: G.buys })); S.seats[0].who.do('win', 6); await ok(press([['Play again', 1]])); sit(G.opt); return;
        }
        await playHand(me);
        if (G.stacks[0] && G.stacks.filter(x => x).length > 1) {
          const next = press([...(G.canShow ? [['Show my cards', 'show', 'call']] : []), ['Next hand', 1]]);
          const v = await ok(set.auto ? Promise.race([next, S.wait(5 * set.speed).then(() => 0)]) : next); buttons();
          if (v === 'show') {
            const bluff = P.isBluff(hand.p[0].hole, hand.board), seen = G.who.map((_, i) => i).filter(i => i && G.stacks[i]);
            await show(ok, 0, bluff); if (bluff && G.lastFold) rivals.fooled(G.who[G.lastFold].name); if (bluff) toast(club.add({ showed: true })); if (bluff && hand.pot >= hand.bb * 6 && Math.random() < CHATTY) comment([5, 'bluff', 0, {}]); save(); const i = bluff && G.lastFold && G.stacks[G.lastFold] ? G.lastFold : pick(seen); say(i, bluff ? 'sawBluff' : 'sawGood', 1); S.seats[i].who.mood = bluff ? -1 : 1;
            msg(bluff ? 'You showed a bluff. They will call your bets more often now, and remember it next time.' : 'You showed a real hand. They will believe your bets more now.'); const go = press([['Next hand', 1]]); await ok(set.auto ? Promise.race([go, S.wait(5 * set.speed)]) : go); buttons();
          }
        }
      }
    } catch (e) { if (e !== STOP) throw e; }
  }
  // A career event is over: pay out, open what was won, and offer the next step.
  async function finale(ok, press, left) {
    const { t, boss } = event(), T = TABLES[t], won = !!G.stacks[0], place = won ? 1 : left + 1 + (G.above || 0);
    if (!G.paid) { // once, also after closing the game right here
      G.paid = career.finish(t, boss, place); G.over = true; try { localStorage.removeItem(CKEY); } catch { } G.saved = {};
      if (won) { toast(club.add({ title: true, foes: G.who.length - 1, skill: +G.opt.skill, low: G.low, buys: 0, boss, champion: career.champion })); S.confetti(); S.seats[0].who.do('win', 6); }
      play(won ? 'win' : 'lose');
    }
    const { pay, back, first } = G.paid, nth = `${place}${['th', 'st', 'nd', 'rd'][place] || 'th'}`, name = LOOKS[T.look].name, last = t === TABLES.length - 1;
    const news = won ? boss ? first ? last ? `You beat ${T.boss}, and with that all five tables. You are the champion.` : `You beat ${T.boss}. ${LOOKS[TABLES[t + 1].look].name} is open.` : `You beat ${T.boss} again.` : first ? `You won the table. Now ${T.boss} wants to play you.` : 'You won the table.' : boss ? `${T.boss} keeps the chair.` : `You finished ${nth} of ${G.who.length}.`;
    msg(`${news} ${pay ? `Prize: ${num(pay)}.` : 'No prize.'}${back ? ` ${num(back)} went back to ${DEALER}.` : ''}`); log(`${name}: ${news} Prize ${num(pay)}`); info();
    const list = [['Career', 'map', 'call']], add = (tt, b, text) => { if (career.can(tt, b)) list.push([`${text} for ${num(career.cost(tt, b))}`, [tt, b]]); };
    if (won && !boss) add(t, true, `Play ${T.boss}`); else if (won && !last) add(t + 1, false, 'Next table'); else if (!won) add(t, boss, 'Try again');
    const v = await ok(press(list)); if (v === 'map') { showCareer(); return new Promise(d => $('dCareer').addEventListener('close', () => d(run === ok.me ? 'again' : 'left'), { once: true })); } enter(...v); return 'left';
  }
  function begin(opt, old) {
    run++; S.cancel(); answer = null; hand = null; quick = 1; $('play').hidden = $('size').hidden = $('odds').hidden = $('bHint').hidden = $('tip').hidden = true; S.closeUp(false);
    const c = opt.career, sore = n => Math.random() + rivals.of(n).grudge, names = old?.cast || (c?.boss ? [TABLES[c.t].boss] : CAST.map(x => [sore(x.name), x.name]).sort((x, y) => y[0] - x[0]).slice(0, +opt.foes).map(x => x[1]).sort(() => Math.random() - .5)), who = [YOU, ...names.map(findWho)]; // those with a grudge like to come back
    if (!old) names.forEach(n => rivals.meet(n)); else if (old.seen?.length === who.length) names.forEach((n, i) => { const m = rivals.of(n); if (!m.seen.n) Object.assign(m.seen, old.seen[i + 1]); }); // notes from before opponents had a memory
    G = { who, opt, stacks: old?.stacks || who.map(() => START), pos: old?.pos || null, no: old?.no || 0, buys: old?.buys || 0, reads: old?.reads?.length === who.length ? old.reads : P.newReads(who.length),
      seen: who.map((w, i) => i ? rivals.of(w.name).seen : { n: 0, vpip: 0, acts: 0, raises: 0, shows: 0, won: 0, bluffs: 0, tells: 0, tellBluff: 0, tellReal: 0 }), tilt: old?.tilt?.length === who.length ? old.tilt : who.map(() => 0), low: !!old?.low, npcBuys: 0 };
    if (!old) club.add({ start: true }); set.last = c ? 'career' : 'free'; keep(); $('title').textContent = c ? c.boss ? `${LOOKS[TABLES[c.t].look].name}: ${TABLES[c.t].boss}` : `Career: ${LOOKS[TABLES[c.t].look].name}` : "Back room hold'em";
    S.seat(who); S.chips(S.pot, 0); $('log').replaceChildren(); buildTags(); shown = {}; pace(); S.look(-1); if (c?.boss && !old) play('boss');
    G.stacks.forEach((x, i) => { if (!x && i) S.seats[i].who.root.visible = false; }); stacks(); mine(); buttons(); info(); save(); loop(run);
  }
  // Sit down at a table: dress the page and the room first, if this game needs another style.
  let stageLook = null, waiting = false;
  function sit(opt, old) {
    busy = true;
    const go = () => {
      const id = opt.career ? TABLES[opt.career.t].look : set.look; dress(id);
      if (!S) { try { S = Stage.make($('view'), id); } catch (e) { console.error(e); return fail('This browser could not start 3D graphics (WebGL). Try another browser, or turn on hardware acceleration.'); } }
      else if (stageLook !== id) S.setLook(id); stageLook = id; begin(opt, old); snd?.id !== id && snd?.world(id); if (!waiting) { waiting = true; ready(); } S.tick(0); placeTags();
    };
    if (S) go(); else setTimeout(go, 30); // let the loading text show first
  }
  const stored = key => { let o = null; try { o = JSON.parse(localStorage.getItem(key)); } catch { } return mend(o); };
  function mend(o) { // a saved game, or null if it cannot be used
    if (!o || !(Array.isArray(o.stacks) && o.opt && o.cast?.every(findWho) && o.stacks.length === o.cast.length + 1)) return null;
    if (o.opt.career && !TABLES[o.opt.career.t]) return null;
    if (!o.seats && o.cast.length === 5 && o.stacks[0]) return { ...o, cast: [...o.cast, 'June'], stacks: [...o.stacks, START], reads: o.reads?.length === 6 ? [...o.reads, .3] : null, opt: { ...o.opt, foes: 6 } }; // games from before June joined
    return o;
  }
  const free = () => { const old = stored(KEY); sit(old?.opt || { foes: 6, skill: 1, mode: 'tour' }, old); };
  const enter = (t, boss) => { if (!career.enter(t, boss)) return showCareer(); const T = TABLES[t]; try { localStorage.removeItem(CKEY); } catch { } sit({ foes: boss ? 1 : T.foes, skill: boss ? T.bossSkill : T.skill, mode: boss ? 'duel' : 'career', career: { t, boss } }); };

  // ---------- The career map ----------
  function showCareer() {
    const c = career.s, active = G && event() && !G.over ? event() : stored(CKEY)?.opt.career, el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
    const lent = !active && career.broke() ? career.borrow() : 0, close = f => () => { f(); $('dCareer').close(); };
    $('cBank').replaceChildren(...cards([[num(c.bank), 'in the bank'], [`${c.beaten.filter(x => x).length} of ${TABLES.length}`, 'bosses beaten'], [num(c.best), 'most ever']]));
    $('cNote').textContent = active ? `You are still playing at ${LOOKS[TABLES[active.t].look].name}${active.boss ? ` against ${TABLES[active.t].boss}` : ''}. Entering another table gives up that seat and its entry fee.` : lent ? `You are out of money. ${DEALER} lends you ${num(lent)}, and takes it back from your next prize.` : c.debt ? `You owe ${DEALER} ${num(c.debt)}. It comes out of your next prize.` : career.champion ? 'You are the champion of all five tables. Every chair stays open.' : 'Win a table to be invited by its boss. Beat the boss to open the next table.';
    $('cTables').replaceChildren(...TABLES.map((T, t) => {
      const open = career.open(t), row = el('div', null, open ? 'stop' : 'stop shut'), im = new Image(), text = el('div'), acts = el('div', null, 'go'), l = LOOKS[T.look], here = active?.t === t; im.src = picture(T.look); im.alt = '';
      const p = Career.prizes(T.fee, T.foes + 1).map(num); text.append(el('b', `${t + 1}. ${l.name}`), el('div', open ? `${T.foes} opponents, ${['easy', 'normal', 'tough'][T.skill]}. Prizes: ${p.slice(0, -1).join(', ')} and ${p.at(-1)}.` : `Beat ${TABLES[t - 1].boss} to open this table.`));
      if (open) text.append(el('div', c.beaten[t] ? `${T.boss}: beaten` : career.bossOpen(t) ? `${T.boss} is waiting for you. Winner takes ${num(T.bossFee * 2)}.` : `Boss: ${T.boss}. Win the table first.`, c.beaten[t] ? 'done' : ''));
      const btn = (label, fn, main, off) => { const b = el('button', label, main ? 'raise' : 'plain'); b.disabled = off; b.onclick = fn; acts.append(b); };
      if (here) btn('Continue', close(() => { if (!(G && event() && !G.over)) { const old = stored(CKEY); sit(old.opt, old); } }), true);
      else if (open) { const ready = career.bossOpen(t); if (ready) btn(`Boss, ${num(T.bossFee)}`, close(() => enter(t, true)), !c.beaten[t], !career.can(t, true)); btn(`Enter, ${num(T.fee)}`, close(() => enter(t, false)), !ready, !career.can(t, false)); }
      row.append(im, text, acts); return row;
    }));
    $('cReset').textContent = 'Start the career over'; $('dCareer').showModal(); $('dCareer').focus(); $('dCareer').scrollTop = 0;
  }
  $('cReset').onclick = () => { // asks once more before it wipes anything
    const b = $('cReset'); if (b.textContent !== 'Tap again to erase your career') { b.textContent = 'Tap again to erase your career'; return; }
    const live = G && event() && !G.over; career.reset(); try { localStorage.removeItem(CKEY); } catch { } $('dCareer').close(); if (live) free(); showCareer();
  };
  $('bCareer').onclick = showCareer; $('cBack').onclick = () => $('dCareer').close(); $('cFree').onclick = () => { $('dCareer').close(); if (!G || event()) free(); };
  $('dCareer').addEventListener('close', () => { if (!S && !busy) chooseLook(boot); });

  // ---------- Menus ----------
  const newGame = () => { for (const [k, id] of [['foes', 'oFoes'], ['skill', 'oSkill'], ['mode', 'oMode']]) if (G && !event()) $(id).value = G.opt[k] ?? 'tour'; $('nNote').hidden = !(event() && !G.over); $('dNew').showModal(); };
  $('bNew').onclick = newGame; $('nCancel').onclick = () => $('dNew').close(); $('nGo').onclick = () => { $('dNew').close(); sit({ foes: $('oFoes').value, skill: $('oSkill').value, mode: $('oMode').value }); };
  $('bRanks').onclick = () => { $('dRanks').showModal(); $('dRanks').focus(); $('dRanks').scrollTop = 0; }; $('bLog').onclick = () => { $('dLog').showModal(); $('dLog').scrollTop = 1e6; };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  $('bSet').onclick = () => { $('oSpeed').value = set.speed; $('oVol').value = set.vol; $('oAuto').checked = set.auto; $('oDrama').checked = set.drama; $('oAmb').value = set.amb; showSize(); $('lookNow').textContent = LOOKS[lookId()].name; $('bLook').hidden = !!event(); $('bForget').textContent = 'Clear'; $('dSet').showModal(); };
  $('oSpeed').onchange = e => { set.speed = +e.target.value; keep(); pace(); }; $('oVol').oninput = e => { set.vol = +e.target.value; keep(); }; $('oVol').onchange = () => play('chip'); $('oAmb').oninput = e => { set.amb = +e.target.value; keep(); };
  // Download for offline use: the row only shows where this page can save a file
  let saveFile = null; const app = window.Offline?.app, phone = /Android|iPhone|iPad/.test(navigator.userAgent);
  const offline = () => { // on its own website the game installs as an app; elsewhere it saves as one file
    const own = app?.ready; $('offRow').hidden = !saveFile && !own; $('bOffline').hidden = own && (app.installed || !app.ask && phone); $('bOffline').textContent = own && app.ask ? 'Install' : 'Download';
    if (own) $('offNote').textContent = app.installed ? 'Installed. The game works without internet.' : app.ask ? 'Install the game as an app on this device.' : phone ? "Open your browser's menu and choose Add to Home screen." : 'One file with the whole game and your progress so far.';
    else if (phone) $('offNote').textContent = 'One file, meant for a computer. On a phone, install the game from its own website instead.';
  };
  if (window.Offline) { app.changed = offline; offline(); Offline.saver().then(f => { saveFile = f; offline(); }).catch(() => { }); }
  $('bOffline').onclick = async () => {
    if (app.ready && app.ask) return app.ask();
    const b = $('bOffline'), note = t => { $('offNote').textContent = t; }; b.disabled = true; note('Packing the game...');
    try { await saveFile('holdem-poker.html', await Offline.pack(Object.keys(LOOKS))); note('Done. Open holdem-poker.html in a browser to play.'); }
    catch (e) { console.error(e); note(e?.code === 'declined' ? 'Not saved.' : e?.code === 'rate_limited' ? 'Please wait a moment and try again.' : /host_unavailable|extension_not_enabled/.test(e?.code) ? 'This app cannot save the file. Open the game in a browser and try there.' : 'That did not work. Try again, or open the game in a browser on a computer.'); }
    b.disabled = false;
  };
  const showSize = () => { $('oCards').value = cardK() * 100; $('cardsNow').textContent = set.cards ? `${Math.round(set.cards * 100)}%` : 'Automatic'; $('bCards').hidden = !set.cards; };
  const peek = on => { // while you drag, the menu makes way for the table and the slider drops to the bottom
    const r = $('cardRow'); $('dSet').classList.toggle('peek', on); r.style.transform = ''; if (on) r.style.transform = `translateY(${innerHeight - 26 - r.getBoundingClientRect().bottom}px)`;
  };
  $('oCards').oninput = e => { set.cards = e.target.value / 100; keep(); showSize(); sizeCards(); };
  $('oCards').onpointerdown = () => peek(true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => peek(false)); $('dSet').addEventListener('close', () => peek(false));
  $('bCards').onclick = () => { set.cards = 0; keep(); showSize(); sizeCards(); };
  $('bForget').onclick = () => { rivals.forget(); if (G) G.seen = G.who.map((w, i) => i ? rivals.of(w.name).seen : G.seen[0]); $('bForget').textContent = 'Cleared'; };
  $('oAuto').onchange = e => { set.auto = e.target.checked; keep(); }; $('oDrama').onchange = e => { set.drama = e.target.checked; keep(); };
  $('bStats').onclick = () => {
    const s = club.s, pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
    $('nums').replaceChildren(...cards([[num(s.hands), 'hands dealt'], [pc(s.played, s.hands), 'hands played'], [pc(s.won, s.hands), 'hands won'], [pc(s.showsWon, s.shows), 'showdowns won'], [num(s.bigPot), 'biggest win'], [num(s.bluffs), 'bluffs that worked'], [num(s.knockouts), 'knockouts'], [`${num(s.titles)} of ${num(s.games)}`, 'games won'], [s.best ? P.describe(s.best).split(',')[0] : '–', 'best winning hand']]));
    $('cups').replaceChildren(...club.TROPHIES.map(([id, n, t]) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = n; d.append(b, t); if (s.got[id]) { d.className = 'got'; d.append(' (won)'); } return d; })); $('dStats').showModal(); $('dStats').focus(); $('dStats').scrollTop = 0;
  };
  let view = 0; $('bView').onclick = () => { const v = Object.keys(S.VIEWS); view = (view + 1) % v.length; S.setView(v[view]); $('bView').title = v[view]; };
  [['Royal flush', 'As Ks Qs Js Ts'], ['Straight flush', '9h 8h 7h 6h 5h'], ['Four of a kind', 'Qs Qh Qd Qc 4d'], ['Full house', 'Ks Kh Kd 7c 7s'], ['Flush', 'Ad Jd 8d 6d 2d'], ['Straight', '8s 7h 6d 5c 4s'], ['Three of a kind', '9s 9h 9d Kc 3s'], ['Two pair', 'Js Jh 5d 5c As'], ['Pair', 'Ts Th Ad 8c 4s'], ['High card', 'As Jh 9d 6c 3s']].forEach(([n, cs]) => {
    const d = document.createElement('div'), m = document.createElement('div'); m.className = 'mini'; m.append(...cs.split(' ').map(x => cardI(P.RANKS.indexOf(x[0]) * 4 + 'shdc'.indexOf(x[1])))); d.append(n, m); $('ranks').append(d);
  });

  // ---------- Art styles ----------
  const LOOKS = Looks.LOOKS; if (!LOOKS[set.look]) set.look = 'classic';
  function dress(id) { // colours of the buttons and labels follow the table
    const st = document.documentElement.style; for (const k of ['ground', 'panel', 'line', 'cream', 'ink', 'brass', 'teal', 'dealer', 'gone', 'did']) { const v = LOOKS[id].ui?.[k]; v ? st.setProperty('--' + k, v) : st.removeProperty('--' + k); }
  }
  let picked = null; // called with the chosen style
  for (const [id, l] of Object.entries(LOOKS)) {
    const b = document.createElement('button'), im = new Image(), n = document.createElement('b'); im.src = picture(id); im.alt = ''; im.width = 360; im.height = 216; n.textContent = l.name; b.append(im, n, l.note); b.dataset.look = id; $('looks').append(b);
    b.onclick = () => { set.look = id; if (!S) set.last = 'free'; keep(); $('dLook').close(); };
  }
  const chooseLook = (then, only) => { picked = then; $('lCareer').hidden = $('lFree').hidden = !!only; $('lookHead').textContent = only ? 'Choose an art style' : 'What would you like to play?';
    if (!only) { const a = stored(CKEY)?.opt.career, n = a?.t ?? career.next; $('lCareerNote').textContent = a ? `Continue at table ${n + 1}, ${LOOKS[TABLES[n].look].name}` : career.champion ? 'You are the champion of all five tables' : `Table ${n + 1} of 5, ${LOOKS[TABLES[n].look].name}. ${num(career.s.bank)} in the bank`; $('lCareerPic').src = picture(TABLES[n].look); }
    $('oAsk').checked = set.ask; document.querySelectorAll('#looks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === set.look)); $('dLook').showModal(); $('dLook').scrollTop = 0; };
  $('dLook').addEventListener('close', () => { const f = picked; picked = null; f?.(); });
  $('lCareer').onclick = () => { picked = null; $('dLook').close(); showCareer(); };
  $('oAsk').onchange = e => { set.ask = e.target.checked; keep(); };
  $('bLook').onclick = () => { $('dSet').close(); const was = set.look; chooseLook(() => { if (set.look === was) return; dress(set.look); S.setLook(set.look); stageLook = set.look; snd?.world(set.look); S.tick(0); placeTags(); }, true); };

  // ---------- Start ----------
  let lastW = 0, lastH = 0;
  function layout() { if (!S) return; const w = innerWidth, h = innerHeight, bar = $('bar').offsetHeight; liveBar = bar; $('odds').style.bottom = $('tip').style.bottom = $('toast').style.bottom = bar + 12 + 'px'; $('view').style.height = h - bar + 'px'; if (w === lastW && h === lastH && Math.abs(bar - (layout.bar || 0)) < 1) return; lastW = w; lastH = h; layout.bar = bar; S.resize(w, h - bar); }
  const fail = text => { $('load').querySelector('.big').textContent = "The table isn't ready"; $('loadMsg').textContent = text; };
  let busy = false; // a game is on its way
  function ready() { // first game: start the clock and take the loading text away
    layout(); new ResizeObserver(layout).observe($('game')); new ResizeObserver(layout).observe($('bar'));
    let t0 = performance.now(), slow = 0, seen = 0; const frame = t => { requestAnimationFrame(frame); if (window.HOLD) return; if (t - t0 < 500 && ++seen > 30) { slow = slow * .97 + (t - t0) * .03; if (slow > 38 && seen > 150) { S.lighten(); seen = 0; slow = 0; } } S.tick(Math.max(0, (t - t0) / 1000)); t0 = t; placeTags(); }; requestAnimationFrame(frame);
    window.Game = { S, step: (d, draw) => { S.tick(d, draw); placeTags(); }, get G() { return G; }, get hand() { return hand; }, get answer() { return answer; } };
    $('load').remove();
  }
  const boot = () => { busy = true; const c = set.last === 'career' && stored(CKEY); if (c) sit(c.opt, c); else free(); };
  const open = data => {
    if (!window.THREE) return fail('The 3D library did not load. Check your connection and reload the page.');
    const live = mend(data?.stacks ? data : null); if (live) { busy = true; return sit(live.opt, live); } // the page was updated while you were playing
    if (set.ask) chooseLook(boot); else boot();
  };
  window.claude?.hot?.snapshot?.(() => G?.saved || {});
  if (window.claude?.hot?.ready) window.claude.hot.ready(open); else open(window.claude?.hot?.data ?? {});
}

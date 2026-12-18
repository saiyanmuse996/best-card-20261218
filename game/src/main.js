// Emberfall — Duel of the Four Suits.
// A three-lane card battler: spend crystals, summon creatures, end the turn
// and watch every lane strike. Beat the five duelists of the ladder, or draft
// a deck of your own and take it into the fire.

import { POOL, byId, SUITS, BOSSES, LANES, starterDeck, bossDeck } from './cards.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7);
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------- sound (WebAudio, no files) ----------------
let audio = null, muted = false;
function tone(freq, dur = 0.16, type = 'triangle', vol = 0.16, slide = 0) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* silence is also a suit */ }
}
const sfx = {
  play: () => { tone(520, .14); tone(780, .18, 'triangle', .12); },
  hit:  () => tone(150, .2, 'sawtooth', .14, -90),
  hurt: () => tone(220, .25, 'square', .1, -120),
  heal: () => { tone(660, .2, 'sine', .14); tone(880, .26, 'sine', .12); },
  draw: () => tone(440, .09, 'sine', .08, 160),
  win:  () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .34, 'triangle', .18), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .4, 'triangle', .16), i * 170)),
};

// ---------------- animated ember background ----------------
const bg = $('bg'), bctx = bg.getContext('2d');
let embers = [];
function sizeBg() {
  bg.width = innerWidth; bg.height = innerHeight;
  embers = Array.from({ length: 90 }, () => ({
    x: Math.random() * bg.width, y: Math.random() * bg.height,
    r: 0.8 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.9,
    sway: Math.random() * Math.PI * 2, hue: 18 + Math.random() * 36,
  }));
}
addEventListener('resize', sizeBg); sizeBg();
(function paintBg() {
  const g = bctx.createLinearGradient(0, 0, 0, bg.height);
  g.addColorStop(0, '#160b2e'); g.addColorStop(0.55, '#241038'); g.addColorStop(1, '#0b0714');
  bctx.fillStyle = g; bctx.fillRect(0, 0, bg.width, bg.height);
  const glow = bctx.createRadialGradient(bg.width / 2, bg.height * 0.62, 60, bg.width / 2, bg.height * 0.62, bg.width * 0.55);
  glow.addColorStop(0, 'rgba(234,88,12,0.20)'); glow.addColorStop(1, 'rgba(234,88,12,0)');
  bctx.fillStyle = glow; bctx.fillRect(0, 0, bg.width, bg.height);
  for (const e of embers) {
    e.y -= e.v; e.sway += 0.012; e.x += Math.sin(e.sway) * 0.4;
    if (e.y < -6) { e.y = bg.height + 6; e.x = Math.random() * bg.width; }
    bctx.beginPath(); bctx.arc(e.x, e.y, e.r, 0, 7);
    bctx.fillStyle = `hsla(${e.hue},95%,62%,0.75)`; bctx.fill();
  }
  requestAnimationFrame(paintBg);
})();

// ---------------- game state ----------------
const store = {
  get beaten() { try { return JSON.parse(localStorage.getItem('emberfall-beaten') || '[]'); } catch { return []; } },
  set beaten(v) { try { localStorage.setItem('emberfall-beaten', JSON.stringify(v)); } catch {} },
};
let G = null;         // live game
let bossIdx = Math.min(store.beaten.length, BOSSES.length - 1);
let draftedDeck = null;
let uid = 1;

function newSide(deckIds, hp) {
  return {
    hp, maxHp: hp, crystals: 0, maxCrystals: 0,
    deck: shuffle(deckIds.slice()), hand: [], board: [null, null, null],
    fatigue: 0, played: 0, damageDealt: 0,
  };
}
function startGame() {
  const boss = BOSSES[bossIdx];
  G = {
    boss, turn: 0, over: false, busy: false, sel: -1,
    me: newSide(draftedDeck || starterDeck(), 30),
    foe: newSide(bossDeck(boss), boss.hp),
    log: [],
  };
  for (let i = 0; i < 4; i++) draw(G.me, true);
  for (let i = 0; i < 4; i++) draw(G.foe, true);
  $('title').classList.add('hidden'); $('end').classList.add('hidden');
  $('table').classList.remove('hidden');
  log(`⚔️ ${boss.name} — “${boss.taunt}”`);
  beginTurn(true);
}
function draw(side, silent = false) {
  if (!side.deck.length) {
    side.fatigue++; side.hp -= side.fatigue;
    if (!silent) log(`🃏 Empty deck! Fatigue bites for ${side.fatigue}.`);
    return;
  }
  if (side.hand.length < 7) side.hand.push(side.deck.pop());
  if (!silent) sfx.draw();
}
function log(msg) {
  G.log.push(msg); G.log = G.log.slice(-7);
  $('log').innerHTML = G.log.map(l => `<div>${l}</div>`).join('');
  $('status').textContent = msg;
}
function banner(text) {
  const b = $('banner'); b.textContent = text; b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 1100);
}
function floater(anchorEl, text, color) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect(), t = $('table').getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'floater'; f.textContent = text; f.style.color = color;
  f.style.left = (r.left - t.left + r.width / 2 - 20) + 'px';
  f.style.top = (r.top - t.top + 6) + 'px';
  $('table').appendChild(f); setTimeout(() => f.remove(), 1200);
}

// ---------------- rendering ----------------
function cardHTML(inst, cls = '') {
  const c = inst.card;
  const hurt = inst.hp < c.hp ? ' hurt' : '';
  return `<div class="card ${c.suit} ${c.spell ? 'spell' : ''} ${cls}" data-uid="${inst.uid}">
    <div class="cost">${c.cost}</div><div class="suit">${SUITS[c.suit].icon}</div>
    <div class="cname">${c.name}</div>
    <div class="art">${c.art}</div>
    <div class="kw">${c.kw}</div>
    ${c.spell ? '' : `<div class="stats"><div class="badge atk">🗡️${inst.atk}</div><div class="badge hp${hurt}">♥${inst.hp}</div></div>`}
  </div>`;
}
function heroHTML(side, face, name, sub, mine) {
  const pct = Math.max(0, Math.round(100 * side.hp / side.maxHp));
  const gems = '◆'.repeat(side.crystals) + '◇'.repeat(Math.max(0, side.maxCrystals - side.crystals));
  return `<div class="face">${face}</div>
    <div><div class="name">${name}</div><div class="sub">${sub}</div>
    <div class="hpbar"><i style="width:${pct}%"></i></div>
    <div class="crystals" style="color:#7dd3fc">${gems} <span style="color:#cbb98f;font-size:13px">${side.crystals}/${side.maxCrystals} crystals</span></div></div>
    <div class="hpnum">♥${side.hp}<small>/${side.maxHp}</small></div>`;
}
function render() {
  if (!G) return;
  $('oppHero').innerHTML = heroHTML(G.foe, G.boss.face, G.boss.name, G.boss.title, false);
  $('myHero').innerHTML = heroHTML(G.me, '🧙‍♂️', 'You, Ember Duelist', draftedDeck ? 'Drafted deck' : 'Starter deck of four suits', true);
  $('oppDeck').innerHTML = `deck ${G.foe.deck.length}<br>hand ${G.foe.hand.length}`;
  $('scoreBox').innerHTML = `turn ${G.turn}<br>duelist ${bossIdx + 1}/5`;
  $('oppHand').innerHTML = G.foe.hand.map((_, i) =>
    `<div class="card back" style="transform:rotate(${(i - (G.foe.hand.length - 1) / 2) * 5}deg)">✦</div>`).join('');
  const selCard = G.sel >= 0 ? byId[G.me.hand[G.sel]] : null;
  $('board').innerHTML = LANES.map((lane, i) => {
    const foe = G.foe.board[i], me = G.me.board[i];
    const targetable = selCard && !G.busy && !G.over &&
      (selCard.spell ? needsLane(selCard) : !me);
    return `<div class="lane ${targetable ? 'targetable' : ''}" data-lane="${i}">
      <div class="slot ${foe ? '' : 'empty'}">${foe ? cardHTML(foe, 'board') : ''}</div>
      <div class="laneName">${lane.icon}<br>${lane.name}</div>
      <div class="vs">⚔ VS ⚔</div>
      <div class="slot ${me ? '' : 'empty'}">${me ? cardHTML(me, 'board') : ''}</div>
    </div>`;
  }).join('');
  document.querySelectorAll('.lane').forEach(el =>
    el.addEventListener('click', () => playSelected(Number(el.dataset.lane))));
  const n = G.me.hand.length;
  $('hand').innerHTML = G.me.hand.map((id, i) => {
    const c = byId[id];
    const rot = (i - (n - 1) / 2) * 4.5, lift = Math.abs(i - (n - 1) / 2) * 7;
    const cls = `${i === G.sel ? 'sel' : ''} ${c.cost > G.me.crystals ? 'unaffordable' : ''}`;
    return `<div style="transform:rotate(${rot}deg) translateY(${lift}px)">${cardHTML({ card: c, atk: c.atk, hp: c.hp, uid: 'h' + i }, cls)}</div>`;
  }).join('');
  [...$('hand').children].forEach((wrap, i) =>
    wrap.firstElementChild.addEventListener('click', () => selectCard(i)));
  $('hint').textContent = G.over ? '' : G.busy ? `${G.boss.name} is playing…`
    : selCard ? (selCard.spell && !needsLane(selCard)
        ? `Click ${selCard.name} again to cast it, or pick another card.`
        : `Choose a lane for ${selCard.name} (Q / W / E).`)
    : 'Pick a card, then a lane. Space ends your turn.';
  $('endTurn').disabled = G.busy || G.over;
}
function needsLane(card) { return /^bolt/.test(card.fx || ''); }

// ---------------- playing cards ----------------
function selectCard(i) {
  if (!G || G.busy || G.over) return;
  const c = byId[G.me.hand[i]];
  if (c.cost > G.me.crystals) { log(`◆ Not enough crystals for ${c.name} (needs ${c.cost}).`); tone(180, .15, 'square', .08); return; }
  if (G.sel === i && c.spell && !needsLane(c)) { castSpell(G.me, G.foe, i, -1, true); G.sel = -1; render(); checkEnd(); return; }
  G.sel = G.sel === i ? -1 : i; tone(700, .07, 'sine', .07); render();
}
function playSelected(lane) {
  if (!G || G.busy || G.over || G.sel < 0) return;
  const c = byId[G.me.hand[G.sel]];
  if (c.spell) {
    if (!needsLane(c)) return;
    castSpell(G.me, G.foe, G.sel, lane, true);
  } else {
    if (G.me.board[lane]) { log('That lane is occupied — pick an empty one.'); return; }
    summon(G.me, G.foe, G.sel, lane, true);
  }
  G.sel = -1; render(); checkEnd();
}
function summon(side, other, handIdx, lane, mine) {
  const c = byId[side.hand.splice(handIdx, 1)[0]];
  side.crystals -= c.cost; side.played++;
  const inst = { card: c, atk: c.atk, hp: c.hp, uid: uid++, fresh: c.fx !== 'swift', lane };
  side.board[lane] = inst;
  log(`${mine ? '🧙 You summon' : G.boss.face + ' ' + G.boss.name + ' summons'} ${c.art} ${c.name} (${c.atk}⚔/${c.hp}♥) to ${LANES[lane].name}.`);
  sfx.play(); applyFx(side, other, c, lane, mine);
  render();
  const el = document.querySelector(`[data-uid="${inst.uid}"]`);
  floater(el, `${c.art} ${c.name}`, '#fde68a');
}
function castSpell(side, other, handIdx, lane, mine) {
  const c = byId[side.hand.splice(handIdx, 1)[0]];
  side.crystals -= c.cost; side.played++;
  log(`${mine ? '🧙 You cast' : G.boss.face + ' ' + G.boss.name + ' casts'} ${c.art} ${c.name}.`);
  sfx.play(); applyFx(side, other, c, lane, mine); render();
}
function damageCreature(side, lane, amount) {
  const inst = side.board[lane]; if (!inst) return;
  inst.hp -= amount;
  const el = document.querySelector(`[data-uid="${inst.uid}"]`);
  if (el) { el.classList.add('shake'); floater(el, `-${amount} ♥`, '#fb7185'); }
  if (inst.hp <= 0) {
    log(`💀 ${inst.card.art} ${inst.card.name} falls in ${LANES[lane].name}.`);
    side.board[lane] = null;
  }
}
function hurtHero(side, amount, mine) {
  side.hp -= amount;
  floater($(mine ? 'myHero' : 'oppHero'), `-${amount} ♥`, '#fda4af');
  sfx.hurt();
}
function healHero(side, amount, mine) {
  const healed = Math.min(amount, side.maxHp - side.hp);
  side.hp += healed;
  if (healed > 0) { floater($(mine ? 'myHero' : 'oppHero'), `+${healed} ♥`, '#86efac'); sfx.heal(); }
}
function applyFx(side, other, c, lane, mine) {
  const fx = c.fx; if (!fx) return;
  const bolt = fx.match(/^bolt(\d)$/);
  if (bolt) {
    const n = Number(bolt[1]);
    if (other.board[lane]) damageCreature(other, lane, n);
    else { hurtHero(other, n, !mine); log(`☄️ ${c.name} scorches ${mine ? G.boss.name : 'you'} for ${n}.`); }
    sfx.hit(); return;
  }
  switch (fx) {
    case 'ping1': hurtHero(other, 1, !mine); break;
    case 'nova2': other.board.forEach((_, i) => damageCreature(other, i, 2)); hurtHero(other, 2, !mine); break;
    case 'rain2': other.board.forEach((_, i) => damageCreature(other, i, 2)); break;
    case 'heal2': healHero(side, 2, mine); break;
    case 'heal3': healHero(side, 3, mine); break;
    case 'heal4': healHero(side, 4, mine); break;
    case 'heal6': healHero(side, 6, mine); break;
    case 'draw1': draw(side); break;
    case 'draw2': draw(side); draw(side); break;
    case 'crystal1': side.crystals = Math.min(10, side.crystals + 1); break;
    case 'bloom': side.board.forEach(inst => { if (inst) { inst.atk += 1; inst.hp += 2; } }); break;
    case 'fortune': draw(side); healHero(side, 3, mine); break;
  }
}

// ---------------- combat & turns ----------------
async function combat(attacker, defender, mine) {
  for (let lane = 0; lane < 3; lane++) {
    const inst = attacker.board[lane];
    if (!inst || inst.fresh || G.over) continue;
    const el = document.querySelector(`[data-uid="${inst.uid}"]`);
    if (el) el.classList.add(mine ? 'lungeUp' : 'lungeDown');
    sfx.hit(); await wait(330);
    // Guard: a guarding creature intercepts blows meant for its hero.
    let targetLane = lane;
    if (!defender.board[lane]) {
      const guardLane = defender.board.findIndex(x => x && x.card.fx === 'guard');
      if (guardLane >= 0) targetLane = guardLane;
    }
    const foe = defender.board[targetLane];
    if (foe) {
      const back = foe.atk;
      damageCreature(defender, targetLane, inst.atk);
      log(`⚔️ ${inst.card.art} ${inst.card.name} strikes ${foe.card.art} ${foe.card.name} for ${inst.atk}.`);
      if (attacker.board[lane]) damageCreature(attacker, lane, back);
    } else {
      hurtHero(defender, inst.atk, !mine);
      attacker.damageDealt += inst.atk;
      log(`⚔️ ${inst.card.art} ${inst.card.name} hits ${mine ? G.boss.name : 'you'} for ${inst.atk}!`);
    }
    render(); await wait(300);
    if (checkEnd()) return;
  }
}
function beginTurn(first = false) {
  G.turn++;
  G.me.maxCrystals = Math.min(10, G.me.maxCrystals + 1);
  G.me.crystals = G.me.maxCrystals;
  G.me.board.forEach(inst => { if (inst) { inst.fresh = false; if (inst.card.fx === 'grow') { inst.atk++; inst.hp++; } } });
  if (!first) draw(G.me);
  banner(`— TURN ${G.turn} —`);
  log(`◆ Turn ${G.turn}: ${G.me.crystals} crystals. ${G.me.deck.length} cards left in your deck.`);
  render();
}
async function endTurn() {
  if (!G || G.busy || G.over) return;
  G.busy = true; G.sel = -1; render();
  await combat(G.me, G.foe, true);
  if (G.over) return;
  // ---- boss turn ----
  G.foe.maxCrystals = Math.min(10, G.foe.maxCrystals + 1);
  G.foe.crystals = G.foe.maxCrystals;
  G.foe.board.forEach(inst => { if (inst) { inst.fresh = false; if (inst.card.fx === 'grow') { inst.atk++; inst.hp++; } } });
  draw(G.foe); render(); await wait(450);
  await bossPlay();
  if (G.over) return;
  await combat(G.foe, G.me, false);
  if (G.over) return;
  G.busy = false;
  beginTurn();
}
async function bossPlay() {
  const skill = G.boss.skill;
  let guard = 0;
  while (guard++ < 8 && !G.over) {
    const options = [];
    G.foe.hand.forEach((id, i) => {
      const c = byId[id];
      if (c.cost > G.foe.crystals) return;
      if (c.spell) {
        if (needsLane(c)) {
          // Aim bolts at the scariest enemy creature, else the hero.
          let lane = -1, best = 0;
          G.me.board.forEach((inst, l) => { if (inst && inst.atk > best) { best = inst.atk; lane = l; } });
          options.push({ i, lane: lane >= 0 ? lane : Math.floor(rnd() * 3), score: c.cost + best });
        } else options.push({ i, lane: -1, score: c.cost });
      } else {
        // Prefer the lane where it trades best / threatens most.
        let lane = -1, score = -1;
        for (let l = 0; l < 3; l++) {
          if (G.foe.board[l]) continue;
          const mine = G.me.board[l];
          let s = c.atk + c.hp * 0.6 + rnd() * (1 - skill) * 6;
          if (!mine) s += 2.5;                       // open lane = face damage
          else if (c.atk >= mine.hp) s += 3;         // clean kill
          if (mine && mine.atk >= c.hp) s -= 1.5;    // dies for free
          if (s > score) { score = s; lane = l; }
        }
        if (lane >= 0) options.push({ i, lane, score });
      }
    });
    if (!options.length) break;
    options.sort((a, b) => b.score - a.score);
    const pick = skill > rnd() ? options[0] : options[Math.floor(rnd() * options.length)];
    const c = byId[G.foe.hand[pick.i]];
    if (c.spell) castSpell(G.foe, G.me, pick.i, pick.lane, false);
    else summon(G.foe, G.me, pick.i, pick.lane, false);
    render(); await wait(620);
    if (checkEnd()) return;
  }
}

// ---------------- endings ----------------
function checkEnd() {
  if (!G || G.over) return G && G.over;
  if (G.foe.hp <= 0) return finish(true);
  if (G.me.hp <= 0) return finish(false);
  return false;
}
function finish(won) {
  $('banner').classList.remove('show');
  G.over = true; G.busy = false;
  const boss = G.boss;
  if (won) {
    sfx.win();
    const beaten = store.beaten;
    if (!beaten.includes(bossIdx)) { beaten.push(bossIdx); store.beaten = beaten; }
  } else sfx.lose();
  const next = won && bossIdx < BOSSES.length - 1;
  $('end').className = won ? '' : 'lose';
  $('end').innerHTML = `
    <div class="big">${won ? '🏆' : '💀'}</div>
    <h1>${won ? 'VICTORY!' : 'DEFEAT'}</h1>
    <p>${won
      ? `${boss.face} <b>${boss.name}</b> bows over a table of cooling embers. “${bossIdx === BOSSES.length - 1
          ? 'The suits are yours, dealer.' : 'The next duelist is already shuffling.'}”`
      : `${boss.face} <b>${boss.name}</b> gathers your fallen cards one by one. “${boss.taunt}” The deck remembers — shuffle and rise.`}</p>
    <div class="stats">
      <div><b>${G.turn}</b>turns</div>
      <div><b>${G.me.damageDealt}</b>hero damage dealt</div>
      <div><b>${G.me.played}</b>cards played</div>
      <div><b>${Math.max(0, G.me.hp)} ♥</b>your health left</div>
    </div>
    <div class="menu">
      ${next ? '<button class="btn" id="nextBtn">⚔️ NEXT DUELIST</button>' : ''}
      <button class="btn" id="againBtn">${won ? '↻ REMATCH' : '↻ SHUFFLE &amp; RISE'}</button>
      <button class="btn ghost" id="homeBtn">🏠 TITLE</button>
    </div>`;
  $('end').classList.remove('hidden');
  $('againBtn').onclick = () => startGame();
  $('homeBtn').onclick = showTitle;
  if (next) $('nextBtn').onclick = () => { bossIdx++; startGame(); };
  render();
  return true;
}

// ---------------- title screen ----------------
function showTitle() {
  $('table').classList.add('hidden'); $('end').classList.add('hidden');
  $('title').classList.remove('hidden');
  const showcase = ['ember-dragon', 'tide-kraken', 'star-titan', 'thorn-treant', 'ember-phoenix'];
  $('fan').innerHTML = showcase.map((id, i) => {
    const c = byId[id];
    return `<div class="mini" style="transform:rotate(${(i - 2) * 7}deg) translateY(${Math.abs(i - 2) * 9}px)">
      ${cardHTML({ card: c, atk: c.atk, hp: c.hp, uid: 'fan' + i }, 'mini')}</div>`;
  }).join('');
  const beaten = store.beaten;
  $('ladder').innerHTML = BOSSES.map((b, i) => {
    const locked = i > 0 && !beaten.includes(i - 1) && !beaten.includes(i);
    return `<div class="rung ${locked ? 'locked' : ''} ${beaten.includes(i) ? 'beaten' : ''} ${i === bossIdx ? 'sel' : ''}" data-boss="${i}">
      <span class="face">${locked ? '🔒' : b.face}</span>${b.name}<br>
      <span style="color:#b9a8dd">♥${b.hp} · ${b.suits.map(s => SUITS[s].icon).join(' ')}</span>
      ${beaten.includes(i) ? '<br>🏆 beaten' : ''}</div>`;
  }).join('');
  document.querySelectorAll('.rung').forEach(el => el.addEventListener('click', () => {
    const i = Number(el.dataset.boss);
    if (el.classList.contains('locked')) return;
    bossIdx = i; showTitle();
  }));
  $('playBtn').innerHTML = `⚔️ &nbsp;DUEL ${BOSSES[bossIdx].name.toUpperCase()}`;
}

// Draft: pick 1 of 3, twelve times, two copies each = 24-card deck.
function startDraft() {
  const picks = [];
  const overlay = document.createElement('section');
  overlay.id = 'end';
  document.getElementById('app').appendChild(overlay);
  const offer = () => {
    if (picks.length >= 12) {
      draftedDeck = picks.flatMap(id => [id, id]);
      overlay.remove(); startGame(); return;
    }
    const three = shuffle(POOL.slice()).slice(0, 3);
    overlay.innerHTML = `<h1 style="font-size:44px">🎴 DRAFT — pick ${picks.length + 1} of 12</h1>
      <p>Two copies of every card you take. Build a suit, or break them all.</p>
      <div style="display:flex;gap:22px">${three.map(c =>
        `<div data-pick="${c.id}">${cardHTML({ card: c, atk: c.atk, hp: c.hp, uid: 'd' + c.id })}</div>`).join('')}</div>
      <p style="font-size:15px">Drafted so far: ${picks.map(id => byId[id].art).join(' ') || '—'}</p>`;
    overlay.querySelectorAll('[data-pick]').forEach(el => el.addEventListener('click', () => {
      picks.push(el.dataset.pick); sfx.play(); offer();
    }));
  };
  offer();
}

// ---------------- wiring ----------------
$('playBtn').onclick = () => { draftedDeck = null; startGame(); };
$('draftBtn').onclick = startDraft;
const toggleSound = () => {
  muted = !muted;
  $('soundBtn').innerHTML = muted ? '🔇 &nbsp;SOUND OFF' : '🔊 &nbsp;SOUND ON';
  $('mute2').textContent = muted ? '🔇 Muted' : '🔊 Sound';
};
$('soundBtn').onclick = toggleSound;
$('mute2').onclick = toggleSound;
$('endTurn').onclick = endTurn;
$('concede').onclick = () => { if (G && !G.over) { G.me.hp = 0; finish(false); } };
addEventListener('keydown', e => {
  if (!G || $('table').classList.contains('hidden')) return;
  if (e.code === 'Space') { e.preventDefault(); endTurn(); }
  const num = Number(e.key);
  if (num >= 1 && num <= G.me.hand.length) selectCard(num - 1);
  const lane = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
  if (lane !== undefined) playSelected(lane);
  if (e.key === 'Escape') { G.sel = -1; render(); }
});

// ---------------- screenshot poses (real game states, seeded) ----------------
function pose(kind) {
  bossIdx = 3;
  startGame();
  const put = (side, lane, id, hpLoss = 0) => {
    const c = byId[id];
    side.board[lane] = { card: c, atk: c.atk, hp: c.hp - hpLoss, uid: uid++, fresh: false, lane };
  };
  if (kind === 'cover' || kind === 'play') {
    G.turn = 6;
    G.me.hp = 21; G.foe.hp = 17;
    G.me.maxCrystals = 6; G.me.crystals = 4;
    G.foe.maxCrystals = 6; G.foe.crystals = 1;
    put(G.foe, 0, 'ember-phoenix', 1); put(G.foe, 1, 'tide-kraken', 2); put(G.foe, 2, 'star-sphinx');
    put(G.me, 0, 'ember-knight'); put(G.me, 1, 'thorn-bear', 2); put(G.me, 2, 'thorn-treant');
    G.me.hand = ['ember-dragon', 'tide-surge', 'star-judgment', 'thorn-wolf', 'ember-bolt'];
    G.foe.hand = ['star-titan', 'ember-rain', 'tide-whale'];
    G.me.deck = G.me.deck.slice(0, 13); G.foe.deck = G.foe.deck.slice(0, 15);
    G.sel = 4;
    log('⚔️ Phoenix of Dawn strikes Ember Knight for 5.');
    log('🌳 Old Treant grows roots: +1/+1.');
    log('◆ Turn 6: 4 crystals left. Falling Starfire is lit — choose its lane.');
  } else if (kind === 'win') {
    G.turn = 9; G.me.hp = 14; G.foe.hp = 0; G.me.damageDealt = 36; G.me.played = 17;
    put(G.me, 0, 'ember-dragon'); put(G.me, 1, 'thorn-treant'); put(G.me, 2, 'star-titan');
    render(); finish(true); return;
  } else if (kind === 'loss') {
    G.turn = 8; G.me.hp = 0; G.foe.hp = 19; G.me.damageDealt = 17; G.me.played = 14;
    put(G.foe, 0, 'ember-dragon'); put(G.foe, 1, 'tide-kraken'); put(G.foe, 2, 'star-titan');
    render(); finish(false); return;
  }
  $('banner').classList.remove('show');
  render();
}

const shot = params.get('shot');
if (shot === 'title') { store.beaten = [0, 1]; bossIdx = 2; showTitle(); }
else if (shot) pose(shot);
else showTitle();

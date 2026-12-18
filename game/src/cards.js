// Emberfall card pool: four suits, each with its own temperament.
// Ember burns fast, Tide heals and draws, Thorn grows roots, Star bends fate.
// kw = keyword line printed on the card; fx = machine-readable effect.

export const SUITS = {
  ember: { icon: '🔥', name: 'Ember' },
  tide:  { icon: '🌊', name: 'Tide' },
  thorn: { icon: '🌿', name: 'Thorn' },
  star:  { icon: '⭐', name: 'Star' },
};

// id, name, suit, cost, attack, health, art, keyword text, effect
const C = (id, name, suit, cost, atk, hp, art, kw, fx = null) =>
  ({ id, name, suit, cost, atk, hp, art, kw, fx, spell: false });
const S = (id, name, suit, cost, art, kw, fx) =>
  ({ id, name, suit, cost, atk: 0, hp: 0, art, kw, fx, spell: true });

export const POOL = [
  // ---- Ember: aggression, burn, haste of the heart ----
  C('ember-imp',     'Cinder Imp',      'ember', 1, 2, 1, '👺', 'Swift — strikes the turn it lands.', 'swift'),
  C('ember-fox',     'Ashen Fox',       'ember', 2, 3, 2, '🦊', 'Swift. Burns bright, burns brief.', 'swift'),
  C('ember-knight',  'Ember Knight',    'ember', 3, 4, 3, '♞', 'On summon: deal 1 to the enemy hero.', 'ping1'),
  C('ember-phoenix', 'Phoenix of Dawn', 'ember', 5, 5, 4, '🦅', 'Swift. Death is a rumour here.', 'swift'),
  C('ember-dragon',  'Caldera Dragon',  'ember', 7, 8, 7, '🐉', 'On summon: deal 2 to every enemy.', 'nova2'),
  C('ember-golem',   'Magma Golem',     'ember', 4, 4, 6, '🌋', 'Slow stone, certain fire.'),
  S('ember-bolt',    'Falling Starfire','ember', 2, '☄️', 'Deal 3 damage to a lane.', 'bolt3'),
  S('ember-rain',    'Rain of Embers',  'ember', 4, '🌠', 'Deal 2 damage to every enemy creature.', 'rain2'),

  // ---- Tide: healing, draw, patience ----
  C('tide-sprite',   'Brook Sprite',    'tide', 1, 1, 3, '🧚', 'On summon: heal your hero 2.', 'heal2'),
  C('tide-turtle',   'Reefback Turtle', 'tide', 2, 1, 6, '🐢', 'Guard — enemies must strike it first.', 'guard'),
  C('tide-siren',    'Siren of Shoals', 'tide', 3, 3, 4, '🧜‍♀️', 'On summon: draw a card.', 'draw1'),
  C('tide-kraken',   'Kraken Below',    'tide', 6, 6, 8, '🦑', 'Guard. The deep keeps its own counsel.', 'guard'),
  C('tide-whale',    'Moonwhale',       'tide', 5, 4, 7, '🐋', 'On summon: heal your hero 4.', 'heal4'),
  C('tide-crab',     'Lantern Crab',    'tide', 2, 2, 3, '🦀', 'On summon: gain a crystal this turn.', 'crystal1'),
  S('tide-surge',    'Healing Surge',   'tide', 2, '💧', 'Heal your hero 6.', 'heal6'),
  S('tide-insight',  'Deep Insight',    'tide', 3, '🔮', 'Draw 2 cards.', 'draw2'),

  // ---- Thorn: roots, growth, endurance ----
  C('thorn-sprout',  'Sproutling',      'thorn', 1, 1, 2, '🌱', 'Grows +1/+1 each of your turns.', 'grow'),
  C('thorn-wolf',    'Briar Wolf',      'thorn', 2, 3, 3, '🐺', 'Swift among the thorns.', 'swift'),
  C('thorn-bear',    'Mossback Bear',   'thorn', 4, 4, 7, '🐻', 'Guard. Winter is coming for you.', 'guard'),
  C('thorn-treant',  'Old Treant',      'thorn', 6, 5, 10, '🌳', 'Grows +1/+1 each of your turns.', 'grow'),
  C('thorn-stag',    'Verdant Stag',    'thorn', 3, 3, 5, '🦌', 'On summon: heal your hero 3.', 'heal3'),
  C('thorn-owl',     'Canopy Owl',      'thorn', 2, 2, 2, '🦉', 'On summon: draw a card.', 'draw1'),
  S('thorn-roots',   'Strangling Roots','thorn', 3, '🪢', 'Deal 4 damage to a lane.', 'bolt4'),
  S('thorn-bloom',   'Wild Bloom',      'thorn', 3, '🌸', 'Your creatures gain +1/+2.', 'bloom'),

  // ---- Star: fate, shields, the long game ----
  C('star-acolyte',  'Star Acolyte',    'star', 1, 2, 2, '🧙', 'On summon: gain a crystal this turn.', 'crystal1'),
  C('star-knight',   'Comet Knight',    'star', 3, 4, 4, '🛡️', 'Guard of the falling sky.', 'guard'),
  C('star-sphinx',   'Void Sphinx',     'star', 4, 4, 5, '🦁', 'On summon: draw a card.', 'draw1'),
  C('star-titan',    'Astral Titan',    'star', 8, 9, 9, '🗿', 'It was old when the suits were dealt.'),
  C('star-moth',     'Luna Moth',       'star', 2, 2, 4, '🦋', 'On summon: heal your hero 2.', 'heal2'),
  C('star-serpent',  'Eclipse Serpent', 'star', 5, 6, 5, '🐍', 'Swift through the dark.', 'swift'),
  S('star-judgment', 'Final Judgment',  'star', 5, '⚖️', 'Deal 6 damage to a lane.', 'bolt6'),
  S('star-fortune',  'Wheel of Fortune','star', 2, '🎡', 'Draw 1. Heal your hero 3.', 'fortune'),
];

export const byId = Object.fromEntries(POOL.map(c => [c.id, c]));

// The five duelists of the ladder, weakest first. Each favours two suits.
export const BOSSES = [
  { name: 'Pippa the Spark',   face: '🧑‍🎤', title: 'Street duelist of the Ash Market', hp: 24, suits: ['ember', 'thorn'], skill: 0.35, taunt: 'Cards up! The market watches.' },
  { name: 'Captain Brine',     face: '🏴‍☠️', title: 'Tide-caller of the Drowned Fleet', hp: 28, suits: ['tide', 'ember'], skill: 0.5, taunt: 'The tide always collects.' },
  { name: 'Mother Bramble',    face: '🧝‍♀️', title: 'Keeper of the Thornwood Gate', hp: 32, suits: ['thorn', 'tide'], skill: 0.65, taunt: 'Roots remember every trespass.' },
  { name: 'The Ashen Oracle',  face: '🔮', title: 'Seer of the Emberfall', hp: 36, suits: ['star', 'ember'], skill: 0.8, taunt: 'I have seen your last card.' },
  { name: 'SOVEREIGN OF SUITS', face: '👑', title: 'Dealer of the First Deck', hp: 42, suits: ['ember', 'tide', 'thorn', 'star'], skill: 0.95, taunt: 'Every suit bows. Yours will too.' },
];

export const LANES = [
  { name: 'EMBER PEAKS', icon: '🌋' },
  { name: 'TIDEWATER',   icon: '🌊' },
  { name: 'THORNWOOD',   icon: '🌲' },
];

// A balanced 24-card starter deck: two copies of twelve.
export function starterDeck() {
  const picks = [
    'ember-imp', 'ember-fox', 'ember-knight', 'ember-golem', 'ember-bolt',
    'tide-sprite', 'tide-turtle', 'tide-siren', 'tide-surge',
    'thorn-sprout', 'thorn-wolf', 'thorn-bear', 'thorn-roots',
    'star-acolyte', 'star-knight', 'star-moth', 'star-fortune',
    'ember-phoenix', 'tide-whale', 'thorn-stag', 'star-sphinx',
    'ember-rain', 'thorn-bloom', 'star-judgment',
  ];
  return picks.slice(0, 24);
}

// Boss decks lean into their suits with extra copies of the heavy cards.
export function bossDeck(boss) {
  const mine = POOL.filter(c => boss.suits.includes(c.suit));
  const deck = [];
  for (const c of mine) { deck.push(c.id); if (c.cost <= 4) deck.push(c.id); }
  return deck.slice(0, 26);
}

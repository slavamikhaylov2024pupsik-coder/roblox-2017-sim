const canvas = document.getElementById('game') || (() => {
  const c = document.createElement('canvas');
  c.id = 'game';
  document.body.appendChild(c);
  return c;
})();
const ctx = canvas.getContext('2d');

let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { 
  W = canvas.width = window.innerWidth; 
  H = canvas.height = window.innerHeight; 
  initField(); 
});

// Audio Synthesizer (Web Audio API)
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

function playSfx(type) {
  try {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'dig') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 + Math.random() * 80, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.start(t);
      osc.stop(t + 0.08);
    } else if (type === 'pop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(650, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.14);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.start(t);
      osc.stop(t + 0.14);
    } else if (type === 'token') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t);
      osc.frequency.setValueAtTime(659.25, t + 0.04);
      osc.frequency.setValueAtTime(783.99, t + 0.08);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t);
      osc.stop(t + 0.18);
    } else if (type === 'sting') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.1);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'sprout') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.linearRampToValueAtTime(880, t + 0.25);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.start(t);
      osc.stop(t + 0.3);
    } else if (type === 'fanfare') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t + idx * 0.07);
        g.gain.setValueAtTime(0.15, t + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.25);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(t + idx * 0.07);
        o.stop(t + idx * 0.07 + 0.26);
      });
    }
  } catch (e) {}
}

// Fallback Default Content if window.SWARM_CONTENT is missing
if (!window.SWARM_CONTENT) {
  window.SWARM_CONTENT = {
    version: "1.0.0",
    tools: [
      { id: "scooper", name: "Plastic Scooper", cost: 0, power: 3, radius: 42, cooldown: 250, color: "#dfe6e9" },
      { id: "rake", name: "Golden Rake", cost: 150, power: 10, radius: 58, cooldown: 220, color: "#f5cd30" },
      { id: "scythe", name: "Crimson Scythe", cost: 750, power: 30, radius: 76, cooldown: 180, color: "#ff4757" },
      { id: "porcelain", name: "Porcelain Dipper", cost: 3500, power: 90, radius: 98, cooldown: 150, color: "#70a1ff" }
    ],
    bags: [
      { id: "pouch", name: "Tiny Pouch", cost: 0, cap: 60 },
      { id: "jar", name: "Honey Jar", cost: 100, cap: 250 },
      { id: "backpack", name: "Red Backpack", cost: 500, cap: 1200 },
      { id: "canister", name: "Porcelain Port-O-Hive", cost: 2500, cap: 6000 }
    ],
    fields: [
      { id: "dandelion", name: "Dandelion Field", reqBees: 0, mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] },
      { id: "strawberry", name: "Strawberry Field (2.5x)", reqBees: 3, mult: 2.5, bg: "#2e6f40", colors: ["#ff4757", "#ffffff", "#ff6b81"] },
      { id: "bamboo", name: "Blue Flower Field (6x)", reqBees: 6, mult: 6, bg: "#265c42", colors: ["#1e90ff", "#70a1ff", "#ffffff"] },
      { id: "mountain", name: "Mountain Top (18x)", reqBees: 10, mult: 18, bg: "#34495e", colors: ["#ff4757", "#1e90ff", "#f5cd30"] }
    ],
    beeTypes: [
      { id: "basic", name: "Basic Bee", rarity: "Common", color: "#f5cd30", stripe: "#111", gather: 3, speed: 3.4, token: "honey" },
      { id: "bomber", name: "Bomber Bee", rarity: "Rare", color: "#dfe4ea", stripe: "#2f3542", gather: 6, speed: 3.8, token: "bomb" },
      { id: "hasty", name: "Hasty Bee", rarity: "Rare", color: "#fffa65", stripe: "#e67e22", gather: 5, speed: 5.4, token: "haste" },
      { id: "crimson", name: "Crimson Bee", rarity: "Legendary", color: "#ff4757", stripe: "#111", gather: 15, speed: 4.8, token: "crit" },
      { id: "tabby", name: "Tabby Bee", rarity: "Mythic", color: "#ff9f43", stripe: "#5f27cd", gather: 38, speed: 5.8, token: "mega" }
    ]
  };
}

// State Management
const rawSave = localStorage.getItem('bss2d_save');
const state = JSON.parse(rawSave || 'null') || {
  honey: 50,
  pollen: 0,
  toolId: 'scooper',
  bagId: 'pouch',
  fieldId: 'dandelion',
  unlockedTools: ['scooper'],
  unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false, bond: 0 }],
  eggCost: 60,
  rjCost: 300,
  converting: false,
  quest: {
    bear: "Black Bear",
    title: "Pollen Foraging I",
    target: 200,
    progress: 0,
    reward: 150,
    tier: 1
  },
  combo: 0,
  frenzy: 0
};

// Ensure robust bees structure
if (!Array.isArray(state.bees) || state.bees.length === 0) {
  state.bees = [{ typeId: 'basic', level: 1, gifted: false, bond: 0 }];
}
if (!state.quest) {
  state.quest = { bear: "Black Bear", title: "Pollen Foraging I", target: 200, progress: 0, reward: 150, tier: 1 };
}

// Active Entities & Systems
const mouse = { x: W / 2, y: H / 2, down: false };
let flowers = [];
let tokens = [];
let popups = [];
let beeEntities = [];
let sprouts = [];
let particles = [];
let boss = null;
let shake = 0;
let globalTick = 0;
let lastDigTime = 0;
let comboTimer = 0;

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0]; }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0]; }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0]; }
function getBeeDef(typeId) { return window.SWARM_CONTENT.beeTypes.find(b => b.id === typeId) || window.SWARM_CONTENT.beeTypes[0]; }

// Field Grid Initialization
function initField() {
  flowers = [];
  const f = getField();
  const cols = 18;
  const rows = 11;
  const cellSize = Math.min((W * 0.58) / cols, (H * 0.68) / rows);
  const startX = (W - cols * cellSize) / 2;
  const startY = 120 + (H - 120 - rows * cellSize) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: startX + c * cellSize + cellSize / 2,
        y: startY + r * cellSize + cellSize / 2,
        size: cellSize * 0.42,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0,
        petalCount: 4 + Math.floor(Math.random() * 3)
      });
    }
  }
}

// Synchronize physical bee entities with player swarm state
function syncBees() {
  while (beeEntities.length < state.bees.length) {
    const idx = beeEntities.length;
    const beeData = state.bees[idx];
    const def = getBeeDef(beeData.typeId);
    beeEntities.push({
      dataIndex: idx,
      typeId: beeData.typeId,
      x: W / 2 + (Math.random() - 0.5) * 200,
      y: H / 2 + (Math.random() - 0.5) * 200,
      vx: 0,
      vy: 0,
      targetX: W / 2,
      targetY: H / 2,
      angle: 0,
      state: 'idle',
      actionTimer: Math.random() * 60,
      wingTimer: Math.random() * 10,
      def: def
    });
  }
  if (beeEntities.length > state.bees.length) {
    beeEntities.length = state.bees.length;
  }
}

// Quest Progression
function addQuestProgress(amount) {
  if (!state.quest) return;
  state.quest.progress = Math.min(state.quest.target, state.quest.progress + amount);
  if (state.quest.progress >= state.quest.target) {
    state.honey += state.quest.reward;
    playSfx('fanfare');
    shake = 12;
    popups.push({
      x: W / 2,
      y: 110,
      text: `🎉 QUEST COMPLETE! +${state.quest.reward.toLocaleString()} Honey!`,
      color: "#f5cd30",
      life: 140,
      size: 24
    });
    
    // Auto-advance quest
    const nextTier = (state.quest.tier || 1) + 1;
    const bears = ["Black Bear", "Brown Bear", "Panda Bear", "Polar Bear"];
    const bear = bears[(nextTier - 1) % bears.length];
    state.quest = {
      bear: bear,
      title: `${bear}'s Order #${nextTier}`,
      target: Math.round(180 * Math.pow(1.5, nextTier)),
      progress: 0,
      reward: Math.round(150 * Math.pow(1.55, nextTier)),
      tier: nextTier
    };
  }
}

// Sprout Event System
function spawnSprout(forcedTier) {
  if (sprouts.length >= 2) return;
  const tiers = [
    { type: 'Green', hp: 800, maxHp: 800, color: '#2ecc71', reward: 30 },
    { type: 'Gold', hp: 2500, maxHp: 2500, color: '#f1c40f', reward: 60 },
    { type: 'Diamond', hp: 7000, maxHp: 7000, color: '#3498db', reward: 120 }
  ];
  const choice = forcedTier || (Math.random() < 0.65 ? tiers[0] : (Math.random() < 0.88 ? tiers[1] : tiers[2]));
  const randFlower = flowers[Math.floor(Math.random() * flowers.length)] || { x: W / 2, y: H / 2 };

  sprouts.push({
    x: randFlower.x,
    y: randFlower.y,
    hp: choice.hp,
    maxHp: choice.maxHp,
    type: choice.type,
    color: choice.color,
    radius: 36,
    wobble: 0
  });

  playSfx('sprout');
  popups.push({
    x: randFlower.x,
    y: randFlower.y - 45,
    text: `🌱 ${choice.type.toUpperCase()} SPROUT SPAWNED!`,
    color: choice.color,
    life: 100,
    size: 20
  });
}

// Field Boss System (King Beetle / Mondo Chick)
function spawnBoss() {
  if (boss) return;
  const isMondo = Math.random() < 0.35;
  const bossType = isMondo ? "Mondo Chick" : "King Beetle";
  const bossColor = isMondo ? "#fffa65" : "#c0392b";
  const hp = isMondo ? 12000 : 6000;

  boss = {
    name: bossType,
    hp: hp,
    maxHp: hp,
    x: W / 2,
    y: H / 2 - 40,
    targetX: W / 2,
    targetY: H / 2 - 40,
    size: 55,
    color: bossColor,
    timer: 0,
    jumpTimer: 0,
    aliveTime: 0
  };

  playSfx('sting');
  shake = 16;
  popups.push({
    x: W / 2,
    y: 150,
    text: `⚠️ DANGER: ${bossType.toUpperCase()} HAS INVADED!`,
    color: "#ff4757",
    life: 130,
    size: 26
  });
}

// Token Spawner
function spawnToken(x, y, type, value = 1) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 2 + Math.random() * 4.5;
  tokens.push({
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 1.5,
    type: type, // 'honey', 'bomb', 'haste', 'crit', 'treat'
    value: value,
    life: 380,
    radius: 14
  });
}

// Explosive Token Blast
function triggerBomb(x, y) {
  shake = 10;
  playSfx('pop');
  const tool = getTool();
  const blastRadius = 140;

  for (let i = 0; i < 24; i++) {
    const angle = Math.random() * Math.PI * 2;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * (3 + Math.random() * 5),
      vy: Math.sin(angle) * (3 + Math.random() * 5),
      color: '#f39c12',
      life: 30,
      size: 4 + Math.random() * 4
    });
  }

  let gathered = 0;
  flowers.forEach(fl => {
    if (Math.hypot(fl.x - x, fl.y - y) < blastRadius && fl.growth > 0.2) {
      gathered += tool.power * 2.2 * fl.growth;
      fl.growth = 0;
    }
  });

  if (boss && Math.hypot(boss.x - x, boss.y - y) < blastRadius) {
    const bombDmg = 350;
    boss.hp -= bombDmg;
    popups.push({ x: boss.x, y: boss.y - 20, text: `💥 -${bombDmg}`, color: '#e74c3c', life: 40, size: 22 });
  }

  const field = getField();
  const total = gathered * field.mult;
  const bag = getBag();
  const before = state.pollen;
  state.pollen = Math.min(bag.cap, state.pollen + total);
  addQuestProgress(state.pollen - before);
  popups.push({ x: x, y: y, text: `💣 BOMB! +${Math.round(total)} Pollen`, color: '#f39c12', life: 60, size: 20 });
}

// Dig Action at Coordinates
function digAt(x, y) {
  const tool = getTool();
  const bag = getBag();
  const field = getField();
  const now = Date.now();
  if (now - lastDigTime < tool.cooldown * 0.75) return;
  lastDigTime = now;

  initAudio();
  playSfx('dig');

  // Combo system
  state.combo++;
  comboTimer = 90;
  const comboMult = 1 + Math.min(2.0, state.combo * 0.02);

  // Dig Particle FX
  for (let i = 0; i < 6; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 2,
      color: tool.color,
      life: 20,
      size: 3 + Math.random() * 3
    });
  }

  let dugTotal = 0;
  flowers.forEach(fl => {
    const dist = Math.hypot(fl.x - x, fl.y - y);
    if (dist < tool.radius) {
      if (fl.growth > 0.15) {
        const yieldAmt = tool.power * field.mult * comboMult * fl.growth;
        dugTotal += yieldAmt;
        fl.growth = 0;

        if (Math.random() < 0.08) {
          spawnToken(fl.x, fl.y, 'honey', 15 * field.mult);
        } else if (Math.random() < 0.03) {
          spawnToken(fl.x, fl.y, 'bomb', 1);
        }
      }
    }
  });

  if (dugTotal > 0) {
    const space = bag.cap - state.pollen;
    const added = Math.min(space, dugTotal);
    state.pollen += added;
    addQuestProgress(added);

    popups.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 15,
      text: `+${Math.round(added)}`,
      color: space <= 0 ? '#ff4757' : '#ffffff',
      life: 45,
      size: 16
    });

    if (state.pollen >= bag.cap && space > 0) {
      popups.push({ x: W / 2, y: H / 2, text: "🎒 BACKPACK FULL! Convert at Hive!", color: "#e74c3c", life: 80, size: 24 });
    }
  }

  // Sprout Interaction
  sprouts.forEach((sp, idx) => {
    if (Math.hypot(sp.x - x, sp.y - y) < sp.radius + tool.radius * 0.6) {
      const dmg = tool.power * 4 * comboMult;
      sp.hp -= dmg;
      sp.wobble = 8;
      playSfx('pop');
      popups.push({ x: sp.x, y: sp.y - 20, text: `-${Math.round(dmg)}`, color: sp.color, life: 35, size: 18 });

      if (sp.hp <= 0) {
        // Sprout Pops! Massive shower of tokens!
        playSfx('fanfare');
        shake = 14;
        const count = 18 + Math.floor(Math.random() * 14);
        for (let k = 0; k < count; k++) {
          const tType = Math.random() < 0.7 ? 'honey' : (Math.random() < 0.85 ? 'treat' : 'bomb');
          spawnToken(sp.x, sp.y, tType, 25 * field.mult);
        }
        popups.push({ x: sp.x, y: sp.y - 40, text: `🌟 SPROUT POPPED!`, color: '#f1c40f', life: 100, size: 26 });
        sprouts.splice(idx, 1);
      }
    }
  });

  // Boss Hit
  if (boss && Math.hypot(boss.x - x, boss.y - y) < boss.size + tool.radius * 0.7) {
    const isCrit = Math.random() < 0.2;
    const hitDmg = tool.power * (isCrit ? 6 : 2.5) * comboMult;
    boss.hp -= hitDmg;
    shake = Math.min(15, shake + 4);
    playSfx('sting');

    popups.push({
      x: boss.x + (Math.random() - 0.5) * 40,
      y: boss.y - 30,
      text: `${isCrit ? '💥 CRIT! ' : ''}-${Math.round(hitDmg)}`,
      color: isCrit ? '#f39c12' : '#ff4757',
      life: 45,
      size: isCrit ? 22 : 18
    });

    if (boss.hp <= 0) {
      shake = 22;
      playSfx('fanfare');
      const reward = 4500 * field.mult;
      state.honey += reward;
      for (let i = 0; i < 28; i++) {
        spawnToken(boss.x, boss.y, Math.random() < 0.6 ? 'honey' : 'treat', 50);
      }
      popups.push({
        x: boss.x,
        y: boss.y - 50,
        text: `👑 BOSS SLAIN! +${reward.toLocaleString()} HONEY!`,
        color: '#f1c40f',
        life: 140,
        size: 28
      });
      boss = null;
    }
  }
}

// Instant Hive Conversion
function convertHive() {
  if (state.pollen <= 0) return;
  initAudio();
  playSfx('fanfare');
  const converted = Math.round(state.pollen * 1.25);
  state.honey += converted;
  state.pollen = 0;
  shake = 6;
  popups.push({
    x: W / 2,
    y: H / 2,
    text: `🍯 +${converted.toLocaleString()} HONEY MADE!`,
    color: '#f5cd30',
    life: 90,
    size: 26
  });
}

// Buy Egg / RJ Helpers
function buyEgg() {
  if (state.honey >= state.eggCost) {
    state.honey -= state.eggCost;
    state.eggCost = Math.round(state.eggCost * 1.55);
    const types = window.SWARM_CONTENT.beeTypes;
    const roll = Math.random();
    let picked = types[0];
    if (roll > 0.94) picked = types.find(t => t.id === 'tabby') || types[0];
    else if (roll > 0.80) picked = types.find(t => t.id === 'crimson') || types[0];
    else if (roll > 0.50) picked = types.find(t => t.id === 'hasty') || types[0];
    else if (roll > 0.30) picked = types.find(t => t.id === 'bomber') || types[0];

    const isGifted = Math.random() < 0.08;
    state.bees.push({
      typeId: picked.id,
      level: 1,
      gifted: isGifted,
      bond: 0
    });
    playSfx('fanfare');
    shake = 10;
    popups.push({
      x: W / 2,
      y: H / 2 - 80,
      text: `🐣 HATCHED ${isGifted ? '⭐ GIFTED ' : ''}${picked.name.toUpperCase()}!`,
      color: isGifted ? '#f1c40f' : picked.color,
      life: 120,
      size: 24
    });
    syncBees();
  }
}

// Input Handlers
window.addEventListener('pointerdown', (e) => {
  initAudio();
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.down = true;

  // Check UI Conversion button click
  const convBtnRect = { x: W / 2 - 90, y: H - 75, w: 180, h: 48 };
  if (mouse.x >= convBtnRect.x && mouse.x <= convBtnRect.x + convBtnRect.w &&
      mouse.y >= convBtnRect.y && mouse.y <= convBtnRect.y + convBtnRect.h) {
    convertHive();
    return;
  }

  // Egg Hatch button click
  const hatchBtnRect = { x: 30, y: H - 75, w: 160, h: 48 };
  if (mouse.x >= hatchBtnRect.x && mouse.x <= hatchBtnRect.x + hatchBtnRect.w &&
      mouse.y >= hatchBtnRect.y && mouse.y <= hatchBtnRect.y + hatchBtnRect.h) {
    buyEgg();
    return;
  }

  // Sprout summon button click
  const sproutBtnRect = { x: W - 190, y: H - 75, w: 160, h: 48 };
  if (mouse.x >= sproutBtnRect.x && mouse.x <= sproutBtnRect.x + sproutBtnRect.w &&
      mouse.y >= sproutBtnRect.y && mouse.y <= sproutBtnRect.y + sproutBtnRect.h) {
    if (state.honey >= 100) {
      state.honey -= 100;
      spawnSprout();
    } else {
      popups.push({ x: W - 110, y: H - 90, text: "Need 100 Honey!", color: "#ff4757", life: 40, size: 16 });
    }
    return;
  }

  digAt(mouse.x, mouse.y);
});

window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  if (mouse.down) digAt(mouse.x, mouse.y);
});

window.addEventListener('pointerup', () => { mouse.down = false; });

// Main Simulation Tick
function update() {
  globalTick++;
  syncBees();

  // Combo decay
  if (comboTimer > 0) {
    comboTimer--;
    if (comboTimer === 0) state.combo = 0;
  }

  if (shake > 0) shake *= 0.88;
  if (shake < 0.2) shake = 0;

  // Flowers regeneration
  flowers.forEach(f => {
    if (f.growth < 1) f.growth = Math.min(1, f.growth + 0.0035);
  });

  // Random Sprout Spawn
  if (sprouts.length === 0 && Math.random() < 0.0006) {
    spawnSprout();
  }

  // Random Boss Spawn
  if (!boss && Math.random() < 0.0003) {
    spawnBoss();
  }

  // Boss AI
  if (boss) {
    boss.aliveTime++;
    boss.jumpTimer += 0.06;
    boss.x += (Math.sin(boss.jumpTimer * 0.6) * 1.8);
    boss.y += (Math.cos(boss.jumpTimer * 0.4) * 0.8);
    // Keep in flower field
    boss.x = Math.max(W * 0.25, Math.min(W * 0.75, boss.x));
    boss.y = Math.max(160, Math.min(H - 160, boss.y));

    // Boss stomp damage/spits
    if (boss.aliveTime % 140 === 0) {
      shake = 8;
      playSfx('sting');
      // Ruin nearby flowers
      flowers.forEach(f => {
        if (Math.hypot(f.x - boss.x, f.y - boss.y) < 90) f.growth = 0;
      });
    }
  }

  // Sprout AI & Wobble
  sprouts.forEach(sp => {
    if (sp.wobble > 0) sp.wobble *= 0.85;
  });

  // Bees Simulation (Combat, Pollinating, and Token dropping)
  beeEntities.forEach((bee, i) => {
    const beeData = state.bees[bee.dataIndex] || { level: 1, gifted: false };
    const def = bee.def;
    bee.wingTimer += 0.45;
    bee.actionTimer--;

    // Choose target: Boss first, then Sprout, then flowers
    if (bee.actionTimer <= 0) {
      bee.actionTimer = 50 + Math.random() * 60;
      if (boss && Math.random() < 0.7) {
        bee.targetX = boss.x + (Math.random() - 0.5) * 80;
        bee.targetY = boss.y + (Math.random() - 0.5) * 80;
        bee.state = 'attack';
      } else if (sprouts.length > 0 && Math.random() < 0.6) {
        const targetSprout = sprouts[0];
        bee.targetX = targetSprout.x + (Math.random() - 0.5) * 50;
        bee.targetY = targetSprout.y + (Math.random() - 0.5) * 50;
        bee.state = 'sprout';
      } else {
        const randFlower = flowers[Math.floor(Math.random() * flowers.length)];
        if (randFlower) {
          bee.targetX = randFlower.x;
          bee.targetY = randFlower.y;
          bee.state = 'gather';
        }
      }
    }

    // Move toward target
    const dx = bee.targetX - bee.x;
    const dy = bee.targetY - bee.y;
    const dist = Math.hypot(dx, dy);
    const speed = def.speed * (1 + beeData.level * 0.05);

    if (dist > 10) {
      bee.vx += (dx / dist) * 0.35;
      bee.vy += (dy / dist) * 0.35;
    }
    bee.vx *= 0.88;
    bee.vy *= 0.88;
    bee.x += bee.vx * speed * 0.45;
    bee.y += bee.vy * speed * 0.45;
    bee.angle = Math.atan2(bee.vy, bee.vx);

    // Bee Interaction upon arriving
    if (dist < 28) {
      if (bee.state === 'attack' && boss) {
        const stingDmg = def.gather * (beeData.gifted ? 2.8 : 1.5) * beeData.level;
        boss.hp -= stingDmg;
        playSfx('sting');
        popups.push({ x: bee.x, y: bee.y - 12, text: `-${Math.round(stingDmg)}`, color: '#e74c3c', life: 25, size: 14 });
        bee.targetX = bee.x + (Math.random() - 0.5) * 120;
        bee.targetY = bee.y + (Math.random() - 0.5) * 120;
        bee.state = 'idle';

        if (boss.hp <= 0) {
          state.honey += 4500 * getField().mult;
          boss = null;
        }
      } else if (bee.state === 'sprout' && sprouts.length > 0) {
        sprouts[0].hp -= def.gather * 2;
        sprouts[0].wobble = 5;
        bee.state = 'idle';
      } else if (bee.state === 'gather') {
        const bag = getBag();
        const gatherAmt = def.gather * (beeData.gifted ? 2 : 1) * getField().mult;
        const add = Math.min(bag.cap - state.pollen, gatherAmt);
        state.pollen += add;
        addQuestProgress(add);

        // Chance to spawn special ability token
        if (Math.random() < 0.12) {
          spawnToken(bee.x, bee.y, def.token || 'honey', 12);
        }
        bee.state = 'idle';
      }
    }
  });

  // Token Simulation & Magnetism to Cursor
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tk = tokens[i];
    tk.life--;
    tk.x += tk.vx;
    tk.y += tk.vy;
    tk.vx *= 0.94;
    tk.vy *= 0.94;

    // Magnetism toward player cursor
    const distMouse = Math.hypot(mouse.x - tk.x, mouse.y - tk.y);
    if (distMouse < 180) {
      const pull = (180 - distMouse) / 180 * 7;
      tk.vx += ((mouse.x - tk.x) / distMouse) * pull;
      tk.vy += ((mouse.y - tk.y) / distMouse) * pull;
    }

    if (distMouse < 28 || tk.life <= 0) {
      if (distMouse < 28) {
        playSfx('token');
        if (tk.type === 'honey') {
          const hVal = Math.round(tk.value * 25);
          state.honey += hVal;
          popups.push({ x: tk.x, y: tk.y - 12, text: `🍯 +${hVal}`, color: '#f5cd30', life: 30, size: 16 });
        } else if (tk.type === 'bomb') {
          triggerBomb(tk.x, tk.y);
        } else if (tk.type === 'treat') {
          // Level up a random bee
          const b = state.bees[Math.floor(Math.random() * state.bees.length)];
          if (b) {
            b.bond = (b.bond || 0) + 1;
            if (b.bond >= b.level * 3) {
              b.level++;
              b.bond = 0;
              playSfx('fanfare');
              popups.push({ x: tk.x, y: tk.y - 20, text: `⭐ BEE LEVEL ${b.level}!`, color: '#3498db', life: 60, size: 20 });
            }
          }
        }
      }
      tokens.splice(i, 1);
    }
  }

  // Particles update
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life--;
    p.x += p.vx;
    p.y += p.vy;
    p.size *= 0.95;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Floating Popups update
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life--;
    p.y -= 0.85;
    if (p.life <= 0) popups.splice(i, 1);
  }

  // Auto-Save periodically
  if (globalTick % 240 === 0) {
    try {
      localStorage.setItem('bss2d_save', JSON.stringify(state));
    } catch (e) {}
  }

  // Safe DOM text updates
  const uiHoney = document.getElementById('ui-honey');
  if (uiHoney) uiHoney.innerText = Math.floor(state.honey).toLocaleString();
  const uiPollen = document.getElementById('ui-pollen');
  if (uiPollen) uiPollen.innerText = `${Math.floor(state.pollen).toLocaleString()} / ${getBag().cap.toLocaleString()}`;
}

// Render Engine
function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();

  // Screen shake
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // Field Arena Background Plate
  const fieldDef = getField();
  ctx.fillStyle = fieldDef.bg || '#2e6f40';
  ctx.fillRect(W * 0.18, 110, W * 0.64, H - 200);
  ctx.strokeStyle = '#1e3723';
  ctx.lineWidth = 6;
  ctx.strokeRect(W * 0.18, 110, W * 0.64, H - 200);

  // Field Grass / Flowers
  flowers.forEach(f => {
    ctx.save();
    ctx.translate(f.x, f.y);
    const s = f.size * (0.4 + f.growth * 0.6);

    // Flower Stem / Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(0, 3, s * 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Petals
    ctx.fillStyle = f.color;
    ctx.globalAlpha = 0.35 + f.growth * 0.65;
    for (let i = 0; i < f.petalCount; i++) {
      const ang = (i * Math.PI * 2) / f.petalCount;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * (s * 0.5), Math.sin(ang) * (s * 0.5), s * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flower Center
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Sprouts Rendering
  sprouts.forEach(sp => {
    ctx.save();
    ctx.translate(sp.x + (Math.random() - 0.5) * sp.wobble, sp.y);

    // Sprout Seed Body
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, sp.radius * 0.8, sp.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Sprout Leaves
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath();
    ctx.ellipse(-10, -sp.radius * 0.7, 8, 16, -0.4, 0, Math.PI * 2);
    ctx.ellipse(10, -sp.radius * 0.7, 8, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Health Bar
    const bw = 70;
    const bh = 9;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(-bw / 2, -sp.radius - 20, bw, bh);
    ctx.fillStyle = sp.color;
    ctx.fillRect(-bw / 2 + 1, -sp.radius - 19, (bw - 2) * (sp.hp / sp.maxHp), bh - 2);

    // Label
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${sp.type} Sprout`, 0, -sp.radius - 24);
    ctx.restore();
  });

  // Boss Rendering
  if (boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Boss Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, boss.size * 0.7, boss.size, boss.size * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss Body
    ctx.fillStyle = boss.color;
    ctx.beginPath();
    ctx.roundRect(-boss.size / 2, -boss.size / 2, boss.size, boss.size, 16);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2c3e50';
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(-boss.size * 0.35, -boss.size * 0.25, 12, 12);
    ctx.fillRect(boss.size * 0.12, -boss.size * 0.25, 12, 12);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-boss.size * 0.25, -boss.size * 0.20, 6, 6);
    ctx.fillRect(boss.size * 0.22, -boss.size * 0.20, 6, 6);

    // Boss HP Bar
    const hpWidth = 140;
    const hpHeight = 14;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(-hpWidth / 2, -boss.size - 28, hpWidth, hpHeight);
    const pct = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-hpWidth / 2 + 2, -boss.size - 26, (hpWidth - 4) * pct, hpHeight - 4);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`👑 ${boss.name}: ${Math.ceil(boss.hp)}/${boss.maxHp}`, 0, -boss.size - 33);
    ctx.restore();
  }

  // Tokens Rendering
  tokens.forEach(tk => {
    ctx.save();
    ctx.translate(tk.x, tk.y);

    // Glow Aura
    ctx.fillStyle = tk.type === 'honey' ? '#f1c40f' : (tk.type === 'bomb' ? '#e74c3c' : '#3498db');
    ctx.beginPath();
    ctx.arc(0, 0, tk.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Token Icon
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tk.type === 'honey' ? '🍯' : (tk.type === 'bomb' ? '💣' : '⭐'), 0, 0);
    ctx.restore();
  });

  // Bees Rendering (Roblox 2017 Blocky Style)
  beeEntities.forEach(bee => {
    const beeData = state.bees[bee.dataIndex] || { level: 1, gifted: false };
    const def = bee.def;

    ctx.save();
    ctx.translate(bee.x, bee.y);

    // Gifted Aura Sparkle
    if (beeData.gifted) {
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + Math.sin(globalTick * 0.1) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Facing direction
    const faceLeft = Math.cos(bee.angle) < 0;
    if (faceLeft) ctx.scale(-1, 1);

    // Wings
    const wingFlap = Math.sin(bee.wingTimer) * 0.45;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(-4, -14, 6, 12 + wingFlap * 4, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Body (Striped Cuboid)
    ctx.fillStyle = def.color || '#f5cd30';
    ctx.fillRect(-14, -10, 28, 20);

    // Stripe
    ctx.fillStyle = def.stripe || '#111';
    ctx.fillRect(-4, -10, 8, 20);

    // Face / Eye
    ctx.fillStyle = '#000';
    ctx.fillRect(6, -6, 4, 5);

    // Level Tag
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Lv.${beeData.level}`, bee.x, bee.y - 18);
  });

  // Particles Rendering
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, p.size), 0, Math.PI * 2);
    ctx.fill();
  });

  // Floating Popups
  popups.forEach(p => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 25);
    ctx.fillStyle = p.color;
    ctx.font = `bold ${p.size || 18}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'black';
    ctx.shadowBlur = 4;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  });

  // Cursor Tool Circle
  const tool = getTool();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, tool.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Roblox 2017 Top Quest Banner & HUD
  ctx.fillStyle = 'rgba(20, 25, 35, 0.88)';
  ctx.fillRect(W * 0.25, 12, W * 0.5, 78);
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W * 0.25, 12, W * 0.5, 78);

  // Quest Info
  if (state.quest) {
    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🐻 ${state.quest.bear}: ${state.quest.title}`, W * 0.25 + 16, 34);

    // Quest Bar
    const qbW = W * 0.5 - 32;
    const qPct = Math.min(1, state.quest.progress / state.quest.target);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(W * 0.25 + 16, 44, qbW, 14);
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(W * 0.25 + 16, 44, qbW * qPct, 14);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(state.quest.progress)} / ${state.quest.target} Pollen (Reward: ${state.quest.reward} Honey)`, W * 0.5, 56);

    // Combo Indicator
    if (state.combo > 2) {
      ctx.fillStyle = '#e67e22';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`🔥 COMBO x${state.combo} (+${Math.round(state.combo * 2)}%)`, W * 0.75 - 16, 34);
    }
  }

  // Interactive Bottom Control Buttons
  // Convert Hive Button
  const convBtnRect = { x: W / 2 - 90, y: H - 75, w: 180, h: 48 };
  ctx.fillStyle = state.pollen > 0 ? '#f39c12' : '#7f8c8d';
  ctx.fillRect(convBtnRect.x, convBtnRect.y, convBtnRect.w, convBtnRect.h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(convBtnRect.x, convBtnRect.y, convBtnRect.w, convBtnRect.h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🍯 MAKE HONEY', W / 2, H - 45);

  // Hatch Egg Button
  const hatchBtnRect = { x: 30, y: H - 75, w: 160, h: 48 };
  ctx.fillStyle = state.honey >= state.eggCost ? '#27ae60' : '#7f8c8d';
  ctx.fillRect(hatchBtnRect.x, hatchBtnRect.y, hatchBtnRect.w, hatchBtnRect.h);
  ctx.strokeStyle = '#fff';
  ctx.strokeRect(hatchBtnRect.x, hatchBtnRect.y, hatchBtnRect.w, hatchBtnRect.h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`🐣 HATCH EGG (${state.eggCost}H)`, 110, H - 46);

  // Summon Sprout Button
  const sproutBtnRect = { x: W - 190, y: H - 75, w: 160, h: 48 };
  ctx.fillStyle = state.honey >= 100 ? '#2980b9' : '#7f8c8d';
  ctx.fillRect(sproutBtnRect.x, sproutBtnRect.y, sproutBtnRect.w, sproutBtnRect.h);
  ctx.strokeStyle = '#fff';
  ctx.strokeRect(sproutBtnRect.x, sproutBtnRect.y, sproutBtnRect.w, sproutBtnRect.h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('🌱 SPROUT (100H)', W - 110, H - 46);

  ctx.restore();

  update();
  requestAnimationFrame(draw);
}

// Start Game
initField();
syncBees();
requestAnimationFrame(draw);

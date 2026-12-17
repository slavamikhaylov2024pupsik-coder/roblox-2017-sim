const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { 
  W = canvas.width = window.innerWidth; 
  H = canvas.height = window.innerHeight; 
  initField(); 
});

// Web Audio API Retro Bee & Synth Sound System
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSfx(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const t = audioCtx.currentTime;

  if (type === 'dig') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'triangle'; osc.frequency.setValueAtTime(320 + Math.random()*120, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.12, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.start(t); osc.stop(t + 0.08);
  } else if (type === 'token') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(660, t); osc.frequency.setValueAtTime(990, t + 0.05);
    gain.gain.setValueAtTime(0.15, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
    osc.start(t); osc.stop(t + 0.16);
  } else if (type === 'convert') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(1040, t + 0.15);
    gain.gain.setValueAtTime(0.14, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.start(t); osc.stop(t + 0.15);
  } else if (type === 'hit') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'square'; osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    osc.start(t); osc.stop(t + 0.1);
  } else if (type === 'pop') {
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    osc.start(t); osc.stop(t + 0.2);
  } else if (type === 'frenzy') {
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.type = 'sine'; o.frequency.setValueAtTime(freq, t + i*0.06);
      g.gain.setValueAtTime(0.1, t + i*0.06); g.gain.exponentialRampToValueAtTime(0.001, t + i*0.06 + 0.2);
      o.start(t + i*0.06); o.stop(t + i*0.06 + 0.2);
    });
  } else if (type === 'boss_defeat') {
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, t + i*0.08);
      g.gain.setValueAtTime(0.15, t + i*0.08); g.gain.exponentialRampToValueAtTime(0.001, t + i*0.08 + 0.3);
      o.start(t + i*0.08); o.stop(t + i*0.08 + 0.3);
    });
  }
}

// Persistent Save State
const rawSave = localStorage.getItem('bss2d_save');
const state = JSON.parse(rawSave || 'null') || {
  honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion',
  unlockedTools: ['scooper'], unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false }],
  eggCost: 50, rjCost: 250, converting: false,
  quest: { name: "Black Bear's First Task", target: 500, progress: 0, reward: 250, completed: false }
};

// Evolution: Safe defaults for new features
state.combo = state.combo || 0;
state.comboTimer = state.comboTimer || 0;
state.frenzyTimer = state.frenzyTimer || 0;
state.melodyStack = 0;
state.melodyTimer = 0;
state.bees.forEach(b => { if(!b.level) b.level = 1; });

if (window.SWARM_CONTENT) {
  document.getElementById('ver-tag').innerText = `v${window.SWARM_CONTENT.version} | Elite Evolution`;
}

const mouse = { x: W / 2, y: H / 2, down: false };
let lastDig = 0, digPulse = 0, hasteTimer = 0, critTimer = 0, shake = 0, globalTick = 0;
let flowers = [], tokens = [], popups = [], beeEntities = [], sprouts = [], particles = [], sprinklers = [], marks = [];

const BOSS_TYPES = {
  beetle: { name: "KING BEETLE", hp: 2000, color: "#eb4d4b", size: 90, reward: 2500, behavior: 'charge', aura: 'rgba(235, 77, 75, 0.3)' },
  chick: { name: "MONDO CHICK", hp: 12000, color: "#f9ca24", size: 130, reward: 12000, behavior: 'sine', aura: 'rgba(249, 202, 36, 0.3)' },
  bear: { name: "TUNNEL BEAR", hp: 60000, color: "#636e72", size: 170, reward: 55000, behavior: 'stalk', aura: 'rgba(99, 110, 114, 0.3)' },
  stickbug: { name: "STICK BUG", hp: 180000, color: "#6ab04c", size: 150, reward: 150000, behavior: 'pulse', aura: 'rgba(106, 176, 76, 0.3)' }
};
let activeBoss = null;

function getTool() { return (window.SWARM_CONTENT?.tools || []).find(t => t.id === state.toolId) || { id: "scooper", power: 3, radius: 38, cooldown: 280, color: "#fff" }; }
function getBag() { return (window.SWARM_CONTENT?.bags || []).find(b => b.id === state.bagId) || { id: "pouch", cap: 50 }; }
function getField() { return (window.SWARM_CONTENT?.fields || []).find(f => f.id === state.fieldId) || { id: "dandelion", mult: 1, bg: "#3b873e", colors: ["#ffffff", "#f5cd30"] }; }

function syncBeeEntities() {
  beeEntities = state.bees.map((b, i) => {
    const tpl = (window.SWARM_CONTENT?.beeTypes || []).find(t => t.id === b.typeId) || { id: "basic", color: "#f5cd30", stripe: "#111", gather: 2, speed: 3.2, token: "honey" };
    const levelMult = 1 + (b.level - 1) * 0.15;
    return {
      ...tpl, ...b, idx: i,
      x: W/2 + (Math.random()-0.5)*400, y: H/2 + (Math.random()-0.5)*400,
      tx: W/2, ty: H/2, timer: Math.random()*60, mode: 'gather', wingAngle: 0,
      curGather: tpl.gather * levelMult, curSpeed: tpl.speed * (1 + (b.level-1)*0.08),
      beam: { active: 0, x: 0, y: 0 }
    };
  });
}

function initField() {
  flowers = []; sprouts = []; activeBoss = null; particles = []; marks = [];
  const f = getField();
  const marginX = 320, marginY = 100;
  const cols = Math.floor((W - marginX * 2) / 52);
  const rows = Math.floor((H - marginY - 140) / 52);
  
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: marginX + c * 52 + 26, y: marginY + r * 52 + 26,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        growth: 1.0, tier: Math.random() > 0.92 ? 2 : 1
      });
    }
  }
  sprinklers = [{ x: W / 2, y: H / 2, angle: 0, radius: 180 }];
}

function spawnSprout() {
  const f = getField();
  const roll = Math.random();
  const st = roll > 0.96 ? { type: "supreme", color: "#e056fd", name: "💎 SUPREME SPROUT", hp: 45000, reward: 40 } : 
             roll > 0.88 ? { type: "rare", color: "#3498db", name: "💎 RARE SPROUT", hp: 12000, reward: 15 } : 
             roll > 0.7 ? { type: "moon", color: "#a29bfe", name: "🌙 MOON SPROUT", hp: 5000, reward: 8 } : 
             { type: "common", color: "#2ecc71", name: "🌱 SPROUT", hp: 1800, reward: 4 };
  
  sprouts.push({
    x: 400 + Math.random() * (W - 800), y: 200 + Math.random() * (H - 400),
    hp: st.hp * f.mult, maxHp: st.hp * f.mult, size: 50, meta: st
  });
  addPopup(W/2, 120, `${st.name} APPEARED!`, st.color);
}

function spawnBoss() {
  const f = getField();
  let type = BOSS_TYPES.beetle;
  if (f.id === 'mountain') type = BOSS_TYPES.bear;
  else if (f.id === 'bamboo' || f.id === 'strawberry') type = BOSS_TYPES.chick;
  if (Math.random() < 0.04) type = BOSS_TYPES.stickbug;

  activeBoss = { ...type, x: W/2, y: H/2, maxHp: type.hp, curHp: type.hp, timer: 0, vx: 3.5, vy: 3.5, angle: 0, hitFlash: 0 };
  addPopup(W/2, 200, `⚠️ WARNING: ${activeBoss.name} ⚠️`, activeBoss.color);
}

function addPopup(x, y, text, color = "#fff") {
  popups.push({ x, y, text, color, life: 75, vy: -1.8 });
}

function addParticle(x, y, color, size = 6, speed = 4) {
  const angle = Math.random() * Math.PI * 2;
  const spd = (Math.random() * 0.8 + 0.4) * speed;
  particles.push({ x, y, color, size, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, life: 55, maxLife: 55 });
}

function triggerCombo(amount = 1) {
  state.combo += amount;
  state.comboTimer = 240;
  if (state.combo >= 100 && state.frenzyTimer <= 0) {
    state.frenzyTimer = 650;
    playSfx('frenzy');
    shake = 2.0;
    addPopup(W/2, H/2, "🔥 HYPER POLLEN FRENZY: 5X POWER! 🔥", "#f1c40f");
  }
}

function collectPollen(x, y, amount, isCrit = false, beeSource = false) {
  const bag = getBag();
  if (state.pollen >= bag.cap) return;

  let mult = getField().mult * (1 + (state.combo / 30) * 0.25);
  mult *= (state.frenzyTimer > 0 ? 5.0 : 1.0);
  mult *= (critTimer > 0 ? 3.0 : 1.0);
  if (isCrit) mult *= 2.5;
  if (beeSource && beeSource.gifted) mult *= 2.0;
  
  marks.forEach(m => { if (Math.hypot(m.x - x, m.y - y) < m.radius) mult *= 1.8; });

  const gain = Math.ceil(amount * mult);
  state.pollen = Math.min(bag.cap, state.pollen + gain);
  triggerCombo(1);

  if (!state.quest.completed) {
    state.quest.progress += gain;
    if (state.quest.progress >= state.quest.target) {
      state.quest.completed = true;
      state.honey += state.quest.reward;
      playSfx('boss_defeat');
      addPopup(W/2, 140, "🏆 QUEST FINISHED! +" + state.quest.reward.toLocaleString() + "🍯", "#f1c40f");
      setTimeout(newQuest, 4500);
    }
  }

  if (Math.random() < 0.1) addPopup(x, y - 20, `+${gain}`, isCrit ? "#ff4757" : "#fff");
}

function newQuest() {
  const titles = ["Sunflower Grind", "Rhino Beetle Hunt", "Spider Den Sweep", "Pineapple Party", "Mountain Top Mastery", "Coco Cover", "Stump Field Slog"];
  const rank = Math.floor(state.honey / 100000);
  const target = 65000 * Math.pow(1.9, rank);
  state.quest = { name: titles[rank % titles.length], target: Math.floor(target), progress: 0, reward: Math.floor(target * 0.8), completed: false };
}

function digAt(x, y) {
  const tool = getTool();
  if (Date.now() - lastDig < tool.cooldown) return;
  lastDig = Date.now();
  digPulse = 1.0;
  playSfx('dig');

  sprouts.forEach((s, i) => {
    if (Math.hypot(s.x - x, s.y - y) < tool.radius + 60) {
      const dmg = tool.power * (state.frenzyTimer > 0 ? 12 : 4);
      s.hp -= dmg;
      addParticle(s.x, s.y, s.meta.color, 12, 6);
      if (s.hp <= 0) {
        playSfx('pop');
        for (let j = 0; j < 35 * s.meta.reward; j++) {
          tokens.push({ x: s.x, y: s.y, type: Math.random() > 0.4 ? 'honey' : 'bomb', life: 800, vx: (Math.random()-0.5)*24, vy: (Math.random()-0.5)*24 });
        }
        sprouts.splice(i, 1);
        addPopup(s.x, s.y, "🌟 SPROUT EXPLOSION! 🌟", s.meta.color);
      }
    }
  });

  let total = 0;
  flowers.forEach(fl => {
    if (fl.growth > 0.1 && Math.hypot(fl.x - x, fl.y - y) <= tool.radius + 25) {
      total += tool.power * fl.tier * fl.growth;
      fl.growth = Math.max(0.05, fl.growth - 0.65);
      if (Math.random() < 0.12) addParticle(fl.x, fl.y, fl.color, 6, 3.5);
    }
  });
  if (total > 0) collectPollen(x, y, total * 0.45, Math.random() < 0.22);
}

canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', e => {
  mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
  tokens.forEach((tk, i) => { if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 75) { triggerToken(tk); tokens.splice(i, 1); } });
  digAt(mouse.x, mouse.y);
});
window.addEventListener('pointerup', () => mouse.down = false);

function triggerToken(tk) {
  playSfx('token');
  triggerCombo(5);
  if (tk.type === 'honey') {
    const b = Math.ceil(125 * getField().mult * (1 + state.bees.length * 0.6));
    state.honey += b;
    addPopup(tk.x, tk.y, `+${b.toLocaleString()}🍯`, "#f5cd30");
  } else if (tk.type === 'bomb') {
    flowers.forEach(fl => { if (Math.hypot(fl.x - tk.x, fl.y - tk.y) < 240) { collectPollen(fl.x, fl.y, getTool().power * 4.5); fl.growth = 0.05; } });
    addPopup(tk.x, tk.y, "🔥 BIG BOMB!", "#ff9f43");
    shake = 0.8;
  } else if (tk.type === 'haste') {
    hasteTimer = 650;
    addPopup(tk.x, tk.y, "⚡ HASTE", "#fff");
  } else if (tk.type === 'mark') {
    marks.push({ x: tk.x, y: tk.y, radius: 130, life: 850 });
    addPopup(tk.x, tk.y, "⭕ FIELD MARK", "#74b9ff");
  } else if (tk.type === 'melody') {
    state.melodyStack = Math.min(10, state.melodyStack + 1);
    state.melodyTimer = 850;
    addPopup(tk.x, tk.y, `🎵 MELODY x${state.melodyStack}`, "#a29bfe");
  }
}

const buyEggBtn = document.getElementById('btn-buy-egg');
if (buyEggBtn) buyEggBtn.onclick = () => {
    if (state.honey >= state.eggCost && state.bees.length < 25) {
      state.honey -= state.eggCost;
      state.eggCost = Math.floor(state.eggCost * 1.6);
      const pool = window.SWARM_CONTENT?.beeTypes || [];
      const roll = Math.random();
      let chosen = pool[0];
      if (roll > 0.97) chosen = pool[4] || pool[0]; 
      else if (roll > 0.85) chosen = pool[3] || pool[0]; 
      else if (roll > 0.6) chosen = pool[Math.min(2, pool.length - 1)];
      state.bees.push({ typeId: chosen.id, level: 1, gifted: Math.random() < 0.08 });
      syncBeeEntities(); renderUI(); playSfx('token');
    }
};

const rjBtn = document.getElementById('btn-royal-jelly');
if (rjBtn) rjBtn.onclick = () => {
    if (state.honey >= state.rjCost && state.bees.length > 0) {
      state.honey -= state.rjCost;
      state.rjCost = Math.floor(state.rjCost * 1.35);
      const idx = Math.floor(Math.random() * state.bees.length);
      const pool = (window.SWARM_CONTENT?.beeTypes || []).slice(1);
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      state.bees[idx].typeId = chosen.id;
      state.bees[idx].gifted = Math.random() < 0.12;
      syncBeeEntities(); renderUI(); playSfx('token');
    }
};

function renderUI() {
  const hg = document.getElementById('hive-grid');
  if (hg) {
    hg.innerHTML = '';
    for (let i = 0; i < 25; i++) {
      const slot = document.createElement('div');
      slot.className = 'hive-slot' + (state.bees[i]?.gifted ? ' gifted' : '');
      if (state.bees[i]) {
        const tpl = (window.SWARM_CONTENT?.beeTypes || []).find(t => t.id === state.bees[i].typeId) || { color: "#f5cd30" };
        slot.style.background = tpl.color;
        slot.innerHTML = `<div style="font-size:10px; font-weight:bold">${tpl.name.split(' ')[0]}</div><div style="font-size:9px">Lvl ${state.bees[i].level}</div>`;
        slot.onclick = () => {
            const cost = Math.floor(1200 * Math.pow(1.65, state.bees[i].level));
            if (state.honey >= cost) {
                state.honey -= cost; state.bees[i].level++;
                playSfx('token'); syncBeeEntities(); renderUI();
            }
        };
      } else { slot.innerText = '+'; }
      hg.appendChild(slot);
    }
  }

  const updateTab = (id, content, stateKey, stateEquip) => {
    const list = document.getElementById(id); if (!list) return;
    list.innerHTML = '';
    (content || []).forEach(item => {
      const b = document.createElement('button');
      const owned = state[stateKey].includes(item.id);
      const locked = item.reqBees !== undefined && state.bees.length < item.reqBees;
      b.className = 'shop-item' + (state[stateEquip] === item.id ? ' equipped' : '') + (locked ? ' locked' : '');
      b.innerHTML = `${item.name}<small>${locked ? 'Needs ' + item.reqBees + ' Bees' : (owned ? (state[stateEquip] === item.id ? 'Equip' : 'Select') : 'Cost: ' + item.cost.toLocaleString() + '🍯')}</small>`;
      b.onclick = () => {
        if (locked) return;
        if (owned) { state[stateEquip] = item.id; if (id === 'tab-fields') initField(); renderUI(); } 
        else if (state.honey >= item.cost) { state.honey -= item.cost; state[stateKey].push(item.id); state[stateEquip] = item.id; if (id === 'tab-fields') initField(); renderUI(); }
      };
      list.appendChild(b);
    });
  };

  updateTab('tab-tools', window.SWARM_CONTENT?.tools, 'unlockedTools', 'toolId');
  updateTab('tab-bags', window.SWARM_CONTENT?.bags, 'unlockedBags', 'bagId');
  updateTab('tab-fields', window.SWARM_CONTENT?.fields, 'fields', 'fieldId');
  document.getElementById('egg-cost').innerText = state.eggCost.toLocaleString();
  document.getElementById('rj-cost').innerText = state.rjCost.toLocaleString();
}

function update() {
  globalTick++;
  if (mouse.down) digAt(mouse.x, mouse.y);
  if (digPulse > 0) digPulse -= 0.08;
  if (hasteTimer > 0) hasteTimer--;
  if (critTimer > 0) critTimer--;
  if (shake > 0) shake -= 0.08;
  if (state.comboTimer > 0) state.comboTimer--; else state.combo = 0;
  if (state.frenzyTimer > 0) state.frenzyTimer--;
  if (state.melodyTimer > 0) state.melodyTimer--; else state.melodyStack = 0;

  marks = marks.filter(m => { m.life--; return m.life > 0; });
  flowers.forEach(fl => { if (fl.growth < 1) fl.growth += 0.0038; });
  sprinklers.forEach(sp => { sp.angle += 0.08; flowers.forEach(fl => { if (Math.hypot(fl.x - sp.x, fl.y - sp.y) < sp.radius) fl.growth = Math.min(1, fl.growth + 0.016); }); });

  if (!activeBoss && Math.random() < 0.00035) spawnBoss();
  if (!activeBoss && Math.random() < 0.00065) spawnSprout();

  if (activeBoss) {
    activeBoss.timer++;
    if (activeBoss.hitFlash > 0) activeBoss.hitFlash -= 0.1;
    if (activeBoss.behavior === 'sine') {
        activeBoss.x = W/2 + Math.sin(activeBoss.timer * 0.035) * (W*0.28);
        activeBoss.y = H/2 + Math.cos(activeBoss.timer * 0.055) * 160;
    } else if (activeBoss.behavior === 'charge') {
        activeBoss.x += activeBoss.vx; activeBoss.y += activeBoss.vy;
        if (activeBoss.x < 350 || activeBoss.x > W-350) { activeBoss.vx *= -1; shake = 0.4; }
        if (activeBoss.y < 150 || activeBoss.y > H-200) { activeBoss.vy *= -1; shake = 0.4; }
    } else if (activeBoss.behavior === 'pulse') {
        activeBoss.angle += 0.08;
        activeBoss.x = W/2 + Math.sin(activeBoss.angle) * 120;
        activeBoss.y = H/2 + Math.cos(activeBoss.angle * 0.7) * 120;
    } else if (activeBoss.behavior === 'stalk') {
        const dx = mouse.x - activeBoss.x, dy = mouse.y - activeBoss.y, d = Math.hypot(dx, dy);
        activeBoss.x += (dx/d) * 2.2; activeBoss.y += (dy/d) * 2.2;
    }
  }

  if (state.converting && state.pollen > 0) {
    const rate = Math.ceil((18 + state.bees.length * 12) * (state.frenzyTimer > 0 ? 5 : 1));
    const chunk = Math.min(state.pollen, rate);
    state.pollen -= chunk; state.honey += chunk;
    if (globalTick % 8 === 0) {
        addPopup(W/2, H/2 - 60, `+${chunk}🍯`, "#f5cd30");
        playSfx('convert');
    }
  } else if (state.pollen <= 0) state.converting = false;

  const spdMult = (hasteTimer > 0 ? 1.85 : 1.0) * (state.frenzyTimer > 0 ? 2.6 : 1.0) * (1 + state.melodyStack * 0.14);
  beeEntities.forEach(b => {
    b.timer--;
    b.wingAngle = Math.sin(globalTick * 0.65 + b.idx) * 0.6;
    if (b.beam.active > 0) b.beam.active--;

    if (activeBoss) {
      b.mode = 'attack';
      if (b.timer <= 0) {
        b.tx = activeBoss.x + (Math.random()-0.5)*180; b.ty = activeBoss.y + (Math.random()-0.5)*180;
        b.timer = 12 + Math.random()*15;
        const dmg = Math.ceil(b.curGather * (b.gifted ? 3.5 : 2) * (state.frenzyTimer > 0 ? 3.5 : 1));
        activeBoss.curHp -= dmg; 
        activeBoss.hitFlash = 1.0;
        shake = 0.45; playSfx('hit');
        b.beam = { active: 8, x: activeBoss.x, y: activeBoss.y };
        addParticle(activeBoss.x, activeBoss.y, activeBoss.color, 9, 6.5);
        if (activeBoss.curHp <= 0) {
          playSfx('boss_defeat');
          state.honey += activeBoss.reward;
          addPopup(activeBoss.x, activeBoss.y, `👑 VICTORIOUS! +${activeBoss.reward.toLocaleString()}🍯`, "#f1c40f");
          for (let i = 0; i < 45; i++) tokens.push({ x: activeBoss.x, y: activeBoss.y, type: 'honey', life: 700, vx: (Math.random()-0.5)*28, vy: (Math.random()-0.5)*28 });
          activeBoss = null;
        }
      }
    } else {
      b.mode = 'gather';
      if (b.timer <= 0) {
        b.tx = mouse.x + (Math.random()-0.5)*320; b.ty = mouse.y + (Math.random()-0.5)*320;
        b.timer = 28 + Math.random()*28;
        if (!state.converting && state.pollen < getBag().cap) {
          collectPollen(b.x, b.y, b.curGather, false, b);
          b.beam = { active: 10, x: b.tx, y: b.ty };
          if (Math.random() < 0.18) {
              const types = ['honey', 'bomb', 'mark', 'melody', 'haste'];
              tokens.push({ x: b.x, y: b.y, type: b.token || types[Math.floor(Math.random()*types.length)], life: 550, vx: 0, vy: 0 });
          }
        }
      }
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy) || 1;
    b.x += (dx / dist) * b.curSpeed * spdMult; b.y += (dy / dist) * b.curSpeed * spdMult;
  });

  tokens.forEach((tk, i) => {
    if (tk.vx) { tk.x += tk.vx; tk.y += tk.vy; tk.vx *= 0.95; tk.vy *= 0.95; }
    if (state.frenzyTimer > 0 || Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 240) {
        const dx = mouse.x - tk.x, dy = mouse.y - tk.y, d = Math.hypot(dx, dy);
        tk.x += (dx/d)*9.5; tk.y += (dy/d)*9.5;
    }
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < getTool().radius + 28) { triggerToken(tk); tokens.splice(i, 1); }
    tk.life--; if (tk.life <= 0) tokens.splice(i, 1);
  });

  particles.forEach((p, i) => { p.x += p.vx; p.y += p.vy; p.life--; if (p.life <= 0) particles.splice(i, 1); });
  popups.forEach((p, i) => { p.y += p.vy; p.life--; if (p.life <= 0) popups.splice(i, 1); });

  const bag = getBag();
  const isFull = state.pollen >= bag.cap;
  const convertBtn = document.getElementById('btn-convert');
  if (convertBtn) {
      convertBtn.classList.toggle('pulse', isFull);
      document.getElementById('convert-status').innerText = isFull ? '⚠️ FULL! CLICK TO CONVERT!' : (state.converting ? 'Converting...' : 'Convert Pollen');
      convertBtn.onclick = () => { if (state.pollen > 0) { state.converting = !state.converting; playSfx('convert'); } };
  }
  document.getElementById('ui-honey').innerText = Math.floor(state.honey).toLocaleString();
  document.getElementById('ui-pollen').innerText = `${Math.floor(state.pollen).toLocaleString()} / ${bag.cap.toLocaleString()}`;
  document.getElementById('ui-bees').innerText = `${state.bees.length} / 25`;
  document.getElementById('pollen-bar-fill').style.width = Math.min(100, (state.pollen / bag.cap) * 100) + '%';
  document.getElementById('pollen-bar-text').innerText = state.converting ? '✨ CONVERTING ✨' : `POLLEN: ${Math.floor(state.pollen).toLocaleString()} / ${bag.cap.toLocaleString()}`;

  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  ctx.save(); 
  if (shake > 0) ctx.translate((Math.random()-0.5)*shake*28, (Math.random()-0.5)*shake*28);
  
  // Field BG
  ctx.fillStyle = getField().bg; ctx.fillRect(0, 0, W, H);
  
  // Frenzy Overlay
  if (state.frenzyTimer > 0) {
    const grd = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W*0.8);
    grd.addColorStop(0, "rgba(241, 196, 15, 0.0)"); grd.addColorStop(1, "rgba(241, 196, 15, 0.15)");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
  }

  marks.forEach(m => {
      ctx.beginPath(); ctx.arc(m.x, m.y, m.radius, 0, Math.PI*2);
      ctx.fillStyle = "rgba(116, 185, 255, 0.28)"; ctx.fill();
      ctx.strokeStyle = "rgba(116, 185, 255, 0.65)"; ctx.lineWidth = 5; ctx.stroke();
  });

  flowers.forEach(fl => {
    const sz = 18 + fl.growth * 28;
    ctx.fillStyle = fl.color; ctx.globalAlpha = 0.35 + fl.growth * 0.65;
    ctx.fillRect(fl.x - sz/2, fl.y - sz/2, sz, sz);
    if (fl.tier === 2) { 
        ctx.strokeStyle = "#f1c40f"; ctx.lineWidth = 3; 
        ctx.strokeRect(fl.x - sz/2, fl.y - sz/2, sz, sz); 
        if (globalTick % 20 < 10) {
           ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.4;
           ctx.fillRect(fl.x - sz/2, fl.y - sz/2, sz, 2);
        }
    }
  });
  ctx.globalAlpha = 1;

  if (mouse.down && digPulse > 0) {
      const tool = getTool();
      ctx.beginPath(); ctx.arc(mouse.x, mouse.y, tool.radius + (1.0-digPulse)*25, 0, Math.PI*2);
      ctx.strokeStyle = "rgba(255,255,255," + (digPulse * 0.8) + ")"; ctx.lineWidth = 6; ctx.stroke();
  }

  particles.forEach(p => { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.life/p.maxLife), 0, Math.PI*2); ctx.fill(); });

  if (activeBoss) {
    ctx.save();
    ctx.shadowBlur = 35; ctx.shadowColor = activeBoss.color;
    ctx.fillStyle = activeBoss.hitFlash > 0.5 ? "#fff" : activeBoss.color;
    // Aura
    ctx.beginPath(); ctx.arc(activeBoss.x, activeBoss.y, activeBoss.size * 0.8, 0, Math.PI*2);
    ctx.fillStyle = activeBoss.aura; ctx.fill();
    // Body
    ctx.fillStyle = activeBoss.hitFlash > 0.5 ? "#fff" : activeBoss.color;
    ctx.fillRect(activeBoss.x - activeBoss.size/2, activeBoss.y - activeBoss.size/2, activeBoss.size, activeBoss.size);
    ctx.restore();

    // HP Bar
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(activeBoss.x - 75, activeBoss.y - activeBoss.size/2 - 40, 150, 20);
    ctx.fillStyle = "#ff4757"; ctx.fillRect(activeBoss.x - 75, activeBoss.y - activeBoss.size/2 - 40, 150 * (activeBoss.curHp/activeBoss.maxHp), 20);
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px Arial"; ctx.textAlign = "center";
    ctx.fillText(activeBoss.name, activeBoss.x, activeBoss.y - activeBoss.size/2 - 45);
  }

  tokens.forEach(tk => {
    ctx.fillStyle = tk.type === 'honey' ? '#f1c40f' : (tk.type === 'bomb' ? '#e67e22' : (tk.type === 'mark' ? '#3498db' : (tk.type === 'melody' ? '#9b59b6' : '#2ecc71')));
    ctx.beginPath(); ctx.arc(tk.x, tk.y, 24, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    // Gleam
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.arc(tk.x-6, tk.y-6, 8, 0, Math.PI*2); ctx.fill();
  });

  beeEntities.forEach(b => {
    if (b.beam.active > 0) {
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.beam.x, b.beam.y);
        ctx.strokeStyle = b.color; ctx.globalAlpha = b.beam.active / 10; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.gifted) {
        ctx.shadowBlur = 25; ctx.shadowColor = "#f1c40f";
        ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.arc(0,0,32,0,Math.PI*2); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.rotate(b.wingAngle); ctx.fillRect(-16, -24, 14, 11); ctx.rotate(-b.wingAngle*2); ctx.fillRect(4, -24, 14, 11);
    ctx.restore();
    ctx.fillStyle = b.color; ctx.fillRect(b.x - 17, b.y - 13, 34, 26);
    ctx.fillStyle = b.stripe; ctx.fillRect(b.x - 8, b.y - 13, 6, 26); ctx.fillRect(b.x + 6, b.y - 13, 6, 26);
  });

  sprouts.forEach(s => {
    ctx.save(); ctx.shadowBlur = 20; ctx.shadowColor = s.meta.color;
    ctx.fillStyle = s.meta.color; ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    // Sprout HP
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(s.x - 45, s.y + s.size + 18, 90, 10);
    ctx.fillStyle = s.meta.color; ctx.fillRect(s.x - 45, s.y + s.size + 18, 90 * (s.hp/s.maxHp), 10);
  });

  // Top Quest Banner
  ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(W/2 - 200, 25, 400, 75);
  ctx.strokeStyle = "#f1c40f"; ctx.lineWidth = 2; ctx.strokeRect(W/2 - 200, 25, 400, 75);
  ctx.fillStyle = "#f1c40f"; ctx.fillRect(W/2 - 180, 75, 360 * (state.quest.progress/state.quest.target), 12);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px Arial"; ctx.textAlign = "center";
  ctx.fillText(state.quest.name.toUpperCase(), W/2, 52);
  ctx.font = "bold 13px Arial"; ctx.fillText(`${Math.floor(state.quest.progress).toLocaleString()} / ${state.quest.target.toLocaleString()}`, W/2, 98);

  // Combo Meter UI
  if (state.combo > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(W/2 - 80, H - 150, 160, 40);
    ctx.fillStyle = "#f39c12"; ctx.font = "bold 22px Arial"; ctx.textAlign = "center";
    ctx.fillText(`COMBO x${state.combo}`, W/2, H - 122);
  }

  popups.forEach(p => { 
    ctx.fillStyle = p.color; ctx.font = "bold 22px Arial"; 
    ctx.shadowColor = "rgba(0,0,0,1)"; ctx.shadowBlur = 5; 
    ctx.fillText(p.text, p.x, p.y); 
    ctx.shadowBlur = 0; 
  });
  
  ctx.restore();
  requestAnimationFrame(() => { update(); draw(); });
}

syncBeeEntities(); initField(); renderUI(); draw();

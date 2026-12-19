// game.js - Bee Swarm 2D [2017] Protected & Pollinated Build
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
  initField();
});

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playSfx(type) {
  try {
    initAudio();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (type === 'dig') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300 + Math.random() * 80, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.start(t); osc.stop(t + 0.08);
    } else if (type === 'token') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.12);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.start(t); osc.stop(t + 0.12);
    } else if (type === 'sell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.setValueAtTime(780, t + 0.06);
      osc.frequency.setValueAtTime(1040, t + 0.12);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.22);
    } else if (type === 'boss') {
      [440, 554, 659, 880].forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.06);
        g.gain.setValueAtTime(0.18, t + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.28);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.28);
      });
    }
  } catch (e) {}
}

const defaultState = {
  honey: 60,
  pollen: 0,
  toolId: 'scooper',
  bagId: 'pouch',
  fieldId: 'dandelion',
  bees: [{ typeId: 'basic', level: 1, gifted: false }],
  eggCost: 60,
  jellyCost: 250,
  questIdx: 0,
  questProgress: 0,
  activeTab: 'tools'
};

const state = Object.assign({}, defaultState, JSON.parse(localStorage.getItem('bss2d_save') || 'null') || {});
if (!Array.isArray(state.bees) || state.bees.length === 0) {
  state.bees = [{ typeId: 'basic', level: 1, gifted: false }];
}

let flowers = [];
let tokens = [];
let popups = [];
let beeEntities = [];
let boss = null;
let shake = 0;
let hasteTimer = 0;
let lastDig = 0;
let mouse = { x: W / 2, y: H / 2, down: false };

function saveState() {
  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function getTool() {
  return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0];
}
function getBag() {
  return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0];
}
function getField() {
  return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0];
}
function getBeeDef(typeId) {
  return window.SWARM_CONTENT.beeTypes.find(b => b.id === typeId) || window.SWARM_CONTENT.beeTypes[0];
}
function getQuest() {
  const list = window.SWARM_CONTENT.quests || [];
  if (!list.length) return null;
  return list[state.questIdx % list.length];
}

function getFieldRect() {
  const left = Math.min(310, W * 0.23);
  const right = W - Math.min(310, W * 0.23);
  return { x: left, y: 74, w: Math.max(260, right - left), h: Math.max(240, H - 140) };
}

function initField() {
  flowers = [];
  const f = getField();
  const rect = getFieldRect();
  const cs = 46;
  const cols = Math.max(6, Math.floor((rect.w - 24) / cs));
  const rows = Math.max(5, Math.floor((rect.h - 24) / cs));
  const offX = rect.x + (rect.w - cols * cs) / 2 + cs / 2;
  const offY = rect.y + (rect.h - rows * cs) / 2 + cs / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      flowers.push({
        x: offX + c * cs,
        y: offY + r * cs,
        growth: 1,
        color: f.colors[Math.floor(Math.random() * f.colors.length)],
        size: 18
      });
    }
  }
}

function syncBeeEntities() {
  while (beeEntities.length < state.bees.length) {
    const idx = beeEntities.length;
    const def = getBeeDef(state.bees[idx].typeId);
    beeEntities.push({
      x: W / 2 + (Math.random() - 0.5) * 120,
      y: H / 2 + (Math.random() - 0.5) * 120,
      tx: W / 2,
      ty: H / 2,
      timer: 0,
      def
    });
  }
  beeEntities.length = state.bees.length;
  beeEntities.forEach((ent, i) => {
    ent.def = getBeeDef(state.bees[i].typeId);
  });
}

function addPopup(x, y, text, color = '#fff') {
  popups.push({ x, y, text, color, life: 48, vy: -1.3 });
}

function advanceQuest(type, amount = 1) {
  const q = getQuest();
  if (!q) return;
  if (q.type !== type) return;
  if (q.field && q.field !== state.fieldId) return;
  state.questProgress += amount;
  if (state.questProgress >= q.req) {
    state.honey += q.reward;
    playSfx('boss');
    addPopup(W / 2, 130, `QUEST DONE! +${q.reward} HONEY`, '#2ecc71');
    state.questIdx++;
    state.questProgress = 0;
  }
}

function spawnToken(x, y, kind) {
  const map = {
    honey: { label: '🍯', color: '#f5cd30' },
    bomb: { label: '💣', color: '#ff4757' },
    haste: { label: '⚡', color: '#00d2d3' },
    crit: { label: '🎯', color: '#ff6b81' },
    mega: { label: '👑', color: '#ff9f43' },
    goo: { label: '🟢', color: '#badc58' },
    spike: { label: '🗡️', color: '#a5b1c2' }
  };
  const info = map[kind] || map.honey;
  tokens.push({ x, y, kind, label: info.label, color: info.color, life: 420 });
}

function digAt(px, py) {
  const tool = getTool();
  const bag = getBag();
  const field = getField();
  if (Date.now() - lastDig < tool.cooldown) return;
  lastDig = Date.now();

  const rect = getFieldRect();
  if (px < rect.x || px > rect.x + rect.w || py < rect.y || py > rect.y + rect.h) return;

  playSfx('dig');
  let gained = 0;
  flowers.forEach(fl => {
    if (fl.growth > 0.25 && Math.hypot(fl.x - px, fl.y - py) <= tool.radius) {
      const amount = tool.power * field.mult * fl.growth;
      gained += amount;
      fl.growth = Math.max(0.1, fl.growth - 0.45);
    }
  });

  if (boss && Math.hypot(boss.x - px, boss.y - py) <= tool.radius + 35) {
    const dmg = tool.power * 3;
    boss.curHp -= dmg;
    shake = 6;
    addPopup(boss.x, boss.y - 30, `-${dmg}`, '#ff4757');
  }

  if (gained > 0) {
    const space = Math.max(0, bag.cap - state.pollen);
    const actual = Math.min(space, gained);
    state.pollen += actual;
    advanceQuest('pollen', actual);
    if (actual > 0) {
      addPopup(px, py - 14, `+${Math.ceil(actual)}`, '#fff');
    } else {
      addPopup(px, py - 14, 'BAG FULL!', '#ff4757');
    }
  }
}

function convertPollen() {
  if (state.pollen <= 0) return;
  const amount = Math.floor(state.pollen);
  state.honey += amount;
  state.pollen = 0;
  playSfx('sell');
  addPopup(160, 120, `+${amount} HONEY!`, '#f5cd30');
  renderUI();
  saveState();
}

function buyEgg() {
  if (state.honey < state.eggCost || state.bees.length >= 28) return;
  state.honey -= state.eggCost;
  state.eggCost = Math.floor(state.eggCost * 1.45);
  const pool = window.SWARM_CONTENT.beeTypes;
  const roll = Math.random();
  let chosen = pool[0];
  if (roll > 0.94) chosen = pool[pool.length - 1];
  else if (roll > 0.80) chosen = pool[Math.min(4, pool.length - 1)];
  else if (roll > 0.55) chosen = pool[Math.min(3, pool.length - 1)];
  else if (roll > 0.30) chosen = pool[Math.min(1, pool.length - 1)];

  state.bees.push({ typeId: chosen.id, level: 1, gifted: Math.random() < 0.1 });
  advanceQuest('egg_hatch', 1);
  syncBeeEntities();
  playSfx('boss');
  addPopup(160, 200, `NEW: ${chosen.name}!`, chosen.color);
  renderUI();
  saveState();
}

function useRoyalJelly() {
  if (state.honey < state.jellyCost || state.bees.length === 0) return;
  state.honey -= state.jellyCost;
  const idx = Math.floor(Math.random() * state.bees.length);
  const pool = window.SWARM_CONTENT.beeTypes;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  state.bees[idx].typeId = chosen.id;
  syncBeeEntities();
  playSfx('token');
  addPopup(160, 260, `MUTATED: ${chosen.name}!`, '#00d2d3');
  renderUI();
  saveState();
}

function renderHive() {
  const grid = document.getElementById('hive-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < 28; i++) {
    const slot = document.createElement('div');
    slot.className = 'hive-slot';
    if (state.bees[i]) {
      const def = getBeeDef(state.bees[i].typeId);
      slot.style.background = def.color;
      slot.style.color = '#111';
      slot.style.fontWeight = 'bold';
      slot.title = def.name;
      slot.innerText = def.name.slice(0, 3).toUpperCase();
    } else {
      slot.innerText = i + 1;
    }
    grid.appendChild(slot);
  }
}

function renderShop() {
  const container = document.getElementById('shop-list');
  if (!container) return;
  container.innerHTML = '';

  if (state.activeTab === 'tools') {
    window.SWARM_CONTENT.tools.forEach(t => {
      const owned = state.toolId === t.id;
      const div = document.createElement('div');
      div.className = 'shop-item' + (owned ? ' active' : '');
      div.innerHTML = `<div><b>${t.name}</b><small>Сила: ${t.power} | Радиус: ${t.radius}</small></div>
        <button class="btn-buy" ${owned || state.honey < t.cost ? 'disabled' : ''}>${owned ? 'Взято' : t.cost + ' 🍯'}</button>`;
      div.querySelector('button').onclick = () => {
        if (state.honey >= t.cost) {
          state.honey -= t.cost;
          state.toolId = t.id;
          playSfx('sell');
          renderUI();
          saveState();
        }
      };
      container.appendChild(div);
    });
  } else if (state.activeTab === 'bags') {
    window.SWARM_CONTENT.bags.forEach(b => {
      const owned = state.bagId === b.id;
      const div = document.createElement('div');
      div.className = 'shop-item' + (owned ? ' active' : '');
      div.innerHTML = `<div><b>${b.name}</b><small>Вместимость: ${b.cap}</small></div>
        <button class="btn-buy" ${owned || state.honey < b.cost ? 'disabled' : ''}>${owned ? 'Взято' : b.cost + ' 🍯'}</button>`;
      div.querySelector('button').onclick = () => {
        if (state.honey >= b.cost) {
          state.honey -= b.cost;
          state.bagId = b.id;
          playSfx('sell');
          renderUI();
          saveState();
        }
      };
      container.appendChild(div);
    });
  } else if (state.activeTab === 'fields') {
    window.SWARM_CONTENT.fields.forEach(f => {
      const active = state.fieldId === f.id;
      const locked = state.bees.length < f.reqBees;
      const div = document.createElement('div');
      div.className = 'shop-item' + (active ? ' active' : '');
      div.innerHTML = `<div><b>${f.name}</b><small>Множитель x${f.mult} | Нужно пчёл: ${f.reqBees}</small></div>
        <button class="btn-buy" ${active || locked ? 'disabled' : ''}>${active ? 'Тут' : locked ? '🔒 ' + f.reqBees : 'Идти'}</button>`;
      div.querySelector('button').onclick = () => {
        if (!locked) {
          state.fieldId = f.id;
          boss = null;
          initField();
          playSfx('token');
          renderUI();
          saveState();
        }
      };
      container.appendChild(div);
    });
  }
}

function renderUI() {
  const bag = getBag();
  const elHoney = document.getElementById('ui-honey');
  const elPollen = document.getElementById('ui-pollen');
  const elBees = document.getElementById('ui-bees');
  const elEgg = document.getElementById('ui-egg-cost');
  const elJelly = document.getElementById('ui-jelly-cost');
  const elVer = document.getElementById('version-badge');
  const sellBtn = document.getElementById('btn-sell');
  const barFill = document.getElementById('pollen-fill');
  const barText = document.getElementById('pollen-text');

  if (elHoney) elHoney.innerText = Math.floor(state.honey);
  if (elPollen) elPollen.innerText = `${Math.floor(state.pollen)} / ${bag.cap}`;
  if (elBees) elBees.innerText = `${state.bees.length} / 28`;
  if (elEgg) elEgg.innerText = state.eggCost;
  if (elJelly) elJelly.innerText = state.jellyCost;
  if (elVer) elVer.innerText = `v${window.SWARM_CONTENT.version} | ${window.SWARM_CONTENT.lastUpdateNote}`;

  const pct = Math.min(100, (state.pollen / bag.cap) * 100);
  if (barFill) barFill.style.width = pct + '%';
  if (barText) barText.innerText = `ПЫЛЬЦА: ${Math.floor(state.pollen)} / ${bag.cap}`;
  if (sellBtn) {
    if (pct >= 90) sellBtn.classList.add('pulse-sell');
    else sellBtn.classList.remove('pulse-sell');
  }

  renderHive();
  renderShop();
}

function bindEvents() {
  const sellBtn = document.getElementById('btn-sell');
  const eggBtn = document.getElementById('btn-egg');
  const jellyBtn = document.getElementById('btn-jelly');
  if (sellBtn) sellBtn.onclick = convertPollen;
  if (eggBtn) eggBtn.onclick = buyEgg;
  if (jellyBtn) jellyBtn.onclick = useRoyalJelly;

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTab = btn.dataset.tab;
      renderShop();
    };
  });

  canvas.addEventListener('pointerdown', e => {
    mouse.down = true;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    digAt(mouse.x, mouse.y);
  });
  canvas.addEventListener('pointermove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (mouse.down) digAt(mouse.x, mouse.y);
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
}

function update() {
  if (shake > 0) shake *= 0.88;
  if (hasteTimer > 0) hasteTimer--;

  const rect = getFieldRect();
  const field = getField();
  const bag = getBag();

  // Regrow flowers
  flowers.forEach(fl => {
    if (fl.growth < 1) fl.growth = Math.min(1, fl.growth + 0.0025);
  });

  // Spawn field boss occasionally
  if (!boss && Math.random() < 0.0015) {
    const candidates = (window.SWARM_CONTENT.bosses || []).filter(b => b.field === state.fieldId);
    const tpl = candidates[0] || (window.SWARM_CONTENT.bosses || [])[0];
    if (tpl) {
      boss = {
        ...tpl,
        curHp: tpl.hp,
        x: rect.x + rect.w / 2,
        y: rect.y + rect.h / 2,
        vx: 1.8,
        vy: 1.4
      };
      addPopup(boss.x, boss.y - 40, `BOSS: ${boss.name}!`, '#ff4757');
    }
  }

  if (boss) {
    boss.x += boss.vx;
    boss.y += boss.vy;
    if (boss.x < rect.x + 40 || boss.x > rect.x + rect.w - 40) boss.vx *= -1;
    if (boss.y < rect.y + 40 || boss.y > rect.y + rect.h - 40) boss.vy *= -1;
    if (boss.curHp <= 0) {
      state.honey += boss.loot.honey;
      playSfx('boss');
      shake = 12;
      addPopup(boss.x, boss.y, `DEFEATED! +${boss.loot.honey} 🍯`, '#f5cd30');
      boss = null;
      renderUI();
      saveState();
    }
  }

  // Update bees
  const spdMult = hasteTimer > 0 ? 1.8 : 1;
  beeEntities.forEach(b => {
    b.timer--;
    if (b.timer <= 0) {
      if (boss) {
        b.tx = boss.x + (Math.random() - 0.5) * 40;
        b.ty = boss.y + (Math.random() - 0.5) * 40;
      } else {
        b.tx = Math.max(rect.x + 20, Math.min(rect.x + rect.w - 20, mouse.x + (Math.random() - 0.5) * 140));
        b.ty = Math.max(rect.y + 20, Math.min(rect.y + rect.h - 20, mouse.y + (Math.random() - 0.5) * 140));
      }
      b.timer = 40 + Math.random() * 50;
    }
    const dx = b.tx - b.x;
    const dy = b.ty - b.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      b.x += (dx / dist) * b.def.speed * spdMult;
      b.y += (dy / dist) * b.def.speed * spdMult;
    } else if (Math.random() < 0.06) {
      if (boss) {
        boss.curHp -= b.def.gather;
        addPopup(boss.x, boss.y - 25, `-${b.def.gather}`, '#ff6b81');
      } else if (state.pollen < bag.cap) {
        const gain = b.def.gather * field.mult;
        state.pollen = Math.min(bag.cap, state.pollen + gain);
        advanceQuest('pollen', gain);
        if (Math.random() < 0.08 && tokens.length < 12) {
          spawnToken(b.x, b.y, b.def.token);
        }
      }
    }
  });

  // Collect tokens with cursor
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tk = tokens[i];
    tk.life--;
    if (Math.hypot(tk.x - mouse.x, tk.y - mouse.y) < 38) {
      playSfx('token');
      if (tk.kind === 'honey') {
        const bonus = 25 * field.mult;
        state.honey += bonus;
        addPopup(tk.x, tk.y, `+${Math.floor(bonus)} 🍯`, '#f5cd30');
      } else if (tk.kind === 'bomb' || tk.kind === 'mega') {
        const burst = 40 * field.mult;
        state.pollen = Math.min(bag.cap, state.pollen + burst);
        shake = 7;
        addPopup(tk.x, tk.y, `POLLEN BOMB +${Math.floor(burst)}!`, '#ff4757');
      } else if (tk.kind === 'haste') {
        hasteTimer = 360;
        addPopup(tk.x, tk.y, 'HASTE 2X SPEED!', '#00d2d3');
      } else {
        const bonus = 30 * field.mult;
        state.pollen = Math.min(bag.cap, state.pollen + bonus);
        addPopup(tk.x, tk.y, `+${Math.floor(bonus)}!`, tk.color);
      }
      tokens.splice(i, 1);
    } else if (tk.life <= 0) {
      tokens.splice(i, 1);
    }
  }

  // Update popups
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].y += popups[i].vy;
    popups[i].life--;
    if (popups[i].life <= 0) popups.splice(i, 1);
  }

  // Refresh counters smoothly
  const elHoney = document.getElementById('ui-honey');
  const elPollen = document.getElementById('ui-pollen');
  const barFill = document.getElementById('pollen-fill');
  const barText = document.getElementById('pollen-text');
  const sellBtn = document.getElementById('btn-sell');
  if (elHoney) elHoney.innerText = Math.floor(state.honey);
  if (elPollen) elPollen.innerText = `${Math.floor(state.pollen)} / ${bag.cap}`;
  const pct = Math.min(100, (state.pollen / bag.cap) * 100);
  if (barFill) barFill.style.width = pct + '%';
  if (barText) barText.innerText = `ПЫЛЬЦА: ${Math.floor(state.pollen)} / ${bag.cap}`;
  if (sellBtn) {
    if (pct >= 90) sellBtn.classList.add('pulse-sell');
    else sellBtn.classList.remove('pulse-sell');
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  const rect = getFieldRect();
  const field = getField();
  const tool = getTool();

  // Field Baseplate with 2017 Studs
  ctx.fillStyle = field.bg;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 4;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let gx = rect.x + 12; gx < rect.x + rect.w - 12; gx += 32) {
    for (let gy = rect.y + 12; gy < rect.y + rect.h - 12; gy += 32) {
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Flowers
  flowers.forEach(fl => {
    const s = fl.size * fl.growth;
    ctx.fillStyle = fl.color;
    ctx.fillRect(fl.x - s / 2, fl.y - s / 2, s, s);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fl.x - s / 2, fl.y - s / 2, s, s);
  });

  // Tokens
  tokens.forEach(tk => {
    ctx.beginPath();
    ctx.arc(tk.x, tk.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(25,27,29,0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tk.color;
    ctx.stroke();
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tk.label, tk.x, tk.y);
  });

  // Boss
  if (boss) {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(boss.x - 32, boss.y - 32, 64, 64);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(boss.x - 32, boss.y - 32, 64, 64);
    ctx.fillStyle = '#111';
    ctx.fillRect(boss.x - 45, boss.y - 50, 90, 10);
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(boss.x - 45, boss.y - 50, 90 * Math.max(0, boss.curHp / boss.hp), 10);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${boss.name} (${Math.ceil(boss.curHp)})`, boss.x, boss.y - 58);
  }

  // Bees (2017 Cube Style)
  beeEntities.forEach(b => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = b.def.color;
    ctx.fillRect(-11, -9, 22, 18);
    ctx.fillStyle = b.def.stripe;
    ctx.fillRect(-4, -9, 4, 18);
    ctx.fillRect(4, -9, 4, 18);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, -9, 22, 18);
    // Wings
    const wingY = Math.sin(Date.now() * 0.04) * 3;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-6, -15 + wingY, 12, 6);
    ctx.restore();
  });

  // Digging Cursor Ring
  if (mouse.x > rect.x && mouse.x < rect.x + rect.w && mouse.y > rect.y && mouse.y < rect.y + rect.h) {
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, tool.radius, 0, Math.PI * 2);
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Quest Banner inside field top
  const q = getQuest();
  if (q) {
    ctx.fillStyle = 'rgba(25,27,29,0.85)';
    ctx.fillRect(rect.x + 12, rect.y + 10, 310, 34);
    ctx.strokeStyle = '#f5cd30';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rect.x + 12, rect.y + 10, 310, 34);
    ctx.fillStyle = '#f5cd30';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🐻 ${q.npc}: ${q.title} (${Math.floor(state.questProgress)}/${q.req})`, rect.x + 22, rect.y + 31);
  }

  // Popups
  popups.forEach(p => {
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(p.text, p.x + 1, p.y + 1);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  });

  ctx.restore();
  update();
  requestAnimationFrame(draw);
}

bindEvents();
initField();
syncBeeEntities();
renderUI();
setInterval(saveState, 5000);
requestAnimationFrame(draw);

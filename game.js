const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { 
  W = canvas.width = window.innerWidth; 
  H = canvas.height = window.innerHeight; 
  initField(); 
});

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSfx(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  if (type === 'dig') { osc.type = 'triangle'; osc.frequency.setValueAtTime(320, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08); gain.gain.setValueAtTime(0.1, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08); }
  else if (type === 'pop') { osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(200, t + 0.2); gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2); }
  osc.start(t); osc.stop(t + 0.2);
}

const rawSave = localStorage.getItem('bss2d_save');
const state = JSON.parse(rawSave || 'null') || {
  honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion',
  unlockedTools: ['scooper'], unlockedBags: ['pouch'],
  bees: [{ typeId: 'basic', level: 1, gifted: false }],
  eggCost: 50, rjCost: 250, converting: false,
  quest: { name: "Honey Collection", target: 500, progress: 0, reward: 250, completed: false },
  combo: 0, frenzy: 0
};

const mouse = { x: W / 2, y: H / 2, down: false };
let flowers = [], tokens = [], popups = [], beeEntities = [], sprouts = [], particles = [], boss = null, shake = 0, globalTick = 0;

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId); }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId); }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId); }

function initField() {
  flowers = [];
  const f = getField();
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 20; c++) {
      flowers.push({ x: 150 + c * 60, y: 150 + r * 60, color: f.colors[Math.floor(Math.random()*f.colors.length)], growth: 1 });
    }
  }
}

function spawnBoss() {
  if (boss) return;
  boss = { hp: 5000, maxHp: 5000, x: W/2, y: H/2, size: 100, timer: 0 };
  popups.push({ x: W/2, y: 100, text: "⚠️ KING BEETLE APPEARED!", color: "#ff4757" });
}

function digAt(x, y) {
  const tool = getTool();
  flowers.forEach(fl => {
    if (Math.hypot(fl.x - x, fl.y - y) < tool.radius) {
      if (fl.growth > 0) {
        state.pollen = Math.min(getBag().cap, state.pollen + tool.power * getField().mult);
        fl.growth = 0;
        if (Math.random() < 0.1) tokens.push({ x: fl.x, y: fl.y, type: 'honey' });
      }
    }
  });
  if (boss && Math.hypot(boss.x - x, boss.y - y) < 100) {
    boss.hp -= tool.power * 2;
    shake = 5;
    if (boss.hp <= 0) {
        state.honey += 5000;
        popups.push({ x: boss.x, y: boss.y, text: "VICTORY! +5000 Honey", color: "#f1c40f" });
        boss = null;
    }
  }
}

function update() {
  globalTick++;
  if (mouse.down) digAt(mouse.x, mouse.y);
  if (shake > 0) shake *= 0.9;
  
  flowers.forEach(f => { if (f.growth < 1) f.growth += 0.002; });
  
  if (!boss && Math.random() < 0.001) spawnBoss();

  beeEntities.forEach(b => {
    b.x += (Math.random()-0.5) * 10;
    b.y += (Math.random()-0.5) * 10;
  });

  document.getElementById('ui-honey').innerText = Math.floor(state.honey).toLocaleString();
  document.getElementById('ui-pollen').innerText = Math.floor(state.pollen) + "/" + getBag().cap;
  
  localStorage.setItem('bss2d_save', JSON.stringify(state));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random()-0.5)*shake, (Math.random()-0.5)*shake);
  
  flowers.forEach(f => {
    ctx.fillStyle = f.color;
    ctx.globalAlpha = f.growth;
    ctx.fillRect(f.x - 20, f.y - 20, 40, 40);
  });
  
  if (boss) {
    ctx.fillStyle = "#ff4757";
    ctx.fillRect(boss.x - 50, boss.y - 50, 100, 100);
    ctx.fillStyle = "black";
    ctx.fillRect(boss.x - 50, boss.y - 80, 100, 10);
    ctx.fillStyle = "lime";
    ctx.fillRect(boss.x - 50, boss.y - 80, 100 * (boss.hp/boss.maxHp), 10);
  }

  popups.forEach(p => { ctx.fillStyle = p.color; ctx.font = "20px Arial"; ctx.fillText(p.text, p.x, p.y); });
  ctx.restore();
  update();
  requestAnimationFrame(draw);
}

initField();
draw();

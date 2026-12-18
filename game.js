// game.js - Elite Architect Build v1.1.2
const canvas = document.getElementById('game') || (() => {
  const c = document.createElement('canvas');
  c.id = 'game';
  document.body.appendChild(c);
  return c;
})();
const ctx = canvas.getContext('2d');
let W = canvas.width = window.innerWidth;
let H = canvas.height = window.innerHeight;

window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; initField(); });

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function initAudio() { if (!audioCtx) audioCtx = new AudioContextClass(); if (audioCtx.state === 'suspended') audioCtx.resume(); }

function playSfx(type) {
  try {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    if (type === 'dig') { osc.type = 'triangle'; osc.frequency.setValueAtTime(280, t); osc.frequency.exponentialRampToValueAtTime(110, t + 0.08); gain.gain.setValueAtTime(0.08, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08); osc.start(); osc.stop(t + 0.08); }
    else if (type === 'pop') { osc.type = 'sine'; osc.frequency.setValueAtTime(650, t); osc.frequency.exponentialRampToValueAtTime(220, t + 0.14); gain.gain.setValueAtTime(0.15, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14); osc.start(); osc.stop(t + 0.14); }
    else if (type === 'fanfare') { [523, 659, 783, 1046].forEach((f, i) => { const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.07); g.gain.setValueAtTime(0.2, t + i * 0.07); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.3); o.connect(g); g.connect(audioCtx.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.3); }); }
  } catch(e){}
}

const state = JSON.parse(localStorage.getItem('bss2d_save') || 'null') || { honey: 50, pollen: 0, toolId: 'scooper', bagId: 'pouch', fieldId: 'dandelion', bees: [{ typeId: 'basic', level: 1, gifted: false }], eggCost: 60, quest: { bear: "Black Bear", title: "Honey Sampling", target: 500, progress: 0, reward: 250, tier: 1 }, combo: 0 };
let flowers = [], tokens = [], popups = [], beeEntities = [], boss = null, shake = 0, globalTick = 0;

function getTool() { return window.SWARM_CONTENT.tools.find(t => t.id === state.toolId) || window.SWARM_CONTENT.tools[0]; }
function getBag() { return window.SWARM_CONTENT.bags.find(b => b.id === state.bagId) || window.SWARM_CONTENT.bags[0]; }
function getField() { return window.SWARM_CONTENT.fields.find(f => f.id === state.fieldId) || window.SWARM_CONTENT.fields[0]; }

function initField() {
  flowers = []; const f = getField(); const cols = 22; const rows = 14; const cs = 45;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) flowers.push({ x: (W - cols*cs)/2 + c*cs + cs/2, y: 150 + r*cs, growth: 1, color: f.colors[Math.floor(Math.random()*f.colors.length)], size: 15 });
}

function spawnBoss() {
  if (boss) return;
  const b = window.SWARM_CONTENT.bosses[Math.floor(Math.random() * window.SWARM_CONTENT.bosses.length)];
  boss = { ...b, curHp: b.hp, x: W/2, y: H/2, velX: 2, velY: 2, timer: 0 };
}

function update() {
  globalTick++;
  if (shake > 0) shake *= 0.9;
  if (!boss && Math.random() < 0.0005) spawnBoss();
  if (boss) {
    boss.x += boss.velX; boss.y += boss.velY;
    if (boss.x < W*0.2 || boss.x > W*0.8) boss.velX *= -1;
    if (boss.y < 200 || boss.y > H-200) boss.velY *= -1;
    boss.timer++;
  }
  
  beeEntities.forEach(b => {
    b.x += (Math.random()-0.5)*10; b.y += (Math.random()-0.5)*10;
    if (boss && Math.hypot(b.x - boss.x, b.y - boss.y) < 50) { boss.curHp -= 1; shake = 5; }
  });

  if (boss && boss.curHp <= 0) {
    popups.push({ x: boss.x, y: boss.y, text: "DEFEATED!", color: "#f1c40f", life: 100 });
    state.honey += boss.loot.honey;
    boss = null;
    playSfx('fanfare');
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random()-0.5)*shake, (Math.random()-0.5)*shake);
  
  ctx.fillStyle = getField().bg; ctx.fillRect(W*0.18, 100, W*0.64, H-200);
  flowers.forEach(f => { ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, f.size * f.growth, 0, Math.PI*2); ctx.fill(); });
  
  if (boss) {
    ctx.fillStyle = "#e74c3c"; ctx.fillRect(boss.x-30, boss.y-30, 60, 60);
    ctx.fillStyle = "#2c3e50"; ctx.fillRect(boss.x-40, boss.y-50, 80, 10);
    ctx.fillStyle = "#2ecc71"; ctx.fillRect(boss.x-40, boss.y-50, 80 * (boss.curHp/boss.hp), 10);
    ctx.fillStyle = "#fff"; ctx.fillText(boss.name, boss.x, boss.y-60);
  }
  
  // UI
  ctx.fillStyle = "#fff"; ctx.font = "20px Arial"; ctx.fillText(`Honey: ${Math.floor(state.honey)}`, 20, 40);
  ctx.fillText(`Quest: ${state.quest.title} (${Math.floor(state.quest.progress)}/${state.quest.target})`, W/2, 40);
  
  ctx.restore();
  update();
  requestAnimationFrame(draw);
}

initField();
requestAnimationFrame(draw);

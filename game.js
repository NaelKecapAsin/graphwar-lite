// Graphwar-lite: Fase 1 (parser fungsi, grafik, tabrakan, 3 level)

// ---------- Konfigurasi dunia ----------
const W = { xmin: -10, xmax: 10, ymin: -7, ymax: 7 }; // koordinat matematika
const STEP = 0.02;      // jarak antar titik saat menelusuri kurva
const TARGET_R = 0.5;   // radius target

const COLOR = {
  board: '#15305f', grid: '#244476', axis: '#5f82bd', tick: '#9fb2d4',
  chalk: '#eef0f6', path: '#ffd23f', target: '#ff7a66',
  obstacle: '#1c3a70', hatch: '#8aa6d6',
};

// shooter: [x, y]; targets: [[x, y]]; obstacles: [[x, y, radius]]
const LEVELS = [
  { shooter: [-8, 0],  targets: [[6, 2]],         obstacles: [] },
  { shooter: [-8, -3], targets: [[7, 3]],         obstacles: [[0, 0, 2]] },
  { shooter: [-8, 0],  targets: [[5, 4], [7, -3]], obstacles: [[-1, 0, 1.5], [2, -1, 1]] },
];

const REASON = {
  obstacle: 'Peluru menabrak rintangan.',
  undefined: 'Fungsi tidak terdefinisi di suatu titik, peluru berhenti.',
  out: 'Peluru keluar dari arena.',
};

// ---------- Elemen halaman ----------
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const LW = 800, LH = 560;                   // ukuran logis papan
const DPR = window.devicePixelRatio || 1;   // membuat gambar tajam di layar retina
canvas.width = LW * DPR;
canvas.height = LH * DPR;
ctx.scale(DPR, DPR);
const form = document.getElementById('shot-form');
const input = document.getElementById('fn');
const info = document.getElementById('info');
const msg = document.getElementById('msg');
const nextBtn = document.getElementById('next');
const fireBtn = form.querySelector('button[type=submit]');

const SX = LW / (W.xmax - W.xmin);   // piksel per satuan x
const SY = LH / (W.ymax - W.ymin);  // piksel per satuan y
const toPx = (x, y) => [(x - W.xmin) * SX, (W.ymax - y) * SY];

// ---------- State ----------
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let preview = [];
let levelIdx = 0, shots = 0, alive = [], busy = false, trail = [];

// ---------- Parser ----------
// Mengubah teks menjadi fungsi JavaScript f(t), t = jarak horizontal dari penembak.
function parseFunction(text) {
  const src = text.trim().replace(/^y\s*=\s*/i, '');
  if (!src) throw new Error('Fungsi masih kosong.');
  let node;
  try {
    node = math.compile(src);
    node.evaluate({ x: 0 });
  } catch (e) {
    throw new Error('Ekspresi tidak valid: ' + e.message);
  }
  const fn = (t) => {
    const v = node.evaluate({ x: t });
    return typeof v === 'number' ? v : NaN; // bilangan kompleks dianggap tidak terdefinisi
  };
  if (!Number.isFinite(fn(0))) throw new Error('Fungsi harus bernilai terdefinisi di x = 0.');
  return fn;
}

// ---------- Simulasi tembakan ----------
// Kurva digeser agar selalu melewati penembak: y = y0 + f(t) - f(0).
function trace(fn, level) {
  const [x0, y0] = level.shooter;
  const base = fn(0);
  const points = [];
  const hits = new Set();
  let reason = 'out';

  for (let t = 0; x0 + t <= W.xmax; t += STEP) {
    let y;
    try { y = y0 + fn(t) - base; } catch { y = NaN; }
    if (!Number.isFinite(y)) { reason = 'undefined'; break; }
    if (y > W.ymax + 1 || y < W.ymin - 1) break;

    const x = x0 + t;
    points.push([x, y]);

    if (level.obstacles.some(([ox, oy, r]) => Math.hypot(x - ox, y - oy) <= r)) {
      reason = 'obstacle';
      break;
    }
    level.targets.forEach(([tx, ty], i) => {
      if (alive[i] && Math.hypot(x - tx, y - ty) <= TARGET_R) hits.add(i);
    });
  }
  return { points, hits: [...hits], reason };
}

// ---------- Menggambar ----------
function line(x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawGrid() {
  ctx.fillStyle = COLOR.board;
  ctx.fillRect(0, 0, LW, LH);
  ctx.lineWidth = 1;
  for (let x = Math.ceil(W.xmin); x <= W.xmax; x++) {
    const [px] = toPx(x, 0);
    ctx.strokeStyle = x === 0 ? COLOR.axis : COLOR.grid;
    line(px, 0, px, LH);
  }
  for (let y = Math.ceil(W.ymin); y <= W.ymax; y++) {
    const [, py] = toPx(0, y);
    ctx.strokeStyle = y === 0 ? COLOR.axis : COLOR.grid;
    line(0, py, LW, py);
  }
  // angka pada sumbu, setiap 2 satuan
  ctx.fillStyle = COLOR.tick;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = -8; x <= 8; x += 2) if (x) { const [px, py] = toPx(x, 0); ctx.fillText(x, px, py + 5); }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = -6; y <= 6; y += 2) if (y) { const [px, py] = toPx(0, y); ctx.fillText(y, px - 6, py); }
}

// Rintangan: lingkaran dengan arsiran diagonal, seperti gambar penampang teknik
function drawObstacle(x, y, r) {
  const [px, py] = toPx(x, y), pr = r * SX;
  ctx.save();
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.obstacle; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = COLOR.hatch; ctx.lineWidth = 1.5;
  for (let d = -pr * 2; d < pr * 2; d += 9) line(px + d - pr, py + pr, px + d + pr, py - pr);
  ctx.restore();
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.strokeStyle = COLOR.chalk; ctx.lineWidth = 2; ctx.stroke();
}

// Target: lingkaran sasaran; yang sudah kena tersisa sebagai cincin putus-putus
function drawTarget(x, y, cleared) {
  const [px, py] = toPx(x, y), R = TARGET_R * SX;
  ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2);
  if (cleared) {
    ctx.setLineDash([4, 4]); ctx.strokeStyle = COLOR.axis; ctx.lineWidth = 1.5;
    ctx.stroke(); ctx.setLineDash([]);
    return;
  }
  ctx.fillStyle = COLOR.target; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, R * 0.64, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.board; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, R * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.target; ctx.fill();
}

function drawShooter(x, y) {
  const [px, py] = toPx(x, y);
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.chalk; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2);
  ctx.strokeStyle = COLOR.chalk; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawTrail() {
  if (trail.length < 2) return;
  ctx.strokeStyle = COLOR.path; ctx.lineWidth = 3;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  trail.forEach(([x, y], i) => {
    const [px, py] = toPx(x, y);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();
  const [hx, hy] = toPx(...trail[trail.length - 1]);
  ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.path; ctx.fill();
}

function drawPreview() {
  if (trail.length || preview.length < 2) return;
  ctx.strokeStyle = COLOR.chalk; ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  ctx.beginPath();
  preview.forEach(([x, y], i) => {
    const [px, py] = toPx(x, y);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
}

function draw() {
  const level = LEVELS[levelIdx];
  drawGrid();
  level.obstacles.forEach(([x, y, r]) => drawObstacle(x, y, r));
  level.targets.forEach(([x, y], i) => drawTarget(x, y, !alive[i]));
  drawShooter(...level.shooter);
  drawPreview();
  drawTrail();
}

// ---------- Alur permainan ----------
function setMsg(text, isError = false) {
  msg.textContent = text;
  msg.className = isError ? 'msg error' : 'msg';
}

function updateInfo() {
  const left = alive.filter(Boolean).length;
  info.textContent = `Level ${levelIdx + 1} dari ${LEVELS.length}. Tembakan: ${shots}. Target tersisa: ${left}.`;
}

function loadLevel(i) {
  levelIdx = i; shots = 0; trail = []; busy = false;
  alive = LEVELS[i].targets.map(() => true);
  nextBtn.hidden = true;
  fireBtn.disabled = false;
  setMsg('Tulis fungsi lalu tekan Tembak.');
  updateInfo();
  updatePreview();
}

function animate(res) {
  let n = 0;
  (function frame() {
    n = reduceMotion ? res.points.length : Math.min(n + 6, res.points.length);
    trail = res.points.slice(0, n);
    draw();
    if (n < res.points.length) requestAnimationFrame(frame);
    else finish(res);
  })();
}

function finish(res) {
  res.hits.forEach((i) => { alive[i] = false; });
  busy = false;
  const left = alive.filter(Boolean).length;
  updateInfo();
  draw();

  if (left === 0) {
    fireBtn.disabled = true;
    if (levelIdx < LEVELS.length - 1) {
      setMsg(`Level selesai dalam ${shots} tembakan.`);
      nextBtn.hidden = false;
    } else {
      setMsg(`Semua level selesai. Tembakan terakhir: ${shots}.`);
    }
  } else {
    fireBtn.disabled = false;
    const hitText = res.hits.length ? `Mengenai ${res.hits.length} target. ` : '';
    setMsg(hitText + REASON[res.reason]);
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (busy) return;
  let fn;
  try {
    fn = parseFunction(input.value);
  } catch (err) {
    setMsg(err.message, true);
    return;
  }
  shots++;
  busy = true;
  fireBtn.disabled = true;
  trail = []; preview = [];
  animate(trace(fn, LEVELS[levelIdx]));
});

nextBtn.addEventListener('click', () => loadLevel(levelIdx + 1));

// Pratinjau: lintasan digambar putus-putus selagi pemain mengetik
function updatePreview() {
  if (busy) return;
  trail = [];
  try { preview = trace(parseFunction(input.value), LEVELS[levelIdx]).points; }
  catch { preview = []; }
  draw();
}
input.addEventListener('input', updatePreview);

document.querySelectorAll('.ex').forEach((b) =>
  b.addEventListener('click', () => { input.value = b.dataset.fn; input.focus(); updatePreview(); })
);

loadLevel(0);

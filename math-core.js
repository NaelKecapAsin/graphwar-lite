// Logika matematika, dipisah dari tampilan agar bisa dites.
const mathLib = typeof math !== 'undefined' ? math : require('mathjs');
const clean = (text) => text.trim().replace(/^y\s*=\s*/i, '');

// Mengubah teks menjadi fungsi f(t), t = jarak horizontal dari penembak.
function parseFunction(text) {
  const src = clean(text);
  if (!src) throw new Error('Fungsi masih kosong.');
  let node;
  try {
    node = mathLib.compile(src);
    node.evaluate({ x: 0 });
  } catch (e) {
    throw new Error('Ekspresi tidak valid: ' + e.message);
  }
  const fn = (t) => {
    const v = node.evaluate({ x: t });
    return typeof v === 'number' ? v : NaN;
  };
  if (!Number.isFinite(fn(0))) throw new Error('Fungsi harus bernilai terdefinisi di x = 0.');
  return fn;
}

function derivativeText(text) {
  const src = clean(text);
  if (!src) return '';
  try {
    return "f'(x) = " + mathLib.derivative(src, 'x').toString();
  } catch {
    return 'Turunan belum bisa dihitung untuk fungsi ini.';
  }
}

if (typeof module !== 'undefined') module.exports = { parseFunction, derivativeText };
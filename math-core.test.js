const test = require('node:test');
const assert = require('node:assert');
const math = require('mathjs');
const { parseFunction, derivativeText } = require('./math-core.js');

test('parser menghitung nilai fungsi', () => {
  assert.strictEqual(parseFunction('y = 0.5*x')(4), 2);
});

test('parser menolak masukan yang salah', () => {
  assert.throws(() => parseFunction(''), /kosong/);
  assert.throws(() => parseFunction('2*('), /tidak valid/);
  assert.throws(() => parseFunction('1/x'), /x = 0/);
});

test('turunan sesuai dengan selisih hingga', () => {
  const h = 1e-6;
  for (const src of ['x^2', 'sin(x)', '2*cos(x/2)', 'exp(x)']) {
    const f = parseFunction(src);
    const rumus = derivativeText(src).replace("f'(x) = ", '');
    const eksak = math.evaluate(rumus, { x: 1.3 });
    const hampiran = (f(1.3 + h) - f(1.3 - h)) / (2 * h);
    assert.ok(Math.abs(eksak - hampiran) < 1e-4, src);
  }
});

test('fungsi tanpa turunan diberi pesan', () => {
  assert.match(derivativeText('floor(x)'), /belum bisa/);
});
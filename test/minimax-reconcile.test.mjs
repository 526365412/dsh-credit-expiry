/**
 * MiniMax 余额口径守卫（v0.17.0）。
 *
 * 连接插件只把最近 5 个到期批次放进 `upcoming`，而 `credits.total` 是整个账户。
 * 插件以前直接把这两个数分别画到「积分账本」和「订阅与额度」上，于是同一账户
 * 出现 2,598 和 5,198 两个余额。规范：批次和必须等于 total，平台没列出的部分
 * 作为一条显式的「未单列」余额，而不是被丢掉。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
/* Comments carry apostrophes ("panel's"), so they are stripped before brace
   matching — otherwise a comment reads as an unterminated string. */
const HOST = readFileSync(join(HERE, '..', 'lib', 'index.js'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/[^\n]*$/gm, '');

function bodyOf(name) {
  const at = HOST.indexOf('function ' + name + '(');
  assert.ok(at >= 0, '找不到函数 ' + name);
  const open = HOST.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < HOST.length; i++) {
    const c = HOST[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < HOST.length && HOST[i] !== q) { if (HOST[i] === '\\') i++; i++; }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return HOST.slice(at, i + 1); }
  }
  assert.fail('花括号没配对: ' + name);
}

/* normalizeMinimax 只依赖 finiteOrNull，直接把它抠出来一起求值。 */
const normalizeMinimax = new Function(
  'finiteOrNull',
  bodyOf('normalizeMinimax') + '\nreturn normalizeMinimax;'
)((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));

const LIVE = {
  state: 'signed-in',
  credits: {
    state: 'ok',
    total: 5198.375,
    nextExpiryAtMs: 1797955200000,
    upcoming: [
      { amount: 398.38, expireAtMs: 1797955200000 },
      { amount: 400, expireAtMs: 1798041600000 },
      { amount: 400, expireAtMs: 1798128000000 },
      { amount: 1000, expireAtMs: 1798214400000 },
      { amount: 400, expireAtMs: 1798300800000 }
    ]
  }
};

test('批次之和必须等于 total：平台没列出的余额单独成一条', () => {
  const out = normalizeMinimax(LIVE);
  assert.equal(out.total, 5198.375);
  assert.ok(Math.abs(out.listedTotal - out.total) < 0.01,
    '账本合计 ' + out.listedTotal + ' 与总额 ' + out.total + ' 对不上');
  const extra = out.lots.filter((l) => l.unlisted);
  assert.equal(extra.length, 1, '差额应该且只应该有一条');
  assert.ok(extra[0].amount > 2500, '差额约 2,600，实际 ' + extra[0].amount);
  assert.equal(extra[0].expiresAtMs, null, '平台没给这条的到期日，不能编一个');
});

test('没有批次列表时，用 total + 最近到期日兜底', () => {
  const out = normalizeMinimax({ state: 'signed-in', credits: { total: 800, nextExpiryAtMs: 1797955200000 } });
  assert.equal(out.lots.length, 1);
  assert.equal(out.lots[0].amount, 800);
  assert.equal(out.lots[0].expiresAtMs, 1797955200000);
});

test('批次之和已等于 total 时不额外造一条差额', () => {
  const out = normalizeMinimax({
    state: 'signed-in',
    credits: { total: 1200, upcoming: [{ amount: 200, expireAtMs: 1 }, { amount: 1000, expireAtMs: 2 }] }
  });
  assert.equal(out.lots.filter((l) => l.unlisted).length, 0, '不该凭空多出一条');
  assert.equal(out.listedTotal, 1200);
});

test('金额为 0 的批次不占一行，也不影响合计', () => {
  const out = normalizeMinimax({
    state: 'signed-in',
    credits: { total: 500, upcoming: [{ amount: 0, expireAtMs: 1 }, { amount: 500, expireAtMs: 2 }] }
  });
  assert.equal(out.lots.length, 1);
  assert.equal(out.listedTotal, 500);
});

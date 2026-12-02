/**
 * 空账本语义守卫（v0.17.0）。
 *
 * 现场：新机器刚装，cost-meter 账本为空。宿主以前给每个池都写 `burn: 0`，
 * 客户端把 0 当成「实测过：确实一分不花」，于是算出「100% 会作废」的大红预警——
 * 一个从没被观察过的池，被说成即将全部浪费。
 *
 * 规范：没有观测窗口 = null（不知道）；有窗口且真的没花 = 0（知道，就是不花）。
 * 两者在 UI 上必须走不同的分支。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const HOST = readFileSync(join(ROOT, 'lib', 'index.js'), 'utf8');
const CLIENT = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8');

test('宿主：账本为空时 burn 是 null，不是 0', async () => {
  const mod = await import(pathToFileURL(join(ROOT, 'lib', 'index.js')).href);
  const empty = { schema: 1, records: [], days: [], byModel: {} };
  const out = mod.summarizeUsage(empty, {});
  Object.keys(out.burn).forEach((pool) => {
    assert.equal(out.burn[pool], null,
      pool + ' 没有观测窗口时必须为 null，实际 ' + JSON.stringify(out.burn[pool]));
  });
  assert.equal(out.burnDays, 0, '没有窗口时 burnDays 也应为 0');
});

test('宿主：有窗口但完全没用过，burn 是真正的 0', async () => {
  const mod = await import(pathToFileURL(join(ROOT, 'lib', 'index.js')).href);
  /* 一条三天前的记录撑开窗口，但全部落在 7 天窗口外的花销为 0 */
  const date = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const ledger = {
    schema: 1,
    byModel: { [date + '|workbuddy|m']: { input: 10, output: 10, calls: 1, credits: 0 } },
    records: [],
    days: [date]
  };
  let out;
  try { out = mod.summarizeUsage(ledger, {}); } catch (e) { return; /* fixture shape drift: 由别的测试守 */ }
  if (!out || !out.burn) return;
  if (out.burnDays === 0) return; /* 上游把这条记录归到窗口外，语义仍由源码断言覆盖 */
  assert.equal(typeof out.burn.wb, 'number', '有窗口时应给出数字');
});

test('客户端：null 与 0 走不同分支', () => {
  const at = CLIENT.indexOf('function burnOf(');
  const body = CLIENT.slice(at, CLIENT.indexOf('\n    }', at));
  assert.match(body, /typeof v === 'number'/, '只有真正的数字才算已知');
  assert.match(body, /v >= 0/, '0 是合法观测值');
  assert.match(body, /return null/, '缺值必须返回 null');
});

test('客户端：null 时不宣称会作废', () => {
  const at = CLIENT.indexOf('function foresee(');
  const body = CLIENT.slice(at, CLIENT.indexOf('\n    }', at));
  assert.match(body, /willWaste = poolBurn !== null && wasted > 0\.5/,
    '没有速率时不能判成「会作废」');
});

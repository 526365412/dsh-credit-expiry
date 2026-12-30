/**
 * 消纳模拟的算术守卫（v0.17.0）。
 *
 * 旧版把「每天多用 N」当成一个全局增量，一次性分给所有平台的积分包，滑块动一下
 * 四五家的数字一起变——读者根本看不出改的是哪一行。新版每个平台各算各的：
 * 自己的包、自己的日均、自己的作废量。这里把 simulatePoolFifo 抠出来跑真实数字，
 * 保证「多一个别的平台的包」不会改变本平台的结论。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
/* Comments contain apostrophes ("Doubao's"), which the brace matcher would read
   as an unterminated string, so they are stripped first. */
const SRC = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/[^\n]*$/gm, '');

function bodyOf(name) {
  const at = SRC.indexOf('function ' + name + '(');
  assert.ok(at >= 0, '找不到函数 ' + name);
  const open = SRC.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < SRC.length; i++) {
    const c = SRC[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < SRC.length && SRC[i] !== q) { if (SRC[i] === '\\') i++; i++; }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return SRC.slice(open, i + 1); }
  }
  assert.fail('花括号没配对: ' + name);
}

/* simulatePoolFifo only needs daysLeft/todayLeftFraction for packs that already
   carry a `days` value, which every caller sets, so a fixed stub is enough. */
const FIFO_SRC = (function () {
  const at = SRC.indexOf('function simulatePoolFifo(');
  assert.ok(at >= 0, '找不到 simulatePoolFifo');
  const open = SRC.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < SRC.length; i++) {
    const c = SRC[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c; i++;
      while (i < SRC.length && SRC[i] !== q) { if (SRC[i] === '\\') i++; i++; }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return SRC.slice(at, i + 1); }
  }
  assert.fail('simulatePoolFifo 花括号没配对');
})();
const simulatePoolFifo = new Function('todayLeftFraction', FIFO_SRC + '\nreturn simulatePoolFifo;')(() => 0.5);

function pool(rows) {
  return rows.map((r) => ({ item: { remain: r.remain }, days: r.days }));
}

test('FIFO：到期日前的消耗能覆盖，就不算作废', () => {
  /* 100 积分 10 天后到期，每天花 10 → 正好用完 */
  const out = simulatePoolFifo(pool([{ remain: 100, days: 10 }]), 10);
  assert.equal(Math.round(out.wasted), 0);
});

test('FIFO：花不完的部分才算作废，且等于剩余减可花掉的', () => {
  /* 100 积分 10 天后到期，每天只花 5 → 能花 50，作废 50 */
  const out = simulatePoolFifo(pool([{ remain: 100, days: 10 }]), 5);
  assert.equal(Math.round(out.wasted), 50);
});

test('FIFO：先到期的包先被花掉，后面的包不受影响', () => {
  /* 两批：30 天后 100 分，60 天后 100 分，每天 4 分 */
  const out = simulatePoolFifo(pool([
    { remain: 100, days: 30 },
    { remain: 100, days: 60 }
  ]), 4);
  /* 30 天可花 120 ≥ 100：第一批清空；60 天可花 240 ≥ 200：第二批也清空 */
  assert.equal(Math.round(out.wasted), 0);
  assert.equal(Math.round(out.packWaste[0]), 0);
  assert.equal(Math.round(out.packWaste[1]), 0);
});

test('FIFO：日均 0 时全额作废，不会被当成「没数据」', () => {
  const out = simulatePoolFifo(pool([{ remain: 80, days: 20 }]), 0);
  assert.equal(Math.round(out.wasted), 80);
});

test('FIFO：burn 未知（null）时不出结论，也不虚构 0', () => {
  const out = simulatePoolFifo(pool([{ remain: 80, days: 20 }]), null);
  assert.equal(out.wasted, 0);
  assert.equal(out.packWaste[0], null);
});

test('FIFO：budgetDays 精确剩余天数优先于整数日历天，6 小时到期按 6 小时预算', () => {
  /* 只剩 6 小时（0.25 天）、日均 40：只能花 10，作废 90；
     旧的「整数天 1 天」预算会算成能花 40、只作废 60。 */
  const sixHours = simulatePoolFifo([{ item: { remain: 100 }, days: 1, budgetDays: 0.25 }], 40);
  assert.ok(Math.abs(sixHours.wasted - 90) < 1e-9, '按 0.25 天预算应作废 90，实际 ' + sixHours.wasted);
  const overdue = simulatePoolFifo([{ item: { remain: 50 }, days: 0, budgetDays: 0 }], 100);
  assert.equal(overdue.wasted, 50, '已过期批次预算 0 应全额作废');
});

test('时间线按平台分池：每个池只用自己的包和自己的日均', () => {
  const b = bodyOf('ExpiryTimeline');
  assert.match(b, /pools\.forEach/, '逐平台建一份模拟，而不是所有包混在一起');
  assert.match(b, /simulatePoolFifo\(cur\.packs, daily\)/, '选中平台用自己那批包算');
  assert.match(b, /burnOf\(usage, pid\)/, '每个平台取自己的实测日均');
  assert.doesNotMatch(b, /extraDaily/, '旧的全局增量滑块必须去掉');
  assert.match(b, /滑块只改这一个平台/, '界面要说清楚滑块的作用域');
});

test('时间线给出「每天至少用多少」，且滑块够得到这个数', () => {
  const b = bodyOf('ExpiryTimeline');
  assert.match(b, /要一点都不浪费，每天至少用 /, '要写出能照着做的目标值');
  assert.match(b, /Math\.ceil\(cur\.need \* 1\.1 \/ 50\) \* 50/, '滑块上限必须覆盖 needed 值，否则建议无法验证');
  assert.match(b, /React\.useState\(\{\}\)/, '滑块按平台各存一份，切换平台不串值');
});

/**
 * 四家签到（v0.18.0）：Qoder 与 Trae 一直每天在签到，但面板只接了
 * WorkBuddy 与 MiniMax，读者看不到「今天还有谁没签」。
 *
 * 这里用四家真实上游报文（2026-12-02 抓的字段形状）走一遍归一化，再真渲染
 * 巡检条，确保：
 *   1. 四家都进 checkinRows；
 *   2. 「上游没下发可领活动」不会被说成「未签」——那是平台今天没给，不是漏签；
 *   3. 签到按平台开关走，关掉平台就不再催。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const RAW = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8');

const SRC = RAW.replace('var exports = {};',
  `window.__cxe_test = {
     checkinRows: checkinRows, dailyTaskRows: dailyTaskRows,
     checkinText: checkinText, checkinPendingIds: checkinPendingIds,
     checkinOutstanding: checkinOutstanding, isCardVisible: isCardVisible,
     setPlatformOn: setPlatformOn, clonePrefs: clonePrefs, PREFS: PREFS,
     SubscriptionOverview: SubscriptionOverview, MiniEntry: MiniEntry, Hero: Hero,
     collect: collect
   };
   var exports = {};`);
assert.notEqual(SRC, RAW, '没找到注入点');

function makeHarness() {
  const hooks = [];
  let cursor = 0;
  const React = {
    Fragment: 'Fragment',
    Component: function (props) { this.props = props; this.state = {}; },
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity).filter((c) => c !== undefined) };
    },
    useState(init) {
      const i = cursor++;
      if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
      return [hooks[i], (v) => { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v; }];
    },
    useEffect() {}, useLayoutEffect() {}, useCallback(fn) { return fn; },
    useMemo(fn) { return fn(); }, useRef(v) { return { current: v }; }
  };
  const store = new Map();
  const win = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false })
  };
  const doc = { addEventListener() {}, removeEventListener() {}, hidden: false, getElementById: () => null };
  win.__ModuleLoader__ = { load: ({ factory }) => { factory((n) => (n === 'react' ? React : {})); } };
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.React = React;
  new Function('window', 'document', 'React', 'require', SRC)(win, doc, React, (n) => (n === 'react' ? React : {}));
  return { api: win.__cxe_test, store, render(fn) { cursor = 0; return fn(); } };
}

function flat(node, out = []) {
  if (node === null || node === undefined || node === false || node === true) return out;
  if (typeof node === 'string' || typeof node === 'number') { out.push(node); return out; }
  if (Array.isArray(node)) { node.forEach((n) => flat(n, out)); return out; }
  if (node.type) out.push('[<' + (node.type.name || node.type) + '>]');
  flat(node.children || [], out);
  return out;
}
const text = (n) => flat(n).filter((x) => !String(x).startsWith('[<')).join(' ');

const DAY = 86400000;
const now = Date.now();

/** 2026-12-02 的真实形状：WB 已签 52 天连签、Trae 已签（按设备去重）、
 *  MiniMax 今天那格已领 400/周期 4000、Qoder 上游没下发可领活动。 */
const DATA = {
  updatedAt: now,
  status: 'ok',
  wb: {
    status: 'signed-in', accountName: '五五九', total: 7789.52, consumed: 0,
    packages: [{ name: '裂变包', remain: 7789.52, size: 7789.52, expiresAtMs: now + 9 * DAY }],
    subscription: null,
    checkin: {
      supported: true, state: 'done', checkedIn: true, amount: 100,
      streakDays: 52, autoCheckin: true, scopeDone: 2, scopeTotal: 2, lastError: null, deviceBlocked: false
    },
    daily: {
      growthRedeem: { enabled: true, done: 2, total: 2, complete: true },
      growthActivity: { enabled: true, done: 2, total: 2, complete: true }
    }
  },
  tr: {
    status: 'signed-in', total: 2716.7004, hasPlan: false,
    accounts: [{ desc: '积分账户', remain: 2716.7004, size: 2716.7004, expiresAtMs: null }],
    checkin: {
      supported: true, state: 'done', checkedIn: true, amount: 0,
      streakDays: 0, autoCheckin: true, scopeDone: 1, scopeTotal: 1,
      lastError: null, deviceBlocked: true
    }
  },
  mm: {
    status: 'signed-in', total: 5198.375, consumed: 0, expiresAtMs: now + 60 * DAY,
    lots: [{ amount: 5198.375, expiresAtMs: null, unlisted: true }],
    plan: { active: false, tier: null, expiresAtMs: null },
    checkin: {
      supported: true, state: 'done', checkedIn: true, amount: 400,
      cycleAmount: 4000, cycleDone: 3, cycleTotal: 7, autoCheckin: false
    }
  },
  qd: {
    status: 'signed-in', total: 441, consumed: 0, planExpiresAtMs: 253402214400000,
    packages: [{ name: '获赠资源包 (12-26)', remain: 441, size: 441, expiresAtMs: now + 24 * DAY }],
    subscription: null,
    checkin: {
      supported: true, state: 'blocked', checkedIn: false, amount: 0,
      autoCheckin: true, scopeDone: 0, scopeTotal: 1,
      lastError: '上游今日没有下发可领取的签到活动', deviceBlocked: false
    }
  },
  ms: { status: 'ok', balance: 800, maxBudget: 1000 },
  keys: [], errors: [],
  usage: { burn: { wb: 0, tr: 0, mm: 0, qd: 0 }, pools: {}, daily: [], totals: {}, sessions: [], providers: [] },
  history: { months: [] },
  sourceStatus: { wb: { state: 'ok' }, tr: { state: 'ok' }, mm: { state: 'ok' }, qd: { state: 'ok' }, ms: { state: 'ok' } }
};

test('四家签到都进巡检：WorkBuddy / Trae / MiniMax / Qoder', () => {
  const h = makeHarness();
  const rows = h.api.checkinRows(DATA, h.api.PREFS);
  const ids = rows.map((r) => r.id).sort();
  assert.deepEqual(ids, ['mm', 'qd', 'tr', 'wb'], '四家都应有签到行，实际：' + ids.join(','));
});

test('上游没下发可领活动 → blocked，不是「今日未签」', () => {
  const h = makeHarness();
  const rows = h.api.checkinRows(DATA, h.api.PREFS);
  const qd = rows.find((r) => r.id === 'qd');
  assert.equal(qd.state, 'blocked', 'Qoder 今天没有可领活动，不能算漏签');
  assert.equal(h.api.checkinPendingIds(rows).length, 0, 'blocked 不该进「待领」列表');
  assert.equal(h.api.checkinOutstanding(rows, []), 0, 'blocked 不算今天欠的事');
});

test('真有待领的才算待领', () => {
  const h = makeHarness();
  const pending = JSON.parse(JSON.stringify(DATA));
  pending.qd.checkin = {
    supported: true, state: 'pending', checkedIn: false, amount: 100,
    autoCheckin: true, scopeDone: 0, scopeTotal: 1, lastError: null
  };
  const rows = h.api.checkinRows(pending, h.api.PREFS);
  assert.deepEqual(h.api.checkinPendingIds(rows), ['qd']);
  assert.equal(h.api.checkinOutstanding(rows, []), 1);
});

test('WorkBuddy 每日任务只在没做完时出现', () => {
  const h = makeHarness();
  assert.equal(h.api.dailyTaskRows(DATA, h.api.PREFS).length, 0, '两项都做完就不该再提');

  const behind = JSON.parse(JSON.stringify(DATA));
  behind.wb.daily.growthRedeem = { enabled: true, done: 0, total: 2, complete: false };
  const tasks = h.api.dailyTaskRows(behind, h.api.PREFS);
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].label, '成长值领取');
  assert.equal(tasks[0].done, 0);
  assert.equal(tasks[0].total, 2);
});

test('关掉平台后它的签到不再催', () => {
  const h = makeHarness();
  const prefs = h.api.clonePrefs(h.api.PREFS);
  h.api.setPlatformOn(prefs, 'qd', false);
  const rows = h.api.checkinRows(DATA, prefs);
  assert.equal(rows.find((r) => r.id === 'qd'), undefined, '关掉 Qoder 后不该再有它的签到行');
  assert.equal(rows.length, 3, '其余三家仍在');
});

test('巡检条真渲染：四家名字都在，Qoder 说的是「无可领」', () => {
  const h = makeHarness();
  const body = text(h.render(() => h.api.SubscriptionOverview({ data: DATA })));
  ['WorkBuddy', 'Trae', 'MiniMax', 'Qoder'].forEach((name) => {
    assert.match(body, new RegExp(name), '巡检条上应有 ' + name);
  });
  assert.match(body, /Qoder 今日无可领签到/, 'Qoder 应说明今天上游没下发，实际：' + body.slice(0, 400));
  assert.match(body, /今日已齐/, '四家都没欠事时应显示今日已齐，实际：' + body.slice(0, 300));
  assert.doesNotMatch(body, /NaN|undefined/, '巡检条不该上屏 NaN/undefined');
});

test('旧宿主结构（还没重启 DSH）也能读：todayCheckedIn / todayClaimed', () => {
  const h = makeHarness();
  const legacy = JSON.parse(JSON.stringify(DATA));
  legacy.wb.checkin = { todayCheckedIn: true, streakDays: 52, dailyCredit: 100 };
  legacy.mm.checkin = { todayPoints: 400, todayClaimed: true, cyclePoints: 4000, autoCheckin: false };
  delete legacy.tr.checkin;
  delete legacy.qd.checkin;
  const rows = h.api.checkinRows(legacy, h.api.PREFS);
  const wb = rows.find((r) => r.id === 'wb');
  const mm = rows.find((r) => r.id === 'mm');
  assert.equal(wb.state, 'done', '老结构里 todayCheckedIn=true 就是已签');
  assert.equal(wb.amount, 100);
  assert.equal(mm.state, 'done', '老结构里 todayClaimed=true 就是已领');
  assert.equal(mm.amount, 400);
  assert.equal(rows.length, 2, '没有 checkin 字段的平台不硬造一行');
});

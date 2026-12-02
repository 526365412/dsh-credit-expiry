/**
 * 订阅与额度页的版式（v0.18.0）。
 *
 * 三件事以前是坏的或不存在的：
 *   1. 豆包 / GPT-Codex / 魔搭在卡片区下面又排了一行「额度构成」——同一页上
 *      同一批数字画两遍，还让页面看起来像两套系统拼起来的。现在它们就是卡片
 *      区里的普通一张卡，展开即构成。
 *   2. 一页 17 张卡，读完仍然不知道「一共还有多少」。现在顶部有一条合计带，
 *      把积分池 / 每日额度 / 现金三种**不能相加**的东西并排放一次。
 *   3. 平台单位靠平台 id 猜（ms 猜魔粒、其余猜积分、Codex 有美元就留空），
 *      速览、卡片、悬浮提示各猜一次。现在单位跟着数据行走（row.unit）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');
const SRC = RAW.replace('var exports = {};',
  `window.__t = {
     subscriptionRows: subscriptionRows, SubscriptionOverview: SubscriptionOverview,
     quotaGlanceRows: quotaGlanceRows, PREFS: PREFS, collect: collect
   };
   var exports = {};`);

function makeHarness() {
  const hooks = [];
  let cursor = 0;
  const React = {
    Fragment: 'Fragment',
    Component: function (p) { this.props = p; this.state = {}; },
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
  win.__ModuleLoader__ = { load: ({ factory }) => factory((n) => (n === 'react' ? React : {})) };
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.React = React;
  new Function('window', 'document', 'React', 'require', SRC)(win, doc, React, (n) => (n === 'react' ? React : {}));
  return { api: win.__t, render(fn) { cursor = 0; return fn(); } };
}

function flat(node, out = []) {
  if (node === null || node === undefined || node === false || node === true) return out;
  if (typeof node === 'string' || typeof node === 'number') { out.push(node); return out; }
  if (Array.isArray(node)) { node.forEach((n) => flat(n, out)); return out; }
  flat(node.children || [], out);
  return out;
}
const text = (n) => flat(n).join(' ');

const DAY = 86400000;
const now = Date.now();

const DATA = {
  updatedAt: now, status: 'ok',
  wb: {
    status: 'signed-in', total: 2481, consumed: 0,
    packages: [{ name: '裂变包', remain: 2481, size: 2481, expiresAtMs: now + 11 * DAY }],
    subscription: null,
    checkin: { supported: true, state: 'done', checkedIn: true, amount: 100, streakDays: 24, autoCheckin: true, scopeDone: 2, scopeTotal: 2 },
    daily: { growthRedeem: { enabled: true, done: 2, total: 2, complete: true }, growthActivity: { enabled: true, done: 2, total: 2, complete: true } }
  },
  tr: {
    status: 'signed-in', total: 2717, hasPlan: false,
    accounts: [{ desc: '积分账户', remain: 2717, size: 2717, expiresAtMs: now + 15 * DAY }],
    checkin: { supported: true, state: 'done', checkedIn: true, amount: 100, autoCheckin: true, scopeDone: 1, scopeTotal: 1, deviceBlocked: true }
  },
  mm: {
    status: 'signed-in', total: 5198, consumed: 0,
    lots: [{ amount: 5198, expiresAtMs: null, unlisted: true }],
    plan: { active: false, tier: null, expiresAtMs: null },
    checkin: { supported: true, state: 'done', checkedIn: true, amount: 400, cycleAmount: 4000, cycleDone: 3, cycleTotal: 7, autoCheckin: false }
  },
  qd: {
    status: 'signed-in', total: 441, consumed: 0,
    packages: [{ name: '获赠资源包 (12-26)', remain: 441, size: 441, expiresAtMs: now + 24 * DAY }],
    subscription: null,
    checkin: { supported: true, state: 'blocked', checkedIn: false, autoCheckin: true, scopeDone: 0, scopeTotal: 1, lastError: '上游今日没有下发可领取的签到活动' }
  },
  db: { status: 'error', plan: null, windows: [], subscription: null, error: 'not installed' },
  cx: { status: 'ok', plan: 'Plus', windows: [], creditsBalance: null },
  ms: { status: 'ok', balance: 270, maxBudget: null },
  keys: [{ id: 'k1', vendor: 'deepseek', label: 'DeepSeek', masked: 'sk-***4', currency: 'CNY', balance: { amount: 42.5, currency: 'CNY' } }],
  usage: { burn: {}, pools: {}, daily: [], totals: {}, sessions: [], providers: [] },
  history: { months: [] },
  sourceStatus: {}
};

test('豆包 / Codex / 魔搭 不再是卡片区下面的第二块', () => {
  assert.doesNotMatch(RAW, /额度构成：这些额度的余额怎么来的/, '那句「额度构成」的分区标题应已删除');
  assert.doesNotMatch(RAW, /智谱 GLM Coding Plan 套餐配额/, '智谱的窗口在它自己的卡里，不再额外铺一排');
});

test('平台单位跟着数据行走，不在三处各猜一次', () => {
  const h = makeHarness();
  const rows = h.api.subscriptionRows(DATA);
  const byId = {};
  rows.forEach((r) => { byId[r.id] = r; });
  assert.equal(byId.ms.unit, '魔粒', '魔搭是魔粒');
  assert.equal(byId.wb.unit, '积分', 'WorkBuddy 是积分');
  assert.equal(byId.cx.unit, '积分', 'Codex 没读到美元时按积分交代');
  /* 渲染端不许再按平台 id 猜 */
  assert.doesNotMatch(RAW, /r\.id === 'ms' \? t\('魔粒'\)/, '不许按 id 猜魔粒');
});

test('合计带把三种不能相加的东西分开报', () => {
  const h = makeHarness();
  const body = text(h.render(() => h.api.SubscriptionOverview({ data: DATA })));
  assert.match(body, /积分池合计/, '应有积分池合计');
  assert.match(body, /10,837|10837/, '积分池 = 2481+2717+5198+441，实际：' + body.slice(0, 300));
  assert.match(body, /每日额度/, '应有每日额度');
  assert.match(body, /270/, '每日额度是 270 魔粒');
  assert.match(body, /现金/, '应有现金余额');
  assert.match(body, /42\.5/, '现金 42.5');
  assert.doesNotMatch(body, /NaN|undefined/, '合计带不该上屏 NaN/undefined');
});

test('合计带不把魔粒加进积分', () => {
  const h = makeHarness();
  const body = text(h.render(() => h.api.SubscriptionOverview({ data: DATA })));
  /* 10837 + 270 = 11107 是错的：两个单位不同 */
  assert.doesNotMatch(body, /11,107|11107/, '魔粒不能并进积分池');
});

test('关掉平台后合计跟着变', () => {
  const h = makeHarness();
  const api = h.api;
  const before = text(h.render(() => api.SubscriptionOverview({ data: DATA })));
  assert.match(before, /10,837|10837/);
  api.PREFS.platforms.mm = false;
  const after = text(h.render(() => api.SubscriptionOverview({ data: DATA })));
  assert.doesNotMatch(after, /10,837|10837/, '关掉 MiniMax 后合计应减掉它');
  assert.match(after, /5,639|5639/, '剩下 2481+2717+441 = 5639，实际 ' + after.slice(0, 260));
});

/**
 * 整页冒烟（v0.17.0）：用假数据把主要组件各渲染一次。
 *
 * 源码断言挡不住「读到 undefined 就崩」「hook 顺序变了白屏」这类问题——DSH 的
 * 侧栏面板一崩就整块消失，看着像插件没装。这里用极小 React 替身把每个组件真跑
 * 一遍：不崩、字里没有 NaN/undefined、关键数字对得上。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');

const SRC = RAW.replace('var exports = {};',
  `window.__cxe_test = {
     Hero: Hero, Burndown: Burndown, CreditLedger: CreditLedger,
     ExpiryCalendar: ExpiryCalendar, ExpiryTimeline: ExpiryTimeline,
     SubscriptionOverview: SubscriptionOverview, DoubaoQuota: DoubaoQuota,
     Foresight: Foresight, MiniEntry: MiniEntry, QuotaGlance: QuotaGlance,
     subscriptionRows: subscriptionRows, collect: collect, bucketize: bucketize,
     foresee: foresee, isCardVisible: isCardVisible, setPlatformOn: setPlatformOn,
     clonePrefs: clonePrefs, quotaGlanceRows: quotaGlanceRows, PREFS: PREFS,
     PanelView: PanelView, SettingsEntry: SettingsEntry, PageEntry: PageEntry,
     KeyBalances: KeyBalances, KeyOverviewGrid: KeyOverviewGrid, KeyManager: KeyManager,
     NotifyConfig: NotifyConfig, ComposerPill: ComposerPill, StatsView: StatsView,
     ProviderList: ProviderList, SessionList: SessionList, AccountPool: AccountPool,
     CredentialLine: CredentialLine, CodexQuota: CodexQuota, ModelScopeQuota: ModelScopeQuota,
     PlatformCard: PlatformCard, BucketRow: BucketRow, byPlatform: byPlatform,
     Track: Track, DepsNote: DepsNote, DegradedBadge: DegradedBadge,
     CheckinPanel: CheckinPanel, LoginBox: LoginBox, checkinRows: checkinRows,
     checkinOutstanding: checkinOutstanding, checkinText: checkinText
   };
   var exports = {};`);
assert.notEqual(SRC, RAW, '没找到注入点');

function makeHarness() {
  const hooks = [];
  let cursor = 0;
  const React = {
    Fragment: 'Fragment',
    Component: function Component(props) { this.props = props; this.state = {}; },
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
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false })
  };
  const doc = { addEventListener() {}, removeEventListener() {}, hidden: false, getElementById: () => null };
  let mod = null;
  win.__ModuleLoader__ = { load: ({ factory }) => { mod = factory((n) => (n === 'react' ? React : {})); } };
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

const DATA = {
  updatedAt: now,
  status: 'ok',
  wb: {
    status: 'signed-in', accountName: '做梦', total: 1500, consumed: 300,
    packages: [
      { name: '裂变包', remain: 400, size: 400, expiresAtMs: now + 3 * DAY },
      { name: '月度额度', remain: 1100, size: 2000, expiresAtMs: now + 20 * DAY, monthly: true, resetAtMs: now + 20 * DAY }
    ],
    subscription: { cycle: 'monthly', label: '月度额度', remain: 1100, size: 2000, resetAtMs: now + 20 * DAY, expiresAtMs: null },
    checkin: { streakDays: 4, dailyCredit: 20, todayCheckedIn: false }
  },
  tr: {
    status: 'signed-in', total: 900, hasPlan: true,
    accounts: [{ desc: '通用积分', remain: 900, size: 900, expiresAtMs: now + 45 * DAY }]
  },
  mm: {
    status: 'signed-in', total: 5198.375, consumed: 0, expiresAtMs: now + 60 * DAY,
    lots: [
      { amount: 398.38, expiresAtMs: now + 60 * DAY },
      { amount: 400, expiresAtMs: now + 61 * DAY },
      { amount: 400, expiresAtMs: now + 62 * DAY },
      { amount: 1000, expiresAtMs: now + 63 * DAY },
      { amount: 400, expiresAtMs: now + 64 * DAY },
      { amount: 2599.995, expiresAtMs: null, unlisted: true }
    ],
    plan: { active: false, tier: null, expiresAtMs: null },
    checkin: { todayPoints: 400, todayClaimed: true, cyclePoints: 4000, autoCheckin: false }
  },
  qd: {
    status: 'signed-in', total: 120, consumed: 80, planExpiresAtMs: now + 12 * DAY,
    packages: [{ name: '基础积分', remain: 0, size: 200, expiresAtMs: now + 12 * DAY },
      { name: '加油包积分', remain: 120, size: 120, expiresAtMs: now + 25 * DAY }],
    subscription: { cycle: 'plan', label: 'Qoder 订阅', remain: 0, size: 200, resetAtMs: null, expiresAtMs: now + 12 * DAY }
  },
  db: {
    status: 'ok', plan: '标准套餐', exhausted: false,
    windows: [
      { kind: 'package', label: '套餐积分', size: 1000, used: 400, remain: 600, usedPercent: 40, remainingPercent: 60, resetsAtMs: now + 8 * DAY, resetsInMs: 8 * DAY, startsOnUse: false },
      { kind: 'incentive', label: '活动赠送', size: 300, used: 0, remain: 300, usedPercent: 0, remainingPercent: 100, resetsAtMs: now + 20 * DAY, resetsInMs: 20 * DAY, startsOnUse: false }
    ],
    subscription: { cycle: 'quota', label: '标准套餐', remain: 600, size: 1000, resetAtMs: now + 8 * DAY, expiresAtMs: null }
  },
  cx: {
    status: 'ok', plan: 'Plus',
    windows: [{ label: '5 小时', usedPercent: 30, remainingPercent: 70, resetsAtMs: now + 2 * 3600000 }],
    creditsBalance: 12.5, creditsExpiresAtMs: now + 100 * DAY
  },
  ms: { status: 'ok', balance: 800, maxBudget: 1000 },
  keys: [{ id: 'k1', vendor: 'deepseek', label: 'DeepSeek', masked: 'sk-***4', currency: 'CNY', balance: { amount: 42.5, currency: 'CNY' } }],
  usage: {
    burn: { wb: 40, tr: 12, mm: 0, qd: 6 },
    pools: { wb: { rate: 10 }, tr: { rate: 10 }, mm: { rate: 10 }, qd: { rate: 10 } },
    daily: Array.from({ length: 30 }, (_, i) => ({ date: '2026-12-' + String(i + 1).padStart(2, '0'), credits: 30 + i })),
    totals: { freeCredits: 100, paidCredits: 400, freeTokens: 5000, paidTokens: 900000 },
    sessions: [], providers: []
  },
  history: { months: [{ month: '2026-12', usedCredits: 67, usedCostCny: 1.19 }, { month: '2026-11', usedCredits: 4503, usedCostCny: 762 }] },
  sourceStatus: { wb: { state: 'ok' }, tr: { state: 'ok' }, mm: { state: 'ok' }, qd: { state: 'ok' }, db: { state: 'ok' } },
  errors: []
};

function renderAll() {
  const h = makeHarness();
  const api = h.api;
  const items = api.collect(DATA);
  const buckets = api.bucketize(items);
  const rows = api.foresee(items, DATA.usage);
  const out = {};
  const draw = (name, fn) => {
    try {
      const node = h.render(fn);
      out[name] = text(node);
    } catch (e) {
      out[name] = 'THROW: ' + (e && e.message);
    }
  };
  draw('hero', () => api.Hero({ items, usage: DATA.usage, rows, data: DATA }));
  draw('burndown', () => api.Burndown({ items, usage: DATA.usage }));
  draw('ledger', () => api.CreditLedger({ items }));
  draw('calendar', () => api.ExpiryCalendar({ buckets, items, month: new Date() }));
  draw('timeline', () => api.ExpiryTimeline({ items, usage: DATA.usage }));
  draw('subscription', () => api.SubscriptionOverview({ data: DATA }));
  draw('doubao', () => api.DoubaoQuota({ db: DATA.db }));
  draw('foresight', () => api.Foresight({ rows, usage: DATA.usage }));
  draw('mini', () => api.MiniEntry({}));
  draw('quotaGlance', () => api.QuotaGlance({ rows: api.quotaGlanceRows(api.subscriptionRows(DATA)), data: DATA, onGo: () => {} }));
  /* The rest of the surface: every one of these is mounted somewhere in the
     page or the settings sheet, and any of them throwing takes the panel down. */
  draw('track', () => api.Track({ parts: [{ key: 'wb', value: 10, color: '#6C4DFF', title: 'WorkBuddy' }], height: 8 }));
  draw('platformCard', () => api.PlatformCard({ card: api.byPlatform(items).filter((c) => c.id === 'wb')[0], items }));
  draw('bucketRow', () => api.BucketRow({ bucket: buckets[0], max: buckets[0].total }));
  draw('keyBalances', () => api.KeyBalances({ keys: DATA.keys, onAddKey: () => {} }));
  draw('keyOverview', () => api.KeyOverviewGrid({ keys: DATA.keys, prefs: api.PREFS, onGoSubscriptions: () => {} }));
  draw('accountPool', () => api.AccountPool({ data: Object.assign({}, DATA, { wb: Object.assign({}, DATA.wb, { accounts: [{ name: '另一个号', credits: 320, expiresAtMs: now + 9 * DAY }] }) }) }));
  draw('credentialLine', () => api.CredentialLine({ data: Object.assign({}, DATA, { wb: Object.assign({}, DATA.wb, { tokenExpiresAtMs: now + 5 * 3600000 }) }) }));
  draw('codexQuota', () => api.CodexQuota({ cx: DATA.cx }));
  draw('modelScopeQuota', () => api.ModelScopeQuota({ ms: DATA.ms }));
  draw('statsView', () => api.StatsView({ usage: DATA.usage, selectedDate: '', onSelectDate: () => {}, sessions: [] }));
  draw('providerList', () => api.ProviderList({ providers: [{ model: 'MiniMax-M3', tokens: 1200, credits: 5, calls: 3, costCny: 0.4 }] }));
  draw('sessionList', () => api.SessionList({ sessions: [{ id: 's1', title: '测试会话', platform: 'wb', credits: 12, calls: 3, tokens: 900 }] }));
  draw('depsNote', () => api.DepsNote({ usage: DATA.usage }));
  draw('degraded', () => api.DegradedBadge({ data: DATA, state: { error: null } }));
  draw('keyManager', () => api.KeyManager());
  draw('notifyConfig', () => api.NotifyConfig({ notify: { hasUrl: false, kind: '', autoEnabled: false, autoHour: 9, warnDays: 7 }, buildText: function () { return 'x'; } }));
  draw('composerPill', () => api.ComposerPill());
  /* 签到面板读的是 data.signin（本插件自己的引擎），所以这里给它一份和四家
     连接插件那段不一样的假数据：一家已签、一家待领、一家没活动、一家未登录。
     四种状态都要过一遍渲染，否则「未登录」那格只在真机上才第一次执行。 */
  const SIGNIN_DATA = Object.assign({}, DATA, {
    signin: {
      checkedAtMs: now,
      auto: { enabled: true, hour: 8, lastRunDay: '2026-12-02', lastRunAtMs: now - 3600000, lastError: null },
      providers: [
        { id: 'wb', label: 'WorkBuddy', status: 'ok', checkedIn: true, amount: 20, streakDays: 4, accountName: '做梦' },
        { id: 'tr', label: 'Trae', status: 'ok', checkedIn: false, amount: 100 },
        { id: 'mm', label: 'MiniMax Code', status: 'ok', checkedIn: true, amount: 400, cycleDone: 3, cycleTotal: 7 },
        { id: 'qd', label: 'Qoder', status: 'ok', checkedIn: false, noActivity: true, accountName: '蒋嘉宇' }
      ]
    }
  });
  draw('checkinPanel', () => api.CheckinPanel({ data: SIGNIN_DATA, onRefresh: function () {} }));
  draw('checkinPanelSignedOut', () => api.CheckinPanel({
    data: Object.assign({}, DATA, {
      /* 连接插件那一段要一起去掉：引擎说「没登录」而连接插件还有数据时，
         面板故意保留连接插件那份（它至少知道今天签没签）。这里要测的是
         完全没有凭据的样子。 */
      wb: { status: 'signed-out' },
      tr: { status: 'signed-out' },
      mm: { status: 'signed-out' },
      qd: { status: 'signed-out' },
      signin: {
        checkedAtMs: now,
        auto: { enabled: false, hour: 8, lastRunDay: null, lastRunAtMs: null, lastError: null },
        providers: [
          { id: 'wb', label: 'WorkBuddy', status: 'signed-out', message: '还没有登录凭据', needsLogin: true },
          { id: 'qd', label: 'Qoder', status: 'error', message: 'HTTP 500' }
        ]
      }
    }),
    onRefresh: function () {}
  }));
  draw('loginBox', () => api.LoginBox({ id: 'mm', meta: { label: 'MiniMax Code' }, onDone: function () {} }));
  draw('loginBoxManual', () => api.LoginBox({ id: 'qd', meta: { label: 'Qoder' }, onDone: function () {} }));
  return { out, items, api };
}

test('每个主要组件都能渲染，且不上屏 NaN / undefined', () => {
  const { out } = renderAll();
  Object.keys(out).forEach(function (name) {
    const body = out[name];
    assert.ok(!body.startsWith('THROW:'), name + ' 渲染崩了：' + body);
    assert.doesNotMatch(body, /NaN/, name + ' 上屏了 NaN：' + body.slice(0, 300));
    assert.doesNotMatch(body, /undefined/, name + ' 上屏了 undefined：' + body.slice(0, 300));
  });
});

test('MiniMax 的账本合计与订阅卡余额一致', () => {
  const { items } = renderAll();
  const mmSum = items.filter((i) => i.platform === 'mm').reduce((s, i) => s + i.remain, 0);
  assert.ok(Math.abs(mmSum - DATA.mm.total) < 0.01,
    '账本合计 ' + mmSum + ' 应等于平台余额 ' + DATA.mm.total);
});

test('订阅卡的 MiniMax 余量与账本同源', () => {
  const { api } = renderAll();
  const rows = api.subscriptionRows(DATA);
  const mm = rows.filter((r) => r.id === 'mm')[0];
  assert.ok(mm, '订阅行里应有 MiniMax');
  assert.equal(mm.total, DATA.mm.total, '订阅卡应显示 5198.375，实际 ' + mm.total);
});

test('关掉豆包后：合计、账本、日历、订阅页都没有豆包', () => {
  const h = makeHarness();
  h.api.setPlatformOn(h.api.PREFS, 'db', false);
  const items = h.api.collect(DATA).filter((i) => h.api.isCardVisible(h.api.PREFS, i.platform));
  assert.equal(items.filter((i) => i.platform === 'db').length, 0, '合计与账本里不该再有豆包');
  const rows = h.api.subscriptionRows(DATA);
  const glance = h.api.quotaGlanceRows(rows);
  assert.equal(glance.filter((r) => r.id === 'db').length, 0, '总览速览里不该再有豆包');
  assert.equal(h.api.isCardVisible(h.api.PREFS, 'db'), false, '订阅卡应隐藏');
  const buckets = h.api.bucketize(items);
  const calText = text(h.render(() => h.api.ExpiryCalendar({ buckets, items, month: new Date() })));
  assert.match(calText, /本月/, '日历仍能渲染');
  assert.ok(rows.length > 0, '订阅行仍在');
});

test('签到面板：四种状态都画出来了，且待办只数「能做的」', () => {
  const { out } = renderAll();
  assert.match(out.checkinPanel, /WorkBuddy/, '已签的那家要出现');
  assert.match(out.checkinPanel, /没活动|今日无可领/, '没活动要单独说，不能说成未签');
  assert.match(out.checkinPanel, /Trae/, '待领的要出现');
  assert.match(out.checkinPanelSignedOut, /未登录/, '未登录要照实说');
  assert.match(out.checkinPanelSignedOut, /读不到/, '读不到要和未登录分开说');
  assert.match(out.loginBox, /MiniMax/, '登录弹层要认出平台');
  assert.match(out.loginBoxManual, /Personal Access Token/, 'Qoder 要说清楚没有扫码');
});

test('豆包额度卡：赠送说到期、订阅说到刷新', () => {
  const { out } = renderAll();
  assert.match(out.doubao, /天后过期/, '赠送要说到期');
  assert.match(out.doubao, /天后刷新/, '订阅要说到点刷新');
});

test('整页与设置页都能渲染；切页签不改变 hook 数量', () => {
  const h = makeHarness();
  const api = h.api;
  /* PanelView reads useData()/usePrefs() from the store; feed it through the
     same hook order twice so a changed hook count would throw here. */
  const stage = { data: DATA, error: null, loading: false };
  h.store.set('dsh-credit-expiry:prefs', JSON.stringify(api.clonePrefs(null)));
  const view = () => api.PanelView({
    backToConversation: function () {},
    onSettings: function () {},
    data: stage.data
  });
  let first = null;
  try { first = text(h.render(view)); } catch (e) { first = 'THROW: ' + e.message; }
  assert.ok(!String(first).startsWith('THROW:'), '面板渲染崩了：' + String(first).slice(0, 200));
  assert.doesNotMatch(String(first), /NaN/, '面板上屏了 NaN');

  /* A fresh harness per component: hook state is keyed by call order, so reusing
     one instance would feed SettingsEntry the PanelView's state slots. */
  const h2 = makeHarness();
  let settings = null;
  try {
    settings = text(h2.render(() => h2.api.SettingsEntry({
      onBack: function () {}, initialTab: 'sections', data: DATA, notify: null,
      buildText: function () { return ''; }
    })));
  } catch (e) { settings = 'THROW: ' + e.message; }
  assert.ok(!String(settings).startsWith('THROW:'), '设置页渲染崩了：' + String(settings).slice(0, 200));
  assert.match(String(settings), /平台显示与卡片排序/, '设置页应有平台开关区');
});

test('v0.21：forecast 与 keys 开关控制整张外层卡；MiniEntry 支持 0.4 折叠窄轨 wide=false', () => {
  const h = makeHarness();
  const api = h.api;
  assert.equal(api.PREFS.mini.composerPill, false, '输入栏提示新装默认关闭');

  const overviewText = () => text(h.render(() => api.PanelView({ backToConversation: () => {}, onSettings: () => {} })));
  const onText = overviewText();
  assert.match(onText, /要先处理/, 'forecast 开启时总览有风险卡');
  assert.match(onText, /API 与云平台余额/, 'keys 开启时总览有 API 余额卡');

  api.PREFS.sections.forecast = false;
  assert.doesNotMatch(overviewText(), /要先处理/, 'forecast 关掉后整张风险卡（含 Alert）都隐藏');
  api.PREFS.sections.keys = false;
  assert.doesNotMatch(overviewText(), /API 与云平台余额/, 'keys 关掉后总览 API 余额卡也隐藏');

  const compact = h.render(() => api.MiniEntry({ wide: false }));
  assert.equal(compact && compact.type, 'button', '折叠窄轨渲染紧凑按钮而不是整张卡');
  assert.equal(compact.props.style.width, 32, '紧凑按钮宽度适配 56px 窄轨');
  const full = h.render(() => api.MiniEntry({ wide: true }));
  assert.equal(full && full.type, 'div', '展开侧栏仍渲染完整积分卡');
  assert.match(RAW, /name: 'sidebar\.panellist'/, '注册 0.4 原生全局导航行（不受底栏皮肤接管隐藏）');
  assert.match(RAW, /function CreditPanelIcon\(/, '原生导航行有自己的图标组件');
});

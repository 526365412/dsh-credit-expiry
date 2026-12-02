/**
 * 渲染冒烟（v0.17.0）：把 client.js 真跑起来渲染一次「每天用多少才不浪费」。
 *
 * 源码断言只能证明字面存在，挡不住 hook 顺序错乱、字段读空、NaN 上屏。这里用
 * 一个极小的 React 替身把 factory 加载进来，渲染 ExpiryTimeline 并检查每个平台
 * 的数字互不影响、滑块拖到「建议值」时结论会变成用得完。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');

/* Expose the closed-over components for the harness only. */
const SRC = RAW.replace('var exports = {};',
  'window.__cxe_test = { ExpiryTimeline: ExpiryTimeline, isCardVisible: isCardVisible, collect: collect, setPlatformOn: setPlatformOn, PREFS: PREFS, clonePrefs: clonePrefs };\n    var exports = {};');
assert.notEqual(SRC, RAW, '没能在 client.js 里找到注入点');

function makeHarness() {
  const hooks = [];
  let cursor = 0;
  let pending = false;
  const React = {
    Fragment: 'Fragment',
    /* PanelBoundary subclasses React.Component at module load, so the shim needs
       a real constructor with a prototype, not just function components. */
    Component: function Component(props) { this.props = props; this.state = {}; },
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity).filter((c) => c !== undefined) };
    },
    useState(init) {
      const i = cursor++;
      if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
      const set = (v) => { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v; pending = true; };
      return [hooks[i], set];
    },
    useEffect() {},
    useLayoutEffect() {},
    useMemo(fn) { return fn(); },
    useCallback(fn) { return fn; },
    useRef(v) { return { current: v }; }
  };
  const store = new Map();
  const win = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false })
  };
  const doc = { addEventListener() {}, removeEventListener() {}, hidden: false, getElementById: () => null };
  let mod = null;
  const loader = { load: ({ factory }) => { mod = factory((n) => (n === 'react' ? React : {})); } };
  win.__ModuleLoader__ = loader;
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.React = React;
  const runner = new Function('window', 'document', 'React', 'require', SRC);
  runner(win, doc, React, (n) => (n === 'react' ? React : {}));
  return {
    api: win.__cxe_test,
    render(fn) {
      cursor = 0;
      return fn();
    },
    hooks,
    reset() { cursor = 0; },
    pending: () => pending
  };
}

function text(node) {
  if (node === null || node === undefined || node === false || node === true) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(text).join('');
  return text(node.children || []);
}

function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((n) => findAll(n, pred, out)); return out; }
  if (pred(node)) out.push(node);
  findAll(node.children || [], pred, out);
  return out;
}

const DAY = 86400000;
const now = Date.now();

const ITEMS = [
  { platform: 'wb', name: '裂变包', remain: 400, size: 400, exp: now + 3 * DAY },
  { platform: 'tr', name: '积分账户', remain: 900, size: 900, exp: now + 40 * DAY },
  { platform: 'mm', name: 'MiniMax 积分 1', remain: 3198, size: 3198, exp: now + 60 * DAY }
];

const USAGE = { burn: { wb: 10, tr: 5, mm: 0 }, pools: {} };

test('渲染时间线：默认聚焦最近到期的一家，且只列它自己的包', () => {
  const h = makeHarness();
  const node = h.render(() => h.api.ExpiryTimeline({ items: ITEMS, usage: USAGE }));
  const body = text(node);
  /* wb: 400 分 / 3 天、每天 10 → 能花 30，作废 370；是最糟的一家 */
  assert.match(body, /WB/, '应默认聚焦 WorkBuddy');
  assert.match(body, /裂变包/, '应列出该平台的积分包');
  assert.doesNotMatch(body, /积分账户/, '不该混入 Trae 的包');
  assert.match(body, /会作废/, '要给出结论');
});

test('渲染时间线：给出「每天至少用多少」，切到另一家后数字跟着换', () => {
  const h = makeHarness();
  const first = h.render(() => h.api.ExpiryTimeline({ items: ITEMS, usage: USAGE }));
  const firstText = text(first);
  /* wb 需要 400/3 ≈ 134 分/天 */
  assert.match(firstText, /每天至少用 134|每天至少用 133/, '要写出 wb 的目标日均，实际：' + firstText.slice(0, 400));

  const chips = findAll(first, (n) => n.type === 'button' && text(n).indexOf('Trae') === 0);
  assert.equal(chips.length, 1, '应有 Trae 的平台切换按钮');
  h.reset();
  chips[0].props.onClick();
  const second = h.render(() => h.api.ExpiryTimeline({ items: ITEMS, usage: USAGE }));
  const secondText = text(second);
  assert.match(secondText, /积分账户/, '切过去后应列 Trae 的包');
  assert.doesNotMatch(secondText, /裂变包/, '不该还留 wb 的包');
  /* Trae 900 分 / 40 天 = 22.5 → 23 分/天 */
  assert.match(secondText, /每天至少用 23/, 'Trae 的目标日均应按它自己算，实际：' + secondText.slice(0, 400));
});

test('滑块拖到建议值后：结论改成「都能用完」', () => {
  const h = makeHarness();
  const node = h.render(() => h.api.ExpiryTimeline({ items: ITEMS, usage: USAGE }));
  const range = findAll(node, (n) => n.type === 'input' && n.props.type === 'range')[0];
  assert.ok(range, '要有滑块');
  assert.ok(range.props.max >= 134, '滑块上限必须够得到建议值，实际 max=' + range.props.max);
  h.reset();
  range.props.onChange({ target: { value: '134' } });
  const after = text(h.render(() => h.api.ExpiryTimeline({ items: ITEMS, usage: USAGE })));
  assert.match(after, /都能用完/, '拖到建议值后不该还报作废，实际：' + after.slice(0, 400));
});

test('平台开关：关掉豆包后 isCardVisible 对它为 false，合计里也没有它', () => {
  const h = makeHarness();
  const prefs = h.api.clonePrefs(null);
  h.api.setPlatformOn(prefs, 'db', false);
  assert.equal(h.api.isCardVisible(prefs, 'db'), false, '侧栏/合计应隐藏');
  assert.equal(prefs.cardHidden.db, true, '订阅卡也应隐藏');
  assert.equal(prefs.sections.doubao, false, '区块开关同步');
  h.api.setPlatformOn(prefs, 'db', true);
  assert.equal(h.api.isCardVisible(prefs, 'db'), true, '再打开时三处都要回来');
  assert.equal(prefs.cardHidden.db, undefined);
  assert.equal(prefs.sections.doubao, true);
});

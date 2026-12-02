/**
 * 把 lib/client.js 复制一份到 .preview/client.js，并在末尾注入组件表，
 * 好在浏览器里单独渲染某个组件看版式。只读，不改源码。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const RAW = readFileSync('lib/client.js', 'utf8');
const NAMES = [
  'SubscriptionOverview', 'Hero', 'MiniEntry', 'QuotaGlance',
  'PlatformCard', 'CreditLedger', 'ExpiryTimeline', 'ExpiryCalendar',
  'DoubaoQuota', 'CodexQuota', 'ModelScopeQuota', 'Burndown',
  'Foresight', 'KeyBalances', 'SettingsEntry', 'PanelView'
];
const inject = `window.__PREVIEW_API__ = {
  ${NAMES.join(': ' + '').replace(/$/gm, '')}
};
`.replace(/\s+$/, '');

const table = NAMES.map((n) => '  ' + n + ': ' + n).join(',\n');
const block = 'window.__PREVIEW_API__ = {\n' + table + ',\n'
  + '  collect: collect, foresee: foresee, bucketize: bucketize, byPlatform: byPlatform,\n'
  + '  subscriptionRows: subscriptionRows, quotaGlanceRows: quotaGlanceRows,\n'
  + '  PREFS: PREFS, isCardVisible: isCardVisible, Styles: Styles, CSS: CSS\n'
  + '};\nvar exports = {};';

if (!RAW.includes('var exports = {};')) throw new Error('没找到 exports 注入点');
const OUT = RAW.replace('var exports = {};', block);
mkdirSync('.preview', { recursive: true });
writeFileSync('.preview/client.js', OUT);
console.log('preview client.js 已生成，注入组件：' + NAMES.length + ' 个');

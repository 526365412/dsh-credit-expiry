/**
 * 平台开关守卫（v0.17.0）：关一个平台 = 全部关掉。
 *
 * 问题现场：在设置里关掉豆包，积分合计里还有豆包的赠送额度、订阅与额度页签里
 * 还有豆包卡、到期日历上还有豆包的格子。原因是同一个平台散落在三个互不相干的
 * 偏好在：platforms（侧栏/合计）、cardHidden（订阅卡）、cal（日历图层）。
 * 现在只有 setPlatformOn 一个写入口，三个键一次写全，渲染端一律问 isCardVisible。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');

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

test('只有一个写入口：setPlatformOn 同时写三处开关', () => {
  const b = bodyOf('setPlatformOn');
  assert.match(b, /next\.platforms\[id\] = on/, '写侧栏/合计开关');
  assert.match(b, /next\.cardHidden\[id\] = true/, '写订阅卡开关');
  assert.match(b, /next\.cal\[id\] = on/, '写日历图层开关（仅为兼容旧设置）');
});

test('所有写平台开关的地方都走 setPlatformOn，不再各写各的', () => {
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');
  ['togglePlatformVisible', 'setPref'].forEach(function (name) {
    assert.match(bodyOf(name), /setPlatformOn\(/, name + ' 必须走统一入口');
  });
  /* 平台开关编辑器里的 toggleCard 也要走同一入口 */
  const poe = bodyOf('PlatformOrderEditor');
  assert.match(poe, /setPlatformOn\(next, id, !on\)/, '卡片开关不能自己拼 platforms/cardHidden');
});

test('渲染端一律问 isCardVisible：侧栏、订阅卡、日历、额度速览', () => {
  const vis = bodyOf('isCardVisible');
  assert.match(vis, /p\.platforms\[id\] === false/, '侧栏与合计看 platforms');
  assert.match(vis, /p\.cardHidden\[id\]/, '订阅卡看 cardHidden');
  assert.match(vis, /SECTION_PLATFORM_GATE/, '区块开关也参与平台可见性');

  const cal = bodyOf('ExpiryCalendar');
  assert.match(cal, /isCardVisible\(PREFS/, '日历用统一判定');
  assert.doesNotMatch(cal, /PREFS\.cal/, '日历不再有自己的图层开关');

  assert.match(bodyOf('subscriptionCount'), /isCardVisible\(PREFS/, '页签角标与卡片同源');
  assert.match(bodyOf('MiniEntry'), /isCardVisible\(prefs/, '侧栏用统一判定');
});

test('旧设置迁移：cal 关掉过的平台不会被悄悄打开', () => {
  const cp = bodyOf('clonePrefs');
  assert.match(cp, /source\.cal && source\.cal\[k\] === false/, '要识别旧字段');
  assert.match(cp, /out\.platforms\[k\] = false/, '旧「隐藏图层」要迁成平台关闭');
  assert.match(cp, /out\.cardHidden\[k\] = true/, '旧「隐藏图层」也要迁进订阅卡');
});

test('豆包/Codex/魔搭的区块开关就是这个平台的开关', () => {
  const gate = SRC.match(/var SECTION_PLATFORM_GATE = \{([^}]*)\}/);
  assert.ok(gate, '缺 SECTION_PLATFORM_GATE');
  ['db', 'cx', 'ms'].forEach(function (id) {
    assert.match(gate[1], new RegExp(id + ':'), id + ' 应登记在平台开关映射里');
  });
  assert.match(bodyOf('setPref'), /SECTION_PLATFORM_GATE\[id\] === path\[1\]/, '区块开关要回写平台状态');
});

test('「按平台」不再给已关掉的平台留一张空卡', () => {
  const b = bodyOf('byPlatform');
  assert.match(b, /isCardVisible\(PREFS, id\)/, '卡片列表要按平台开关过滤');
  assert.match(b, /BALANCE_ORDER\.filter/, '仍按 BALANCE_ORDER 排序，只是先过滤');
});

test('未读到的平台提示不纠缠已经关掉的平台', () => {
  assert.match(bodyOf('missingPlatforms'), /isCardVisible\(PREFS, id\)/,
    '关掉的平台不该再提示「未读到」，那是用户自己选择隐藏的');
});

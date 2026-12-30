/**
 * 设置页的每个开关都必须真的有作用（v0.18.0）。
 *
 * 「周期额度与重置日」这个开关在设置里存在了三个版本，代码里没有任何地方读它
 * ——关掉之后卡片照旧出现。这类「假开关」比缺功能更糟：读者会以为是自己点错，
 * 反复试。这个测试把 SECTION_META 的每一项和渲染端对上：
 *   1. 每个声明的 id 至少被读一次（Section 的 id 或显式 showSection）；
 *   2. 反过来，渲染端读的 id 必须在设置里能关掉，否则藏不起来。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');

/** makeSectionMeta() 里声明的全部区块 id，按声明顺序。 */
function declaredSections() {
  const start = SRC.indexOf('function makeSectionMeta');
  assert.ok(start > 0, 'makeSectionMeta 不见了');
  const end = SRC.indexOf('var SECTION_META =', start);
  assert.ok(end > start, 'SECTION_META 应在 makeSectionMeta 之后');
  return [...SRC.slice(start, end).matchAll(/id:\s*'([a-zA-Z]+)'/g)].map((m) => m[1]);
}

/** 用花括号配对切出每个 Section({...}) 自己的参数对象，避免 240 字符窗口
 * 往前误抓后面另一个 Section 的 id（无 id 的外层壳会因此假阳性）。 */
function sectionObjects() {
  const clean = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');
  const out = [];
  const re = /Section\(\{/g;
  let m;
  while ((m = re.exec(clean))) {
    const open = clean.indexOf('{', m.index);
    let depth = 0;
    for (let i = open; i < clean.length; i++) {
      const c = clean[i];
      if (c === '"' || c === "'" || c === '`') {
        const q = c; i++;
        while (i < clean.length && clean[i] !== q) { if (clean[i] === '\\') i++; i++; }
        continue;
      }
      if (c === '{') depth++;
      else if (c === '}') {
        depth--;
        if (depth === 0) {
          const objText = clean.slice(open, i + 1);
          const idMatch = objText.match(/^\{\s*id:\s*'([a-zA-Z]+)'/);
          out.push({ text: objText, id: idMatch ? idMatch[1] : null });
          break;
        }
      }
    }
  }
  return out;
}

/** 渲染端真正会读的 id：Section 自己参数首位的 id + 显式 showSection('x')。
 *  还有第三种：豆包 / Codex / 魔搭的区块开关就是平台开关本身，渲染端读的是
 *  isCardVisible(id)，它在内部按 SECTION_PLATFORM_GATE 反查 sections[gate]。
 *  那也是「读了」，不能算假开关。 */
function readSections() {
  const viaSection = sectionObjects().map((s) => s.id).filter(Boolean);
  const explicit = [...SRC.matchAll(/showSection\('([a-zA-Z]+)'\)/g)].map((m) => m[1]);
  const gateBlock = SRC.slice(SRC.indexOf('var SECTION_PLATFORM_GATE'), SRC.indexOf('var SECTION_PLATFORM_GATE') + 300);
  const viaGate = [...gateBlock.matchAll(/:\s*'([a-zA-Z]+)'/g)].map((m) => m[1]);
  return new Set([...viaSection, ...explicit, ...viaGate]);
}

test('设置里声明的每个区块开关都真的被渲染端读到', () => {
  const read = readSections();
  const dead = declaredSections().filter((id) => !read.has(id));
  assert.deepEqual(dead, [], '这些开关关掉也没用（没有任何代码读它）：' + dead.join(' / '));
});

test('渲染端读的每个区块 id 都能在设置里关掉', () => {
  const declared = new Set(declaredSections());
  const orphan = [...readSections()].filter((id) => !declared.has(id));
  assert.deepEqual(orphan, [], '这些区块没有对应的设置项，读者关不掉：' + orphan.join(' / '));
});

test('「周期额度与重置日」开关控制总览的额度卡', () => {
  const gate = /quotaRows\.length\s*&&\s*showSection\('subscription'\)/.test(SRC);
  assert.ok(gate, '总览的额度卡应由 subscription 开关控制');
});

test('每个区块 id 在 DEFAULT_PREFS.sections 里都有默认值', () => {
  const block = SRC.slice(SRC.indexOf('var DEFAULT_PREFS = {'), SRC.indexOf('var DEFAULT_PREFS = {') + 900);
  const missing = declaredSections().filter((id) => !new RegExp('\\b' + id + ':\\s*(true|false)').test(block));
  assert.deepEqual(missing, [], '这些区块没有默认值，第一次渲染会当成关闭：' + missing.join(' / '));
});

test('Section 配对解析能抓到自身 id，无 id 外层壳不再冒领邻居开关', () => {
  const ownIds = new Set(sectionObjects().map((s) => s.id).filter(Boolean));
  for (const id of ['forecast', 'burndown', 'keys', 'daily', 'checkin', 'calendar']) {
    assert.ok(ownIds.has(id), 'Section 自身参数里应有 id: \'' + id + '\'');
  }
});

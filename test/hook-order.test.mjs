/**
 * 组件必须用 `h(Name, props)` 渲染，不能当函数直接调用。
 *
 * React 靠**调用顺序**识别 hook：直接调 `LoginBox({...})` 时，它内部的
 * useState / useEffect 会被算进外层组件的 hooks 列表。于是外层组件「登录前
 * 5 个 hook、登录后 11 个」——React 立刻抛 #310（"Rendered more hooks than
 * during the previous render"），整块面板变成错误页。
 *
 * 这个 bug 在假 React 的渲染测试里抓不到：那套替身把 hooks 存在数组里按
 * 调用序号取，压根没有「两次渲染之间数量必须相同」这回事。所以这里做静态
 * 检查——凡是内部用了 hook 的组件，全文件不许出现 `Name({` 或 `Name(props)`
 * 这种裸调用。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, '..', 'lib', 'client.js'), 'utf8');

/** 按花括号配对取一个函数的函数体。 */
function bodyOf(name) {
  const at = SRC.indexOf('function ' + name + '(');
  if (at < 0) return null;
  let depth = 0;
  let i = SRC.indexOf('{', at);
  const start = i;
  for (; i < SRC.length; i += 1) {
    if (SRC[i] === '{') depth += 1;
    else if (SRC[i] === '}') {
      depth -= 1;
      if (depth === 0) return SRC.slice(start, i + 1);
    }
  }
  return null;
}

function allComponents() {
  return [...new Set([...SRC.matchAll(/function ([A-Z][A-Za-z0-9]*)\(/g)].map((m) => m[1]))];
}

/** 内部真的调了 hook 的组件。 */
function hookComponents() {
  return allComponents().filter((name) => {
    const body = bodyOf(name);
    return body !== null && /React\.use[A-Z]/.test(body);
  });
}

test('组件不把 hook 藏进条件分支之外的地方：至少能认出哪些组件有 hook', () => {
  const hooks = hookComponents();
  assert.ok(hooks.length >= 10, '应该认出一批有 hook 的组件，实际 ' + hooks.length);
  ['LoginBox', 'CheckinPanel', 'PanelView'].forEach((name) => {
    assert.ok(hooks.includes(name), name + ' 应该被认成有 hook 的组件');
  });
});

test('有 hook 的组件一律用 h(Name, props) 渲染，绝不裸调用', () => {
  const offenders = [];
  for (const name of hookComponents()) {
    /* 声明处自己那一行不算调用。 */
    const decl = 'function ' + name + '(';
    const patterns = [
      new RegExp('(^|[^\\w.$])' + name + '\\(\\s*\\{', 'g'),
      new RegExp('(^|[^\\w.$])' + name + '\\(\\s*props\\b', 'g')
    ];
    for (const re of patterns) {
      let match;
      while ((match = re.exec(SRC)) !== null) {
        /* 跳掉 `function Name(` 这种声明。 */
        const before = SRC.slice(Math.max(0, match.index - 12), match.index + match[0].length);
        if (before.includes(decl.slice(0, -1)) || match[0].includes('function ')) continue;
        const line = SRC.slice(0, match.index).split('\n').length;
        offenders.push(name + ' @ line ' + line);
      }
    }
  }
  assert.deepEqual(offenders, [], '这些地方是把组件当函数调用了（会让 hooks 数量变化）：\n' + offenders.join('\n'));
});

test('LoginBox 这一处特别钉住：它是点「登录」才出现的，最容易漏掉', () => {
  /* 第一处是按钮上的三元（决定点谁），第二处才是渲染弹层的那个。 */
  const first = SRC.indexOf('loginFor === row.id ?');
  assert.ok(first > 0, '找不到登录入口那一段');
  const second = SRC.indexOf('loginFor === row.id ? h(', first + 1);
  assert.ok(second > first, '找不到渲染登录弹层的那一处');
  const around = SRC.slice(second, second + 420);
  assert.match(around, /h\(LoginBox, \{/, '必须写成 h(LoginBox, {...})');
  assert.doesNotMatch(around, /\bLoginBox\(\{/, '不能写成 LoginBox({...})');
});

test('CheckinPanel 里的 hooks 只在函数最外层出现，不在分支或循环里', () => {
  const body = bodyOf('CheckinPanel');
  assert.ok(body, 'CheckinPanel 不见了');
  const lines = body.split('\n');
  /* 顶层的 hook 调用缩进都是 6 个空格（函数体一层 + if 都没有）。 */
  const hookLines = lines
    .map((line, i) => ({ line: line, n: i }))
    .filter((row) => /React\.use[A-Z]/.test(row.line));
  assert.ok(hookLines.length >= 3, 'CheckinPanel 应该有若干 hook');
  for (const row of hookLines) {
    const indent = row.line.length - row.line.trimStart().length;
    assert.equal(indent, 6, 'hook 必须在函数最外层（缩进应为 6，实际 ' + indent + '）：' + row.line.trim());
  }
});

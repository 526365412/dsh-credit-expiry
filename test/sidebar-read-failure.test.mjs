/**
 * Issue #1 回归：侧栏显示「读取失败」+ 四个 0。
 *
 * 报的是 DSH 0.2.3-alpha.2 上插件 0.16.3。实际根因不是上游改接口，而是插件
 * 自己取数的路径不对：
 *
 *   1. 宿主内部用 fetch 打自己的 /plugins/... 路由时，把 Host 硬写成
 *      127.0.0.1:PORT。DSH 的浏览器会话 cookie 是按 authority 哈希命名的
 *      （cookieName(authority)），页面开在 localhost 上时那张 cookie 在
 *      127.0.0.1 名下根本查不到 → 连接栅栏回 401 → 四家一起失败。
 *   2. 插件把 401 一律当成「未登录」，四家同时显示未登录，看着像全掉线。
 *   3. 前端在没有任何 payload 时也照画「读取失败」和四个 0，读者只能认为
 *      余额真的空了。
 *
 * 这三条各自都要有守卫，否则下次改动很容易撤回去。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const HOST = readFileSync(join(ROOT, 'lib', 'index.js'), 'utf8');
const CLIENT = readFileSync(join(ROOT, 'lib', 'client.js'), 'utf8');

function bodyOf(src, name) {
  const at = src.indexOf('function ' + name + '(');
  assert.ok(at >= 0, '找不到函数 ' + name);
  const open = src.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      i++;
      while (i < src.length && src[i] !== q) {
        if (src[i] === '\\') i++;
        i++;
      }
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return src.slice(open, i + 1);
    }
  }
  assert.fail('花括号没配对: ' + name);
}

test('内部取数跟随回环 Host，否则 cookie 名对不上会被 401', () => {
  const origin = bodyOf(HOST, 'origin');
  assert.match(origin, /req\.headers\.host|headers\.host/, 'origin 要读请求的 Host');
  assert.match(origin, /loopbackHostname/, '只用回环主机名，不能跟着任意 Host 走');
});

test('非回环 Host 不得被用于出站地址（cookie 会被送到外面）', () => {
  const guard = bodyOf(HOST, 'loopbackHostname');
  assert.match(guard, /localhost/, 'localhost 是回环');
  assert.match(guard, /127\\?\./, '127.0.0.0/8 是回环');
  assert.match(guard, /return null/, '其余一律不认');
  const origin = bodyOf(HOST, 'origin');
  assert.match(origin, /hostname \|\| '127\.0\.0\.1'/, '不认的 Host 回落到回环地址');
});

test('端口始终用自己监听的端口，不采信 Host 头里的端口', () => {
  const origin = bodyOf(HOST, 'origin');
  assert.match(origin, /server\.port/, '端口来自 webServer.port');
  assert.match(origin, /replace\(\/:\\d\+\$\/, ''\)|replace\(\/[:]\\d/, 'Host 里的端口要剥掉');
});

test('HTTP 层拒绝与上游说未登录是两种状态', () => {
  const classify = HOST.slice(HOST.indexOf('const classifyError'), HOST.indexOf('const sourceStatus'));
  assert.match(classify, /state: 'denied'/, '401/403 先标成 HTTP 层拒绝');
  assert.match(classify, /state: 'not-installed'/, '404 是没装插件');
  assert.doesNotMatch(classify, /state: 'signed-out'/, '不能一上来就断言未登录');
});

test('多家同时 401 = 我们自己的 cookie 丢了，不是多家一起掉线', () => {
  assert.match(HOST, /function foldSimultaneousSignOut/, '要有这个归并函数');
  const fold = bodyOf(HOST, 'foldSimultaneousSignOut');
  assert.match(fold, /denied\.length >= 2/, '两家以上才算同时');
  assert.match(fold, /GATEWAY_HINT/, '给一句能照做的提示');
  assert.match(fold, /state: 'auth'/, '标成认证问题，不是未登录');
  /* 只有一家时仍走原来的 signed-out，不能把真实的掉线说成我们的问题 */
  assert.match(fold, /state: 'signed-out'/, '单独一家仍报未登录');
  assert.match(HOST, /foldSimultaneousSignOut\(sourceStatus, payload, \[/, '要在四家读完后再归并');
});

test('前端没有 payload 时不再画「读取失败」加四个 0', () => {
  const mini = bodyOf(CLIENT, 'MiniEntry');
  assert.doesNotMatch(mini, /state\.error \? h\('div'[^)]*t\('读取失败'\)\)/, '旧的裸「读取失败」要消失');
  assert.match(mini, /还没读到数据/, '没有数据时说的是「还没读到」');
  assert.match(mini, /本次刷新失败，下面是上次的数据/, '有旧数据时标明是旧的，而不是清空');
});

test('侧栏没有数据时点击是重试，不是进空面板', () => {
  const mini = bodyOf(CLIENT, 'MiniEntry');
  assert.match(mini, /if \(!data\) \{[\s\S]{0,120}refreshNow\(\)/, '空状态点击重试');
});

test('侧栏加总开关：关掉后不再占位置', () => {
  const mini = bodyOf(CLIENT, 'MiniEntry');
  assert.match(mini, /prefs\.mini\.hidden === true\) return null/, '开关要真的让组件不渲染');
  assert.match(CLIENT, /hidden: false/, '默认显示');
  assert.match(CLIENT, /'在侧栏显示这一块'/, '设置里给一个总开关');
});

test('认证失败时卡片不再教人去装插件或登录', () => {
  const sub = bodyOf(CLIENT, 'SubscriptionOverview');
  assert.match(sub, /st\.state === 'auth'/, '要识别 auth 状态');
  assert.match(sub, /面板取数被 DSH 登录校验拒绝/, '给对应的一句话');
});

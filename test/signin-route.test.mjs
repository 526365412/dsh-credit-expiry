/**
 * 宿主路由的接线测试：不重启 DSH，也不打上游。
 *
 * 用一个假的 ctx 把 `apply()` 挂起来，拿到真正的 handler，然后用假的 req/res
 * 调它。断言的只有**本地就能判定**的东西：路由认不认、方法与动作的约束、错误
 * 的形状。真正打上游的那几个动作在这里不碰——那是上游的事，不是测试能钉住的。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../lib/index.js';

function harness() {
  let handler = null;
  const ctx = {
    webServer: {
      port: 1,
      protocol: 'http',
      register(spec) {
        handler = spec.handler;
        return () => {};
      }
    },
    connection: { requestRejection: () => undefined },
    credentials: { resolve: async () => undefined },
    effect(fn) {
      /* 定时器装在这里；测试不需要它们跑，拿掉即可。 */
      const cleanup = fn();
      if (typeof cleanup === 'function') cleanup();
    }
  };
  return { ctx, getHandler: () => handler };
}

function call(handler, path, method, body) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  const listeners = {};
  const req = {
    method: method || 'GET',
    url: path,
    headers: {
      host: 'localhost:1',
      'content-type': 'application/json',
      'content-length': String(Buffer.byteLength(payload))
    },
    /* readBody 用的是 req.on('data'/'end')，不是异步迭代器 —— 这里照它来，
       否则 body 永远是空的，测出来的 400 是被自己的假 req 骗的。 */
    on(event, fn) {
      (listeners[event] || (listeners[event] = [])).push(fn);
      return req;
    },
    destroy() {}
  };
  const flush = () => {
    if (payload) (listeners.data || []).forEach((fn) => fn(Buffer.from(payload)));
    (listeners.end || []).forEach((fn) => fn());
  };
  return new Promise((resolve) => {
    let status = 0;
    let text = '';
    const res = {
      writeHead(code) { status = code; return res; },
      setHeader() {},
      end(chunk) {
        if (chunk !== undefined) text += String(chunk);
        let json = null;
        try { json = JSON.parse(text); } catch { /* 非 JSON */ }
        resolve({ status: status, text: text, json: json });
      },
      write(chunk) { text += String(chunk); }
    };
    const pending = handler(req, res);
    flush();
    pending.catch((error) => resolve({ status: 500, text: String(error && error.message), json: null }));
  });
}

test('host route: /signin 在路由白名单里', async () => {
  const { ctx, getHandler } = harness();
  apply(ctx);
  const handler = getHandler();
  assert.equal(typeof handler, 'function', 'apply 应该注册一个 handler');
  /* 不带 action 且是 POST，读到的是 read；这一步会打上游，所以只断言它不是 404。 */
  const res = await call(handler, '/credit-expiry/api/signin?action=__nope__', 'POST', {});
  assert.notEqual(res.status, 404, '/signin 不该是未注册路由');
  assert.equal(res.status, 400);
  assert.equal(res.json.error, 'unknown action');
});

test('host route: 写动作只接受 POST', async () => {
  const { ctx, getHandler } = harness();
  apply(ctx);
  const handler = getHandler();
  for (const action of ['claim', 'claim-all', 'config', 'login-start', 'login-poll', 'login-manual', 'logout']) {
    const res = await call(handler, '/credit-expiry/api/signin?action=' + action, 'GET');
    assert.equal(res.status, 405, action + ' 用 GET 应该被拒');
  }
});

test('host route: 未知平台在 claim / login 上被拒，且不打上游', async () => {
  const { ctx, getHandler } = harness();
  apply(ctx);
  const handler = getHandler();
  for (const action of ['claim', 'login-start', 'login-poll', 'login-manual']) {
    const res = await call(handler, '/credit-expiry/api/signin?action=' + action, 'POST', { id: 'zz' });
    assert.equal(res.status, 400, action + ' 未知平台应 400');
    assert.equal(res.json.error, '未知平台');
  }
});

test('host route: 别的前缀仍然 404', async () => {
  const { ctx, getHandler } = harness();
  apply(ctx);
  const handler = getHandler();
  const res = await call(handler, '/credit-expiry/api/nope', 'GET');
  assert.equal(res.status, 404);
});

test('host route: 二维码只给 https，且回的是可直接用的 data: URI', async () => {
  const { ctx, getHandler } = harness();
  apply(ctx);
  const handler = getHandler();

  const http = await call(handler, '/credit-expiry/api/signin?action=qr', 'POST', { text: 'http://evil.example/x' });
  assert.equal(http.status, 400, 'http 不该被画成码');
  assert.match(http.json.error, /https/);

  const ok = await call(handler, '/credit-expiry/api/signin?action=qr', 'POST', {
    text: 'https://account.minimax.cn/oauth-authorize?user_code=5UWC-C4YB'
  });
  assert.equal(ok.status, 200);
  assert.match(ok.json.dataUri, /^data:image\/svg\+xml;base64,/);
  const svg = Buffer.from(ok.json.dataUri.split(',')[1], 'base64').toString('utf8');
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<path d="M/, '二维码本体是 path');
});

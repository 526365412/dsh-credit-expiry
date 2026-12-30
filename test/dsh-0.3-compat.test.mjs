/**
 * DSH 0.3.0 兼容守卫。
 *
 * 0.3.0-rc.1 换了两个 DSH 接缝，都踩过：
 *
 *   1. `connection.requestRejection(req)` 被 `connection.admit(facts)` 取代，
 *      0.3.0 里旧方法彻底消失。插件过去只认旧方法，新宿主上取不到就 fail-closed，
 *      每个请求都 403，面板整块读不到数。
 *   2. `credentials.readRecord()` 返回带标签的联合（`api-key` 带 `key`，
 *      `grant` 带 `payload`），pi-ai 的 api_key 落在 `payload.key`。插件过去只读
 *      一个 `rec.access` 字段，于是每条 pi-ai 路由看起来都「没配」，密钥同步静默失效。
 *
 * 这里用真实的两种接缝形状各跑一遍，锁住兼容层不被回退。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const PORT = 1321;

function moduleUrl() {
  return pathToFileURL(join(ROOT, 'lib', 'index.js')).href;
}

/** 假 IncomingMessage：/data 这类 GET 不读 body，给个空事件流就够。 */
function makeReq(pathname, headers) {
  const req = {
    url: pathname,
    method: 'GET',
    headers: Object.assign({ host: '127.0.0.1:' + PORT }, headers || {}),
    socket: { remoteAddress: '127.0.0.1' }
  };
  req.on = (event, handler) => {
    if (event === 'end') process.nextTick(handler);
    return req;
  };
  return req;
}

function makeRes() {
  const state = { status: 0, body: '' };
  return {
    state: state,
    writeHead: (status) => { state.status = status; },
    end: (chunk) => { if (typeof chunk === 'string') state.body += chunk; },
    json: () => JSON.parse(state.body || 'null')
  };
}

/** 起一个只注册路由、不打网络的宿主；fetch 返回 404，让上游读取迅速收敛。 */
async function boot(connection) {
  const mod = await import(moduleUrl());
  const registered = [];
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 404 });
  mod.apply({
    webServer: {
      port: PORT,
      protocol: 'http',
      register: (route) => { registered.push(route); return () => {}; }
    },
    connection: connection,
    effect: (fn) => { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
    slots: { contribute: () => {}, register: () => {} }
  });
  return { handler: registered[0].handler, restore: () => { globalThis.fetch = original; } };
}

/* ---------------- connection 接缝 ---------------- */

test('0.3/0.4（0.4.0-rc.2 同形 connection）：准入交给路由 auth，不调 connection.admit', async () => {
  /* 0.3.x 的 admit 要读 connection.authentication，而插件作用域只声明了
     connection，子服务解析不到就抛 cannot get property ... without inject。
     过去那一下抛错被 handler 的 catch 变成 502，面板整块读不到数。 */
  let admitCalls = 0;
  const host = await boot({
    admit() { admitCalls += 1; return { peer: {} }; }
  });
  try {
    const res = makeRes();
    await host.handler(makeReq('/credit-expiry/api/data'), res);
    assert.equal(admitCalls, 0, 'handler 不该再自己调 admit：路由 auth 已经做过准入');
    assert.equal(res.state.status, 200);
  } finally {
    host.restore();
  }
});

test('0.3.0：路由声明 auth: required，准入不靠 handler 兜底', async () => {
  const mod = await import(moduleUrl());
  const registered = [];
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 404 });
  mod.apply({
    webServer: { port: PORT, protocol: 'http', register: (route) => { registered.push(route); return () => {}; } },
    connection: { admit: () => ({ peer: {} }) },
    effect: (fn) => { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
    slots: { contribute: () => {}, register: () => {} }
  });
  try {
    assert.equal(registered.length, 1);
    assert.equal(registered[0].auth, 'required', '宿主必须在进入 handler 前就验过身份');
  } finally {
    globalThis.fetch = original;
  }
});

test('0.3.0：完全没有 connection 服务时仍 fail-closed 403', async () => {
  const host = await boot(null);
  try {
    const res = makeRes();
    await host.handler(makeReq('/credit-expiry/api/data'), res);
    assert.equal(res.state.status, 403, '没有宿主门禁就是没有人验过身份，不放行');
    assert.deepEqual(res.json(), { status: 'error', error: 'forbidden' });
  } finally {
    host.restore();
  }
});

test('0.2.x：requestRejection 仍是权威判定，403/401 原样透出', async () => {
  const seen = [];
  const host = await boot({
    requestRejection(req) {
      seen.push(req.url);
      return req.headers['x-case'] === 'deny-login' ? 401 : 403;
    }
  });
  try {
    const forbidden = makeRes();
    await host.handler(makeReq('/credit-expiry/api/data'), forbidden);
    assert.equal(forbidden.state.status, 403);
    assert.deepEqual(forbidden.json(), { status: 'error', error: 'forbidden' });

    const unauthorized = makeRes();
    await host.handler(makeReq('/credit-expiry/api/keys', { 'x-case': 'deny-login' }), unauthorized);
    assert.equal(unauthorized.state.status, 401);
    assert.deepEqual(unauthorized.json(), { status: 'error', error: 'unauthorized' });

    assert.equal(seen.length, 2, '每个请求都应先经过 requestRejection');
  } finally {
    host.restore();
  }
});

test('0.2.x：requestRejection 放行时不额外按 remoteAddress 拒收', async () => {
  const host = await boot({ requestRejection: () => undefined });
  try {
    const res = makeRes();
    await host.handler(makeReq('/credit-expiry/api/keys'), res);
    assert.equal(res.state.status, 200);
  } finally {
    host.restore();
  }
});
/* ---------------- credentials 接缝 ---------------- */

/** 起一个带假凭据存储的宿主，返回 /keys 的读取入口。 */
async function bootWithRecords(records) {
  const mod = await import(moduleUrl());
  const registered = [];
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 404 });
  process.env.DSH_HOME = records.home;
  const credentials = {
    resolve: async () => undefined,
    set: async () => {},
    readRecord: async (key) => records.byKey[key]
  };
  mod.apply({
    webServer: {
      port: PORT,
      protocol: 'http',
      register: (route) => { registered.push(route); return () => {}; }
    },
    connection: { admit: () => ({ peer: {} }) },
    credentials: credentials,
    get: (token) => (token === 'credentials' ? credentials : undefined),
    effect: (fn) => { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
    slots: { contribute: () => {}, register: () => {} }
  });
  return {
    handler: registered[0].handler,
    restore: () => { globalThis.fetch = original; }
  };
}

async function readKeys(handler) {
  const res = makeRes();
  await handler(makeReq('/credit-expiry/api/keys'), res);
  return res.json();
}

test('0.3.0：pi-ai 的 api-key 记录（payload.key）能被识别为已配置密钥', async () => {
  const home = await mkdtemp(join(tmpdir(), 'credit-expiry-0-3-'));
  const host = await bootWithRecords({
    home: home,
    byKey: {
      /* 0.3.0 的真实形状：grant + pi-ai 的 api_key 凭据。 */
      'llm-pi-ai/siliconflow': { kind: 'grant', payload: { type: 'api_key', key: 'sf-live-1234' } }
    }
  });
  try {
    const body = await readKeys(host.handler);
    const imported = (body.accounts || []).filter((a) => a.id === 'k-dsh-siliconflow');
    assert.equal(imported.length, 1, 'payload.key 必须被读出来；读不到就说明还在读旧的 rec.access');
    /* /keys 只回脱敏形态，这也顺带守住「明文不出进程」。 */
    assert.equal(imported[0].masked, '****1234');
  } finally {
    host.restore();
    await rm(home, { recursive: true, force: true });
  }
});

test('0.3.0：api-key 记录（顶层 key）同样能读，不被 grant 分支漏掉', async () => {
  const home = await mkdtemp(join(tmpdir(), 'credit-expiry-0-3-'));
  const host = await bootWithRecords({
    home: home,
    byKey: {
      'llm-pi-ai/siliconflow': { kind: 'api-key', key: 'sf-flat-5678' }
    }
  });
  try {
    const body = await readKeys(host.handler);
    const imported = (body.accounts || []).filter((a) => a.id === 'k-dsh-siliconflow');
    assert.equal(imported.length, 1);
    assert.equal(imported[0].masked, '****5678');
  } finally {
    host.restore();
    await rm(home, { recursive: true, force: true });
  }
});

/* ---------------- 清单 ---------------- */

test('清单 engines.dsh 覆盖 0.3.x 与 0.4.x（含 0.4.0-rc.2 预发布版）', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  const range = pkg.engines && pkg.engines.dsh;
  assert.equal(typeof range, 'string');
  /* 宿主用 semver.satisfies(runtime, range, { includePrerelease: true }) 判定；
     这里不引 semver，直接锁住上下界，避免再次出现「升了宿主插件被禁用」。 */
  assert.equal(/<0\.3\.0-0/.test(range), false, 'engines.dsh 不能把 0.3.x 排除在外');
  assert.equal(/<0\.4\.0/.test(range), false, 'engines.dsh 不能把 0.4.x（含 0.4.0-rc.2）排除在外');
  assert.equal(range, '>=0.2.2-rc.1 <0.5.0-0', '0.4.0-rc.2 与 0.4.x 正式版应在范围内，0.5.0 预发布在外');
  assert.equal(/>=0\.2\.2-rc\.1/.test(range), true, '仍要保留对 0.2.2 起的支持');
  assert.equal(range.includes('<0.4.0-0'), false);
});

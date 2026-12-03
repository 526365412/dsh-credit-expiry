/**
 * 安全边界、并发稳定性与功能优化专项回归测试。
 *
 * 覆盖：
 *  1. 阿里云 POP 签名编码（! ' ( ) * + ~）
 *  2. Webhook SSRF 防护（回环/私网 IPv4 & IPv6、内网域名、内嵌凭据）
 *  3. /export 凭证隔离 + /data 15 秒短缓存 + force=1 + ?only= 单平台局部刷新
 *  4. CSV 防公式注入（含前导空白/制表符）且不误伤合法负数
 *  5. signin 引擎：wb/tr 自建凭据读取、空值不转 0、traeClaim 缺 code 不误判成功、
 *     loginPoll 网络异常与 429/5xx/401 容错、MiniMax 续期报错透出、并发原子写
 *  6. 自动签到：重入锁、error 态拦截、断网全败不锁死当天 + 按平台成功记录与退避重试
 *  7. 按平台独立计算 burnDaysByPool 与样本不足标记、Qoder 估算标记、20 秒启动定时器清理
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');

const vendorsMod = await import(pathToFileURL(join(ROOT, 'lib', 'vendors.js')).href);
const indexMod = await import(pathToFileURL(join(ROOT, 'lib', 'index.js')).href);
const signinMod = await import(pathToFileURL(join(ROOT, 'lib', 'signin.js')).href);

function makeCtx(port = 1399) {
  let handler = null;
  let cleanup = null;
  const ctx = {
    webServer: {
      port,
      protocol: 'http',
      register(spec) {
        handler = spec.handler;
        return () => {};
      }
    },
    connection: { requestRejection: () => undefined },
    credentials: { resolve: async () => undefined },
    effect(fn) {
      cleanup = fn();
      return () => { if (typeof cleanup === 'function') cleanup(); };
    }
  };
  return { ctx, getHandler: () => handler, dispose: () => { if (typeof cleanup === 'function') cleanup(); } };
}

function callRoute(handler, path, options = {}) {
  const payload = options.body === undefined ? '' : JSON.stringify(options.body);
  const listeners = {};
  const headers = Object.assign({ host: '127.0.0.1:1399' }, options.headers || {});
  if (payload) {
    headers['content-type'] = 'application/json';
    headers['content-length'] = String(Buffer.byteLength(payload));
  }
  const req = {
    method: options.method || 'GET',
    url: path,
    headers,
    socket: { remoteAddress: '127.0.0.1' },
    on(ev, fn) {
      (listeners[ev] || (listeners[ev] = [])).push(fn);
      return req;
    },
    destroy() {}
  };
  return new Promise((resolve) => {
    const state = { status: 0, headers: {}, text: '' };
    const res = {
      writeHead(code, h) { state.status = code; state.headers = h || {}; return res; },
      end(chunk) {
        if (chunk !== undefined) state.text += String(chunk);
        let json = null;
        try { json = JSON.parse(state.text); } catch { /* non-json */ }
        resolve({ status: state.status, headers: state.headers, text: state.text, json });
      }
    };
    const p = handler(req, res);
    if (payload) (listeners.data || []).forEach((fn) => fn(Buffer.from(payload)));
    (listeners.end || []).forEach((fn) => fn());
    p.catch((err) => resolve({ status: 500, headers: {}, text: String(err && err.message), json: null }));
  });
}

/* ---------- 1. 阿里云 POP 签名编码 ---------- */

test('vendors: aliyunPercentEncode 完整编码 ! \' ( ) * + 并保留 ~', () => {
  const encoded = vendorsMod.aliyunPercentEncode("a!b'c(d)e*f+g~h ");
  assert.equal(encoded, 'a%21b%27c%28d%29e%2Af%2Bg~h%20');
});

/* ---------- 2. Webhook SSRF 防护 ---------- */

test('notify: validateWebhookUrl 拦截回环/私网/内网域名与非 https，放行公网 https', () => {
  const blocked = [
    'http://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=1',
    'https://localhost/hook',
    'https://sub.localhost/hook',
    'https://foo.local/hook',
    'https://metadata.google.internal/hook',
    'https://127.0.0.1/hook',
    'https://10.0.0.1/hook',
    'https://172.16.5.1/hook',
    'https://192.168.1.10/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://[::1]/hook',
    'https://[::ffff:127.0.0.1]/hook',
    'https://[fc00::1]/hook',
    'https://[fe80::1]/hook',
    'https://user:pass@qyapi.weixin.qq.com/hook'
  ];
  for (const url of blocked) {
    const r = indexMod.validateWebhookUrl(url);
    assert.equal(r.ok, false, '应拦截: ' + url);
  }
  const ok = indexMod.validateWebhookUrl('https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=abc');
  assert.equal(ok.ok, true, '公网企微 webhook 应放行');
});

/* ---------- 3. CSV 防注入 & 负数保留 ---------- */

test('export CSV: 拦截前导空白/制表符公式载荷，同时保留合法负数不被转文本', () => {
  const usage = {
    providers: [
      { lastDate: '2026-12-01', pool: 'wb', vendor: ' =CMD()', model: '\t+1+1', credits: -12.5, costCny: -3.2, inputTokens: 10, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0, calls: 1, free: false, priced: true },
      { lastDate: '2026-12-01', pool: 'tr', vendor: '\r@SUM(A1)', model: '-foo', credits: -5, costCny: 0, inputTokens: 10, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0, calls: 1, free: false, priced: true }
    ]
  };
  const csv = indexMod.usageCsv(usage, { wb: { total: -10 } });
  assert.ok(csv.includes(',-12.5,-3.2,'), '合法负数应保持数字形式，不加单引号');
  assert.ok(csv.includes(',-10,') && !csv.includes("'-10"), '池余额负数不应被加单引号');
  assert.ok(csv.includes("' =CMD()"), '前导空格+等号公式必须加单引号转义');
  assert.ok(csv.includes("'\t+1+1"), '前导制表符+加号公式必须加单引号转义');
  assert.ok(csv.includes("'\r@SUM(A1)"), '前导回车+@公式必须加单引号转义');
  assert.ok(csv.includes("'-foo"), '非纯数字的减号开头字符串仍需转义');
});

/* ---------- 4. /export 凭证隔离 + /data 短缓存 + force=1 + ?only= ---------- */

test('/data 短缓存按凭证隔离、force=1 穿透、?only=wb 局部刷新、/export 不跨凭证串读', async () => {
  const prevHome = process.env.DSH_HOME;
  const tempHome = await mkdtemp(join(tmpdir(), 'credit-sec-'));
  process.env.DSH_HOME = tempHome;
  const origFetch = globalThis.fetch;
  let fetchCount = 0;
  const fetchedUrls = [];
  globalThis.fetch = async (url) => {
    fetchCount += 1;
    fetchedUrls.push(String(url));
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ status: 'signed-out' }),
      text: async () => JSON.stringify({ status: 'signed-out' })
    };
  };
  const { ctx, getHandler, dispose } = makeCtx();
  indexMod.apply(ctx);
  const handler = getHandler();
  try {
    // 1. 用户 A 首次 /data：走真实 fetch
    const r1 = await callRoute(handler, '/credit-expiry/api/data', { headers: { cookie: 'sid=userA' } });
    assert.equal(r1.status, 200);
    assert.ok(fetchCount > 0);
    const afterFirst = fetchCount;

    // 2. 用户 A 15 秒内再调 /data：命中短缓存，不新增 fetch
    const r2 = await callRoute(handler, '/credit-expiry/api/data', { headers: { cookie: 'sid=userA' } });
    assert.equal(r2.status, 200);
    assert.equal(r2.json.cached, true);
    assert.equal(fetchCount, afterFirst);

    // 3. 用户 A 带 force=1：强制穿透缓存
    const r3 = await callRoute(handler, '/credit-expiry/api/data?force=1', { headers: { cookie: 'sid=userA' } });
    assert.equal(r3.status, 200);
    assert.notEqual(r3.json.cached, true);
    assert.ok(fetchCount > afterFirst);
    const afterForce = fetchCount;

    // 4. 用户 A 调 ?only=wb：仅打 1 次 WorkBuddy 上游，不扇出 12 路
    fetchedUrls.length = 0;
    const rOnly = await callRoute(handler, '/credit-expiry/api/data?only=wb', { headers: { cookie: 'sid=userA' } });
    assert.equal(rOnly.status, 200);
    assert.equal(rOnly.json.partialRefresh, 'wb');
    assert.equal(fetchCount - afterForce, 1, '局部刷新应只请求目标平台 1 路');
    assert.match(fetchedUrls[0], /dsh-connect-workbuddy\/usage/);

    // 5. 用户 B（不同 cookie）调 /export：绝不能读到用户 A 的 lastBundle，必须重拉
    const beforeExport = fetchCount;
    const rExpB = await callRoute(handler, '/credit-expiry/api/export?format=json', { headers: { cookie: 'sid=userB' } });
    assert.equal(rExpB.status, 200);
    assert.ok(fetchCount > beforeExport, '不同凭证的 /export 不得复用上一用户的缓存');
  } finally {
    dispose();
    globalThis.fetch = origFetch;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    await rm(tempHome, { recursive: true, force: true });
  }
});

/* ---------- 5. 按平台独立 burnDays & Qoder 估算标记 ---------- */

test('summarizeUsage: 新接入平台不被老平台 7 天历史摊薄，且不足 3 天标样本不足', () => {
  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const tenDaysAgo = new Date(Date.now() + 8 * 3600 * 1000 - 10 * 86400000).toISOString().slice(0, 10);
  const ledger = {
    days: {
      [tenDaysAgo]: { byProviderModel: { 'workbuddy:deepseek-v4.1-flash': { calls: 5, input: 500000, output: 100000 } } },
      [today]: {
        byProviderModel: {
          'workbuddy:deepseek-v4.1-flash': { calls: 5, input: 500000, output: 100000 },
          'trae:deepseek-v4.1-flash': { calls: 5, input: 500000, output: 100000 }
        }
      }
    }
  };
  const out = indexMod.summarizeUsage(ledger, { consumed: { wb: 700, tr: 120 } });
  assert.equal(out.burnDaysByPool.wb, 7, '老平台 wb 应按 7 天计算');
  assert.equal(out.burnInsufficientByPool.wb, false);
  assert.equal(out.burnDaysByPool.tr, 1, '新平台 tr 第一天应按 1 天计算，不被 wb 的 7 天摊薄');
  assert.equal(out.burnInsufficientByPool.tr, true, '新平台不足 3 天应标样本不足');
  assert.ok(Math.abs(out.burn.tr - 120) < 1e-6, 'tr 第一天花 120 积分日均应为 120，实际: ' + out.burn.tr);
});

test('normalizeQoder: 无到期日反推的获赠资源包带 estimated 估算标记', () => {
  const now = Date.now();
  const out = indexMod.normalizeQoder(
    { credits: { packages: [{ packageName: 'addon', remain: 50, size: 50, expiresAtMs: null }] } },
    [{ atMs: now - 1000, validityDays: 14, amount: 50 }]
  );
  const est = out.packages.find((p) => p.estimated === true);
  assert.ok(est, '反推包必须带 estimated: true');
  assert.match(est.name, /估算/);
  assert.equal(est.estimationMethod, 'fifo-approx');
});

/* ---------- 6. signin 引擎核心行为测试 ---------- */

test('signin 行为：自建 wb/tr 凭据可读取、空 hour 不变 0、traeClaim 缺 code 不误判、mm 续期错误透出', async () => {
  const prevHome = process.env.DSH_HOME;
  const tempHome = await mkdtemp(join(tmpdir(), 'credit-signin-'));
  process.env.DSH_HOME = tempHome;
  const origFetch = globalThis.fetch;

  try {
    // 写入包含 null hour 的脏 signin.json，校验 loadSigninState 兜底为 8 而非 0
    const dir = join(tempHome, 'storages', 'credit-expiry');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'signin.json'), JSON.stringify({
      version: 1,
      auto: { enabled: true, hour: null },
      accounts: {
        wb: { source: 'own', region: 'cn', accessToken: 'wb-own-tok', nickname: '自建WB' },
        tr: { source: 'own', region: 'cn', accessToken: 'tr-own-tok' },
        mm: { source: 'own', region: 'cn', accessToken: 'mm-expired', refreshToken: 'mm-ref' }
      },
      device: {}
    }), 'utf8');

    const st = await signinMod.loadSigninState();
    assert.equal(st.auto.hour, 8, 'auto.hour 为 null 时必须回退默认 8 点，不能变成 0 点');

    globalThis.fetch = async (url) => {
      const href = String(url);
      if (href.includes('checkin-activity-status')) {
        return {
          ok: true, status: 200,
          text: async () => JSON.stringify({ code: 0, data: { active: true, today_checked_in: false, daily_credit: 20 } })
        };
      }
      if (href.includes('checkin_credits/status')) {
        return {
          ok: true, status: 200,
          text: async () => JSON.stringify({ enable: true, checked_in: false, credits: 10 })
        };
      }
      if (href.includes('checkin_credits/claim')) {
        // 缺少数字 code 字段，绝不能误判成功
        return { ok: true, status: 200, text: async () => JSON.stringify({ message: 'weird payload' }) };
      }
      if (href.includes('signin/status')) {
        return { ok: false, status: 401, text: async () => '{}' };
      }
      if (href.includes('/oauth2/token')) {
        return { ok: false, status: 400, text: async () => JSON.stringify({ error: 'invalid_grant' }) };
      }
      return { ok: false, status: 500, text: async () => '' };
    };

    const wb = await signinMod.checkProvider(st, 'wb', 'cn');
    assert.equal(wb.status, 'ok', '无连接插件时应读到 state.accounts.wb');
    assert.equal(wb.accountName, '自建WB');

    const tr = await signinMod.checkProvider(st, 'tr', 'cn');
    assert.equal(tr.status, 'ok', '无连接插件时应读到 state.accounts.tr');

    const trClaim = await signinMod.claimProvider(st, 'tr', 'cn');
    assert.equal(trClaim.ok, false, 'traeClaim 缺数字 code 时不能误判成功');

    const mm = await signinMod.checkProvider(st, 'mm', 'cn');
    assert.equal(mm.status, 'signed-out');
    assert.match(mm.message, /续期失败/, 'MiniMax 续期失败原因必须透出给 UI');

    // 并发写盘测试：10 次并发 saveSigninState 不抛 ENOENT
    await Promise.all(Array.from({ length: 10 }, (_, i) => signinMod.saveSigninState(Object.assign({}, st, { tick: i }))));
  } finally {
    globalThis.fetch = origFetch;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    await rm(tempHome, { recursive: true, force: true });
  }
});

test('signin 行为：loginPoll 断网不抛错，mm 遇 429/5xx 不毁会话，wb 遇 401 立刻终止', async () => {
  const prevHome = process.env.DSH_HOME;
  const tempHome = await mkdtemp(join(tmpdir(), 'credit-poll-'));
  process.env.DSH_HOME = tempHome;
  const origFetch = globalThis.fetch;

  try {
    const st = await signinMod.loadSigninState();

    // 启动 mm 登录
    globalThis.fetch = async () => ({
      ok: true, status: 200,
      text: async () => JSON.stringify({ device_code: 'dev1', user_code: 'ABCD', verification_uri: 'https://example.com', expires_in: 300 })
    });
    await signinMod.loginStart('mm');

    // mm 遇到网络异常 → pending 且会话保留
    globalThis.fetch = async () => { throw new Error('ECONNRESET'); };
    const pNet = await signinMod.loginPoll('mm', st);
    assert.equal(pNet.state, 'pending');
    assert.ok(pNet.transientError);

    // mm 遇到 429 → slow-down 且会话保留
    globalThis.fetch = async () => ({ ok: false, status: 429, text: async () => '{}' });
    const p429 = await signinMod.loginPoll('mm', st);
    assert.equal(p429.state, 'slow-down');

    // mm 遇到 502 → pending 且会话仍存在（下次依然不是 missing）
    globalThis.fetch = async () => ({ ok: false, status: 502, text: async () => '{}' });
    const p502 = await signinMod.loginPoll('mm', st);
    assert.equal(p502.state, 'pending');

    // 启动 wb 登录并测试 401 立刻结束而不是傻等 10 分钟
    globalThis.fetch = async () => ({
      ok: true, status: 200,
      text: async () => JSON.stringify({ data: { state: 'st1', authUrl: 'https://www.codebuddy.cn/auth' } })
    });
    await signinMod.loginStart('wb');
    globalThis.fetch = async () => ({ ok: false, status: 401, text: async () => '{}' });
    const wb401 = await signinMod.loginPoll('wb', st);
    assert.equal(wb401.state, 'error', 'wb 遇到 401 应立刻报错终止');
    const wbAfter = await signinMod.loginPoll('wb', st);
    assert.equal(wbAfter.state, 'missing', '终止后应清理 pendingLogins 会话');
  } finally {
    globalThis.fetch = origFetch;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    await rm(tempHome, { recursive: true, force: true });
  }
});

test('autoCheckin: 重入防撞、error 态不硬调 claim、断网失败不锁死当天并按退避补签', async () => {
  const prevHome = process.env.DSH_HOME;
  const tempHome = await mkdtemp(join(tmpdir(), 'credit-auto-'));
  process.env.DSH_HOME = tempHome;
  const origFetch = globalThis.fetch;

  try {
    const st = await signinMod.loadSigninState();
    st.accounts = {
      wb: { source: 'own', region: 'cn', accessToken: 'wb-tok' },
      tr: { source: 'own', region: 'cn', accessToken: 'tr-tok' }
    };
    const t0 = Date.UTC(2026, 11, 3, 2, 0, 0); // 北京时间 10:00 (> 8 点)
    let claimCalls = 0;

    // 第一轮：模拟休眠刚唤醒断网，checkProvider 报网络错（error 态）
    globalThis.fetch = async (url) => {
      if (String(url).includes('daily-checkin') || String(url).includes('claim')) claimCalls += 1;
      await new Promise((r) => setTimeout(r, 30));
      throw new Error('network down');
    };

    // 同时发起两次触发，验证重入锁
    const [run1, runConcurrent] = await Promise.all([
      signinMod.runAutoCheckin(st, t0),
      signinMod.runAutoCheckin(st, t0)
    ]);
    assert.equal(runConcurrent.skipped, 'in-flight', '并发重入必须被拦截');
    assert.equal(claimCalls, 0, 'before.status !== ok 时不得硬调 claimProvider');
    assert.equal(st.auto.lastRunDay, null, '全失败时绝不能把 lastRunDay 锁死为今天');

    // 5 分钟后（仍在 10 分钟退避期内）：跳过等待退避
    const runBackoff = await signinMod.runAutoCheckin(st, t0 + 5 * 60 * 1000);
    assert.equal(runBackoff.results.wb.status, 'backoff');

    // 15 分钟后网络恢复：自动补签成功并最终锁定当天
    globalThis.fetch = async (url) => {
      const href = String(url);
      if (href.includes('checkin-activity-status')) {
        return { ok: true, status: 200, text: async () => JSON.stringify({ code: 0, data: { active: true, today_checked_in: false, daily_credit: 20 } }) };
      }
      if (href.includes('daily-checkin')) {
        claimCalls += 1;
        return { ok: true, status: 200, text: async () => JSON.stringify({ code: 0, data: { credit: 20 } }) };
      }
      if (href.includes('checkin_credits/status')) {
        return { ok: true, status: 200, text: async () => JSON.stringify({ enable: true, checked_in: true, credits: 10 }) };
      }
      return { ok: false, status: 404, text: async () => '{}' };
    };
    const runRetry = await signinMod.runAutoCheckin(st, t0 + 15 * 60 * 1000);
    assert.equal(runRetry.results.wb.status, 'claimed');
    assert.equal(runRetry.results.tr.status, 'already');
    assert.equal(claimCalls, 1);
    assert.equal(st.auto.lastRunDay, '2026-12-03', '全部平台完成后才锁定当天');
  } finally {
    globalThis.fetch = origFetch;
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    await rm(tempHome, { recursive: true, force: true });
  }
});

test('lifecycle: 卸载清理函数释放 20 秒启动定时器与 signin.json 0600 权限声明', () => {
  const hostSrc = readFileSync(join(ROOT, 'lib', 'index.js'), 'utf8');
  const signinSrc = readFileSync(join(ROOT, 'lib', 'signin.js'), 'utf8');
  assert.match(hostSrc, /const signinStartupTimer = setTimeout\(/);
  assert.match(hostSrc, /clearTimeout\(signinStartupTimer\)/);
  assert.match(signinSrc, /mode:\s*0o700/);
  assert.match(signinSrc, /mode:\s*0o600/);
});

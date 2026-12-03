/**
 * dsh-credit-expiry — 签到引擎（宿主侧，独立实现）。
 *
 * 这一层不依赖任何「连接插件」：四家的上游协议在这里各自实现一遍，凭据也由
 * 本插件自己保存一份（`storages/credit-expiry/signin.json`）。连接插件在的时候
 * 它的凭据会被**优先复用**（省得读者再登一次），不在的时候本插件自己登录——
 * 这正是 issue 里问的「没装插件的人也能自动签到吗」。
 *
 * 四家的差异很大，所以每家一个 provider，不是一张配置表：
 *
 *   WorkBuddy  OAuth state 轮询换 token；签到 = checkin-activity-status 读、
 *              daily-checkin 领。凭据在 `workbuddy-vault/<region>/<id>.json`。
 *   Trae       IDE 写好的 `.trae-auth.cn.json`（Cloud-IDE-JWT）；签到 =
 *              checkin_credits/{status,claim}，领取必须带 x-device-id。
 *   MiniMax    设备码（RFC 8628）+ PKCE，自己就能登；签到 = signin/{status,claim}
 *              **必须带 timezone_id**，上游拿它决定「今天」是哪天。
 *   Qoder      PAT 换 jobToken（cosy 签名），签到在 sash 的 **campaigns** 面，
 *              路径里没有「签到」二字。
 *
 * 一条硬规则：**幂等靠上游，不靠本地猜**。四家的领取接口重复调用都回「已领」，
 * 所以本地只在「今天已经确认领到」时才跳过，否则一律去问上游。
 */

import { createCipheriv, createHash, randomBytes, randomUUID, publicEncrypt } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DAY_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15000;

export const SIGNIN_PROVIDERS = ['wb', 'tr', 'mm', 'qd'];

export const PROVIDER_LABEL = {
  wb: 'WorkBuddy',
  tr: 'Trae',
  mm: 'MiniMax Code',
  qd: 'Qoder'
};

/* ------------------------------------------------------------------ *
 * 路径
 * ------------------------------------------------------------------ */

function dshHome() {
  const env = process.env.DSH_HOME;
  return env && env.trim() ? env.trim() : join(homedir(), '.dsh');
}

function storageDir() {
  return join(dshHome(), 'storages', 'credit-expiry');
}

/** 本插件自己的凭据 + 签到状态。里面**有** token，所以不进任何导出、不进 git。 */
export function signinStatePath() {
  return join(storageDir(), 'signin.json');
}

/* 连接插件的凭据位置（只读复用，绝不改写）。 */
const CONNECTOR_FILES = {
  wbVault: (region) => join(dshHome(), 'workbuddy-vault', region),
  wbOwn: (region) => join(dshHome(), '.workbuddy-auth.' + region + '.json'),
  wbDesktop: () => join(dshHome(), '.workbuddy-auth.json'),
  trAuth: (region) => join(dshHome(), '.trae-auth.' + region + '.json'),
  mmAuth: () => join(dshHome(), '.minimaxcode-auth.json'),
  qdAccounts: (region) => join(dshHome(), '.qoder-accounts.' + region + '.json')
};

/* ------------------------------------------------------------------ *
 * 小工具
 * ------------------------------------------------------------------ */

async function readJson(path, fallback) {
  try {
    const raw = await readFile(path, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

let signinLockTail = Promise.resolve();
let signinWriteTail = Promise.resolve();

/**
 * 进程内串行互斥锁：保护「读 signin.json → 修改 → 写回」的复合操作不互相覆盖。
 * 注意：该锁不可重入（non-reentrant）——锁内回调不得再次调用 withSigninLock，
 * 否则会形成 Promise 自等待死锁；内部函数只直接操作已加载的 state 与 saveSigninState。
 */
export function withSigninLock(fn) {
  const run = signinLockTail.then(() => fn(), () => fn());
  signinLockTail = run.then(() => {}, () => {});
  return run;
}

/** 某平台刚完成登录时，解除其当天自动签到跳过标记，使后续巡检可自动补签。 */
function clearAutoProviderLock(state, id) {
  if (!state || !state.auto || typeof state.auto !== 'object') return;
  if (state.auto.providers && typeof state.auto.providers === 'object') {
    delete state.auto.providers[id];
  }
  if (state.auto.lastRunDay === bjDay(Date.now())) {
    state.auto.lastRunDay = null;
  }
}

async function writeJsonAtomic(path, value) {
  const op = signinWriteTail.then(async () => {
    await mkdir(storageDir(), { recursive: true, mode: 0o700 });
    const tmp = path + '.' + process.pid + '.' + randomBytes(6).toString('hex') + '.tmp';
    await writeFile(tmp, JSON.stringify(value, null, 1), { encoding: 'utf8', mode: 0o600 });
    try {
      await rename(tmp, path);
    } catch (err) {
      await unlink(tmp).catch(() => {});
      throw err;
    }
  });
  signinWriteTail = op.then(() => {}, () => {});
  return op;
}

function bjDay(nowMs) {
  /* 四家的「今天」都以北京时间为准（Trae 的领取按北京日幂等，MiniMax 走
     timezone_id，WorkBuddy 与 Qoder 的活动窗也是本地日）。 */
  const d = new Date((Number(nowMs) || Date.now()) + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

async function fetchJson(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    return { ok: response.ok, status: response.status, body: body, text: text, networkError: false, error: null };
  } catch (err) {
    const isAbort = err && err.name === 'AbortError';
    const msg = isAbort ? '请求超时' : String((err && err.message) || err || '网络异常');
    return { ok: false, status: 0, body: null, text: '', networkError: true, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

const num = (v) => {
  if (v === null || v === undefined || typeof v === 'boolean') return null;
  if (typeof v === 'string' && !v.trim()) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/* ------------------------------------------------------------------ *
 * 本插件自己的状态文档
 * ------------------------------------------------------------------ */

const EMPTY_STATE = () => ({
  version: 1,
  auto: { enabled: true, hour: 8, lastRunDay: null, lastRunAtMs: null, lastError: null, providers: {} },
  accounts: {},
  device: {},
  reminders: {}
});

export async function loadSigninState() {
  const raw = await readJson(signinStatePath(), null);
  const base = EMPTY_STATE();
  if (!raw) return base;
  const auto = raw.auto && typeof raw.auto === 'object' ? raw.auto : {};
  const hourVal = num(auto.hour);
  const rawProviders = auto.providers && typeof auto.providers === 'object' ? auto.providers : {};
  const providers = {};
  for (const id of SIGNIN_PROVIDERS) {
    const p = rawProviders[id];
    if (!p || typeof p !== 'object') continue;
    providers[id] = {
      doneDay: typeof p.doneDay === 'string' ? p.doneDay : null,
      lastStatus: typeof p.lastStatus === 'string' ? p.lastStatus : null,
      failDay: typeof p.failDay === 'string' ? p.failDay : null,
      failCount: num(p.failCount) !== null ? Math.max(0, Math.floor(num(p.failCount))) : 0,
      nextRetryAtMs: num(p.nextRetryAtMs),
      lastError: typeof p.lastError === 'string' ? p.lastError : null
    };
  }
  return {
    version: 1,
    auto: {
      enabled: auto.enabled !== false,
      hour: hourVal !== null ? Math.max(0, Math.min(23, Math.floor(hourVal))) : 8,
      lastRunDay: typeof auto.lastRunDay === 'string' ? auto.lastRunDay : null,
      lastRunAtMs: num(auto.lastRunAtMs),
      lastError: typeof auto.lastError === 'string' ? auto.lastError : null,
      providers: providers
    },
    accounts: raw.accounts && typeof raw.accounts === 'object' ? raw.accounts : {},
    device: raw.device && typeof raw.device === 'object' ? raw.device : {},
    reminders: raw.reminders && typeof raw.reminders === 'object' ? raw.reminders : {}
  };
}

export async function saveSigninState(state) {
  await writeJsonAtomic(signinStatePath(), state);
  return state;
}

/* ------------------------------------------------------------------ *
 * 凭据：先用连接插件的，没有就用本插件自己的
 * ------------------------------------------------------------------ */

async function readWorkbuddyCredential(region) {
  const dir = CONNECTOR_FILES.wbVault(region);
  if (existsSync(dir)) {
    try {
      const { readdir } = await import('node:fs/promises');
      const names = (await readdir(dir)).filter((n) => n.endsWith('.json'));
      for (const name of names) {
        const doc = await readJson(join(dir, name), null);
        const auth = doc && doc.auth ? doc.auth : null;
        if (!auth || typeof auth.accessToken !== 'string' || !auth.accessToken) continue;
        const account = doc.account && typeof doc.account === 'object' ? doc.account : {};
        return {
          source: 'connector',
          region: region,
          accessToken: auth.accessToken,
          refreshToken: typeof auth.refreshToken === 'string' ? auth.refreshToken : null,
          expiresAtMs: num(auth.expiresAt) !== null ? num(auth.expiresAt) * 1000 : null,
          uid: typeof account.uid === 'string' ? account.uid : '',
          uin: typeof account.uin === 'string' ? account.uin : '',
          nickname: typeof account.nickname === 'string' ? account.nickname : '',
          domain: typeof auth.domain === 'string' ? auth.domain : ''
        };
      }
    } catch { /* fall through */ }
  }
  for (const path of [CONNECTOR_FILES.wbOwn(region), CONNECTOR_FILES.wbDesktop()]) {
    const doc = await readJson(path, null);
    if (!doc) continue;
    const auth = doc.auth && typeof doc.auth === 'object' ? doc.auth : doc;
    if (typeof auth.accessToken !== 'string' || !auth.accessToken) continue;
    const account = doc.account && typeof doc.account === 'object' ? doc.account : {};
    return {
      source: 'connector',
      region: region,
      accessToken: auth.accessToken,
      refreshToken: typeof auth.refreshToken === 'string' ? auth.refreshToken : null,
      expiresAtMs: Number.isFinite(Number(auth.expiresAt)) ? Number(auth.expiresAt) * 1000 : null,
      uid: typeof account.uid === 'string' ? account.uid : '',
      uin: typeof account.uin === 'string' ? account.uin : '',
      nickname: typeof account.nickname === 'string' ? account.nickname : '',
      domain: typeof auth.domain === 'string' ? auth.domain : ''
    };
  }
  return null;
}

async function readTraeCredential(region) {
  const doc = await readJson(CONNECTOR_FILES.trAuth(region), null);
  const list = doc && Array.isArray(doc.credentials) ? doc.credentials : [];
  const cred = list.find((c) => c && typeof c.accessToken === 'string' && c.accessToken);
  if (!cred) return null;
  return {
    source: 'connector',
    region: region,
    accessToken: cred.accessToken,
    userId: typeof cred.userId === 'string' ? cred.userId : '',
    accountName: typeof cred.accountName === 'string' ? cred.accountName : '',
    expiresAtMs: num(cred.expiresAtMs),
    refreshExpiresAtMs: num(cred.refreshExpiresAtMs)
  };
}

async function readMinimaxCredential() {
  const doc = await readJson(CONNECTOR_FILES.mmAuth(), null);
  if (!doc || typeof doc.accessToken !== 'string' || !doc.accessToken) return null;
  return {
    source: 'connector',
    region: 'cn',
    accessToken: doc.accessToken,
    refreshToken: typeof doc.refreshToken === 'string' ? doc.refreshToken : null,
    clientId: typeof doc.clientId === 'string' ? doc.clientId : 'mcode-public',
    scopes: Array.isArray(doc.scopes) ? doc.scopes : ['agent.default'],
    audience: typeof doc.audience === 'string' ? doc.audience : 'agent-backend',
    expiresAtMs: num(doc.expiresAtMs)
  };
}

async function readQoderCredential(state, region) {
  const saved = state.accounts && state.accounts.qd ? state.accounts.qd : null;
  if (saved && typeof saved.pat === 'string' && saved.pat) {
    return { source: 'own', region: region, pat: saved.pat, accountName: saved.accountName || '' };
  }
  const doc = await readJson(CONNECTOR_FILES.qdAccounts(region), null);
  const list = doc && Array.isArray(doc.accounts) ? doc.accounts : [];
  const acc = list.find((a) => a && typeof a.pat === 'string' && a.pat);
  if (!acc) return null;
  return {
    source: 'connector',
    region: region,
    pat: acc.pat,
    accountName: typeof acc.accountName === 'string' ? acc.accountName : ''
  };
}

/* ------------------------------------------------------------------ *
 * WorkBuddy
 * ------------------------------------------------------------------ */

const WB_BILLING = { cn: 'https://www.codebuddy.cn', global: 'https://www.workbuddy.ai' };

function wbBase(cred) {
  if (cred.domain === 'workbuddy.ai') return WB_BILLING.global;
  return WB_BILLING[cred.region === 'global' ? 'global' : 'cn'];
}

function wbHeaders(cred) {
  const headers = {
    authorization: 'Bearer ' + cred.accessToken,
    accept: 'application/json',
    'content-type': 'application/json'
  };
  if (cred.uid) headers['x-user-id'] = cred.uid;
  if (cred.domain) headers['x-domain'] = cred.domain;
  return headers;
}

async function wbPost(cred, path, body) {
  const out = await fetchJson(wbBase(cred) + path, {
    method: 'POST',
    headers: wbHeaders(cred),
    body: JSON.stringify(body === undefined ? {} : body)
  });
  if (out.networkError) return { ok: false, status: 0, networkError: true, error: out.error, envelope: {}, data: {} };
  const env = out.body && typeof out.body === 'object' ? out.body : {};
  const code = num(env.code);
  return { ok: out.ok && (code === null || code === 0), status: out.status, envelope: env, data: env.data && typeof env.data === 'object' ? env.data : {} };
}

async function wbStatus(cred) {
  const r = await wbPost(cred, '/v2/billing/meter/checkin-activity-status');
  if (!r.ok) return { ok: false, error: wbError(r) };
  const d = r.data;
  return {
    ok: true,
    supported: d.active === true,
    checkedIn: d['today_checked_in'] === true,
    amount: num(d['daily_credit']) || 0,
    todayCredit: num(d['today_credit']) || 0,
    streakDays: num(d['streak_days']) || 0,
    nextStreakDay: num(d['next_streak_day']) || 0,
    streakBonusDays: num(d['streak_bonus_days']) || 0,
    streakBonusCredit: num(d['streak_bonus_credit']) || 0
  };
}

async function wbClaim(cred) {
  const r = await wbPost(cred, '/v2/billing/meter/daily-checkin');
  if (!r.ok) return { ok: false, error: wbError(r) };
  return { ok: true, claimed: true, amount: num(r.data.credit) || 0, streakDays: num(r.data['streak_days']) || 0 };
}

function wbError(r) {
  if (r.networkError && r.error) return r.error;
  const env = r.envelope || {};
  const msg = env.msg || env.message || env.error;
  if (typeof msg === 'string' && msg) return msg;
  if (r.status === 401 || r.status === 403) return '凭据已失效，需要重新登录 WorkBuddy';
  return 'HTTP ' + r.status;
}

/* ------------------------------------------------------------------ *
 * Trae
 * ------------------------------------------------------------------ */

const TRAE_HOSTS = { cn: 'https://api.trae.cn', ai: 'https://growsg-normal.trae.ai' };

function traeOrigin(region) {
  return region === 'ai' ? 'https://www.trae.ai' : 'https://www.trae.cn';
}

function traeHeaders(cred, deviceId) {
  const origin = traeOrigin(cred.region);
  const headers = {
    authorization: 'Cloud-IDE-JWT ' + cred.accessToken,
    'content-type': 'application/json',
    'user-agent': 'Mozilla/5.0',
    origin: origin,
    referer: origin + '/'
  };
  if (deviceId) headers['x-device-id'] = deviceId;
  return headers;
}

function traeDeviceId(state, cred) {
  const key = 'tr:' + (cred.userId || 'default');
  const saved = state.device && typeof state.device[key] === 'string' ? state.device[key] : '';
  if (/^\d{16}$/.test(saved)) return saved;
  /* 上游只认 16 位纯数字形态（issue #106 的实测），所以派生也按这个形状编码，
     而不是随便一个哈希。派生而不是随机：换一天重启还该是同一台设备。 */
  const digest = createHash('sha256').update('credit-expiry\0trae\0' + (cred.userId || cred.accessToken.slice(0, 24))).digest();
  const value = BigInt('0x' + digest.subarray(0, 8).toString('hex'));
  const id = String(1000000000000000n + (value % 9000000000000000n));
  state.device[key] = id;
  return id;
}

async function traePost(cred, path, body, deviceId) {
  const out = await fetchJson(TRAE_HOSTS[cred.region === 'ai' ? 'ai' : 'cn'] + path, {
    method: 'POST',
    headers: traeHeaders(cred, deviceId),
    body: JSON.stringify(body === undefined ? {} : body)
  });
  return out;
}

async function traeStatus(cred, deviceId) {
  const out = await traePost(cred, '/trae/api/v2/ug/checkin_credits/status', {}, deviceId);
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (!out.ok) {
    if (out.status === 401 || out.status === 403) return { ok: false, error: '凭据已失效，需要在 Trae IDE 里重新登录' };
    return { ok: false, error: 'HTTP ' + out.status };
  }
  const d = out.body && typeof out.body === 'object' ? out.body : {};
  return {
    ok: true,
    supported: d.enable !== false,
    checkedIn: d.checked_in === true,
    deviceCheckedIn: d.did_checked_in === true,
    amount: num(d.credits) || 0,
    extraCredits: num(d.extra_credits) || 0
  };
}

async function traeClaim(cred, deviceId) {
  const out = await traePost(cred, '/trae/api/v2/ug/checkin_credits/claim', {}, deviceId);
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (!out.ok) return { ok: false, error: 'HTTP ' + out.status };
  const d = out.body && typeof out.body === 'object' ? out.body : {};
  const code = num(d.code);
  if (code === null) {
    return { ok: false, error: (typeof d.message === 'string' && d.message) || 'Trae 响应缺少状态码' };
  }
  if (code === 0) return { ok: true, claimed: true, amount: num(d.credits) || 0 };
  /* 9095 = 这台设备今天已经领过；9004 = 没带设备号被拒。都不是「失败」。 */
  if (code === 9095) return { ok: true, claimed: false, already: true };
  return { ok: false, error: (typeof d.message === 'string' && d.message) || 'Trae 返回 ' + code, code: code };
}

/* ------------------------------------------------------------------ *
 * MiniMax
 * ------------------------------------------------------------------ */

const MM_AUTH_HOST = 'https://account.minimax.cn';
const MM_ACCOUNT_HOST = 'https://agent.minimax.cn';
const MM_CLIENT_ID = 'mcode-public';
const MM_SCOPES = ['agent.default'];
const MM_AUDIENCE = 'agent-backend';

function tzId() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof tz === 'string' && tz ? tz : 'Asia/Shanghai';
  } catch { return 'Asia/Shanghai'; }
}

function mmHeaders(cred) {
  return { authorization: 'Bearer ' + cred.accessToken, accept: 'application/json' };
}

async function mmStatus(cred) {
  const url = MM_ACCOUNT_HOST + '/minimax-cloud/api/v1/signin/status?timezone_id=' + encodeURIComponent(tzId());
  const out = await fetchJson(url, { headers: mmHeaders(cred) });
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (!out.ok) return { ok: false, error: out.status === 401 ? '凭据已失效，需要重新登录 MiniMax' : 'HTTP ' + out.status, unauthorized: out.status === 401 };
  const doc = out.body && typeof out.body === 'object' ? out.body : {};
  const base = doc.base_resp && typeof doc.base_resp === 'object' ? doc.base_resp : {};
  if (num(base.status_code) !== null && num(base.status_code) !== 0) {
    return { ok: false, error: typeof base.status_msg === 'string' ? base.status_msg : 'MiniMax 返回 ' + base.status_code };
  }
  const data = doc.data && typeof doc.data === 'object' ? doc.data : {};
  const days = Array.isArray(data.days) ? data.days : [];
  let todayPoints = 0;
  let todayStatus = 0;
  let claimed = 0;
  let claimable = 0;
  for (const d of days) {
    if (!d || typeof d !== 'object') continue;
    const status = num(d.status);
    if (status === 3) claimed += 1;
    if (status === 2) claimable += 1;
    if (d.is_today === true) {
      todayPoints = num(d.points) || 0;
      todayStatus = status || 0;
    }
  }
  return {
    ok: true,
    supported: days.length > 0,
    /* status 3 = 已领，2 = 今天可领，1 = 未到。 */
    checkedIn: todayStatus === 3,
    amount: todayPoints,
    cycleDone: claimed,
    cycleTotal: days.length,
    claimable: claimable
  };
}

async function mmClaim(cred) {
  const url = MM_ACCOUNT_HOST + '/minimax-cloud/api/v1/signin/claim?timezone_id=' + encodeURIComponent(tzId());
  const out = await fetchJson(url, {
    method: 'POST',
    headers: Object.assign({ 'content-type': 'application/json' }, mmHeaders(cred)),
    body: '{}'
  });
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (!out.ok) return { ok: false, error: out.status === 401 ? '凭据已失效，需要重新登录 MiniMax' : 'HTTP ' + out.status, unauthorized: out.status === 401 };
  const doc = out.body && typeof out.body === 'object' ? out.body : {};
  const base = doc.base_resp && typeof doc.base_resp === 'object' ? doc.base_resp : {};
  const code = num(base.status_code);
  if (code !== null && code !== 0) {
    return { ok: false, error: typeof base.status_msg === 'string' ? base.status_msg : 'MiniMax 返回 ' + code };
  }
  const data = doc.data && typeof doc.data === 'object' ? doc.data : {};
  const result = num(data.claim_result);
  /* 1 = 已发放，2 = 今天已领过。两个都算「今天有了」。 */
  return {
    ok: true,
    claimed: result === 1,
    already: result === 2,
    amount: num(data.points) || 0,
    expiresAtMs: num(data.expire_at_ms)
  };
}

async function mmRefresh(cred) {
  if (!cred.refreshToken) throw new Error('没有 refresh token，需要重新登录 MiniMax');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cred.refreshToken,
    client_id: cred.clientId || MM_CLIENT_ID,
    scope: (cred.scopes || MM_SCOPES).join(' '),
    audience: cred.audience || MM_AUDIENCE
  });
  const out = await fetchJson(MM_AUTH_HOST + '/oauth2/token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (out.networkError) throw new Error('MiniMax 续期网络异常: ' + (out.error || '连接失败'));
  if (!out.ok) throw new Error('MiniMax 续期失败: HTTP ' + out.status);
  const doc = out.body && typeof out.body === 'object' ? out.body : {};
  if (typeof doc.access_token !== 'string' || !doc.access_token) throw new Error('MiniMax 续期响应里没有令牌');
  const expiresIn = num(doc.expires_in);
  return {
    source: 'own',
    region: 'cn',
    accessToken: doc.access_token,
    refreshToken: typeof doc.refresh_token === 'string' ? doc.refresh_token : cred.refreshToken,
    clientId: cred.clientId || MM_CLIENT_ID,
    scopes: cred.scopes || MM_SCOPES,
    audience: cred.audience || MM_AUDIENCE,
    expiresAtMs: expiresIn !== null && expiresIn > 0 ? Date.now() + expiresIn * 1000 : null
  };
}

/* ------------------------------------------------------------------ *
 * Qoder（cosy 协议）
 * ------------------------------------------------------------------ */

const COSY_ALPHABET = '_doRTgHZBKcGVjlvpC,@aFSx#DPuNJme&i*MzLOEn)sUrthbf%Y^w.(kIQyXqWA!';
const COSY_STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const COSY_MAP = new Map();
for (let i = 0; i < 64; i += 1) COSY_MAP.set(COSY_STD[i], COSY_ALPHABET[i]);
COSY_MAP.set('=', '$');

const COSY_APPCODE = 'cosy';
const COSY_SECRET = 'd2FyLCB3YXIgbmV2ZXIgY2hhbmdlcw==';
const COSY_VERSION = '0.1.43';
const COSY_CLIENT_TYPE = '10';
const COSY_VERSION_HEADER = '1.1.69';
const COSY_PUBKEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDA8iMH5c02LilrsERw9t6Pv5Nc
4k6Pz1EaDicBMpdpxKduSZu5OANqUq8er4GM95omAGIOPOh+Nx0spthYA2BqGz+l
6HRkPJ7S236FZz73In/KVuLnwI8JJ2CbuJap8kvheCCZpmAWpb/cPx/3Vr/J6I17
XcW+ML9FoCI6AOvOzwIDAQAB
-----END PUBLIC KEY-----`;

const QODER_REGION = {
  cn: { gateway: 'https://gateway.qoder.com.cn', openapi: 'https://openapi.qoder.com.cn' },
  global: { gateway: 'https://api1.qoder.sh', openapi: 'https://openapi.qoder.sh' }
};

const md5Hex = (s) => createHash('md5').update(s, 'utf8').digest('hex');

function cosyEncode(text) {
  const std = Buffer.from(text).toString('base64');
  const n = std.length;
  const a = Math.floor(n / 3);
  const reordered = std.slice(n - a) + std.slice(a, n - a) + std.slice(0, a);
  let out = '';
  for (const ch of reordered) out += COSY_MAP.get(ch);
  return out;
}

function qoderFingerprint(pat) {
  const seed = 'cred:' + pat;
  return {
    machineId: md5Hex('machine:' + seed),
    machineType: md5Hex('machinetype:' + seed).slice(0, 18),
    machineToken: createHash('sha512').update('machinetoken:' + seed, 'utf8').digest('base64url').slice(0, 43)
  };
}

async function qoderSashBearer(cred) {
  const region = QODER_REGION[cred.region === 'global' ? 'global' : 'cn'];
  const fp = qoderFingerprint(cred.pat);
  const body = cosyEncode(JSON.stringify({
    payload: JSON.stringify({ personalToken: cred.pat, securityOauthToken: '', refreshToken: '', needRefresh: false, authInfo: {} }),
    encodeVersion: '1'
  }));
  const date = new Date().toUTCString();
  const out = await fetchJson(region.gateway + '/algo/api/v3/user/jobToken?Encode=1', {
    method: 'POST',
    headers: {
      'cosy-machinetoken': fp.machineToken,
      'cosy-machinetype': fp.machineType,
      'login-version': 'v2',
      appcode: COSY_APPCODE,
      accept: 'application/json',
      'accept-encoding': 'identity',
      'cosy-version': COSY_VERSION_HEADER,
      'cosy-clienttype': COSY_CLIENT_TYPE,
      date: date,
      signature: md5Hex(COSY_APPCODE + '&' + COSY_SECRET + '&' + date),
      'content-type': 'application/json',
      'cosy-machineid': fp.machineId,
      'user-agent': 'Go-http-client/2.0'
    },
    body: body
  });
  if (out.networkError) throw new Error('Qoder jobToken 网络异常: ' + (out.error || '连接失败'));
  if (!out.ok) {
    if (out.status === 401 || out.status === 403) throw new Error('Qoder PAT 无效或已撤销');
    throw new Error('Qoder jobToken 交换失败: HTTP ' + out.status);
  }
  const jobToken = out.body && typeof out.body === 'object' ? out.body : {};
  /* sash 面（签到/额度）要换来的那枚令牌，换不到就回落 jobToken 自带的
     securityOauthToken —— 国内版两者等价。 */
  try {
    const sash = await fetchJson(region.openapi + '/api/v1/jobToken/exchange', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ personal_token: cred.pat })
    });
    if (sash.ok && sash.body && typeof sash.body.token === 'string' && sash.body.token) {
      return { bearer: sash.body.token, name: typeof jobToken.name === 'string' ? jobToken.name : '' };
    }
  } catch { /* 回落 */ }
  const fallback = typeof jobToken.securityOauthToken === 'string' ? jobToken.securityOauthToken : '';
  if (!fallback) throw new Error('Qoder 没有拿到可用令牌');
  return { bearer: fallback, name: typeof jobToken.name === 'string' ? jobToken.name : '' };
}

async function qoderSash(cred, bearer, method, path, body) {
  const region = QODER_REGION[cred.region === 'global' ? 'global' : 'cn'];
  const headers = {
    authorization: 'Bearer ' + bearer,
    'cosy-clienttype': '10',
    accept: 'application/json',
    'accept-language': 'zh-CN',
    'user-agent': 'Qoder'
  };
  if (method === 'POST') {
    headers['content-type'] = 'application/json';
    headers.origin = region.openapi;
  }
  return fetchJson(region.openapi + path, {
    method: method,
    headers: headers,
    body: method === 'POST' ? JSON.stringify(body || {}) : undefined
  });
}

function qoderCampaigns(doc) {
  const list = doc && Array.isArray(doc.campaigns) ? doc.campaigns : (doc && doc.data && Array.isArray(doc.data.campaigns) ? doc.data.campaigns : []);
  const out = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const benefit = raw.benefit && typeof raw.benefit === 'object' ? raw.benefit : {};
    const validity = benefit.validity && typeof benefit.validity === 'object' ? benefit.validity : {};
    out.push({
      id: typeof raw.campaignId === 'string' ? raw.campaignId : '',
      key: typeof raw.campaignKey === 'string' ? raw.campaignKey : '',
      actionType: typeof raw.actionType === 'string' ? raw.actionType : '',
      claimStatus: typeof raw.claimStatus === 'string' ? raw.claimStatus : '',
      amount: num(benefit.amount),
      validityDays: num(validity.days),
      endAtMs: num(raw.endAt) === null ? null : num(raw.endAt) * 1000
    });
  }
  return out;
}

async function qoderStatus(cred) {
  const { bearer, name } = await qoderSashBearer(cred);
  const out = await qoderSash(cred, bearer, 'GET', '/sash/api/v1/me/campaigns?forceRefresh=true');
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (!out.ok) return { ok: false, error: out.status === 401 || out.status === 403 ? 'Qoder PAT 已被拒绝' : 'HTTP ' + out.status };
  const campaigns = qoderCampaigns(out.body);
  const daily = campaigns.filter((c) => c.actionType === 'CLAIM_BENEFIT');
  const claimable = daily.find((c) => c.claimStatus === 'CLAIMABLE');
  const claimed = daily.find((c) => c.claimStatus === 'CLAIMED');
  return {
    ok: true,
    accountName: name,
    supported: daily.length > 0 || campaigns.length > 0,
    checkedIn: !!claimed && !claimable,
    /* 上游今天没下发可领活动，就是「没得领」而不是「忘了领」。 */
    noActivity: !claimable && !claimed,
    claimable: !!claimable,
    amount: claimable ? (claimable.amount || 0) : (claimed ? (claimed.amount || 0) : 0),
    campaignId: claimable ? claimable.id : null,
    nextRefreshAtMs: daily.length && daily[0].endAtMs ? daily[0].endAtMs : null
  };
}

async function qoderClaim(cred) {
  const { bearer } = await qoderSashBearer(cred);
  const feed = await qoderSash(cred, bearer, 'GET', '/sash/api/v1/me/campaigns?forceRefresh=true');
  if (feed.networkError) return { ok: false, error: feed.error || '网络异常' };
  if (!feed.ok) return { ok: false, error: 'HTTP ' + feed.status };
  const campaigns = qoderCampaigns(feed.body);
  const daily = campaigns.filter((c) => c.actionType === 'CLAIM_BENEFIT');
  const claimable = daily.find((c) => c.claimStatus === 'CLAIMABLE');
  if (!claimable) {
    if (daily.some((c) => c.claimStatus === 'CLAIMED')) return { ok: true, claimed: false, already: true };
    return { ok: false, error: '上游今日没有下发可领取的签到活动', noActivity: true };
  }
  const out = await qoderSash(cred, bearer, 'POST', '/sash/api/v1/me/campaigns/' + encodeURIComponent(claimable.id) + '/claim', {});
  if (out.networkError) return { ok: false, error: out.error || '网络异常' };
  if (out.status === 409) return { ok: true, claimed: false, already: true };
  if (!out.ok) return { ok: false, error: 'HTTP ' + out.status };
  const status = out.body && typeof out.body === 'object' ? String(out.body.status || '') : '';
  if (status === 'CLAIMED' || status === '') return { ok: true, claimed: true, amount: claimable.amount || 0, validityDays: claimable.validityDays || null };
  return { ok: false, error: '领取未完成（上游状态 ' + status + '）' };
}

/* ------------------------------------------------------------------ *
 * 统一状态
 * ------------------------------------------------------------------ */

/** 登录 / 凭据入口：每家的「怎么登」不一样，所以这里是四个分支而不是一张表。 */
async function credentialFor(state, id, region) {
  if (id === 'wb') {
    const conn = await readWorkbuddyCredential(region);
    if (conn) return conn;
    const own = state.accounts && state.accounts.wb ? state.accounts.wb : null;
    if (own && typeof own.accessToken === 'string' && own.accessToken) return own;
    return null;
  }
  if (id === 'tr') {
    const conn = await readTraeCredential(region);
    if (conn) return conn;
    const own = state.accounts && state.accounts.tr ? state.accounts.tr : null;
    if (own && typeof own.accessToken === 'string' && own.accessToken) return own;
    return null;
  }
  if (id === 'mm') {
    const own = state.accounts && state.accounts.mm ? state.accounts.mm : null;
    if (own && typeof own.accessToken === 'string' && own.accessToken) return own;
    return readMinimaxCredential();
  }
  if (id === 'qd') return readQoderCredential(state, region);
  return null;
}

/**
 * 读一家的签到状态。**不改任何状态**，也不会因为上游拒绝就抛错：面板要的是
 * 「现在是什么情况」，不是异常。
 */
export async function checkProvider(state, id, regionHint) {
  const region = regionHint || (id === 'mm' ? 'cn' : 'cn');
  const cred = await credentialFor(state, id, region);
  if (!cred) {
    return {
      id: id,
      label: PROVIDER_LABEL[id],
      status: 'signed-out',
      message: id === 'qd' ? '还没有 Qoder PAT' : '还没有登录凭据',
      needsLogin: true
    };
  }
  try {
    if (id === 'wb') {
      const r = await wbStatus(cred);
      if (!r.ok) return { id: id, label: PROVIDER_LABEL[id], status: needsLogin(r.error) ? 'signed-out' : 'error', message: r.error, needsLogin: needsLogin(r.error) };
      return Object.assign({ id: id, label: PROVIDER_LABEL[id], status: 'ok', accountName: cred.nickname || '' }, r);
    }
    if (id === 'tr') {
      const deviceId = state.device['tr:' + (cred.userId || 'default')] || '';
      const r = await traeStatus(cred, '');
      if (!r.ok) return { id: id, label: PROVIDER_LABEL[id], status: needsLogin(r.error) ? 'signed-out' : 'error', message: r.error, needsLogin: needsLogin(r.error) };
      return Object.assign({ id: id, label: PROVIDER_LABEL[id], status: 'ok', accountName: cred.accountName || '' }, r, { deviceId: deviceId });
    }
    if (id === 'mm') {
      let r = await mmStatus(cred);
      if (!r.ok && r.unauthorized && cred.refreshToken) {
        /* 令牌过期是常态（MiniMax 只给一小时），续期一次再问。 */
        try {
          const fresh = await mmRefresh(cred);
          state.accounts = state.accounts || {};
          state.accounts.mm = fresh;
          await saveSigninState(state);
          r = await mmStatus(fresh);
        } catch (e) {
          const reason = String((e && e.message) || e || '续期失败');
          r = Object.assign({}, r, { error: '凭据已失效且自动续期失败（' + reason + '），需要重新登录 MiniMax' });
        }
      }
      if (!r.ok) return { id: id, label: PROVIDER_LABEL[id], status: needsLogin(r.error) ? 'signed-out' : 'error', message: r.error, needsLogin: needsLogin(r.error) };
      return Object.assign({ id: id, label: PROVIDER_LABEL[id], status: 'ok', accountName: '' }, r);
    }
    if (id === 'qd') {
      const r = await qoderStatus(cred);
      if (!r.ok) return { id: id, label: PROVIDER_LABEL[id], status: needsLogin(r.error) ? 'signed-out' : 'error', message: r.error, needsLogin: needsLogin(r.error) };
      return Object.assign({ id: id, label: PROVIDER_LABEL[id], status: 'ok', accountName: r.accountName || cred.accountName || '' }, r);
    }
  } catch (e) {
    const msg = String((e && e.message) || e);
    return { id: id, label: PROVIDER_LABEL[id], status: needsLogin(msg) ? 'signed-out' : 'error', message: msg, needsLogin: needsLogin(msg) };
  }
  return { id: id, label: PROVIDER_LABEL[id], status: 'error', message: '未知平台' };
}

function needsLogin(message) {
  return /凭据|登录|PAT|token|401|403|失效|撤销/i.test(String(message || ''));
}

/** 领一家今天的签到。返回 {ok, claimed, already, amount, error}。 */
export async function claimProvider(state, id, regionHint) {
  const region = regionHint || 'cn';
  const cred = await credentialFor(state, id, region);
  if (!cred) return { ok: false, error: '还没有登录凭据', needsLogin: true };
  try {
    if (id === 'wb') return await wbClaim(cred);
    if (id === 'tr') {
      const deviceId = traeDeviceId(state, cred);
      const out = await traeClaim(cred, deviceId);
      if (state.device) await saveSigninState(state);
      return out;
    }
    if (id === 'mm') {
      let out = await mmClaim(cred);
      if (!out.ok && out.unauthorized && cred.refreshToken) {
        try {
          const fresh = await mmRefresh(cred);
          state.accounts = state.accounts || {};
          state.accounts.mm = fresh;
          await saveSigninState(state);
          out = await mmClaim(fresh);
        } catch (e) {
          const reason = String((e && e.message) || e || '续期失败');
          out = Object.assign({}, out, { error: '凭据已失效且自动续期失败（' + reason + '），需要重新登录 MiniMax' });
        }
      }
      return out;
    }
    if (id === 'qd') return await qoderClaim(cred);
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
  return { ok: false, error: '未知平台' };
}

/* ------------------------------------------------------------------ *
 * 登录：每家一个流程
 * ------------------------------------------------------------------ */

/** 进行中的登录会话（内存态；重启就作废，这是对的 —— 设备码本来就有期限）。 */
const pendingLogins = new Map();

export async function loginStart(id) {
  if (id === 'mm') {
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const body = new URLSearchParams({
      client_id: MM_CLIENT_ID,
      scope: MM_SCOPES.join(' '),
      audience: MM_AUDIENCE,
      code_challenge: challenge,
      code_challenge_method: 'S256'
    });
    const out = await fetchJson(MM_AUTH_HOST + '/oauth2/device/code', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (out.networkError) throw new Error('申请设备码网络异常: ' + (out.error || '连接失败'));
    if (!out.ok) throw new Error('申请设备码失败: HTTP ' + out.status);
    const doc = out.body && typeof out.body === 'object' ? out.body : {};
    if (typeof doc.device_code !== 'string' || !doc.device_code) throw new Error('设备码响应里没有 device_code');
    const expiresInVal = num(doc.expires_in);
    const expiresIn = expiresInVal !== null && expiresInVal > 0 ? expiresInVal : 300;
    const session = {
      id: id,
      deviceCode: doc.device_code,
      verifier: verifier,
      userCode: typeof doc.user_code === 'string' ? doc.user_code : '',
      verificationUri: typeof doc.verification_uri === 'string' ? doc.verification_uri : '',
      verificationUriComplete: typeof doc.verification_uri_complete === 'string' ? doc.verification_uri_complete : '',
      expiresAtMs: Date.now() + expiresIn * 1000
    };
    pendingLogins.set(id, session);
    return {
      kind: 'device-code',
      userCode: session.userCode,
      verificationUri: session.verificationUri,
      verificationUriComplete: session.verificationUriComplete,
      expiresAtMs: session.expiresAtMs
    };
  }

  if (id === 'wb') {
    /* WorkBuddy 的自有扫码：先要一个 state，用户在浏览器授权，再轮询换令牌。 */
    const base = WB_BILLING.cn;
    const out = await fetchJson(base + '/v2/plugin/auth/state?platform=workbuddy', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: '{}'
    });
    if (out.networkError) throw new Error('申请登录 state 网络异常: ' + (out.error || '连接失败'));
    if (!out.ok) throw new Error('申请登录 state 失败: HTTP ' + out.status);
    const doc = out.body && typeof out.body === 'object' ? out.body : {};
    const data = doc.data && typeof doc.data === 'object' ? doc.data : doc;
    const state = typeof data.state === 'string' ? data.state : '';
    const authUrl = typeof data.authUrl === 'string' ? data.authUrl : '';
    if (!state || !authUrl) throw new Error('登录响应里没有 state / authUrl');
    pendingLogins.set(id, { id: id, state: state, region: 'cn', expiresAtMs: Date.now() + 10 * 60 * 1000 });
    return { kind: 'browser', verificationUri: authUrl, expiresAtMs: Date.now() + 10 * 60 * 1000 };
  }

  return {
    kind: 'manual',
    /* Trae 与 Qoder 没有可自建的浏览器登录：Trae 的令牌由 IDE 写盘，Qoder 要
       后台生成 PAT。这里如实说明，不假装有扫码。 */
    message: id === 'tr'
      ? 'Trae 的登录态由 Trae IDE 自己维护：在 IDE 里登录一次，本插件直接读它的凭据。也可以在下面粘贴 accessToken。'
      : 'Qoder 没有扫码登录：在 qoder.com.cn 后台生成一个 Personal Access Token（pt- 开头）贴到下面。',
    tokenLabel: id === 'tr' ? 'Trae accessToken' : 'Qoder PAT（pt-…）'
  };
}

export async function loginPoll(id, state) {
  const session = pendingLogins.get(id);
  if (!session) return { state: 'missing', message: '没有进行中的登录，请重新发起' };
  if (session.expiresAtMs <= Date.now()) {
    pendingLogins.delete(id);
    return { state: 'expired', message: '登录已超时，请重新发起' };
  }
  try {
    if (id === 'mm') {
      const body = new URLSearchParams({
        client_id: MM_CLIENT_ID,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
        device_code: session.deviceCode,
        code_verifier: session.verifier
      });
      const out = await fetchJson(MM_AUTH_HOST + '/oauth2/token', {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      if (out.networkError) {
        return { state: 'pending', transientError: out.error || '网络波动，正在重试' };
      }
      if (out.ok) {
        const doc = out.body && typeof out.body === 'object' ? out.body : {};
        if (typeof doc.access_token !== 'string' || !doc.access_token) return { state: 'error', message: '登录响应里没有访问令牌' };
        pendingLogins.delete(id);
        const expiresIn = num(doc.expires_in);
        const cred = {
          source: 'own',
          region: 'cn',
          accessToken: doc.access_token,
          refreshToken: typeof doc.refresh_token === 'string' ? doc.refresh_token : null,
          clientId: MM_CLIENT_ID,
          scopes: MM_SCOPES,
          audience: MM_AUDIENCE,
          expiresAtMs: expiresIn !== null && expiresIn > 0 ? Date.now() + expiresIn * 1000 : null,
          obtainedAtMs: Date.now()
        };
        state.accounts = state.accounts || {};
        state.accounts.mm = cred;
        clearAutoProviderLock(state, 'mm');
        await saveSigninState(state);
        return { state: 'signed-in' };
      }
      if (out.status === 429) return { state: 'slow-down' };
      if (out.status >= 500) {
        return { state: 'pending', transientError: '上游服务暂不可用（HTTP ' + out.status + '），正在重试' };
      }
      const doc = out.body && typeof out.body === 'object' ? out.body : {};
      const error = typeof doc.error === 'string' ? doc.error : '';
      if (error === 'authorization_pending') return { state: 'pending' };
      if (error === 'slow_down') return { state: 'slow-down' };
      if (error === 'access_denied') { pendingLogins.delete(id); return { state: 'denied', message: '授权被拒绝' }; }
      pendingLogins.delete(id);
      return { state: 'expired', message: typeof doc.error_description === 'string' ? doc.error_description : '登录失败: HTTP ' + out.status };
    }
    if (id === 'wb') {
      const out = await fetchJson(WB_BILLING.cn + '/v2/plugin/auth/token?state=' + encodeURIComponent(session.state), {
        headers: { accept: 'application/json' }
      });
      if (out.networkError) {
        return { state: 'pending', transientError: out.error || '网络波动，正在重试' };
      }
      if (out.status === 401 || out.status === 403) {
        pendingLogins.delete(id);
        return { state: 'error', message: 'WorkBuddy 授权接口拒绝访问（HTTP ' + out.status + '），请重新发起登录' };
      }
      if (out.status >= 500) {
        session.transientFailures = (session.transientFailures || 0) + 1;
        if (session.transientFailures >= 5) {
          pendingLogins.delete(id);
          return { state: 'error', message: 'WorkBuddy 登录服务持续异常（HTTP ' + out.status + '），请稍后重试' };
        }
        return { state: 'pending', transientError: 'HTTP ' + out.status };
      }
      session.transientFailures = 0;
      const doc = out.body && typeof out.body === 'object' ? out.body : {};
      const data = doc.data && typeof doc.data === 'object' ? doc.data : doc;
      const token = data.accessToken || data.access_token || data.AccessToken;
      if (out.ok && typeof token === 'string' && token) {
        pendingLogins.delete(id);
        state.accounts = state.accounts || {};
        state.accounts.wb = {
          source: 'own',
          region: 'cn',
          accessToken: token,
          uid: typeof data.uid === 'string' ? data.uid : '',
          nickname: typeof data.nickname === 'string' ? data.nickname : '',
          domain: typeof data.domain === 'string' ? data.domain : '',
          obtainedAtMs: Date.now()
        };
        clearAutoProviderLock(state, 'wb');
        await saveSigninState(state);
        return { state: 'signed-in' };
      }
      /* 还没授权时上游回 code 非 0 / 400，这就是 pending。 */
      return { state: 'pending' };
    }
    return { state: 'error', message: '这一家没有轮询登录' };
  } catch (err) {
    return { state: 'pending', transientError: String((err && err.message) || err || '轮询异常') };
  }
}

/** 手动贴令牌（Trae / Qoder）。 */
export async function loginManual(id, state, input) {
  const token = String((input && input.token) || '').trim();
  if (!token) throw new Error('令牌不能为空');
  state.accounts = state.accounts || {};
  if (id === 'qd') {
    if (!/^pt-/.test(token) && !/^drt-/.test(token)) throw new Error('Qoder 的 PAT 应该以 pt- 开头');
    const cred = { source: 'own', region: 'cn', pat: token, accountName: '' };
    const probe = await qoderStatus(cred);
    if (!probe.ok) throw new Error(probe.error || '这个 PAT 用不了');
    cred.accountName = probe.accountName || '';
    state.accounts.qd = cred;
    clearAutoProviderLock(state, 'qd');
    await saveSigninState(state);
    return { ok: true, accountName: cred.accountName };
  }
  if (id === 'tr') {
    const cred = { source: 'own', region: 'cn', accessToken: token };
    const probe = await traeStatus(cred, '');
    if (!probe.ok) throw new Error(probe.error || '这个令牌用不了');
    state.accounts.tr = cred;
    clearAutoProviderLock(state, 'tr');
    await saveSigninState(state);
    return { ok: true };
  }
  throw new Error('这一家不需要手动令牌');
}

export async function logoutProvider(id, state) {
  if (state.accounts && state.accounts[id]) {
    delete state.accounts[id];
    await saveSigninState(state);
  }
  pendingLogins.delete(id);
  return { ok: true };
}

/* ------------------------------------------------------------------ *
 * 汇总 + 自动签到
 * ------------------------------------------------------------------ */

/** 四家一起读，任何一家失败都不影响其余三家。 */
export async function collectSignin(state, options) {
  const opts = options || {};
  const ids = Array.isArray(opts.only) && opts.only.length ? opts.only : SIGNIN_PROVIDERS;
  const list = await Promise.all(ids.map((id) => checkProvider(state, id, 'cn')));
  return {
    auto: state.auto,
    providers: list,
    checkedAtMs: Date.now()
  };
}

const MAX_AUTO_RETRIES = 3;
let autoCheckinRunning = false;

/**
 * 自动签到。由宿主的定时器每半小时调一次，靠 `auto.lastRunDay` 与按平台状态
 * 保证每家每天只成功跑一次，到点（默认 8 点）才动手；某家断网或瞬态失败时不锁死
 * 全天，按 10/20/30 分钟退避自动补签（最多重试 3 次）。
 *
 * 已经确认领到的会跳过；**没领到的每次都会去问上游** —— 上游自己是幂等的，
 * 而本地记忆可能是错的（换设备、换账号、上游补发）。
 */
export async function runAutoCheckin(state, nowMs) {
  const now = Number(nowMs) || Date.now();
  const day = bjDay(now);
  const hour = new Date(now + 8 * 3600 * 1000).getUTCHours();
  if (!state.auto || state.auto.enabled === false) return { skipped: 'disabled' };
  if (state.auto.lastRunDay === day) return { skipped: 'already-ran-today' };
  const configuredHour = num(state.auto.hour);
  if (configuredHour !== null ? hour < (Number(state.auto.hour) || 0) : hour < 8) return { skipped: 'before-hour' };
  if (autoCheckinRunning) return { skipped: 'in-flight' };

  autoCheckinRunning = true;
  try {
    state.auto.providers = state.auto.providers && typeof state.auto.providers === 'object' ? state.auto.providers : {};
    const results = {};
    let attempted = 0;

    for (const id of SIGNIN_PROVIDERS) {
      const prev = state.auto.providers[id] && typeof state.auto.providers[id] === 'object'
        ? state.auto.providers[id]
        : {};
      if (prev.doneDay === day) {
        results[id] = { status: prev.lastStatus || 'already', skipped: true };
        continue;
      }
      if (prev.failDay === day && prev.failCount > MAX_AUTO_RETRIES) {
        results[id] = { status: 'failed', error: prev.lastError || '今日重试次数已达上限', exhausted: true };
        continue;
      }
      if (prev.failDay === day && prev.nextRetryAtMs && now < prev.nextRetryAtMs) {
        results[id] = { status: 'backoff', nextRetryAtMs: prev.nextRetryAtMs, error: prev.lastError || null };
        continue;
      }

      attempted += 1;
      const before = await checkProvider(state, id, 'cn');
      if (before.status === 'signed-out' || before.needsLogin) {
        results[id] = { status: 'signed-out' };
        /* 不把未登录写死成 doneDay，避免当天后续补登录前在重试窗口期被跳过；
           登录成功时 clearAutoProviderLock 也会主动解锁当天。 */
        state.auto.providers[id] = { doneDay: null, lastStatus: 'signed-out', failDay: null, failCount: 0, nextRetryAtMs: null, lastError: null };
        continue;
      }
      if (before.status !== 'ok') {
        const errMsg = before.message || '读不到状态';
        const failCount = (prev.failDay === day ? (prev.failCount || 0) : 0) + 1;
        const backoffMs = Math.min(30, failCount * 10) * 60 * 1000;
        results[id] = { status: 'failed', error: errMsg };
        state.auto.providers[id] = {
          doneDay: null,
          lastStatus: 'failed',
          failDay: day,
          failCount: failCount,
          nextRetryAtMs: failCount <= MAX_AUTO_RETRIES ? now + backoffMs : null,
          lastError: errMsg
        };
        continue;
      }
      if (before.checkedIn) {
        results[id] = { status: 'already' };
        state.auto.providers[id] = { doneDay: day, lastStatus: 'already', failDay: null, failCount: 0, nextRetryAtMs: null, lastError: null };
        continue;
      }
      if (before.noActivity) {
        results[id] = { status: 'no-activity' };
        state.auto.providers[id] = { doneDay: day, lastStatus: 'no-activity', failDay: null, failCount: 0, nextRetryAtMs: null, lastError: null };
        continue;
      }
      const claimed = await claimProvider(state, id, 'cn');
      if (claimed.ok) {
        const st = claimed.already ? 'already' : 'claimed';
        results[id] = { status: st, amount: claimed.amount || 0 };
        state.auto.providers[id] = { doneDay: day, lastStatus: st, failDay: null, failCount: 0, nextRetryAtMs: null, lastError: null };
      } else {
        const errMsg = claimed.error || '未知原因';
        const failCount = (prev.failDay === day ? (prev.failCount || 0) : 0) + 1;
        const backoffMs = Math.min(30, failCount * 10) * 60 * 1000;
        results[id] = { status: 'failed', error: errMsg };
        state.auto.providers[id] = {
          doneDay: null,
          lastStatus: 'failed',
          failDay: day,
          failCount: failCount,
          nextRetryAtMs: failCount <= MAX_AUTO_RETRIES ? now + backoffMs : null,
          lastError: errMsg
        };
      }
      /* 一家一家来：四家的风控都很敏感，并发容易被当成脚本。 */
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    const allSettled = SIGNIN_PROVIDERS.every((id) => {
      const p = state.auto.providers[id];
      if (!p) return false;
      return p.doneDay === day || p.lastStatus === 'signed-out' || (p.failDay === day && p.failCount > MAX_AUTO_RETRIES);
    });
    if (attempted > 0 || allSettled) {
      if (allSettled) {
        state.auto.lastRunDay = day;
      }
      state.auto.lastRunAtMs = now;
      const failed = Object.keys(results).filter((k) => results[k].status === 'failed' || results[k].status === 'backoff');
      state.auto.lastError = failed.length
        ? failed.map((k) => PROVIDER_LABEL[k] + ': ' + (results[k].error || '待重试')).join('；').slice(0, 300)
        : null;
      await saveSigninState(state);
    }
    return { day: day, results: results, allSettled: allSettled };
  } finally {
    autoCheckinRunning = false;
  }
}

/**
 * 手动「立即全部签到」。
 *
 * 和自动签到共用「先看状态、再决定要不要领」这套判断，但**不碰自动签到的
 * 设置和日期戳** —— 读者按下这个按钮不该把「每天 8 点自动跑」改成「永不」，
 * 也不该让今天的自动那一轮以为已经跑过了。
 */
export async function runManualCheckin(state) {
  const results = {};
  for (const id of SIGNIN_PROVIDERS) {
    const before = await checkProvider(state, id, 'cn');
    if (before.status === 'signed-out' || before.needsLogin) {
      results[id] = { status: 'signed-out' };
      continue;
    }
    if (before.status !== 'ok') {
      results[id] = { status: 'failed', error: before.message || '读不到状态' };
      continue;
    }
    if (before.checkedIn) {
      results[id] = { status: 'already' };
      continue;
    }
    if (before.noActivity) {
      results[id] = { status: 'no-activity' };
      continue;
    }
    const claimed = await claimProvider(state, id, 'cn');
    results[id] = claimed.ok
      ? { status: claimed.already ? 'already' : 'claimed', amount: claimed.amount || 0 }
      : { status: 'failed', error: claimed.error || '未知原因' };
    /* 一家一家来：四家风控都敏感，并发容易被当成脚本。 */
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return { manual: true, results: results };
}

/** 面板用的一句话摘要：几家签了、几家还有事没做。 */
export function summarizeSignin(payload) {  const list = payload && Array.isArray(payload.providers) ? payload.providers : [];
  const signed = list.filter((p) => p.status === 'ok');
  const done = signed.filter((p) => p.checkedIn);
  const pending = signed.filter((p) => !p.checkedIn && !p.noActivity);
  const signedOut = list.filter((p) => p.status !== 'ok');
  return {
    total: list.length,
    signedIn: signed.length,
    done: done.length,
    pending: pending.length,
    signedOut: signedOut.length,
    pendingIds: pending.map((p) => p.id),
    signedOutIds: signedOut.map((p) => p.id)
  };
}

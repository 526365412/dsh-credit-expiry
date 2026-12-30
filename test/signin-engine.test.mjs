/**
 * 签到引擎的结构性测试。
 *
 * 这里**不打网络**：所有断言都对着源码与纯函数，因为「上游今天到底给不给」
 * 是上游的事，不是测试能钉住的东西。被钉住的是三件事：
 *
 *   1. 四家各自的协议常量（URL / 头 / 路径）与连接插件里实测过的那一份一致；
 *   2. 「今天」的判定、幂等判定、错误分类这些本地逻辑；
 *   3. 状态文档的形状 —— 换一版代码不会把读者的登录状态读错。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'lib', 'signin.js'), 'utf8');
const hostSrc = readFileSync(join(here, '..', 'lib', 'index.js'), 'utf8');
const clientSrc = readFileSync(join(here, '..', 'lib', 'client.js'), 'utf8');

function bodyOf(name) {
  const stripped = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const at = stripped.indexOf('function ' + name + '(');
  assert.notEqual(at, -1, 'missing function ' + name);
  let depth = 0;
  let i = stripped.indexOf('{', at);
  const start = i;
  for (; i < stripped.length; i += 1) {
    if (stripped[i] === '{') depth += 1;
    else if (stripped[i] === '}') {
      depth -= 1;
      if (depth === 0) return stripped.slice(start, i + 1);
    }
  }
  throw new Error('unbalanced braces in ' + name);
}

/** 找一个函数的函数体：export / async / 普通三种写法都认，因为这几个 probe 函数
 *  对内不对外，本来就不该为了测试而改成导出。 */
function exportedBody(name) {
  const candidates = [
    'export async function ' + name + '(',
    'export function ' + name + '(',
    'async function ' + name + '(',
    'function ' + name + '('
  ];
  let at = -1;
  for (const needle of candidates) {
    at = src.indexOf(needle);
    if (at >= 0) break;
  }
  assert.notEqual(at, -1, 'missing function ' + name);
  let depth = 0;
  let i = src.indexOf('{', at);
  const start = i;
  for (; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('unbalanced braces in ' + name);
}

/* ---------- 1. 四家协议常量 ---------- */

test('signin: 四家平台与顺序固定', () => {
  assert.match(src, /SIGNIN_PROVIDERS = \['wb', 'tr', 'mm', 'qd'\]/);
});

test('signin: WorkBuddy 走 billing 的 checkin 两个端点', () => {
  const body = exportedBody('wbStatus') + exportedBody('wbClaim');
  assert.match(body, /checkin-activity-status/, '状态端点');
  assert.match(body, /daily-checkin/, '领取端点');
  assert.match(src, /WB_BILLING = \{ cn: 'https:\/\/www\.codebuddy\.cn'/, '国内计费域');
});

test('signin: Trae 用 Cloud-IDE-JWT 与 checkin_credits 两个端点', () => {
  const h = bodyOf('traeHeaders');
  assert.match(h, /'Cloud-IDE-JWT ' \+ cred\.accessToken/);
  const body = exportedBody('traeStatus') + exportedBody('traeClaim');
  assert.match(body, /checkin_credits\/status/);
  assert.match(body, /checkin_credits\/claim/);
});

test('signin: Trae 的设备号必须是 16 位纯数字', () => {
  const body = bodyOf('traeDeviceId');
  assert.match(body, /\^\\d\{16\}\$/, '先认已存的 16 位号');
  assert.match(body, /1000000000000000n/, '派生也落在这个区间');
  assert.match(body, /9000000000000000n/);
});

test('signin: MiniMax 签到必须带 timezone_id', () => {
  const body = exportedBody('mmStatus') + exportedBody('mmClaim');
  assert.match(body, /timezone_id=/);
  assert.match(body, /timezone_id=' \+ encodeURIComponent/, '要编码');
  const tz = bodyOf('tzId');
  assert.match(tz, /resolvedOptions\(\)\.timeZone/);
  assert.match(tz, /Asia\/Shanghai/, '取不到要有兜底');
});

test('signin: MiniMax 用设备码 + PKCE，不碰密码', () => {
  const start = exportedBody('loginStart');
  assert.match(start, /oauth2\/device\/code|\/oauth2\/device\/code/);
  assert.match(start, /code_challenge_method: 'S256'/);
  assert.match(src, /randomBytes\(32\)\.toString\('base64url'\)/, 'verifier 是 43 字符熵');
  const poll = exportedBody('loginPoll');
  assert.match(poll, /urn:ietf:params:oauth:grant-type:device_code/);
  assert.match(poll, /authorization_pending/, '未授权是 pending 不是错误');
  assert.doesNotMatch(src, /password/i, '整份代码里不该出现密码字段');
});

test('signin: Qoder 签到走 sash 的 campaigns 面', () => {
  const body = exportedBody('qoderStatus') + exportedBody('qoderClaim');
  assert.match(body, /\/sash\/api\/v1\/me\/campaigns/);
  assert.match(body, /CLAIM_BENEFIT/, '每日签到在活动里是这一种 actionType');
  assert.match(src, /\/claim'/, '领取是这个路径的子路径');
  /* 路径里没有「签到」二字，这是上游的形状，注释里说清楚了。 */
  assert.doesNotMatch(body, /\/signin|\/checkin/, 'Qoder 没有 signin/checkin 路径');
});

test('signin: Qoder cosy 签名的常量与实测一致', () => {
  assert.match(src, /COSY_APPCODE = 'cosy'/);
  assert.match(src, /d2FyLCB3YXIgbmV2ZXIgY2hhbmdlcw==/, '签名密钥');
  assert.match(src, /'1\.1\.69'/, 'cosy-version');
  assert.match(src, /machineToken/, '设备指纹三件套');
  assert.match(src, /md5Hex\(COSY_APPCODE \+ '&' \+ COSY_SECRET \+ '&' \+ date\)/, '旧式签名');
});

/* ---------- 2. 本地逻辑 ---------- */

test('signin: 「今天」按北京时间，不按 UTC', () => {
  const body = bodyOf('bjDay');
  assert.match(body, /8 \* 3600 \* 1000/, 'UTC+8');
  assert.match(body, /slice\(0, 10\)/);
});

test('signin: 自动签到一天只跑一次，且到点才跑', () => {
  const body = exportedBody('runAutoCheckin');
  assert.match(body, /state\.auto\.enabled === false/, '开关');
  assert.match(body, /lastRunDay === day/, '一天一次');
  assert.match(body, /hour < \(Number\(state\.auto\.hour\)/, '到点才跑');
});

test('signin: 已签到的跳过，没活动的不算失败', () => {
  const body = exportedBody('runAutoCheckin');
  assert.match(body, /before\.checkedIn/);
  assert.match(body, /status: 'already'/);
  assert.match(body, /noActivity/, '上游没下发活动');
  assert.match(body, /status: 'no-activity'/);
});

test('signin: 四家串行，不并发打上游', () => {
  const body = exportedBody('runAutoCheckin');
  assert.match(body, /for \(const id of SIGNIN_PROVIDERS\)/, '顺序跑');
  assert.match(body, /setTimeout\(resolve, 400\)/, '之间留间隔');
});

test('signin: 手动「立即全部签到」不动自动签到的设置', () => {
  const body = exportedBody('runManualCheckin');
  assert.doesNotMatch(body, /lastRunDay/, '不该写今天已跑');
  assert.doesNotMatch(body, /auto\.enabled/, '不该改开关');
  assert.doesNotMatch(body, /saveSigninState/, '不该落盘任何设置');
  assert.match(body, /manual: true/);
  assert.match(body, /for \(const id of SIGNIN_PROVIDERS\)/, '同样串行');
});

test('signin: 未登录与读不到分开报', () => {
  const body = exportedBody('checkProvider');
  assert.match(body, /status: 'signed-out'/);
  assert.match(body, /status: 'error'/);
  assert.match(body, /needsLogin/);
});

test('signin: Trae 的 9095 是「已领过」不是失败', () => {
  const body = exportedBody('traeClaim');
  assert.match(body, /code === 9095/);
  assert.match(body, /already: true/);
});

test('signin: MiniMax 的 claim_result 2 是「已领过」', () => {
  const body = exportedBody('mmClaim');
  assert.match(body, /already: result === 2/);
});

test('signin: Qoder 没有可领活动与领取失败分开', () => {
  const body = exportedBody('qoderClaim');
  assert.match(body, /noActivity: true/);
  assert.match(body, /status === 409/, '409 是幂等，不是错');
});

test('signin: 上游拒绝时给出「需要重新登录」而不是静默', () => {
  const body = bodyOf('needsLogin');
  assert.match(body, /凭据/);
  assert.match(body, /401/);
  assert.match(body, /403/);
});

/* ---------- 3. 状态文档 ---------- */

test('signin: 状态文档在 storages/credit-expiry 下，不进导出', () => {
  assert.match(exportedBody('signinStatePath'), /signin\.json/);
  const dir = bodyOf('storageDir');
  assert.match(dir, /'storages', 'credit-expiry'/);
});

test('signin: 读状态时逐字段兜底，坏文档不会让面板崩', () => {
  const body = exportedBody('loadSigninState');
  assert.match(body, /EMPTY_STATE\(\)/);
  assert.match(body, /typeof raw\.accounts === 'object'/);
  assert.match(body, /Math\.max\(0, Math\.min\(23/, 'hour 夹在 0–23');
});

test('signin: 写状态是原子的（临时文件 + rename）', () => {
  const body = bodyOf('writeJsonAtomic');
  assert.match(body, /\.tmp/);
  assert.match(body, /rename/);
});

test('signin: 凭据优先复用连接插件的，没有才用自己的', () => {
  const body = exportedBody('credentialFor');
  assert.match(body, /readWorkbuddyCredential/);
  assert.match(body, /readTraeCredential/);
  assert.match(body, /readMinimaxCredential/);
  assert.match(body, /readQoderCredential/);
  assert.match(body, /state\.accounts/, '自己存的那份');
});

test('signin: 只读连接插件的凭据，绝不写回', () => {
  assert.doesNotMatch(src, /writeFile\([^)]*\.trae-auth/, '不写 Trae 的凭据文件');
  assert.doesNotMatch(src, /writeFile\([^)]*\.qoder-accounts/, '不写 Qoder 的凭据文件');
  assert.doesNotMatch(src, /writeFile\([^)]*workbuddy-vault/, '不写 WorkBuddy 的 vault');
});

test('signin: 摘要能分出待办与未登录', () => {
  const body = exportedBody('summarizeSignin');
  assert.match(body, /pendingIds/);
  assert.match(body, /signedOutIds/);
  assert.match(body, /noActivity/, '没活动不算待办');
});

/* ---------- 4. 宿主接线 ---------- */

test('host: 签到路由挂上了，且只有 POST 能写', () => {
  assert.match(hostSrc, /tail !== '\/signin'/, '白名单');
  assert.match(hostSrc, /action === 'claim'/, '领取');
  assert.match(hostSrc, /action === 'claim-all'/);
  assert.match(hostSrc, /action === 'login-start'/);
  assert.match(hostSrc, /action === 'login-poll'/);
  assert.match(hostSrc, /action === 'login-manual'/);
  assert.match(hostSrc, /action === 'logout'/);
  assert.match(hostSrc, /action === 'config'/);
});

test('host: /data 里带上签到，且有缓存', () => {
  assert.match(hostSrc, /payload\.signin = await signinPromise/);
  assert.match(hostSrc, /readSigninCached\(false\)/, '全量读取提前并发发起签到读取');
  assert.match(hostSrc, /if \(!force && lastSigninCache && Date\.now\(\) - lastSigninAt <= SIGNIN_TTL_MS\)/, '走 3 分钟缓存');
  assert.match(hostSrc, /SIGNIN_TTL_MS = 3 \* 60 \* 1000/);
  assert.match(hostSrc, /lastSigninCache = null/, '领取/登录后清缓存');
});

test('host: 自动签到挂在宿主定时器上，不依赖连接插件', () => {
  assert.match(hostSrc, /setInterval\(\(\) => \{[\s\S]{0,400}runAutoCheckin/);
  assert.match(hostSrc, /signinTimer\.unref/);
});

/* ---------- 5. 客户端 ---------- */

test('client: 签到面板是独立区块，可在设置里关掉', () => {
  assert.match(clientSrc, /function CheckinPanel/);
  assert.match(clientSrc, /id: 'checkin'/, '区块开关');
  assert.match(clientSrc, /checkin: true/, '默认开');
});

test('client: 引擎那份优先于连接插件那份', () => {
  const at = clientSrc.indexOf('function checkinRows');
  assert.ok(at > 0);
  const body = clientSrc.slice(at, at + 3200);
  assert.match(body, /engineRows\(data, p\)\.forEach/, '先算引擎的');
  assert.match(body, /engine\[row\.id\] = row/, '引擎的进 engine 表');
  assert.match(body, /var row = engine\[id\] \|\| connector\[id\]/, '引擎优先，连接插件补空位');
  assert.match(body, /row\.state === 'signed-out' && connector\[row\.id\]/, '未登录不盖掉连接插件的好数据');
});

test('client: 未登录算待办，没活动不算', () => {
  const at = clientSrc.indexOf('function checkinOutstanding');
  const body = clientSrc.slice(at, at + 500);
  assert.match(body, /'pending' \|\| r\.state === 'signed-out'/);
  assert.doesNotMatch(body, /blocked/, 'blocked 不该被算成待办');
});

test('client: 登录弹层三种形态都画了', () => {
  assert.match(clientSrc, /function LoginBox/);
  assert.match(clientSrc, /kind === 'device-code'/);
  assert.match(clientSrc, /kind === 'browser'/);
  assert.match(clientSrc, /kind === 'manual'/);
});

test('client: Trae / Qoder 如实说没有扫码，不假装有', () => {
  assert.match(clientSrc, /Trae 的登录态由 Trae IDE 自己维护/);
  assert.match(clientSrc, /Qoder 没有扫码登录/);
});

test('client: 领取按钮只在真的能领时出现', () => {
  const at = clientSrc.indexOf('function CheckinPanel');
  const body = clientSrc.slice(at, at + 9000);
  assert.match(body, /row\.state === 'pending' \? h\('button'/);
});

test('client: 自动签到的时间可以在面板上改，不用去翻设置文件', () => {
  assert.match(clientSrc, /setAuto\(\{ hour: Number\(e\.target\.value\) \}\)/, '选时间就写进配置');
  assert.match(clientSrc, /action=config/);
  const at = clientSrc.indexOf("t('到点')");
  assert.ok(at > 0, '小时选择器应在自动签到那一行');
  /* 选项要是个真下拉，不是一段文字。 */
  const around = clientSrc.slice(at, at + 900);
  assert.match(around, /h\('select'/);
  assert.match(around, /h\('option'/);
});

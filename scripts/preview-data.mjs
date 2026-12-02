/**
 * 把真实上游数据跑一遍宿主 normalize，写成预览用的 data.js。
 * 只为本机看版式，不参与构建，也不读任何凭据。
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { normalizeQoder, normalizeTrae } from '../lib/index.js';

const H = process.env.USERPROFILE + '\\.dsh\\';
const j = (p) => JSON.parse(readFileSync(H + p, 'utf8'));
const get = async (p) => (await fetch('http://127.0.0.1:10302/plugins/' + p)).json();

const qdUsage = await get('dsh-connect-qoder/usage');
const trUsage = await get('dsh-connect-trae/usage');
const wbUsage = await get('dsh-connect-workbuddy/usage');
const mmUsage = await get('dsh-connect-minimaxcode/status');

let qdBatches = null;
try {
  const pool = j('.qoder-pool.cn.json');
  qdBatches = pool.credits[qdUsage.accountId] || null;
} catch { /* 没有池文件就按无批次处理 */ }

/* WorkBuddy：normalizeWorkbuddy 没导出，按它的字段顺序内联一份等价物 */
const wbPackages = (wbUsage.credits && wbUsage.credits.packages) || [];
const wbMonthly = wbPackages.filter((p) => p && p.monthly);
const wbSubscription = wbMonthly.length ? {
  cycle: 'monthly',
  label: wbMonthly[0].packageName || wbMonthly[0].name || '周期额度',
  remain: wbMonthly.reduce((s, p) => s + (Number(p.remain) || 0), 0),
  size: wbMonthly.reduce((s, p) => s + (Number(p.size) || 0), 0),
  resetAtMs: wbMonthly[0].cycleRefreshMs || null,
  expiresAtMs: null
} : null;
const ci = wbUsage.checkin;
const wb = {
  status: wbUsage.status,
  accountName: wbUsage.accountName || '',
  total: Number(wbUsage.credits.total) || 0,
  consumed: wbPackages.reduce((s, p) => s + Math.max(0, (Number(p.size) || 0) - (Number(p.remain) || 0)), 0),
  packages: wbPackages.map((p) => ({
    name: p.packageName || p.name || '积分包',
    remain: Number(p.remain) || 0,
    size: Number(p.size) || 0,
    expiresAtMs: p.expiresAtMs || null,
    monthly: !!p.monthly,
    resetAtMs: p.cycleRefreshMs || null
  })),
  subscription: wbSubscription,
  checkin: ci ? {
    supported: true,
    state: ci.todayCheckedIn ? 'done' : 'pending',
    checkedIn: !!ci.todayCheckedIn,
    amount: Number(ci.todayCredit) || Number(ci.dailyCredit) || 0,
    streakDays: Number(ci.streakDays) || 0,
    autoCheckin: !!(wbUsage.pool && wbUsage.pool.autoCheckin),
    scopeDone: wbUsage.pool && wbUsage.pool.autoCheckinToday ? wbUsage.pool.autoCheckinToday.done : null,
    scopeTotal: wbUsage.pool && wbUsage.pool.autoCheckinToday ? wbUsage.pool.autoCheckinToday.total : null,
    lastError: null,
    deviceBlocked: false
  } : null,
  daily: wbUsage.pool ? {
    growthRedeem: wbUsage.pool.growthRedeemToday ? {
      enabled: wbUsage.pool.growthRedeem !== false,
      done: wbUsage.pool.growthRedeemToday.done,
      total: wbUsage.pool.growthRedeemToday.total,
      complete: wbUsage.pool.growthRedeemToday.done >= wbUsage.pool.growthRedeemToday.total
    } : null,
    growthActivity: wbUsage.pool.growthActivityToday ? {
      enabled: wbUsage.pool.growthActivity !== false,
      done: wbUsage.pool.growthActivityToday.done,
      total: wbUsage.pool.growthActivityToday.total,
      complete: wbUsage.pool.growthActivityToday.done >= wbUsage.pool.growthActivityToday.total
    } : null
  } : null,
  tokenExpiresAtMs: wbUsage.tokenExpiresAtMs || null,
  accounts: []
};

/* MiniMax：批次 + 差额对账那条 */
const mmCredits = mmUsage.credits || {};
const mmUpcoming = Array.isArray(mmCredits.upcoming) ? mmCredits.upcoming : [];
const mmTotal = Number(mmCredits.total) || 0;
const mmLots = mmUpcoming.map((l) => ({ amount: Number(l.amount) || 0, expiresAtMs: l.expireAtMs || null }));
const listed = mmLots.reduce((s, l) => s + l.amount, 0);
if (mmTotal - listed > 0.001) mmLots.push({ amount: mmTotal - listed, expiresAtMs: null, unlisted: true });
const si = mmUsage.signin || {};
const mm = {
  status: mmUsage.state || mmUsage.status || null,
  accountName: mmUsage.accountName || '',
  total: mmTotal,
  listedTotal: listed,
  consumed: Number(mmCredits.consumed) || 0,
  lots: mmLots,
  expiresAtMs: mmCredits.nextExpiryAtMs || null,
  plan: mmUsage.plan && typeof mmUsage.plan === 'object' ? {
    active: !!mmUsage.plan.active,
    tier: mmUsage.plan.tier || null,
    expiresAtMs: mmUsage.plan.expiresAtMs || null
  } : null,
  checkin: si.today ? {
    supported: true,
    state: si.today.claimed ? 'done' : 'pending',
    checkedIn: !!si.today.claimed,
    amount: Number(si.today.points) || 0,
    cycleAmount: Number(si.cyclePoints) || 0,
    cycleDone: (si.days || []).filter((d) => d.status === 3).length,
    cycleTotal: (si.days || []).length,
    streakDays: 0,
    autoCheckin: !!si.autoCheckin,
    scopeDone: null,
    scopeTotal: null,
    lastError: null,
    deviceBlocked: false
  } : null
};

const data = {
  updatedAt: Date.now(),
  status: 'ok',
  wb,
  tr: normalizeTrae(trUsage),
  mm,
  qd: normalizeQoder(qdUsage, qdBatches),
  db: { status: 'error', plan: null, windows: [], subscription: null, error: '未装 dsh-connect-doubao' },
  cx: { status: 'error' },
  ms: { status: 'ok', balance: null, maxBudget: null },
  keys: [],
  usage: {
    burn: {}, burnDays: 0, pools: {},
    daily: [], totals: {}, sessions: [], providers: []
  },
  history: { months: [] },
  sourceStatus: { wb: { state: 'ok' }, tr: { state: 'ok' }, mm: { state: 'ok' }, qd: { state: 'ok' } },
  errors: []
};

mkdirSync('.preview', { recursive: true });
writeFileSync('.preview/data.js', 'window.__PREVIEW_DATA__ = ' + JSON.stringify(data, null, 2) + ';\n');
console.log('wb', wb.total, '| tr', data.tr.total, '| mm', mm.total, '| qd', data.qd.total);
console.log('checkin:', [wb.checkin && wb.checkin.state, data.tr.checkin && data.tr.checkin.state, mm.checkin && mm.checkin.state, data.qd.checkin && data.qd.checkin.state].join(' / '));

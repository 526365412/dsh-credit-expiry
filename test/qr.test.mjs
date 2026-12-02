/**
 * QR 编码器的正确性校验：拿本机 DSH 自带的 `qrcode` 包当基准，逐模块比对。
 *
 * 交付物里不依赖它（`lib/qr.js` 是自带的），所以这个包**只在测试里**出现；
 * 它不在本仓库的 devDependencies 里，取不到时整组跳过——那样的机器上跑
 * `npm test` 仍然是绿的，只是少一层校验。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { encodeQr } from '../lib/qr.js';

const require = createRequire(import.meta.url);

function loadOracle() {
  for (const base of [
    'C:/Users/user/.dsh/profiles/desktop/node_modules/qrcode',
    'qrcode'
  ]) {
    try {
      return require(base);
    } catch { /* 试下一个 */ }
  }
  return null;
}

const oracle = loadOracle();

const SAMPLES = [
  'https://account.minimax.cn/oauth-authorize?user_code=5UWC-C4YB',
  'https://www.codebuddy.cn/login?platform=workbuddy&state=d5d65f9e-1f2a-4c3b-9a1e-8b7c6d5e4f30',
  'A',
  'pt-kHMvXQ2nJ8sLdR4tYbWcEzFgHuIkOlPa',
  'https://qoder.com.cn/console/personal-access-token',
  'x'.repeat(60),
  'y'.repeat(120),
  'z'.repeat(180)
];

test('qr: 与 qrcode 包逐模块一致', { skip: oracle === null ? 'qrcode 包不可用' : false }, async () => {
  for (const text of SAMPLES) {
    const mine = encodeQr(text);
    /* 必须显式指定 byte 模式：qrcode 的自动分段会把大写串切成字母数字段，
       版本一样但码字流不同，比对就没意义了。 */
    const theirs = oracle.create([{ data: text, mode: 'byte' }], {
      errorCorrectionLevel: 'M',
      maskPattern: mine.mask
    });
    assert.equal(mine.version, theirs.version, '版本不一致：' + text.slice(0, 24));
    assert.equal(mine.size, theirs.modules.size, '尺寸不一致：' + text.slice(0, 24));
    let diff = 0;
    for (let y = 0; y < mine.size; y += 1) {
      for (let x = 0; x < mine.size; x += 1) {
        const a = mine.cells[y][x] === 1;
        const b = theirs.modules.get(y, x) === 1;
        if (a !== b) diff += 1;
      }
    }
    assert.equal(diff, 0, text.slice(0, 24) + ' 有 ' + diff + ' 个模块不一致（mask ' + mine.mask + '）');
  }
});

/**
 * 掩码是「从 8 个都合法的编码里挑一个」——挑哪个都能扫。所以这里不比对
 * 「挑了哪一个」（那是惩罚分细节，差一分就换一个，没有对错），而是比对
 * **每一个**掩码下我的矩阵与基准是否逐模块相同：那才是真正会读错的东西
 * （掩码函数、格式信息串、格式信息落位）。
 */
test('qr: 八个掩码下的编码都与 qrcode 一致', { skip: oracle === null ? 'qrcode 包不可用' : false }, () => {
  for (const text of SAMPLES) {
    const probe = encodeQr(text);
    for (let mask = 0; mask < 8; mask += 1) {
      const theirs = oracle.create([{ data: text, mode: 'byte' }], {
        errorCorrectionLevel: 'M',
        maskPattern: mask
      });
      const mine = encodeQr(text, { mask: mask });
      assert.equal(mine.size, theirs.modules.size, text.slice(0, 24) + ' 尺寸不一致');
      let diff = 0;
      for (let y = 0; y < mine.size; y += 1) {
        for (let x = 0; x < mine.size; x += 1) {
          if ((mine.cells[y][x] === 1) !== (theirs.modules.get(y, x) === 1)) diff += 1;
        }
      }
      assert.equal(diff, 0, text.slice(0, 24) + ' 在 mask ' + mask + ' 下有 ' + diff + ' 个模块不一致');
    }
    assert.ok(probe.version >= 1);
  }
});

test('qr: 短文本落在版本 1–2，长文本自动升版本', () => {
  assert.ok(encodeQr('A').version <= 2);
  const long = encodeQr('y'.repeat(120));
  assert.ok(long.version > 4, '120 字节应该升到版本 5 以上，实际 ' + long.version);
  assert.ok(long.size > 25);
});

test('qr: 超长文本给出明确错误，不产出半个矩阵', () => {
  assert.throws(() => encodeQr('z'.repeat(400)), /太长/);
});

test('qr: 三个定位图案都在（扫描器靠它认方向）', () => {
  const qr = encodeQr('https://account.minimax.cn/x');
  const corner = (ox, oy) => {
    for (let dy = 0; dy < 7; dy += 1) {
      for (let dx = 0; dx < 7; dx += 1) {
        const on = dx === 0 || dx === 6 || dy === 0 || dy === 6
          || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
        assert.equal(qr.cells[oy + dy][ox + dx] === 1, on, '定位图案 (' + ox + ',' + oy + ') 的 (' + dx + ',' + dy + ')');
      }
    }
  };
  corner(0, 0);
  corner(qr.size - 7, 0);
  corner(0, qr.size - 7);
});

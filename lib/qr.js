/**
 * 一个够用的 QR 码编码器（byte 模式，版本 1–10，纠错级 M）。
 *
 * 为什么自己写而不是引依赖：这个插件的 `files` 里只有 `lib/`，装到别人机器上的
 * 时候不会带 `node_modules`。为了一个「把授权链接画成方块」的功能去加运行时依赖，
 * 换来的是安装体积和一次可能装不上的风险 —— 而 QR 的规范是死的，代码不会漂。
 *
 * 只做 byte 模式：三条授权链接都是 UTF-8 的 ASCII URL，没有数字/字母数字模式的
 * 收益，也没有汉字要落进 QR 的偏门。
 *
 * 校验方式见 test/qr.test.mjs：拿 qrcode 这个包（本机 DSH 自带的，仅测试用）当
 * 基准，逐模块比对，覆盖版本 1–10 × 若干长度。生成器算错一个掩码或一个对齐
 * 图案，比对立刻红。
 */

/* 纠错级 M 的容量表：[版本] = { dataCodewords, ecCodewordsPerBlock, blocks }。
   注意 8–10 的块数不是「数据码字除以一个整数」猜出来的：规范里 v8-M 是
   2×(60,38)+2×(61,39)，v9-M 是 3×(58,36)+2×(59,37)，v10-M 是 4×(69,43)+1×(70,44)。
   块数写少了，交织顺序就全错 —— 码看起来还是黑白方块，扫出来是乱码。 */
const M_SPEC = {
  1: { data: 16, ec: 10, blocks: 1 },
  2: { data: 28, ec: 16, blocks: 1 },
  3: { data: 44, ec: 26, blocks: 1 },
  4: { data: 64, ec: 18, blocks: 2 },
  5: { data: 86, ec: 24, blocks: 2 },
  6: { data: 108, ec: 16, blocks: 4 },
  7: { data: 124, ec: 18, blocks: 4 },
  8: { data: 154, ec: 22, blocks: 4 },
  9: { data: 182, ec: 22, blocks: 5 },
  10: { data: 216, ec: 26, blocks: 5 }
};

/* 每个版本的对齐图案中心坐标（规范表）。 */
const ALIGN = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50]
};

/* 纠错级 + 掩码的格式信息串（15 位），下标是掩码号。M 级的前 5 位固定。 */
const FORMAT_M = [
  '101010000010010', '101000100100101', '101111001111100', '101101101001011',
  '100010111111001', '100000011001110', '100111110010111', '100101010100000'
];

/* 版本信息是 18 位整数，按 LSB 序写进两个 6×3 块（不是按字符串的 MSB 序 ——
   写反了模块位置对、每个模块的值错，扫不出内容却看起来「差不多」。 */
const VERSION_VALUE = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };

const EC_LEVEL_BITS = '00'; /* M */

function utf8Bytes(text) {
  return Array.from(Buffer.from(String(text), 'utf8'));
}

/** 版本 1–10 里第一个装得下这么多字节的版本。装不下就返回 null。 */
function pickVersion(byteLength) {
  for (let v = 1; v <= 10; v += 1) {
    const spec = M_SPEC[v];
    const header = 4 + (v <= 9 ? 8 : 16);
    const capacityBits = spec.data * 8;
    if (header + byteLength * 8 <= capacityBits) return v;
  }
  return null;
}

/* ---------------- 位流 ---------------- */

function BitBuffer() {
  const bits = [];
  return {
    push(value, length) {
      for (let i = length - 1; i >= 0; i -= 1) bits.push((value >> i) & 1);
    },
    pushBits(list) {
      for (const bit of list) bits.push(bit);
    },
    get length() { return bits.length; },
    toBytes() {
      const out = [];
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let j = 0; j < 8; j += 1) byte = (byte << 1) | (bits[i + j] || 0);
        out.push(byte);
      }
      return out;
    }
  };
}

/* ---------------- Reed-Solomon ---------------- */

const EXP = new Array(512);
const LOG = new Array(256);
(function initGf() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
}());

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, degree) {
  const gen = rsGenerator(degree);
  const out = new Array(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ out[0];
    out.shift();
    out.push(0);
    for (let i = 0; i < degree; i += 1) out[i] ^= gfMul(gen[i + 1], factor);
  }
  return out;
}

/* ---------------- 矩阵 ---------------- */

function makeMatrix(size) {
  const cells = [];
  for (let y = 0; y < size; y += 1) cells.push(new Array(size).fill(null));
  return cells;
}

function placeFinder(cells, ox, oy) {
  for (let dy = -1; dy <= 7; dy += 1) {
    for (let dx = -1; dx <= 7; dx += 1) {
      const x = ox + dx;
      const y = oy + dy;
      if (x < 0 || y < 0 || y >= cells.length || x >= cells.length) continue;
      const inBox = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
      const dark = inBox && (dx === 0 || dx === 6 || dy === 0 || dy === 6
        || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
      cells[y][x] = dark ? 1 : 0;
    }
  }
}

function placeAlignment(cells, version) {
  const centers = ALIGN[version];
  if (!centers.length) return;
  const n = centers.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      /* 只有与三个定位图案重合的那三处要跳过（按序号判，不按距离判 ——
         版本 4 起右下角内侧那个必须画，少了会缺角）。 */
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      const cy = centers[i];
      const cx = centers[j];
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          cells[cy + dy][cx + dx] = ring === 1 ? 0 : 1;
        }
      }
    }
  }
}

function placeTiming(cells) {
  for (let i = 8; i < cells.length - 8; i += 1) {
    const dark = i % 2 === 0 ? 1 : 0;
    if (cells[6][i] === null) cells[6][i] = dark;
    if (cells[i][6] === null) cells[i][6] = dark;
  }
}

function reserveFormat(cells) {
  const n = cells.length;
  for (let i = 0; i < 9; i += 1) {
    if (cells[8][i] === null) cells[8][i] = 0;
    if (cells[i][8] === null) cells[i][8] = 0;
  }
  for (let i = 0; i < 8; i += 1) {
    if (cells[8][n - 1 - i] === null) cells[8][n - 1 - i] = 0;
    if (cells[n - 1 - i][8] === null) cells[n - 1 - i][8] = 0;
  }
  cells[n - 8][8] = 1; /* dark module */
}

function placeFormat(cells, mask) {
  const n = cells.length;
  const bits = FORMAT_M[mask].split('').map(Number);
  /* 拷贝 1：沿第 8 行往右到定位图案，再沿第 8 列往上。 */
  for (let i = 0; i <= 5; i += 1) cells[8][i] = bits[i];
  cells[8][7] = bits[6];
  cells[8][8] = bits[7];
  cells[7][8] = bits[8];
  for (let i = 9; i <= 14; i += 1) cells[14 - i][8] = bits[i];
  /* 拷贝 2：位 0–6 沿第 8 列从底部往上 7 格，位 7–14 沿第 8 行最右 8 格。
     两段分别是 7 与 8 格 —— 写成 8 与 7 会让最后一列没有格式信息，扫码器
     仍能读到内容（纠错兜住了那一位），但严格比对会差一个模块。 */
  for (let i = 0; i <= 6; i += 1) cells[n - 1 - i][8] = bits[i];
  for (let i = 7; i <= 14; i += 1) cells[8][n - 8 + (i - 7)] = bits[i];
  cells[n - 8][8] = 1;
}

function placeVersion(cells, version) {
  if (version < 7) return;
  const value = VERSION_VALUE[version];
  const n = cells.length;
  for (let i = 0; i < 18; i += 1) {
    const bit = (value >> i) & 1;
    const a = Math.floor(i / 3);
    const b = n - 11 + (i % 3);
    cells[a][b] = bit;
    cells[b][a] = bit;
  }
}

/** 数据区的位置表：按规范的两列蛇形从右下往左上走，跳开功能图案。 */
function dataPositions(cells) {
  const n = cells.length;
  const out = [];
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; /* 竖排时序图案那一列跳过 */
    for (let step = 0; step < n; step += 1) {
      const y = upward ? n - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (cells[y][x] === null) out.push([x, y]);
      }
    }
    upward = !upward;
  }
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
];

function penalty(cells) {
  const n = cells.length;
  let score = 0;
  const runScore = (line) => {
    let total = 0;
    let run = 1;
    for (let i = 1; i < line.length; i += 1) {
      if (line[i] === line[i - 1]) run += 1;
      else { if (run >= 5) total += 3 + (run - 5); run = 1; }
    }
    if (run >= 5) total += 3 + (run - 5);
    return total;
  };
  for (let y = 0; y < n; y += 1) score += runScore(cells[y]);
  for (let x = 0; x < n; x += 1) score += runScore(cells.map((row) => row[x]));
  for (let y = 0; y < n - 1; y += 1) {
    for (let x = 0; x < n - 1; x += 1) {
      const v = cells[y][x];
      if (v === cells[y][x + 1] && v === cells[y + 1][x] && v === cells[y + 1][x + 1]) score += 3;
    }
  }
  const finder = [1, 0, 1, 1, 1, 0, 1];
  const matches = (line, at) => {
    for (let i = 0; i < 7; i += 1) if (line[at + i] !== finder[i]) return false;
    return true;
  };
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x + 7 <= n; x += 1) {
      if (matches(cells[y], x)) {
        const before = x >= 4 && cells[y].slice(x - 4, x).every((v) => v === 0);
        const after = x + 11 <= n && cells[y].slice(x + 7, x + 11).every((v) => v === 0);
        if (before || after) score += 40;
      }
    }
  }
  for (let x = 0; x < n; x += 1) {
    const col = cells.map((row) => row[x]);
    for (let y = 0; y + 7 <= n; y += 1) {
      if (matches(col, y)) {
        const before = y >= 4 && col.slice(y - 4, y).every((v) => v === 0);
        const after = y + 11 <= n && col.slice(y + 7, y + 11).every((v) => v === 0);
        if (before || after) score += 40;
      }
    }
  }
  let dark = 0;
  for (const row of cells) for (const v of row) if (v) dark += 1;
  const percent = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;
  return score;
}

/**
 * 把文本编成 QR 模块矩阵。
 *
 * @param {string} text
 * @param {{ mask?: number }} [options] 指定掩码（测试用；不给就按惩罚分挑）。
 * @returns {{ size: number, cells: number[][], version: number, mask: number }}
 *   cell 为 1 是深色。
 */
export function encodeQr(text, options) {
  const opts = options || {};
  const forcedMask = Number.isInteger(opts.mask) && opts.mask >= 0 && opts.mask <= 7 ? opts.mask : null;
  const bytes = utf8Bytes(text);
  const version = pickVersion(bytes.length);
  if (version === null) throw new Error('文本太长，超出版本 10 的容量');
  const spec = M_SPEC[version];

  const bits = BitBuffer();
  bits.push(0b0100, 4); /* byte 模式 */
  bits.push(bytes.length, version <= 9 ? 8 : 16);
  for (const byte of bytes) bits.push(byte, 8);

  const capacityBits = spec.data * 8;
  /* 结束符最多 4 位，然后补到字节边界。 */
  const terminator = Math.min(4, capacityBits - bits.length);
  bits.push(0, terminator);
  while (bits.length % 8 !== 0) bits.push(0, 1);
  const padBytes = [0xec, 0x11];
  let padIndex = 0;
  while (bits.length < capacityBits) {
    bits.push(padBytes[padIndex % 2], 8);
    padIndex += 1;
  }

  const dataBytes = bits.toBytes().slice(0, spec.data);
  const totalBlocks = spec.blocks;
  const perBlock = Math.floor(spec.data / totalBlocks);
  const longBlocks = spec.data % totalBlocks;
  const blocks = [];
  let cursor = 0;
  for (let i = 0; i < totalBlocks; i += 1) {
    const size = perBlock + (i >= totalBlocks - longBlocks ? 1 : 0);
    const chunk = dataBytes.slice(cursor, cursor + size);
    cursor += size;
    blocks.push({ data: chunk, ec: rsRemainder(chunk, spec.ec) });
  }
  /* 交织：先按列取每个块的数据码字，再按列取纠错码字。 */
  const interleaved = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i += 1) {
    for (const block of blocks) if (i < block.data.length) interleaved.push(block.data[i]);
  }
  for (let i = 0; i < spec.ec; i += 1) {
    for (const block of blocks) interleaved.push(block.ec[i]);
  }

  const size = 17 + 4 * version;
  const base = makeMatrix(size);
  placeFinder(base, 0, 0);
  placeFinder(base, size - 7, 0);
  placeFinder(base, 0, size - 7);
  placeAlignment(base, version);
  placeTiming(base);
  reserveFormat(base);
  placeVersion(base, version);

  /* 把码字按蛇形顺序写进数据区。 */
  const positions = dataPositions(base);
  const stream = [];
  for (const byte of interleaved) for (let i = 7; i >= 0; i -= 1) stream.push((byte >> i) & 1);
  const filled = base.map((row) => row.slice());
  for (let i = 0; i < positions.length; i += 1) {
    const [x, y] = positions[i];
    filled[y][x] = stream[i] === undefined ? 0 : stream[i];
  }

  /* 选惩罚分最低的掩码；调用方指定了就只编那一个。 */
  let best = null;
  for (let mask = 0; mask < 8; mask += 1) {
    if (forcedMask !== null && mask !== forcedMask) continue;
    const candidate = filled.map((row) => row.slice());
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (base[y][x] !== null) continue; /* 功能图案不参与掩码 */
        if (MASKS[mask](x, y)) candidate[y][x] ^= 1;
      }
    }
    placeFormat(candidate, mask);
    const score = penalty(candidate);
    if (!best || score < best.score) best = { score, cells: candidate, mask };
  }

  return { size, cells: best.cells, version, mask: best.mask };
}

/** 画成 SVG：一条 path，深色模块都进同一个 d，交给浏览器一次填充。 */
export function qrSvg(text, options) {
  const opts = options || {};
  const qr = encodeQr(text);
  const margin = Number.isFinite(opts.margin) ? opts.margin : 2;
  const size = qr.size + margin * 2;
  let d = '';
  for (let y = 0; y < qr.size; y += 1) {
    let runStart = -1;
    for (let x = 0; x <= qr.size; x += 1) {
      const dark = x < qr.size && qr.cells[y][x] === 1;
      if (dark && runStart < 0) runStart = x;
      if (!dark && runStart >= 0) {
        d += 'M' + (runStart + margin) + ' ' + (y + margin) + 'h' + (x - runStart) + 'v1h-' + (x - runStart) + 'z';
        runStart = -1;
      }
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size
    + '" shape-rendering="crispEdges" width="' + size * 6 + '" height="' + size * 6 + '">'
    + '<rect width="' + size + '" height="' + size + '" fill="#fff"/>'
    + '<path d="' + d + '" fill="#000"/></svg>';
}

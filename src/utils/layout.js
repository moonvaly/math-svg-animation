/**
 * layout.js — 布局系统
 *
 * 在 800×500 画布上自动计算元素位置。
 * 所有函数只返回坐标数据（纯计算），不操作 DOM。
 */

export const CANVAS_W = 800;
export const CANVAS_H = 500;

// ── 默认布局区域（留出边距）──
const DEFAULT_AREA = { x: 60, y: 60, w: 680, h: 380 };

/**
 * 网格布局 —— 将 N 个元素均匀排布在指定矩形区域
 *
 * @param {number} count
 * @param {object} [area]  { x, y, w, h }
 * @param {object} [opts]  { cols, itemSize }
 * @returns {Array<{cx, cy, col, row, index}>}
 */
export function gridLayout(count, area = {}, opts = {}) {
  const { x = 60, y = 80, w = 680, h = 340 } = area;
  const cols = opts.cols || Math.ceil(Math.sqrt(count * (w / h)));
  const rows = Math.ceil(count / cols);

  const cellW = w / cols;
  const cellH = h / rows;

  return Array.from({ length: count }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      cx: x + cellW * col + cellW / 2,
      cy: y + cellH * row + cellH / 2,
      col, row, index: i,
    };
  });
}

/**
 * 单行居中布局 —— 元素沿水平线等间距排列
 *
 * @param {number} count
 * @param {number} [y=250]
 * @param {object} [opts]  { startX, endX }
 * @returns {Array<{cx, cy, index}>}
 */
export function rowLayout(count, y = 250, opts = {}) {
  const { startX = 80, endX = 720 } = opts;
  if (count === 1) return [{ cx: (startX + endX) / 2, cy: y, index: 0 }];
  const step = (endX - startX) / (count - 1);
  return Array.from({ length: count }, (_, i) => ({
    cx: startX + step * i,
    cy: y,
    index: i,
  }));
}

/**
 * 两栏布局 —— 左右两组对比排列（加法/减法常用）
 *
 * @param {number} leftCount
 * @param {number} rightCount
 * @param {object} [opts]  { gap, margin, yCenter }
 * @returns {{ left: Array<{cx,cy}>, right: Array<{cx,cy}>, dividerX: number }}
 */
export function twoGroupLayout(leftCount, rightCount, opts = {}) {
  const {
    gap      = 60,
    margin   = 60,
    yCenter  = 220,
    dotR     = 26,
  } = opts;

  const dividerX = CANVAS_W / 2;
  const leftW    = dividerX - margin - gap / 2;
  const rightW   = CANVAS_W - dividerX - margin - gap / 2;

  function arrangeGroup(count, startX, availW) {
    const maxCols = Math.max(1, Math.floor(availW / (dotR * 2 + 12)));
    const cols    = Math.min(count, maxCols);
    const rows    = Math.ceil(count / cols);
    const gapX    = cols > 1 ? Math.min(60, (availW - dotR * 2) / (cols - 1)) : 0;
    const gapY    = 64;
    const totalH  = (rows - 1) * gapY;
    const totalW  = (cols - 1) * gapX;
    const ox      = startX + (availW - totalW) / 2;
    const oy      = yCenter - totalH / 2;

    return Array.from({ length: count }, (_, i) => ({
      cx: ox + (i % cols) * gapX,
      cy: oy + Math.floor(i / cols) * gapY,
      index: i,
    }));
  }

  return {
    left:     arrangeGroup(leftCount,  margin, leftW),
    right:    arrangeGroup(rightCount, dividerX + gap / 2, rightW),
    dividerX,
  };
}

/**
 * 十位/个位分栏布局（进退位场景）
 *
 * @param {object} [opts]  { unitsCount, dotR, tensBlockSize }
 * @returns {{
 *   dividerX: number,
 *   tensCenter: {x,y},
 *   units: Array<{cx,cy,index}>,
 *   tensLabel: {x,y},
 *   unitsLabel: {x,y}
 * }}
 */
export function placeValueLayout(opts = {}) {
  const {
    unitsCount   = 0,
    dotR         = 26,
    cols         = 5,
  } = opts;

  const dividerX   = CANVAS_W / 2;
  const tensCenter = { x: 200, y: 220 };

  // 个位点：右侧 5 列布局
  const gapX   = 60, gapY = 72;
  const startX = 430, startY = 120;
  const units  = Array.from({ length: unitsCount }, (_, i) => ({
    cx: startX + (i % cols) * gapX,
    cy: startY + Math.floor(i / cols) * gapY,
    index: i,
  }));

  return {
    dividerX,
    tensCenter,
    units,
    tensLabel:  { x: dividerX / 2, y: 36 },
    unitsLabel: { x: dividerX + (CANVAS_W - dividerX) / 2, y: 36 },
  };
}

/**
 * 个位点位置（与 placeValueLayout 一致，可单独使用）
 *
 * @param {number} i - 索引
 * @param {object} [opts] { cols, gapX, gapY, startX, startY }
 * @returns {{cx, cy}}
 */
export function unitPos(i, opts = {}) {
  const { cols = 5, gapX = 60, gapY = 72, startX = 430, startY = 120 } = opts;
  return {
    cx: startX + (i % cols) * gapX,
    cy: startY + Math.floor(i / cols) * gapY,
  };
}

/**
 * 竖式计算布局 —— 对齐数字到位值列
 *
 * @param {number[]} numbers  参与计算的数（如 [27, 45]）
 * @param {string}   operator '+' | '-'
 * @param {object}   [opts]   { cx, startY, digitW, digitH, fontSize }
 * @returns {{
 *   digits:   Array<{ value, x, y, place, row }>,
 *   line:     { x1, y1, x2, y2 },
 *   opSign:   { x, y },
 *   result:   Array<{ value, x, y, place }>,
 *   carries:  Array<{ value, x, y, place }>,
 *   boxWidth: number
 * }}
 */
export function verticalCalcLayout(numbers, operator, opts = {}) {
  const {
    cx       = CANVAS_W / 2,
    startY   = 100,
    digitW   = 60,
    digitH   = 70,
    fontSize = 48,
  } = opts;

  // 最多多少位
  const maxDigits = Math.max(...numbers.map(n => String(n).length));
  const result    = numbers.reduce((acc, n, i) =>
    operator === '+' ? acc + n : i === 0 ? n : acc - n, 0);
  const resultStr = String(Math.abs(result));
  const totalCols = Math.max(maxDigits, resultStr.length) + 1; // +1 留进位空间

  const boxWidth  = totalCols * digitW;
  const leftX     = cx - boxWidth / 2 + digitW; // 留一列给进位

  function placeX(place) {
    // place: 0=个位, 1=十位, 2=百位
    return leftX + (totalCols - 1 - place) * digitW;
  }

  const digits = [];
  numbers.forEach((num, row) => {
    const str = String(num);
    str.split('').reverse().forEach((d, place) => {
      digits.push({
        value: parseInt(d),
        x:     placeX(place),
        y:     startY + row * digitH,
        place, row,
      });
    });
  });

  const lineY = startY + numbers.length * digitH - digitH * 0.2;

  const resultDigits = resultStr.split('').reverse().map((d, place) => ({
    value: parseInt(d),
    x:     placeX(place),
    y:     lineY + digitH * 0.6,
    place,
  }));

  return {
    digits,
    line:    { x1: leftX - digitW, y1: lineY, x2: leftX + (totalCols - 1) * digitW, y2: lineY },
    opSign:  { x: leftX - digitW * 0.5, y: startY + (numbers.length - 1) * digitH },
    result:  resultDigits,
    carries: [], // 由场景自行计算进位位置
    boxWidth,
    placeX,      // 暴露给场景用
  };
}

/**
 * 数轴布局
 *
 * @param {number} min
 * @param {number} max
 * @param {object} [opts]  { y, startX, endX, tickHeight }
 * @returns {{ line, ticks: Array<{value,x,y1,y2}>, labels: Array<{value,x,y}> }}
 */
export function numberLineLayout(min, max, opts = {}) {
  const {
    y         = 280,
    startX    = 80,
    endX      = 720,
    tickHeight = 16,
  } = opts;

  const range = max - min;
  const step  = (endX - startX) / range;

  const ticks = Array.from({ length: range + 1 }, (_, i) => {
    const value = min + i;
    const x     = startX + i * step;
    return { value, x, y1: y - tickHeight / 2, y2: y + tickHeight / 2 };
  });

  const labels = ticks.map(t => ({ value: t.value, x: t.x, y: t.y2 + 20 }));

  return {
    line:    { x1: startX - 20, y1: y, x2: endX + 20, y2: y },
    ticks,
    labels,
    xOfValue: (v) => startX + (v - min) * step,
  };
}

/**
 * 阵列布局 —— 行×列矩阵（乘法场景）
 *
 * @param {number} rows
 * @param {number} cols
 * @param {object} [area] { x, y, w, h }
 * @returns {Array<Array<{cx, cy, row, col, index}>>}
 */
export function arrayLayout(rows, cols, area = {}) {
  const { x = 100, y = 80, w = 600, h = 340 } = area;
  const cellW = w / cols;
  const cellH = h / rows;

  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      cx: x + cellW * c + cellW / 2,
      cy: y + cellH * r + cellH / 2,
      row: r, col: c,
      index: r * cols + c,
    }))
  );
}

/**
 * 时钟布局
 *
 * @param {number} cx, cy  圆心
 * @param {number} radius
 * @param {number} hour
 * @param {number} minute
 * @returns {{ ticks, hourHand, minuteHand }}
 */
export function clockLayout(cx, cy, radius, hour = 12, minute = 0) {
  const toRad = (deg) => (deg - 90) * Math.PI / 180;

  const ticks = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * 2 * Math.PI - Math.PI / 2;
    const isMajor = true;
    const r1 = radius * 0.82;
    const r2 = radius * 0.95;
    return {
      value: i === 0 ? 12 : i,
      x1: cx + r1 * Math.cos(angle),
      y1: cy + r1 * Math.sin(angle),
      x2: cx + r2 * Math.cos(angle),
      y2: cy + r2 * Math.sin(angle),
      lx: cx + radius * 0.68 * Math.cos(angle),
      ly: cy + radius * 0.68 * Math.sin(angle),
    };
  });

  const minuteAngle = toRad((minute / 60) * 360);
  const hourAngle   = toRad(((hour % 12 + minute / 60) / 12) * 360);

  return {
    ticks,
    hourHand: {
      x1: cx, y1: cy,
      x2: cx + radius * 0.55 * Math.cos(hourAngle),
      y2: cy + radius * 0.55 * Math.sin(hourAngle),
    },
    minuteHand: {
      x1: cx, y1: cy,
      x2: cx + radius * 0.8 * Math.cos(minuteAngle),
      y2: cy + radius * 0.8 * Math.sin(minuteAngle),
    },
  };
}

/**
 * 计算元素集合的包围盒
 *
 * @param {Array<{cx, cy}>} points
 * @param {number} [padding=10]
 * @returns {{ x, y, w, h }}
 */
export function boundingBox(points, padding = 10) {
  const xs = points.map(p => p.cx);
  const ys = points.map(p => p.cy);
  const x1 = Math.min(...xs) - padding;
  const y1 = Math.min(...ys) - padding;
  const x2 = Math.max(...xs) + padding;
  const y2 = Math.max(...ys) + padding;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

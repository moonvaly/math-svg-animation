/**
 * svg-builder.js — SVG 元素工厂
 *
 * 所有函数返回 SVGElement，初始 opacity=0（由 animator 控制出现）。
 * 用法：
 *   const circle = createCircle(100, 100, 24, '#4ECDC4');
 *   svgEl.appendChild(circle);
 *   await popIn(circle);
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/**
 * 创建一个带文字标签的圆形（用于计数点）
 * @returns {SVGGElement} <g> 包含 circle + text
 */
export function createDot(cx, cy, r = 24, color = '#4ECDC4', label = '') {
  const g = el('g', { opacity: 0 });
  g.appendChild(el('circle', { cx, cy, r, fill: color }));
  if (label !== '') {
    const t = el('text', {
      x: cx, y: cy,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: '#fff',
      'font-size': r * 0.9,
      'font-family': 'inherit',
    });
    t.textContent = label;
    g.appendChild(t);
  }
  return g;
}

/**
 * 创建数字方块（圆角矩形 + 数字）
 */
export function createNumberBlock(x, y, value, color = '#4ECDC4', size = 60) {
  const g = el('g', { opacity: 0 });
  g.appendChild(el('rect', {
    x: x - size / 2, y: y - size / 2,
    width: size, height: size,
    rx: 10, ry: 10,
    fill: color,
  }));
  const t = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: '#fff',
    'font-size': size * 0.55,
    'font-family': 'inherit',
    'font-weight': 'bold',
  });
  t.textContent = value;
  g.appendChild(t);
  return g;
}

/**
 * 创建操作符文字（+、-、×、÷、=）
 */
export function createOperator(x, y, symbol, fontSize = 48, color = '#888') {
  const t = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: color,
    'font-size': fontSize,
    'font-family': 'inherit',
    'font-weight': 'bold',
    opacity: 0,
  });
  t.textContent = symbol;
  return t;
}

/**
 * 创建带标签的花括号（用于标注总数范围）
 * 水平花括号：从 x1 到 x2，位于 y 处，标签在中央上方
 */
export function createBrace(x1, x2, y, label = '', color = '#888') {
  const g    = el('g', { opacity: 0 });
  const mid  = (x1 + x2) / 2;
  const h    = 14;  // 花括号高度

  // 简化：用折线模拟花括号
  const pts = [
    `${x1},${y}`,
    `${x1},${y + h}`,
    `${mid - 6},${y + h}`,
    `${mid},${y + h + 8}`,
    `${mid + 6},${y + h}`,
    `${x2},${y + h}`,
    `${x2},${y}`,
  ].join(' ');
  g.appendChild(el('polyline', {
    points: pts,
    fill: 'none',
    stroke: color,
    'stroke-width': 2.5,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  }));

  if (label !== '') {
    const t = el('text', {
      x: mid, y: y + h + 28,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: color,
      'font-size': 20,
      'font-family': 'inherit',
    });
    t.textContent = label;
    g.appendChild(t);
  }
  return g;
}

/**
 * 创建箭头线（从 x1,y1 到 x2,y2）
 * 需要在 SVG defs 中定义 markerId 对应的 marker，或使用内置
 */
export function createArrow(x1, y1, x2, y2, color = '#888') {
  const g = el('g', { opacity: 0 });

  // 箭头标记 id（每次随机避免冲突）
  const markerId = 'arrow-' + Math.random().toString(36).slice(2, 7);
  const defs = el('defs');
  const marker = el('marker', {
    id: markerId,
    markerWidth: 8, markerHeight: 8,
    refX: 6, refY: 3,
    orient: 'auto',
  });
  const poly = el('polygon', { points: '0 0, 8 3, 0 6', fill: color });
  marker.appendChild(poly);
  defs.appendChild(marker);
  g.appendChild(defs);

  g.appendChild(el('line', {
    x1, y1, x2, y2,
    stroke: color,
    'stroke-width': 2.5,
    'marker-end': `url(#${markerId})`,
  }));
  return g;
}

/**
 * 创建说明文字（SVG text）
 */
export function createLabel(x, y, text, { fontSize = 20, color = '#555', anchor = 'middle' } = {}) {
  const t = el('text', {
    x, y,
    'text-anchor': anchor,
    'dominant-baseline': 'central',
    fill: color,
    'font-size': fontSize,
    'font-family': 'inherit',
    opacity: 0,
  });
  t.textContent = text;
  return t;
}

/**
 * 创建横线（用于竖式计算下划线）
 */
export function createLine(x1, y1, x2, y2, color = '#ccc', strokeWidth = 2) {
  const line = el('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': strokeWidth, opacity: 0 });
  return line;
}

// ═══════════════════════════════════════════
//  以下为升级新增组件
// ═══════════════════════════════════════════

/**
 * 创建十位方块（矩形 + 内嵌 10 个小格 + 底部标签）
 * 从 S04/S05 中提取的公共组件
 *
 * @param {number} cx, cy  中心坐标
 * @param {string} [color='#45B7D1']
 * @param {string} [label='1 个十']
 * @returns {SVGGElement}
 */
export function createTensBlock(cx, cy, color = '#45B7D1', label = '1 个十') {
  const g = el('g', { opacity: 0 });
  const W = 80, H = 160;

  g.appendChild(el('rect', {
    x: cx - W / 2, y: cy - H / 2,
    width: W, height: H,
    rx: 10,
    fill: color,
  }));

  // 10 个小格（2列5行）
  const cellW = W / 2 - 6, cellH = H / 5 - 4;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      g.appendChild(el('rect', {
        x: (cx - W / 2) + 4 + col * (cellW + 4),
        y: (cy - H / 2) + 4 + row * (cellH + 4),
        width: cellW, height: cellH,
        rx: 3,
        fill: 'rgba(255,255,255,0.35)',
      }));
    }
  }

  const t = el('text', {
    x: cx, y: cy + H / 2 + 28,
    'text-anchor': 'middle',
    fill: color,
    'font-size': 20,
    'font-family': 'inherit',
    'font-weight': 'bold',
  });
  t.textContent = label;
  g.appendChild(t);

  return g;
}

/**
 * 返回十位方块内第 i 个小格的中心坐标（用于借位爆炸动画起点）
 *
 * @param {number} i     格子索引 0-9
 * @param {number} cx, cy 方块中心
 * @returns {{cx, cy}}
 */
export function tensGridPos(i, cx = 200, cy = 220) {
  const W = 80, H = 160;
  const cellW = W / 2 - 6, cellH = H / 5 - 4;
  const col = i % 2, row = Math.floor(i / 2);
  return {
    cx: (cx - W / 2) + 4 + col * (cellW + 4) + cellW / 2,
    cy: (cy - H / 2) + 4 + row * (cellH + 4) + cellH / 2,
  };
}

/**
 * 创建虚线选框（用于圈选一组元素）
 *
 * @param {number} x, y, w, h
 * @param {string} [color='#45B7D1']
 * @returns {SVGRectElement}
 */
export function createDashedBox(x, y, w, h, color = '#45B7D1') {
  return el('rect', {
    x, y, width: w, height: h,
    rx: 14,
    fill: 'none',
    stroke: color,
    'stroke-width': 3,
    'stroke-dasharray': '8,4',
    opacity: 0,
  });
}

/**
 * 创建竖式数字（单个数位，居中对齐到 x）
 *
 * @param {number} x, y
 * @param {string|number} digit
 * @param {object} [opts]  { fontSize, color, bold }
 * @returns {SVGTextElement}
 */
export function createDigit(x, y, digit, opts = {}) {
  const { fontSize = 48, color = '#333', bold = true } = opts;
  const t = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: color,
    'font-size': fontSize,
    'font-family': 'inherit',
    'font-weight': bold ? 'bold' : 'normal',
    opacity: 0,
  });
  t.textContent = String(digit);
  return t;
}

/**
 * 创建时钟表盘（外圆 + 12 个数字刻度）
 *
 * @param {number} cx, cy  圆心
 * @param {number} radius
 * @returns {SVGGElement}
 */
export function createClockFace(cx, cy, radius) {
  const g = el('g', { opacity: 0 });

  // 外圆
  g.appendChild(el('circle', {
    cx, cy, r: radius,
    fill: '#FFF8F0',
    stroke: '#FF6B35',
    'stroke-width': 4,
  }));

  // 圆心点
  g.appendChild(el('circle', {
    cx, cy, r: 5,
    fill: '#333',
  }));

  // 12 个数字
  for (let i = 1; i <= 12; i++) {
    const angle = ((i / 12) * 2 * Math.PI) - Math.PI / 2;
    const r = radius * 0.78;
    const t = el('text', {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: '#333',
      'font-size': radius * 0.18,
      'font-family': 'inherit',
      'font-weight': 'bold',
    });
    t.textContent = String(i);
    g.appendChild(t);
  }

  return g;
}

/**
 * 创建时钟指针
 *
 * @param {number} cx, cy
 * @param {number} angle  角度（度，12点方向为0，顺时针）
 * @param {number} length
 * @param {string} [color='#333']
 * @param {number} [width=4]
 * @returns {SVGLineElement}
 */
export function createClockHand(cx, cy, angle, length, color = '#333', width = 4) {
  const rad = (angle - 90) * Math.PI / 180;
  return el('line', {
    x1: cx, y1: cy,
    x2: cx + length * Math.cos(rad),
    y2: cy + length * Math.sin(rad),
    stroke: color,
    'stroke-width': width,
    'stroke-linecap': 'round',
    opacity: 0,
  });
}

/**
 * 创建基本平面图形（用于图形认知场景）
 *
 * @param {'circle'|'rect'|'triangle'|'pentagon'|'hexagon'} shape
 * @param {number} cx, cy  中心
 * @param {number} size    半径/半边长
 * @param {string} [color='#4ECDC4']
 * @returns {SVGElement}
 */
export function createShape(shape, cx, cy, size, color = '#4ECDC4') {
  const g = el('g', { opacity: 0 });

  function polygon(n, r) {
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(' ');
    g.appendChild(el('polygon', { points: pts, fill: color }));
  }

  switch (shape) {
    case 'circle':
      g.appendChild(el('circle', { cx, cy, r: size, fill: color }));
      break;
    case 'rect':
      g.appendChild(el('rect', {
        x: cx - size, y: cy - size,
        width: size * 2, height: size * 2,
        rx: 4, fill: color,
      }));
      break;
    case 'triangle': polygon(3, size); break;
    case 'pentagon': polygon(5, size); break;
    case 'hexagon':  polygon(6, size); break;
    default:
      g.appendChild(el('circle', { cx, cy, r: size, fill: color }));
  }

  return g;
}

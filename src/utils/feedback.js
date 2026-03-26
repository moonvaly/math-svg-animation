/**
 * feedback.js — 对错反馈动画
 *
 * 在 SVG 画布上显示反馈动画：✓ / ✗ / 星星 / 庆祝
 * 依赖：window.anime, colors.js
 */

import { CORRECT, WRONG } from './colors.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/**
 * 正确反馈 —— 绿色 ✓ 从中心弹出
 *
 * @param {SVGSVGElement} svg
 * @param {object} [opts]  { x, y, size, duration }
 * @returns {Promise<void>}
 */
export async function showCorrect(svg, opts = {}) {
  const { x = 400, y = 250, size = 80, duration = 800 } = opts;

  const g = el('g', { opacity: 0 });

  // 背景圆
  g.appendChild(el('circle', {
    cx: x, cy: y, r: size * 0.7,
    fill: CORRECT,
    opacity: 0.15,
  }));

  // ✓ 符号
  const t = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: CORRECT,
    'font-size': size,
    'font-weight': 'bold',
    'font-family': 'inherit',
  });
  t.textContent = '✓';
  g.appendChild(t);
  svg.appendChild(g);

  await new Promise(r => anime({
    targets: g,
    opacity:  [0, 1],
    scale:    [0.3, 1.2, 1],
    duration,
    easing: 'easeOutElastic(1, .6)',
    complete: r,
  }));

  await new Promise(r => setTimeout(r, 600));

  await new Promise(r => anime({
    targets: g,
    opacity: 0,
    scale: 1.3,
    duration: 300,
    easing: 'easeInQuad',
    complete: r,
  }));

  g.remove();
}

/**
 * 错误反馈 —— 红色 ✗ 抖动
 *
 * @param {SVGSVGElement} svg
 * @param {object} [opts]  { x, y, size, duration }
 * @returns {Promise<void>}
 */
export async function showWrong(svg, opts = {}) {
  const { x = 400, y = 250, size = 70, duration = 600 } = opts;

  const g = el('g', { opacity: 0 });

  g.appendChild(el('circle', {
    cx: x, cy: y, r: size * 0.7,
    fill: WRONG,
    opacity: 0.1,
  }));

  const t = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: WRONG,
    'font-size': size,
    'font-weight': 'bold',
    'font-family': 'inherit',
  });
  t.textContent = '✗';
  g.appendChild(t);
  svg.appendChild(g);

  // 出现
  await new Promise(r => anime({
    targets: g,
    opacity: [0, 1],
    scale: [0.5, 1],
    duration: 300,
    easing: 'easeOutQuad',
    complete: r,
  }));

  // 抖动
  await new Promise(r => anime({
    targets: g,
    translateX: [0, -8, 8, -6, 6, -4, 4, 0],
    duration: 400,
    easing: 'easeInOutSine',
    complete: r,
  }));

  await new Promise(r => setTimeout(r, 400));

  await new Promise(r => anime({
    targets: g,
    opacity: 0,
    duration: 300,
    easing: 'easeInQuad',
    complete: r,
  }));

  g.remove();
}

/**
 * 元素级对错反馈 —— 给目标元素加颜色边框闪烁
 *
 * @param {SVGElement|SVGElement[]} targets
 * @param {boolean} correct
 * @returns {Promise<void>}
 */
export async function flashResult(targets, correct) {
  const color = correct ? CORRECT : WRONG;
  const arr   = Array.isArray(targets) ? targets : [targets];

  // 保存原始 stroke
  const origStrokes = arr.map(el => el.getAttribute('stroke'));

  arr.forEach(el => {
    el.setAttribute('stroke', color);
    el.setAttribute('stroke-width', '3');
  });

  await new Promise(r => anime({
    targets: arr,
    opacity: [1, 0.4, 1, 0.4, 1],
    duration: correct ? 600 : 800,
    easing: 'easeInOutSine',
    complete: r,
  }));

  arr.forEach((el, i) => {
    if (origStrokes[i]) el.setAttribute('stroke', origStrokes[i]);
    else el.removeAttribute('stroke');
  });
}

/**
 * 完成庆祝 —— 彩色星星/圆点爆炸动画
 *
 * @param {SVGSVGElement} svg
 * @returns {Promise<void>}
 */
export async function celebrate(svg) {
  const colors = ['#FF6B35', '#4ECDC4', '#45B7D1', '#F7DC6F', '#BB8FCE', '#2ECC71'];
  const cx = 400, cy = 250;
  const particles = [];

  // 创建 24 个粒子
  for (let i = 0; i < 24; i++) {
    const c = el('circle', {
      cx, cy,
      r: 6 + Math.random() * 6,
      fill: colors[i % colors.length],
      opacity: 1,
    });
    svg.appendChild(c);
    particles.push(c);
  }

  await new Promise(r => anime({
    targets: particles,
    translateX: () => (Math.random() - 0.5) * 500,
    translateY: () => (Math.random() - 0.5) * 400,
    opacity: [1, 0],
    scale: [1, 0],
    duration: 1000,
    delay: anime.stagger(30),
    easing: 'easeOutQuad',
    complete: r,
  }));

  particles.forEach(p => p.remove());
}

/**
 * 创建进度星星行（画布顶部）
 *
 * @param {SVGSVGElement} svg
 * @param {number} total
 * @param {number} [done=0]
 * @returns {SVGGElement}
 */
export function createStars(svg, total, done = 0) {
  const g = el('g', {});
  const starSize = 22;
  const gapX = 32;
  const startX = 400 - ((total - 1) * gapX) / 2;
  const y = 22;

  for (let i = 0; i < total; i++) {
    const t = el('text', {
      x: startX + i * gapX,
      y,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': starSize,
    });
    t.textContent = i < done ? '⭐' : '☆';
    t.dataset.starIndex = i;
    g.appendChild(t);
  }

  svg.appendChild(g);
  return g;
}

/**
 * 更新进度星星
 *
 * @param {SVGGElement} starsGroup
 * @param {number} done
 */
export function updateStars(starsGroup, done) {
  const stars = starsGroup.querySelectorAll('text');
  stars.forEach((t, i) => {
    t.textContent = i < done ? '⭐' : '☆';
    if (i === done - 1) {
      anime({
        targets: t,
        scale: [0.5, 1.4, 1],
        duration: 500,
        easing: 'easeOutElastic(1,.5)',
      });
    }
  });
}

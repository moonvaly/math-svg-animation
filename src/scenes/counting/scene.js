/**
 * S01 数数场景 —— 1 到 10
 *
 * 每步出现一个圆点（带数字），共 10 步。
 * 最后一步汇总显示总数。
 */

import { Stepper }   from '../../utils/stepper.js';
import { popIn, wait } from '../../utils/animator.js';
import { createDot, createLabel } from '../../utils/svg-builder.js';

const COLORS = [
  '#4ECDC4','#FF6B35','#45B7D1','#96CEB4','#FFEAA7',
  '#DDA0DD','#98D8C8','#F7DC6F','#BB8FCE','#85C1E9',
];

// 圆点排列：两行，每行 5 个
const POSITIONS = (() => {
  const pts = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      pts.push({
        cx: 120 + col * 120,
        cy: 160 + row * 140,
      });
    }
  }
  return pts;
})();

const svg = document.getElementById('canvas');
const dots = [];   // 存储已创建的 dot 元素，供 reset 时移除

// 计数标签（右下角大数字）
let countLabel = null;

function buildCountLabel() {
  countLabel = createLabel(680, 430, '0', { fontSize: 72, color: '#FF6B35' });
  svg.appendChild(countLabel);
  countLabel.style.opacity = 1;   // 始终可见，只更新文字
}

function updateCount(n) {
  if (countLabel) countLabel.textContent = n;
}

function resetScene() {
  dots.forEach(d => d.remove());
  dots.length = 0;
  if (countLabel) { countLabel.remove(); countLabel = null; }
  buildCountLabel();
  updateCount(0);
}

// 构建步骤数组：10 步，每步出现一个圆点
const steps = POSITIONS.map((pos, i) => ({
  desc: `出现了第 ${i + 1} 个 → 一共 ${i + 1} 个`,
  run: async () => {
    const dot = createDot(pos.cx, pos.cy, 40, COLORS[i], i + 1);
    svg.appendChild(dot);
    dots.push(dot);
    await popIn(dot, { duration: 500 });
    updateCount(i + 1);
    await wait(100);
  },
}));

// 初始化
buildCountLabel();
updateCount(0);

new Stepper({
  steps,
  btnNext:   document.getElementById('btn-next'),
  btnPrev:   document.getElementById('btn-prev'),
  btnReset:  document.getElementById('btn-reset'),
  indicator: document.getElementById('indicator'),
  descEl:    document.getElementById('desc'),
  onReset:   resetScene,
}).init();

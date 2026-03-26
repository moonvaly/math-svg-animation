/**
 * S03 减法分离场景 —— 7 - 3 = 4
 *
 * 步骤：
 *   1. 出现 7 个圆点（总数）
 *   2. 显示算式 7 - 3 = ？
 *   3. 右侧 3 个点变灰并飞出画面（表示拿走）
 *   4. 花括号标注剩余，显示结果 = 4
 */

import { Stepper }       from '../../utils/stepper.js';
import { popInStagger, fadeIn, fadeOut, popIn, highlight, wait } from '../../utils/animator.js';
import { createDot, createOperator, createBrace, createLabel } from '../../utils/svg-builder.js';

const TOTAL   = 7;
const REMOVE  = 3;
const REMAIN  = TOTAL - REMOVE;

const COLOR_KEEP   = '#4ECDC4';
const COLOR_REMOVE = '#FF6B35';
const COLOR_GRAY   = '#ccc';
const COLOR_RES    = '#45B7D1';

const DOT_R = 36;
const GAP   = 90;

const svg = document.getElementById('canvas');

// 圆点居中排布
function buildPositions() {
  const totalW = (TOTAL - 1) * GAP;
  const startX = 400 - totalW / 2;
  return Array.from({ length: TOTAL }, (_, i) => ({
    cx: startX + i * GAP,
    cy: 220,
  }));
}

let dots = [];
let minusSign, numTotal, numRemove, eqLabel, brace, resultLabel;

function clearScene() {
  [...dots, minusSign, numTotal, numRemove, eqLabel, brace, resultLabel]
    .forEach(el => el && el.remove());
  dots = [];
  minusSign = numTotal = numRemove = eqLabel = brace = resultLabel = null;
}

const steps = [
  // 步骤 1：出现所有点
  {
    desc: `一共有 ${TOTAL} 个苹果 🍎`,
    run: async () => {
      const positions = buildPositions();
      dots = positions.map(({ cx, cy }) => {
        const d = createDot(cx, cy, DOT_R, COLOR_KEEP);
        svg.appendChild(d);
        return d;
      });
      await popInStagger(dots, { duration: 500, stagger: 80 });

      numTotal = createLabel(400, 380, TOTAL, { fontSize: 52, color: COLOR_KEEP });
      svg.appendChild(numTotal);
      await fadeIn(numTotal, { duration: 300 });
    },
  },

  // 步骤 2：标出要拿走的 3 个
  {
    desc: `要拿走 ${REMOVE} 个……${TOTAL} - ${REMOVE} = ？`,
    run: async () => {
      // 把最右边 REMOVE 个点变成橙色（标记）
      const toRemove = dots.slice(-REMOVE);
      await new Promise(r => anime({
        targets: toRemove,
        duration: 400,
        easing: 'easeInOutQuad',
        complete: r,
        update(anim) {
          toRemove.forEach(g => {
            const circle = g.querySelector('circle');
            if (circle) circle.setAttribute('fill', COLOR_REMOVE);
          });
        },
      }));
      await highlight(toRemove, { color: COLOR_REMOVE });

      // 显示算式
      minusSign = createOperator(400, 430, `${TOTAL} − ${REMOVE} = ？`, 32, '#888');
      svg.appendChild(minusSign);
      await popIn(minusSign, { duration: 400 });
    },
  },

  // 步骤 3：拿走的点飞出画面
  {
    desc: `把 ${REMOVE} 个拿走……`,
    run: async () => {
      const toRemove = dots.slice(-REMOVE);

      // 先变灰
      toRemove.forEach(g => {
        const circle = g.querySelector('circle');
        if (circle) circle.setAttribute('fill', COLOR_GRAY);
        const text = g.querySelector('text');
        if (text) text.setAttribute('fill', '#aaa');
      });

      await wait(200);

      // 飞出到右侧画面外
      await new Promise(r => anime({
        targets: toRemove,
        translateX: 500,
        translateY: -80,
        opacity: 0,
        duration: 700,
        easing: 'easeInQuad',
        complete: r,
      }));
    },
  },

  // 步骤 4：花括号 + 结果
  {
    desc: `还剩 ${REMAIN} 个！${TOTAL} − ${REMOVE} = ${REMAIN} ✅`,
    run: async () => {
      const positions = buildPositions();
      const keepDots  = positions.slice(0, REMAIN);
      const x1 = keepDots[0].cx - DOT_R;
      const x2 = keepDots[keepDots.length - 1].cx + DOT_R;

      brace = createBrace(x1, x2, 220 + DOT_R + 10, `${REMAIN}`, COLOR_RES);
      svg.appendChild(brace);
      await fadeIn(brace, { duration: 500 });

      // 更新底部算式为最终结果
      if (minusSign) {
        anime({ targets: minusSign, opacity: 0, duration: 200 });
      }
      resultLabel = createLabel(400, 430, `${TOTAL} − ${REMOVE} = ${REMAIN}`, { fontSize: 40, color: COLOR_RES });
      svg.appendChild(resultLabel);
      await popIn(resultLabel, { duration: 600 });
      await highlight(resultLabel);
    },
  },
];

new Stepper({
  steps,
  btnNext:   document.getElementById('btn-next'),
  btnPrev:   document.getElementById('btn-prev'),
  btnReset:  document.getElementById('btn-reset'),
  indicator: document.getElementById('indicator'),
  descEl:    document.getElementById('desc'),
  onReset:   clearScene,
}).init();

/**
 * S05 借位减法 —— 13 - 5 = 8
 *
 * 步骤：
 *   1. 显示 13 = 十位1块 + 个位3点
 *   2. 要减 5：个位只有 3，不够减！
 *   3. 向十位借 1：十位方块碎裂成 10 个点，飞到个位
 *   4. 个位现在有 13 个点，圈出要减去的 5 个
 *   5. 5 个点划掉飞出，剩 8 个 = 13 - 5 = 8
 */

import { Stepper }       from '../../../utils/stepper.js';
import { popInStagger, popIn, fadeIn, wait } from '../../../utils/animator.js';
import { createDot, createLabel, createTensBlock, createDashedBox, tensGridPos } from '../../../utils/svg-builder.js';
import { KNOWN, EMPHASIS, BORROW_COLOR, RESULT, WRONG } from '../../../utils/colors.js';
import { unitPos } from '../../../utils/layout.js';

const TOTAL  = 13;
const SUB    = 5;
const REMAIN = TOTAL - SUB;   // 8

const DOT_R  = 26;
const svg    = document.getElementById('canvas');

// 十位方块参数
const TENS_CX = 200, TENS_CY = 220;

// ── 动态元素 ──
let tensBlock = null;
let existingDots = [];
let borrowedDots = [];
let alertLabel = null;
let removeRect = null, resultLabel = null;

function clearScene() {
  [
    tensBlock, ...existingDots, ...borrowedDots,
    alertLabel, removeRect, resultLabel,
  ].forEach(el => el && el.remove());
  tensBlock = alertLabel = removeRect = resultLabel = null;
  existingDots = []; borrowedDots = [];
}

// ── 步骤 ──
const steps = [
  // 步骤 1：显示 13 = 1个十 + 3个一
  {
    desc: `13 = 1 个十 + 3 个一`,
    run: async () => {
      tensBlock = createTensBlock(TENS_CX, TENS_CY, BORROW_COLOR);
      svg.appendChild(tensBlock);

      existingDots = Array.from({ length: 3 }, (_, i) => {
        const { cx, cy } = unitPos(i);
        const d = createDot(cx, cy, DOT_R, KNOWN, i + 1);
        svg.appendChild(d);
        return d;
      });

      await Promise.all([
        popIn(tensBlock, { duration: 600 }),
        popInStagger(existingDots, { duration: 450, stagger: 100 }),
      ]);
    },
  },

  // 步骤 2：要减 5，个位不够减
  {
    desc: `要减去 ${SUB}，但个位只有 3，不够减！`,
    run: async () => {
      alertLabel = createLabel(600, 400, `3 < ${SUB}，不够减！`, {
        fontSize: 22, color: WRONG,
      });
      alertLabel.setAttribute('font-weight', 'bold');
      svg.appendChild(alertLabel);
      await fadeIn(alertLabel, { duration: 400 });

      await new Promise(r => anime({
        targets: existingDots,
        scale: [1, 1.2, 1, 1.2, 1],
        duration: 700,
        easing: 'easeInOutSine',
        complete: r,
      }));
    },
  },

  // 步骤 3：向十位借 1
  {
    desc: '向十位借 1 个十，它变成 10 个一，搬到个位！',
    run: async () => {
      anime({ targets: alertLabel, opacity: 0, duration: 200 });

      // 十位方块抖动
      await new Promise(r => anime({
        targets: tensBlock,
        translateX: [-6, 6, -4, 4, 0],
        duration: 400,
        easing: 'easeInOutSine',
        complete: r,
      }));

      anime({ targets: tensBlock, opacity: 0, scale: 1.2, duration: 300 });
      await wait(200);

      // 10 个小点从十位方块各格爆炸飞向个位
      const borrows = Array.from({ length: 10 }, (_, i) => {
        const src = tensGridPos(i, TENS_CX, TENS_CY);
        const dst = unitPos(3 + i);
        const d   = createDot(src.cx, src.cy, DOT_R, BORROW_COLOR, '');
        d.setAttribute('opacity', '1');
        svg.appendChild(d);
        return { el: d, src, dst };
      });

      await new Promise(r => anime({
        targets: borrows.map(o => o.el),
        translateX: (el, i) => borrows[i].dst.cx - borrows[i].src.cx,
        translateY: (el, i) => borrows[i].dst.cy - borrows[i].src.cy,
        opacity:    [0, 1],
        scale:      [0.2, 1],
        duration:   700,
        delay:      anime.stagger(40),
        easing:     'easeOutQuad',
        complete:   r,
      }));

      borrowedDots = borrows.map(o => o.el);
    },
  },

  // 步骤 4：圈出要减去的 5 个
  {
    desc: `现在个位有 ${TOTAL} 个，圈出要去掉的 ${SUB} 个`,
    run: async () => {
      const allDots = [...existingDots, ...borrowedDots];
      const toRemove = allDots.slice(-SUB);

      // 变色
      toRemove.forEach(g => {
        const circle = g.querySelector('circle');
        if (circle) circle.setAttribute('fill', EMPHASIS);
      });

      const positions = Array.from({ length: SUB }, (_, i) => unitPos(TOTAL - SUB + i));
      const xs = positions.map(p => p.cx);
      const ys = positions.map(p => p.cy);

      removeRect = createDashedBox(
        Math.min(...xs) - DOT_R - 8,
        Math.min(...ys) - DOT_R - 8,
        Math.max(...xs) - Math.min(...xs) + (DOT_R + 8) * 2,
        Math.max(...ys) - Math.min(...ys) + (DOT_R + 8) * 2,
        EMPHASIS
      );
      svg.appendChild(removeRect);
      await fadeIn(removeRect, { duration: 400 });
    },
  },

  // 步骤 5：移除 5 个，显示结果
  {
    desc: `去掉 ${SUB} 个，剩下 ${REMAIN} 个！${TOTAL} - ${SUB} = ${REMAIN} ✅`,
    run: async () => {
      const allDots = [...existingDots, ...borrowedDots];
      const toRemove = allDots.slice(-SUB);

      anime({ targets: removeRect, opacity: 0, duration: 200 });

      await new Promise(r => anime({
        targets: toRemove,
        translateX: 300,
        translateY: -60,
        opacity: 0,
        scale: 0.3,
        duration: 600,
        delay: anime.stagger(50),
        easing: 'easeInQuad',
        complete: r,
      }));

      resultLabel = createLabel(400, 470, `${TOTAL} - ${SUB} = ${REMAIN}`, {
        fontSize: 34, color: RESULT,
      });
      resultLabel.setAttribute('font-weight', 'bold');
      svg.appendChild(resultLabel);
      await popIn(resultLabel, { duration: 700 });

      await new Promise(r => anime({
        targets: resultLabel,
        scale: [1, 1.15, 1],
        duration: 500,
        easing: 'easeInOutSine',
        complete: r,
      }));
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

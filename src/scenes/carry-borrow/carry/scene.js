/**
 * S04 进位加法 —— 9 + 4 = 13
 *
 * 步骤：
 *   1. 个位出现 9 个圆点（青绿）
 *   2. 再加入 4 个圆点（橙色），共 13 个
 *   3. 用虚线框圈出最先的 10 个："凑成 10！"
 *   4. 10 个点合并飞向十位，变成十位方块
 *   5. 个位剩 3 个点，显示最终算式 9 + 4 = 13
 */

import { Stepper }       from '../../../utils/stepper.js';
import { popInStagger, popIn, fadeIn, wait } from '../../../utils/animator.js';
import { createDot, createLabel, createTensBlock, createDashedBox, tensGridPos } from '../../../utils/svg-builder.js';
import { KNOWN, EMPHASIS, TENS_COLOR, RESULT } from '../../../utils/colors.js';
import { unitPos } from '../../../utils/layout.js';

const A = 9, B = 4;
const CARRY = 1, UNITS_REM = 3;

const DOT_R = 26;
const svg = document.getElementById('canvas');

// 十位方块中心
const TENS_CX = 200, TENS_CY = 220;

// ── 动态元素 ──
let dotsA = [], dotsB = [];
let groupRect = null, groupLabel = null;
let tensBlock = null;
let resultLabel = null, unitCountLabel = null;

function clearScene() {
  [
    ...dotsA, ...dotsB,
    groupRect, groupLabel,
    tensBlock,
    resultLabel, unitCountLabel,
  ].forEach(el => el && el.remove());
  dotsA = []; dotsB = [];
  groupRect = groupLabel = tensBlock = resultLabel = unitCountLabel = null;
}

// ── 步骤 ──
const steps = [
  // 步骤 1：个位出现 9 个点
  {
    desc: `个位：先放 ${A} 个`,
    run: async () => {
      dotsA = Array.from({ length: A }, (_, i) => {
        const { cx, cy } = unitPos(i);
        const d = createDot(cx, cy, DOT_R, KNOWN, i + 1);
        svg.appendChild(d);
        return d;
      });
      await popInStagger(dotsA, { duration: 450, stagger: 60 });
    },
  },

  // 步骤 2：再加入 4 个点
  {
    desc: `再加 ${B} 个，个位一共有 ${A + B} 个`,
    run: async () => {
      dotsB = Array.from({ length: B }, (_, i) => {
        const { cx, cy } = unitPos(A + i);
        const d = createDot(cx, cy, DOT_R, EMPHASIS, A + i + 1);
        svg.appendChild(d);
        return d;
      });
      await popInStagger(dotsB, { duration: 400, stagger: 80 });
    },
  },

  // 步骤 3：圈出前 10 个，提示进位
  {
    desc: '数一数，有 10 个了！个位满十，要进位！',
    run: async () => {
      const positions = Array.from({ length: 10 }, (_, i) => unitPos(i));
      const xs = positions.map(p => p.cx);
      const ys = positions.map(p => p.cy);
      const x1 = Math.min(...xs) - DOT_R - 8;
      const y1 = Math.min(...ys) - DOT_R - 8;
      const x2 = Math.max(...xs) + DOT_R + 8;
      const y2 = Math.max(...ys) + DOT_R + 8;

      groupRect = createDashedBox(x1, y1, x2 - x1, y2 - y1, TENS_COLOR);
      svg.appendChild(groupRect);

      groupLabel = createLabel((x1 + x2) / 2, y2 + 24, '凑成 10！', {
        fontSize: 18, color: TENS_COLOR,
      });
      svg.appendChild(groupLabel);

      await fadeIn([groupRect, groupLabel], { duration: 500 });

      // 闪烁圈框
      await new Promise(r => anime({
        targets: groupRect,
        strokeOpacity: [1, 0.3, 1, 0.3, 1],
        duration: 900,
        easing: 'linear',
        complete: r,
      }));
    },
  },

  // 步骤 4：10 个点合并飞向十位，变成方块
  {
    desc: '10 个合在一起，变成 1 个"十"，搬到十位！',
    run: async () => {
      const toCarry = [...dotsA, ...dotsB].slice(0, 10);

      anime({ targets: [groupRect, groupLabel], opacity: 0, duration: 200 });

      await new Promise(r => anime({
        targets: toCarry,
        translateX: (el, i) => TENS_CX - unitPos(i).cx,
        translateY: (el, i) => TENS_CY - unitPos(i).cy,
        scale: 0,
        opacity: 0,
        duration: 700,
        delay: anime.stagger(40),
        easing: 'easeInQuad',
        complete: r,
      }));

      tensBlock = createTensBlock(TENS_CX, TENS_CY, TENS_COLOR);
      svg.appendChild(tensBlock);
      await popIn(tensBlock, { duration: 600 });
    },
  },

  // 步骤 5：显示结果
  {
    desc: `十位 1，个位 ${UNITS_REM}，所以 ${A} + ${B} = ${A + B} ✅`,
    run: async () => {
      unitCountLabel = createLabel(600, 430, `个位：${UNITS_REM}`, {
        fontSize: 22, color: KNOWN,
      });
      svg.appendChild(unitCountLabel);
      await fadeIn(unitCountLabel, { duration: 300 });

      resultLabel = createLabel(400, 475, `${A} + ${B} = ${A + B}`, {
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

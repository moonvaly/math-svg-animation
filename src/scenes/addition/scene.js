/**
 * S02 加法合并场景 —— 3 + 4 = 7
 *
 * 步骤：
 *   1. 左边出现 3 个蓝色圆点（组 A）
 *   2. 右边出现 4 个橙色圆点（组 B）
 *   3. 显示加号与算式 3 + 4
 *   4. 右边的点移向左边，两组合并
 *   5. 花括号标注，显示 = 7
 */

import { Stepper }                   from '../../utils/stepper.js';
import { popIn, popInStagger, moveToTarget, fadeIn, wait, highlight } from '../../utils/animator.js';
import { createDot, createOperator, createBrace, createLabel, createNumberBlock } from '../../utils/svg-builder.js';

const A = 3;   // 第一个加数
const B = 4;   // 第二个加数

const COLOR_A  = '#4ECDC4';   // 青绿
const COLOR_B  = '#FF6B35';   // 橙红
const COLOR_RES = '#45B7D1';  // 结果蓝

const svg = document.getElementById('canvas');

// ── 布局常量 ──
const Y_DOTS   = 230;     // 圆点 Y 中心
const Y_LABEL  = 370;     // 数字标签 Y
const Y_BRACE  = Y_DOTS + 60;  // 花括号 Y 起始
const DOT_R    = 36;
const GAP      = 90;

// 组 A：左侧，中心 x ≈ 180
const A_CX_START = 160;
// 组 B：右侧，中心 x ≈ 540
const B_CX_START = 500;

// ── 动态元素引用 ──
let dotsA = [], dotsB = [];
let numA, numB, plusSign, eqSign, numResult, brace, mergeLabel;

function buildAPositions() {
  return Array.from({ length: A }, (_, i) => ({
    cx: A_CX_START + i * GAP - ((A - 1) * GAP) / 2,
    cy: Y_DOTS,
  }));
}

function buildBPositions() {
  return Array.from({ length: B }, (_, i) => ({
    cx: B_CX_START + i * GAP - ((B - 1) * GAP) / 2,
    cy: Y_DOTS,
  }));
}

// 合并后 A+B 个点的目标位置（居中排布）
function buildMergedPositions() {
  const total = A + B;
  const totalWidth = (total - 1) * GAP;
  const startX = 400 - totalWidth / 2;
  return Array.from({ length: total }, (_, i) => ({
    cx: startX + i * GAP,
    cy: Y_DOTS,
  }));
}

function clearScene() {
  [
    ...dotsA, ...dotsB,
    numA, numB, plusSign, eqSign, numResult, brace, mergeLabel,
  ].forEach(el => el && el.remove());
  dotsA = []; dotsB = [];
  numA = numB = plusSign = eqSign = numResult = brace = mergeLabel = null;
}

// ── 步骤定义 ──
const steps = [
  // 步骤 1：左边出现 A 个点
  {
    desc: `左边有 ${A} 个苹果 🍎`,
    run: async () => {
      const positions = buildAPositions();
      dotsA = positions.map(({ cx, cy }) => {
        const d = createDot(cx, cy, DOT_R, COLOR_A);
        svg.appendChild(d);
        return d;
      });
      await popInStagger(dotsA, { duration: 500, stagger: 100 });

      // 数字标签 A
      numA = createLabel(A_CX_START, Y_LABEL, A, { fontSize: 48, color: COLOR_A });
      svg.appendChild(numA);
      await fadeIn(numA, { duration: 300 });
    },
  },

  // 步骤 2：右边出现 B 个点
  {
    desc: `右边有 ${B} 个苹果 🍎`,
    run: async () => {
      const positions = buildBPositions();
      dotsB = positions.map(({ cx, cy }) => {
        const d = createDot(cx, cy, DOT_R, COLOR_B);
        svg.appendChild(d);
        return d;
      });
      await popInStagger(dotsB, { duration: 500, stagger: 100 });

      numB = createLabel(B_CX_START, Y_LABEL, B, { fontSize: 48, color: COLOR_B });
      svg.appendChild(numB);
      await fadeIn(numB, { duration: 300 });
    },
  },

  // 步骤 3：显示加号与算式
  {
    desc: `把两组合在一起：${A} + ${B} = ？`,
    run: async () => {
      plusSign = createOperator(400, Y_DOTS, '+', 64, '#888');
      svg.appendChild(plusSign);
      await popIn(plusSign, { duration: 400 });

      // 闪烁数字 A 和 B
      await highlight(numA);
      await highlight(numB);
    },
  },

  // 步骤 4：右边的点移向左边（合并动画）
  {
    desc: '把右边的苹果移过来……',
    run: async () => {
      // 隐藏加号和两个数字标签
      await Promise.all([
        new Promise(r => anime({ targets: [plusSign, numA, numB], opacity: 0, duration: 300, complete: r })),
      ]);

      const mergedPos = buildMergedPositions();
      // A 组点移到新位置 [0..A-1]
      const moveA = dotsA.map((dot, i) => {
        const pos = mergedPos[i];
        return new Promise(r => anime({
          targets: dot,
          translateX: pos.cx - buildAPositions()[i].cx,
          translateY: 0,
          duration: 700,
          easing: 'easeInOutQuad',
          complete: r,
        }));
      });
      // B 组点移到新位置 [A..A+B-1]
      const moveB = dotsB.map((dot, i) => {
        const srcPos = buildBPositions()[i];
        const dstPos = mergedPos[A + i];
        return new Promise(r => anime({
          targets: dot,
          translateX: dstPos.cx - srcPos.cx,
          translateY: 0,
          duration: 700,
          delay: 100,
          easing: 'easeInOutQuad',
          complete: r,
        }));
      });

      await Promise.all([...moveA, ...moveB]);
    },
  },

  // 步骤 5：花括号 + 显示结果
  {
    desc: `一共有 ${A + B} 个苹果！${A} + ${B} = ${A + B} ✅`,
    run: async () => {
      const mergedPos = buildMergedPositions();
      const x1 = mergedPos[0].cx - DOT_R;
      const x2 = mergedPos[mergedPos.length - 1].cx + DOT_R;

      brace = createBrace(x1, x2, Y_DOTS + DOT_R + 10, `${A + B}`, COLOR_RES);
      svg.appendChild(brace);
      await fadeIn(brace, { duration: 500 });

      // 结果算式
      numResult = createLabel(400, 430, `${A} + ${B} = ${A + B}`, { fontSize: 40, color: COLOR_RES });
      svg.appendChild(numResult);
      await popIn(numResult, { duration: 600 });
      await highlight(numResult);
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

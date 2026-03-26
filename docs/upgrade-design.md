# 升级系统设计文档

> 基于 `tech-upgrade-assessment.md` 的评估结论，本文档详细设计阶段一、阶段二的升级方案。

---

## 目录

1. [升级后目录结构](#1-升级后目录结构)
2. [阶段一：基础层增强](#2-阶段一基础层增强)
   - 2.1 colors.js — 颜色常量中心
   - 2.2 layout.js — 布局系统
   - 2.3 feedback.js — 对错反馈动画
   - 2.4 sounds.js — 音效管理
   - 2.5 svg-builder.js — 扩展公共组件
   - 2.6 animator.js — 扩展动画原语
3. [阶段二：交互训练系统](#3-阶段二交互训练系统)
   - 3.1 整体架构
   - 3.2 task-runner.js — 练习控制器
   - 3.3 drag.js — SVG 拖拽交互
   - 3.4 input.js — 数字输入组件
   - 3.5 generator.js — 随机题目生成器
   - 3.6 练习场景模板
4. [导航与页面结构升级](#4-导航与页面结构升级)
5. [触屏适配](#5-触屏适配)
6. [场景扩展规划](#6-场景扩展规划)
7. [实施顺序与依赖关系](#7-实施顺序与依赖关系)

---

## 1. 升级后目录结构

```
src/
├── index.html                    # 场景导航首页（按年级分类）
├── lib/anime.min.js              # anime.js v3
├── css/
│   ├── common.css                # 全局样式（已有，扩展）
│   └── practice.css              # 🆕 练习模式专用样式
├── utils/
│   ├── stepper.js                # 分步控制器（已有，保持）
│   ├── animator.js               # 动画原语（已有，扩展）
│   ├── svg-builder.js            # SVG 工厂（已有，扩展）
│   ├── colors.js                 # 🆕 颜色常量
│   ├── layout.js                 # 🆕 布局系统
│   ├── feedback.js               # 🆕 对错反馈
│   ├── sounds.js                 # 🆕 音效管理
│   ├── task-runner.js            # 🆕 练习控制器
│   ├── drag.js                   # 🆕 SVG 拖拽
│   ├── input.js                  # 🆕 数字输入组件
│   └── generator.js              # 🆕 随机题目生成器
├── sounds/                       # 🆕 音效文件
│   ├── correct.mp3
│   ├── wrong.mp3
│   ├── pop.mp3
│   └── complete.mp3
└── scenes/
    ├── counting/                 # S01（已有）
    ├── addition/                 # S02（已有）
    │   ├── index.html            #   演示模式
    │   ├── scene.js
    │   ├── practice.html         #   🆕 练习模式
    │   └── practice.js           #   🆕 练习逻辑
    ├── subtraction/              # S03（已有）
    ├── carry-borrow/             # S04-S05（已有）
    ├── vertical-add/             # 🆕 S06 竖式加法
    ├── vertical-sub/             # 🆕 S07 竖式减法
    ├── multiplication/           # 🆕 S08-S09 乘法
    ├── division/                 # 🆕 S10-S11 除法
    ├── shapes/                   # 🆕 图形认知
    ├── clock/                    # 🆕 时钟认读
    ├── money/                    # 🆕 人民币换算
    ├── patterns/                 # 🆕 找规律
    └── number-line/              # 🆕 数轴
```

---

## 2. 阶段一：基础层增强

### 2.1 colors.js — 颜色常量中心

**目的**：消除散落在各场景中的颜色硬编码，统一管理。

```js
/**
 * colors.js — 全局颜色常量
 *
 * 所有场景通过 import 使用，不再硬编码颜色值。
 */

// ── 语义角色色 ──
export const EMPHASIS  = '#FF6B35';   // 强调/操作色（橙红）
export const KNOWN     = '#4ECDC4';   // 已知数/第一组（青绿）
export const RESULT    = '#45B7D1';   // 结果/答案（蓝）
export const SECONDARY = '#BB8FCE';   // 第二组/辅助（紫）
export const REMOVE    = '#E74C3C';   // 待移除/错误（红）
export const CORRECT   = '#2ECC71';   // 正确（绿）
export const WRONG     = '#E74C3C';   // 错误（红）
export const MUTED     = '#BDC3C7';   // 灰化/禁用

// ── 基础色 ──
export const BG        = '#FAFAFA';
export const TEXT      = '#333';
export const TEXT_LIGHT = '#888';
export const BORDER    = '#E0E0E0';
export const CANVAS_BG = '#FFF';

// ── 10 色调色盘（用于数数等多色场景） ──
export const PALETTE = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F1948A', '#82E0AA',
];

// ── 根据索引获取调色盘颜色 ──
export function paletteColor(i) {
  return PALETTE[i % PALETTE.length];
}
```

**迁移计划**：已有场景中的 `COLOR_A`、`COLOR_B` 等常量改为 import colors.js。

---

### 2.2 layout.js — 布局系统

**目的**：自动计算元素坐标，消除手动硬编码位置。

```js
/**
 * layout.js — 布局系统
 *
 * 在 800×500 画布上自动计算元素位置。
 * 所有函数返回坐标数组，不创建 DOM 元素。
 */

// ── 画布常量 ──
export const CANVAS_W = 800;
export const CANVAS_H = 500;

/**
 * 网格布局 —— 将 N 个元素均匀排布在指定矩形区域中
 *
 * @param {number} count - 元素个数
 * @param {object} area  - 布局区域 { x, y, w, h }
 * @param {object} opts  - { cols, gap, itemSize }
 * @returns {Array<{cx, cy, index}>} 每个元素的中心坐标
 *
 * 用法：
 *   const positions = gridLayout(7, { x: 100, y: 80, w: 300, h: 300 });
 *   positions.forEach(({ cx, cy }, i) => { ... });
 */
export function gridLayout(count, area, opts = {}) { ... }

/**
 * 单行居中布局 —— 元素沿水平线等间距排列
 *
 * @param {number} count
 * @param {number} y      - 垂直中心线
 * @param {object} opts   - { startX, endX, gap }
 * @returns {Array<{cx, cy, index}>}
 *
 * 用法：
 *   const pos = rowLayout(5, 250, { startX: 100, endX: 700 });
 */
export function rowLayout(count, y, opts = {}) { ... }

/**
 * 两栏布局 —— 左右两组对比排列（加法、减法常用）
 *
 * @param {number} leftCount
 * @param {number} rightCount
 * @param {object} opts - { gap, y, margin }
 * @returns {{ left: Array<{cx,cy}>, right: Array<{cx,cy}>, dividerX: number }}
 *
 * 用法：
 *   const { left, right } = twoGroupLayout(3, 4);
 */
export function twoGroupLayout(leftCount, rightCount, opts = {}) { ... }

/**
 * 十位/个位分栏布局 —— 进退位场景用
 *
 * @param {object} opts - { tensCount, unitsCount, unitDotRadius }
 * @returns {{
 *   tens:  Array<{cx,cy}>,   // 十位方块位置
 *   units: Array<{cx,cy}>,   // 个位圆点位置
 *   dividerX: number,
 *   tensLabel: {x,y},
 *   unitsLabel: {x,y}
 * }}
 */
export function placeValueLayout(opts = {}) { ... }

/**
 * 竖式计算布局 —— 对齐数字到个位、十位、百位列
 *
 * @param {number[]} numbers - 参与计算的数字（如 [27, 45]）
 * @param {string} operator  - '+' | '-'
 * @returns {{
 *   digits: Array<{ value, x, y, place, row }>,  // 每个数字的位置
 *   line:   { x1, y1, x2, y2 },                  // 横线位置
 *   operator: { x, y },                           // 运算符位置
 *   result: Array<{ value, x, y, place }>,        // 结果各位数字位置
 *   carry:  Array<{ x, y, place }>                // 进位标注位置
 * }}
 *
 * 用法：竖式加法 27+45=72
 *   const layout = verticalCalcLayout([27, 45], '+');
 *   layout.digits.forEach(d => createNumberBlock(d.x, d.y, d.value));
 */
export function verticalCalcLayout(numbers, operator, opts = {}) { ... }

/**
 * 数轴布局 —— 在水平线上标注整数刻度
 *
 * @param {number} min
 * @param {number} max
 * @param {object} opts - { y, startX, endX, tickHeight }
 * @returns {{
 *   line:  { x1, y1, x2, y2 },
 *   ticks: Array<{ value, x, y1, y2 }>,
 *   labels: Array<{ value, x, y }>
 * }}
 */
export function numberLineLayout(min, max, opts = {}) { ... }

/**
 * 阵列布局 —— 行×列矩阵排列（乘法场景用）
 *
 * @param {number} rows
 * @param {number} cols
 * @param {object} area - { x, y, w, h }
 * @returns {Array<Array<{cx, cy, row, col}>>}  // [row][col]
 */
export function arrayLayout(rows, cols, area = {}) { ... }

/**
 * 时钟布局 —— 返回表盘上 12 个刻度和两根指针的坐标
 *
 * @param {number} cx, cy - 圆心
 * @param {number} radius
 * @param {number} hour, minute - 时间
 * @returns {{
 *   ticks:  Array<{ x1, y1, x2, y2, label, lx, ly }>,
 *   hourHand:   { x1, y1, x2, y2 },
 *   minuteHand: { x1, y1, x2, y2 }
 * }}
 */
export function clockLayout(cx, cy, radius, hour, minute) { ... }

/**
 * 计算矩形包围盒 —— 给定点集返回边界框
 *
 * @param {Array<{cx, cy}>} points
 * @param {number} padding
 * @returns {{ x, y, w, h }}
 */
export function boundingBox(points, padding = 10) { ... }
```

**设计原则**：
- 所有函数只返回坐标数据（纯计算），不操作 DOM
- 场景用返回值配合 `svg-builder` 创建元素
- 默认参数基于 800×500 画布优化，但可覆盖

---

### 2.3 feedback.js — 对错反馈动画

**目的**：标准化正确/错误反馈，演示模式和练习模式共用。

```js
/**
 * feedback.js — 对错反馈动画
 *
 * 在 SVG 画布上显示反馈动画：✓ / ✗ / 星星 / 庆祝
 * 依赖：window.anime, colors.js, sounds.js
 */

import { CORRECT, WRONG } from './colors.js';
import { playSound } from './sounds.js';

/**
 * 正确反馈 —— 绿色 ✓ 从中心弹出 + 音效
 *
 * @param {SVGElement} svg - 画布
 * @param {object} opts - { x, y, size, duration, sound }
 * @returns {Promise<void>} resolve 后自动清除标记
 */
export async function showCorrect(svg, opts = {}) { ... }

/**
 * 错误反馈 —— 红色 ✗ 抖动 + 音效
 *
 * @param {SVGElement} svg
 * @param {object} opts - { x, y, size, duration, sound }
 * @returns {Promise<void>}
 */
export async function showWrong(svg, opts = {}) { ... }

/**
 * 元素级反馈 —— 给指定元素加绿框/红框闪烁
 *
 * @param {SVGElement|SVGElement[]} targets
 * @param {boolean} correct
 * @returns {Promise<void>}
 */
export async function flashResult(targets, correct) { ... }

/**
 * 完成庆祝 —— 全部答对后的星星/纸屑动画
 *
 * @param {SVGElement} svg
 * @returns {Promise<void>}
 */
export async function celebrate(svg) { ... }

/**
 * 进度星星 —— 在画布顶部显示 N 颗星（已完成亮色，未完成灰色）
 *
 * @param {SVGElement} svg
 * @param {number} total - 总题数
 * @param {number} done  - 已答对数
 * @returns {SVGGElement} 可后续更新
 */
export function createStars(svg, total, done) { ... }

/**
 * 更新进度星星
 */
export function updateStars(starsGroup, done) { ... }
```

---

### 2.4 sounds.js — 音效管理

**目的**：用 Web Audio API 管理短音效，轻量无依赖。

```js
/**
 * sounds.js — 音效管理器
 *
 * 使用 Web Audio API 播放预加载的短音效。
 * 音效文件放在 src/sounds/ 下，格式 mp3。
 * 支持静音开关（尊重用户偏好）。
 */

// 音效注册表（名称 → 路径，相对于页面）
const SOUND_MAP = {
  correct:  'correct.mp3',
  wrong:    'wrong.mp3',
  pop:      'pop.mp3',
  complete: 'complete.mp3',
};

let muted = false;
let audioCtx = null;
const buffers = new Map();

/**
 * 初始化音效系统 —— 预加载所有音效
 * 应在页面加载时调用，传入音效文件所在的基路径。
 *
 * @param {string} basePath - 音效文件目录（相对于当前页面）
 */
export async function initSounds(basePath) { ... }

/**
 * 播放音效
 * @param {string} name - 音效名（如 'correct', 'wrong'）
 */
export function playSound(name) { ... }

/**
 * 设置静音
 */
export function setMute(m) { muted = m; }
export function isMuted() { return muted; }
```

**音效资源**：使用无版权的短提示音（< 50KB 每个），或用 Web Audio API 合成简单音调。

---

### 2.5 svg-builder.js — 扩展公共组件

在现有函数基础上，新增以下工厂函数：

```js
// ── 新增函数 ──

/**
 * 创建十位方块（从 S04/S05 提取公共化）
 * 矩形 + 内嵌 10 个小格 + 底部标签
 *
 * @param {number} cx, cy - 中心坐标
 * @param {string} color
 * @param {string} label  - 底部标签文字，默认 '1 个十'
 * @returns {SVGGElement}
 */
export function createTensBlock(cx, cy, color = '#45B7D1', label = '1 个十') { ... }

/**
 * 创建虚线选框（用于圈选一组元素）
 *
 * @param {number} x, y, w, h
 * @param {string} color
 * @returns {SVGRectElement}
 */
export function createDashedBox(x, y, w, h, color = '#45B7D1') { ... }

/**
 * 创建竖式数字（单个数位，对齐到列）
 *
 * @param {number} x, y
 * @param {string|number} digit
 * @param {object} opts - { fontSize, color, bold }
 * @returns {SVGTextElement}
 */
export function createDigit(x, y, digit, opts = {}) { ... }

/**
 * 创建钟表盘面
 *
 * @param {number} cx, cy, radius
 * @returns {SVGGElement} 包含外圆 + 12 个刻度数字
 */
export function createClockFace(cx, cy, radius) { ... }

/**
 * 创建钟表指针
 *
 * @param {number} cx, cy
 * @param {number} angle - 角度（12点方向为0，顺时针）
 * @param {number} length
 * @param {string} color
 * @param {number} width
 * @returns {SVGLineElement}
 */
export function createClockHand(cx, cy, angle, length, color, width) { ... }

/**
 * 创建硬币/纸币图形
 *
 * @param {number} cx, cy
 * @param {number|string} value - 面值（如 1, 5, '1角'）
 * @param {'coin'|'note'} type
 * @returns {SVGGElement}
 */
export function createMoney(cx, cy, value, type = 'coin') { ... }

/**
 * 创建基本平面图形
 *
 * @param {string} shape - 'circle' | 'rect' | 'triangle' | 'pentagon' | 'hexagon'
 * @param {number} cx, cy
 * @param {number} size
 * @param {string} color
 * @returns {SVGElement}
 */
export function createShape(shape, cx, cy, size, color) { ... }
```

---

### 2.6 animator.js — 扩展动画原语

新增动画效果，同样返回 Promise：

```js
// ── 新增函数 ──

/**
 * 抖动效果（用于错误提示或借位）
 * @param {*} targets
 * @param {{ intensity, duration }} opts
 */
export function shake(targets, { intensity = 6, duration = 400 } = {}) { ... }

/**
 * 弹跳效果（用于正确反馈）
 */
export function bounce(targets, { height = 20, duration = 500 } = {}) { ... }

/**
 * 飞出效果（元素飞出画布并消失）
 * @param {*} targets
 * @param {'left'|'right'|'top'|'bottom'} direction
 */
export function flyAway(targets, direction = 'right', opts = {}) { ... }

/**
 * 颜色渐变（SVG fill 属性过渡）
 * @param {*} targets
 * @param {string} fromColor
 * @param {string} toColor
 */
export function colorTransition(targets, fromColor, toColor, opts = {}) { ... }

/**
 * 脉冲闪烁（透明度循环，用于引导注意力）
 * @param {*} targets
 * @param {number} times - 闪烁次数
 */
export function pulse(targets, { times = 3, duration = 800 } = {}) { ... }

/**
 * 路径运动（元素沿 SVG path 移动）
 * @param {*} targets
 * @param {string} pathD - SVG path d 属性
 */
export function moveAlongPath(targets, pathD, opts = {}) { ... }

/**
 * 旋转动画（用于时钟指针等）
 * @param {*} targets
 * @param {number} fromDeg
 * @param {number} toDeg
 */
export function rotate(targets, fromDeg, toDeg, opts = {}) { ... }
```

---

## 3. 阶段二：交互训练系统

### 3.1 整体架构

练习模式与演示模式平行，共享基础工具层但使用不同的控制器：

```
                    ┌──────────────────┐
                    │    场景页面       │
                    │ (demo / practice)│
                    └────────┬─────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
    ┌─────────▼─────────┐       ┌──────────▼──────────┐
    │    Stepper         │       │   TaskRunner         │
    │  （演示模式）       │       │  （练习模式）         │
    │  next/prev/reset   │       │  出题→作答→判定→反馈  │
    └─────────┬─────────┘       └──────────┬──────────┘
              │                             │
              └──────────────┬──────────────┘
                             │
    ┌─────────┬──────────────┼───────────┬──────────────┐
    │         │              │           │              │
 animator  svg-builder    layout     colors          feedback
    │         │              │           │              │
    └─────────┴──────────────┴───────────┴──────────────┘
                     共享工具层
```

**练习模式用户流程**：

```
开始练习
  → 看题（系统展示问题，如 "3 + ? = 7"）
  → 互动（拖拽圆点 / 输入数字 / 点击选项）
  → 判定（自动检查答案）
  → 反馈（✓ 正确动画 / ✗ 错误提示 + 再试一次）
  → 下一题（或完成庆祝）
```

---

### 3.2 task-runner.js — 练习控制器

```js
/**
 * task-runner.js — 练习模式控制器
 *
 * 管理 出题→作答→判定→反馈 循环。
 * 与 Stepper 平行，用于练习场景。
 */

import { showCorrect, showWrong, celebrate, createStars, updateStars } from './feedback.js';
import { playSound } from './sounds.js';

/**
 * @typedef {object} Task
 * @property {string} question        - 题目描述文字
 * @property {() => Promise<void>} setup - 在画布上渲染题目
 * @property {(answer: any) => boolean} check - 判定答案是否正确
 * @property {() => Promise<void>} onCorrect - 答对后的动画
 * @property {() => Promise<void>} onWrong   - 答错后的动画（可选）
 * @property {() => void} cleanup     - 清理画布
 */

export class TaskRunner {
  /**
   * @param {object} opts
   * @param {Task[]|(() => Task)} opts.tasks - 题目数组或生成函数
   * @param {SVGElement} opts.svg           - 画布元素
   * @param {HTMLElement} opts.questionEl   - 题目显示区域
   * @param {HTMLElement} opts.progressEl   - 进度显示区域
   * @param {HTMLElement} opts.scoreEl      - 得分显示区域
   * @param {() => void} opts.onComplete    - 全部完成回调
   */
  constructor(opts) { ... }

  /** 开始练习 */
  async start() { ... }

  /** 提交答案（由交互组件调用） */
  async submit(answer) { ... }

  /** 跳过当前题 */
  async skip() { ... }

  /** 重新开始 */
  async restart() { ... }

  // ── 内部方法 ──
  async _showTask(index) { ... }
  async _handleCorrect() { ... }
  async _handleWrong() { ... }
  async _nextTask() { ... }
  async _finish() { ... }
}
```

**状态流转**：

```
IDLE → SHOWING → WAITING_ANSWER → CHECKING → FEEDBACK → SHOWING (下一题)
                                                       → COMPLETE (全部答完)
```

---

### 3.3 drag.js — SVG 拖拽交互

```js
/**
 * drag.js — SVG 拖拽系统
 *
 * 让 SVG 元素可拖拽，支持鼠标和触摸。
 * 支持拖放区域判定（drop zone）。
 */

/**
 * 使元素可拖拽
 *
 * @param {SVGElement} el        - 要拖拽的元素
 * @param {SVGSVGElement} svg    - 画布（用于坐标转换）
 * @param {object} opts
 * @param {boolean} opts.constrain - 限制在画布内
 * @param {string}  opts.axis      - 'x' | 'y' | 'both'（限制拖拽方向）
 * @param {(pos: {x,y}) => void} opts.onDrag  - 拖拽中回调
 * @param {(pos: {x,y}) => void} opts.onDrop  - 释放回调
 * @returns {{ destroy: () => void }} 清理句柄
 *
 * 用法：
 *   const handle = makeDraggable(dot, svg, {
 *     onDrop: (pos) => { checkDropZone(pos); }
 *   });
 *   // 清理时：handle.destroy();
 */
export function makeDraggable(el, svg, opts = {}) { ... }

/**
 * 创建拖放区域
 *
 * @param {SVGSVGElement} svg
 * @param {{ x, y, w, h }} rect  - 区域范围
 * @param {object} opts
 * @param {string} opts.hoverColor - 拖入时的高亮色
 * @param {string} opts.label      - 区域文字
 * @returns {{
 *   el: SVGGElement,          - 可视化元素
 *   contains: (pos) => bool,  - 判定点是否在区域内
 *   highlight: () => void,
 *   unhighlight: () => void,
 *   destroy: () => void
 * }}
 */
export function createDropZone(svg, rect, opts = {}) { ... }

/**
 * 将拖拽元素吸附到最近的锚点
 *
 * @param {{x,y}} pos          - 释放位置
 * @param {Array<{x,y}>} anchors - 可用锚点
 * @param {number} threshold   - 吸附距离阈值
 * @returns {{ anchor: {x,y}, index: number } | null}
 */
export function snapToAnchor(pos, anchors, threshold = 40) { ... }
```

**触摸支持**：内部同时监听 `mousedown/mousemove/mouseup` 和 `touchstart/touchmove/touchend`，通过 `SVGSVGElement.getScreenCTM()` 统一坐标转换。

---

### 3.4 input.js — 数字输入组件

```js
/**
 * input.js — SVG 数字输入组件
 *
 * 在 SVG 画布上显示可输入的数字框。
 * 支持虚拟数字键盘（适合触屏）或键盘输入。
 */

/**
 * 创建数字输入框
 *
 * @param {SVGSVGElement} svg
 * @param {number} x, y           - 输入框中心位置
 * @param {object} opts
 * @param {number} opts.maxDigits  - 最多输入几位数（默认 2）
 * @param {string} opts.placeholder - 占位符（默认 '?'）
 * @param {(value: number) => void} opts.onSubmit - 提交回调
 * @returns {{
 *   el: SVGGElement,
 *   getValue: () => number | null,
 *   setValue: (v) => void,
 *   clear: () => void,
 *   focus: () => void,
 *   setCorrect: () => void,   // 绿色边框
 *   setWrong: () => void,     // 红色边框 + 抖动
 *   destroy: () => void
 * }}
 */
export function createNumberInput(svg, x, y, opts = {}) { ... }

/**
 * 创建虚拟数字键盘（0-9 + 删除 + 确定）
 * 固定在画布底部，所有输入框共享一个键盘。
 *
 * @param {SVGSVGElement} svg
 * @param {(key: string) => void} onKey - 按键回调（'0'-'9', 'del', 'ok'）
 * @returns {{
 *   el: SVGGElement,
 *   show: () => void,
 *   hide: () => void,
 *   destroy: () => void
 * }}
 */
export function createNumpad(svg, onKey) { ... }

/**
 * 创建选择题选项（2-4个圆形/方形选项按钮）
 *
 * @param {SVGSVGElement} svg
 * @param {Array<{value: any, label: string}>} options
 * @param {number} y - 选项行的垂直位置
 * @param {(value: any) => void} onSelect
 * @returns {{
 *   el: SVGGElement,
 *   setCorrect: (value) => void,  // 高亮正确选项
 *   disable: () => void,
 *   destroy: () => void
 * }}
 */
export function createChoiceGroup(svg, options, y, onSelect) { ... }
```

---

### 3.5 generator.js — 随机题目生成器

```js
/**
 * generator.js — 随机题目生成器
 *
 * 按知识点和难度级别生成随机算术题目。
 * 保证题目合理（如减法结果非负、除法整除等）。
 */

/**
 * @typedef {object} Problem
 * @property {number} a        - 第一个操作数
 * @property {number} b        - 第二个操作数
 * @property {string} op       - 运算符 '+' | '-' | '×' | '÷'
 * @property {number} answer   - 正确答案
 * @property {string} display  - 显示文字，如 '3 + 4 = ?'
 */

/**
 * 生成加法题
 *
 * @param {object} opts
 * @param {number} opts.maxSum   - 和的上限（默认 10）
 * @param {boolean} opts.carry   - 是否包含进位（默认 false）
 * @param {number} opts.count    - 生成几道题
 * @returns {Problem[]}
 */
export function genAddition(opts = {}) { ... }

/**
 * 生成减法题
 *
 * @param {object} opts
 * @param {number} opts.maxMinuend - 被减数上限（默认 10）
 * @param {boolean} opts.borrow    - 是否包含借位
 * @param {number} opts.count
 * @returns {Problem[]}
 */
export function genSubtraction(opts = {}) { ... }

/**
 * 生成乘法题
 *
 * @param {object} opts
 * @param {number} opts.maxFactor - 最大因数（默认 9，即九九乘法表）
 * @param {number} opts.count
 * @returns {Problem[]}
 */
export function genMultiplication(opts = {}) { ... }

/**
 * 生成除法题（保证整除）
 *
 * @param {object} opts
 * @param {number} opts.maxDivisor  - 最大除数
 * @param {number} opts.maxQuotient - 最大商
 * @param {number} opts.count
 * @returns {Problem[]}
 */
export function genDivision(opts = {}) { ... }

/**
 * 生成填空题（运算中的某个位置空缺）
 *
 * @param {string} type - 'missing_result' | 'missing_operand' | 'missing_operator'
 * @param {object} opts
 * @returns {Problem & { blank: 'a'|'b'|'op'|'answer' }}
 */
export function genFillBlank(type, opts = {}) { ... }

/**
 * 生成比较题（大于/小于/等于）
 *
 * @param {object} opts
 * @returns {{ left: number|string, right: number|string, answer: '>'|'<'|'=' }[]}
 */
export function genComparison(opts = {}) { ... }

/**
 * 按难度级别生成混合题目
 *
 * @param {1|2|3} level - 1=简单, 2=中等, 3=较难
 * @param {number} count
 * @returns {Problem[]}
 */
export function genByLevel(level, count = 5) { ... }
```

---

### 3.6 练习场景模板

每个知识点的练习模式由一个 `practice.js` + `practice.html` 组成。HTML 模板：

```html
<!-- scenes/addition/practice.html -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>加法练习 · 小学算术动画</title>
  <link rel="stylesheet" href="../../css/common.css">
  <link rel="stylesheet" href="../../css/practice.css">
</head>
<body>
  <div class="scene-page">
    <h1 class="scene-title">➕ 加法练习</h1>

    <svg id="canvas" class="svg-canvas" viewBox="0 0 800 500">
      <!-- 练习内容由 practice.js 动态生成 -->
    </svg>

    <div id="question" class="step-desc">准备好了吗？点击开始！</div>

    <div class="controls">
      <span id="progress" class="step-indicator"></span>
      <button id="btn-start" class="btn btn-next">开始练习</button>
      <button id="btn-skip" class="btn btn-prev" disabled>跳过</button>
      <button id="btn-restart" class="btn btn-reset" disabled>重新开始</button>
    </div>

    <div class="practice-footer">
      <span id="score">🌟 0 / 5</span>
      <button id="btn-mute" class="btn-icon" title="静音">🔊</button>
    </div>

    <p style="text-align:center;margin-top:-8px;">
      <a href="index.html" style="color:#aaa;font-size:14px;">← 看演示</a>
      &nbsp;|&nbsp;
      <a href="../../index.html" style="color:#aaa;font-size:14px;">← 返回首页</a>
    </p>
  </div>

  <script src="../../lib/anime.min.js"></script>
  <script type="module" src="practice.js"></script>
</body>
</html>
```

练习 JS 模板：

```js
// scenes/addition/practice.js
import { TaskRunner } from '../../utils/task-runner.js';
import { genAddition } from '../../utils/generator.js';
import { createDot, createOperator, createLabel } from '../../utils/svg-builder.js';
import { twoGroupLayout } from '../../utils/layout.js';
import { createNumberInput, createNumpad } from '../../utils/input.js';
import { KNOWN, EMPHASIS, RESULT } from '../../utils/colors.js';
import { initSounds } from '../../utils/sounds.js';
import { popInStagger, fadeIn } from '../../utils/animator.js';

const svg = document.getElementById('canvas');

// 初始化音效
await initSounds('../../sounds/');

// 生成 5 道加法题（和 ≤ 10）
const problems = genAddition({ maxSum: 10, count: 5 });

// 将 Problem 转为 Task
const tasks = problems.map(p => ({
  question: p.display,

  setup: async () => {
    // 用 twoGroupLayout 自动排布左右两组圆点
    const { left, right } = twoGroupLayout(p.a, p.b);
    // 左组圆点
    const dotsA = left.map(({ cx, cy }, i) =>
      createDot(cx, cy, 24, KNOWN, i + 1));
    dotsA.forEach(d => svg.appendChild(d));
    await popInStagger(dotsA);
    // 右组圆点
    const dotsB = right.map(({ cx, cy }, i) =>
      createDot(cx, cy, 24, EMPHASIS, i + 1));
    dotsB.forEach(d => svg.appendChild(d));
    await popInStagger(dotsB);
    // 输入框
    createNumberInput(svg, 400, 430, {
      onSubmit: (val) => runner.submit(val),
    });
  },

  check: (answer) => answer === p.answer,

  onCorrect: async () => { /* 合并动画 */ },

  cleanup: () => {
    svg.querySelectorAll('g, text, rect, line').forEach(el => el.remove());
  },
}));

const runner = new TaskRunner({
  tasks,
  svg,
  questionEl: document.getElementById('question'),
  progressEl: document.getElementById('progress'),
  scoreEl:    document.getElementById('score'),
  onComplete: () => { /* 跳转到下一知识点或显示总结 */ },
});

document.getElementById('btn-start').addEventListener('click', () => runner.start());
document.getElementById('btn-skip').addEventListener('click', () => runner.skip());
document.getElementById('btn-restart').addEventListener('click', () => runner.restart());
```

---

## 4. 导航与页面结构升级

首页 `index.html` 升级为按年级/类别分区，支持演示和练习双入口：

```
┌───────────────────────────────────────────┐
│          🔢 小学算术动画                    │
│    [一年级]  [二年级]  [全部]  ← 筛选标签   │
├───────────────────────────────────────────┤
│  ┌──────┐  ┌──────┐  ┌──────┐             │
│  │ 🔵   │  │ ➕   │  │ ➖   │             │
│  │ 数数  │  │ 加法  │  │ 减法  │            │
│  │1年级  │  │1年级  │  │1年级  │            │
│  │[看][练]│  │[看][练]│  │[看][练]│          │
│  └──────┘  └──────┘  └──────┘             │
│                                           │
│  ┌──────┐  ┌──────┐  ┌──────┐             │
│  │ 🔢   │  │ 🔣   │  │ 📐   │             │
│  │进位加法│  │借位减法│  │竖式加法│           │
│  │2年级  │  │2年级  │  │2年级  │            │
│  │[看][练]│  │[看][练]│  │[看][练]│          │
│  └──────┘  └──────┘  └──────┘             │
└───────────────────────────────────────────┘
```

每张卡片两个入口：
- **[看]** → `scenes/<name>/index.html`（演示模式，已有）
- **[练]** → `scenes/<name>/practice.html`（练习模式，新增）

---

## 5. 触屏适配

### CSS 层面

```css
/* practice.css 中追加 */

/* 触摸友好的按钮尺寸 */
@media (pointer: coarse) {
  .btn {
    min-height: 48px;
    min-width: 48px;
    padding: 12px 28px;
    font-size: 18px;
  }

  .step-desc {
    font-size: 20px;
  }
}

/* 平板横屏优化 */
@media (max-width: 900px) and (orientation: landscape) {
  .svg-canvas {
    height: auto;
    max-height: 60vh;
  }
}

/* 手机竖屏 */
@media (max-width: 600px) {
  .scene-page { padding: 12px 8px 0; }
  h1.scene-title { font-size: 18px; }
  .svg-canvas { height: auto; }
  .controls { gap: 8px; flex-wrap: wrap; }
}
```

### JS 层面

`drag.js` 内部同时处理 mouse 和 touch 事件，示例核心逻辑：

```js
// 统一坐标转换
function getEventPoint(svg, evt) {
  const pt = svg.createSVGPoint();
  const touch = evt.touches ? evt.touches[0] : evt;
  pt.x = touch.clientX;
  pt.y = touch.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

// 同时绑定 mouse 和 touch
el.addEventListener('mousedown', startDrag);
el.addEventListener('touchstart', startDrag, { passive: false });
```

---

## 6. 场景扩展规划

### 一年级（6-7 岁）

| 编号 | 场景 | 演示 | 练习 | 优先级 |
|------|------|------|------|--------|
| S01 | 数数 1-20 | ✅ 已有 | 🆕 | 高 |
| S02 | 加法合并（10以内） | ✅ 已有 | 🆕 | 高 |
| S03 | 减法分离（10以内） | ✅ 已有 | 🆕 | 高 |
| S12 | 比大小 | 🆕 | 🆕 | 中 |
| S13 | 认识图形（圆/方/三角） | 🆕 | 🆕 | 中 |
| S14 | 数轴跳跃 | 🆕 | 🆕 | 中 |
| S15 | 凑十法 | 🆕 | 🆕 | 高 |

### 二年级（7-8 岁）

| 编号 | 场景 | 演示 | 练习 | 优先级 |
|------|------|------|------|--------|
| S04 | 进位加法 | ✅ 已有 | 🆕 | 高 |
| S05 | 借位减法 | ✅ 已有 | 🆕 | 高 |
| S06 | 竖式加法 | 🆕 | 🆕 | 高 |
| S07 | 竖式减法 | 🆕 | 🆕 | 高 |
| S08 | 乘法阵列 | 🆕 | 🆕 | 高 |
| S09 | 乘法与重复加法 | 🆕 | 🆕 | 中 |
| S10 | 除法等分 | 🆕 | 🆕 | 高 |
| S11 | 除法包含 | 🆕 | 🆕 | 中 |
| S16 | 认识时钟 | 🆕 | 🆕 | 中 |
| S17 | 认识人民币 | 🆕 | 🆕 | 低 |
| S18 | 找规律填数 | 🆕 | 🆕 | 中 |
| S19 | 100以内加减法 | 🆕 | 🆕 | 高 |
| S20 | 连加连减 | 🆕 | 🆕 | 中 |

---

## 7. 实施顺序与依赖关系

```
阶段一（基础层）          阶段二（交互训练）
────────────────        ────────────────────

[1] colors.js ─────┐
                    │
[2] layout.js ─────┤
                    ├──→ [7] generator.js
[3] svg-builder    │
    扩展 ──────────┤
                    ├──→ [8] task-runner.js ──→ [11] 加法 practice.js
[4] animator.js    │                      ├──→ [12] 减法 practice.js
    扩展 ──────────┤                      ├──→ [13] 进位 practice.js
                    │                      └──→ [14] 更多练习...
[5] feedback.js ───┤
                    ├──→ [9] drag.js
[6] sounds.js ─────┘
                    └──→ [10] input.js

     ↓ 阶段一完成后
[*] 重构 S04/S05 使用公共 createTensBlock
[*] 已有场景颜色迁移到 colors.js
[*] 完成 S06-S11 演示场景
```

**建议开发顺序**：

1. `colors.js` → 最简单，立即可用
2. `layout.js` → 核心基础，后续场景全部依赖
3. `svg-builder.js` 扩展 → 提取 `createTensBlock`，新增 `createDashedBox`
4. `animator.js` 扩展 → 新增 `shake`、`bounce`、`flyAway`
5. `feedback.js` → 依赖 colors + animator
6. `sounds.js` → 独立模块，可与上述并行
7. `generator.js` → 独立模块，纯逻辑
8. `task-runner.js` → 依赖 feedback + sounds
9. `drag.js` → 独立，但需要 input 配合测试
10. `input.js` → 依赖 svg-builder
11. 第一个练习场景（加法 practice.js）→ 验证整个管线
12. 后续练习场景逐个推进

---

## 附录：兼容性说明

- 保持**零构建**：所有新模块仍为 ES Module，`<script type="module">` 加载
- 保持 **anime.js 全局加载**：新动画函数继续依赖 `window.anime`
- **浏览器要求**：Chrome 80+、Safari 14+、Firefox 78+（均支持 ES Module + Web Audio API）
- **文件协议不可用**：必须通过 HTTP 服务器访问（`python3 -m http.server`）

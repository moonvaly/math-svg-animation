# 小学算术 SVG 动画项目设计文档

## 项目概述

本项目为小学阶段（1-6年级）的算术知识点提供可视化 SVG 动画演示。动画支持分步交互，适合课堂教学使用，教师可通过点击"下一步"逐步展示计算过程。

---

## 技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| 动画核心 | [anime.js](https://animejs.com/) v3.x | 轻量时序动画库（~17KB gzip） |
| 图形 | SVG（内联于 HTML） | 矢量图形，任意分辨率清晰 |
| 交互 | 原生 JavaScript（ES6+） | 无框架依赖 |
| 样式 | CSS3 | 布局与基础样式 |
| 运行环境 | 浏览器直接打开（无需构建） | 支持 Chrome / Firefox / Safari / Edge |

---

## 目录结构

```
math_svg_animation/
├── docs/
│   ├── design.md          # 本文档
│   └── scenes.md          # 各场景详细规格
├── src/
│   ├── index.html         # 场景导航首页
│   ├── lib/
│   │   └── anime.min.js   # anime.js 库文件
│   ├── css/
│   │   └── common.css     # 全局样式（按钮、布局、字体）
│   ├── utils/
│   │   ├── animator.js    # 封装 anime.js 的公共动画工具
│   │   ├── svg-builder.js # SVG 元素创建辅助函数
│   │   └── stepper.js     # 分步控制器（Next/Prev/Reset）
│   └── scenes/
│       ├── addition/
│       │   ├── index.html     # 加法场景页面
│       │   └── scene.js       # 加法动画逻辑
│       ├── subtraction/
│       ├── multiplication/
│       ├── division/
│       └── carry-borrow/      # 进位与借位
└── test/
    └── utils/             # 工具函数单元测试
```

---

## 核心模块设计

### 1. stepper.js — 分步控制器

每个场景由若干"步骤（Step）"组成，控制器管理步骤推进：

```
步骤状态机：  [初始] → [步骤1] → [步骤2] → ... → [完成]
                ↑________________________↓  (Reset)
```

- `next()` — 执行下一步动画
- `prev()` — 回退到上一步（可选）
- `reset()` — 重置到初始状态
- 自动更新 Next 按钮的启用/禁用状态

### 2. animator.js — 公共动画工具

封装常用动画原语，统一缓动曲线和时长：

- `fadeIn(el, delay)` — 元素淡入
- `slideIn(el, direction, delay)` — 元素从方向滑入
- `highlight(el)` — 闪烁高亮（用于强调数字）
- `moveToTarget(el, targetEl, callback)` — 元素移动到目标位置（用于合并/分组）
- `countUp(el, from, to, duration)` — 数字滚动计数

### 3. svg-builder.js — SVG 元素工厂

动态创建场景中的 SVG 元素：

- `createCircle(cx, cy, r, color)` — 计数圆点
- `createNumberBlock(x, y, value, color)` — 数字方块
- `createArrow(x1, y1, x2, y2)` — 箭头
- `createBrace(x, y, width, label)` — 花括号（用于标注总数）

---

## 场景列表

### 第一阶段：数与计数基础（1年级）

| 编号 | 场景名 | 目录 | 核心概念 |
|------|--------|------|---------|
| S01 | 数数动画 | `counting` | 1-20 逐个出现 |
| S02 | 加法合并 | `addition` | 两组物体合并求和 |
| S03 | 减法分离 | `subtraction` | 从一组中移走若干 |

### 第二阶段：进退位运算（2年级）

| 编号 | 场景名 | 目录 | 核心概念 |
|------|--------|------|---------|
| S04 | 十位进位 | `carry-borrow` | 个位满十向十位进1 |
| S05 | 十位借位 | `carry-borrow` | 十位借1到个位 |
| S06 | 竖式加法 | `vertical-add` | 列竖式逐位相加 |
| S07 | 竖式减法 | `vertical-sub` | 列竖式逐位相减 |

### 第三阶段：乘除法（3年级）

| 编号 | 场景名 | 目录 | 核心概念 |
|------|--------|------|---------|
| S08 | 乘法阵列 | `multiplication` | 行列排布理解乘法 |
| S09 | 重复加法 | `multiplication` | 乘法是重复加法 |
| S10 | 除法分组 | `division` | 平均分配若干组 |
| S11 | 除法包含 | `division` | 看能分几组 |

### 第四阶段：扩展（4-6年级，待规划）

- 分数的直观表示
- 小数点的位值动画
- 混合运算顺序

---

## 动画设计规范

### 视觉规范

| 属性 | 规范值 |
|------|--------|
| 画布尺寸 | 800 × 500 px（16:10，适合投影仪） |
| 主色（强调） | `#FF6B35`（橙红） |
| 辅色（已知数） | `#4ECDC4`（青绿） |
| 结果色 | `#45B7D1`（蓝） |
| 背景色 | `#FAFAFA` |
| 数字字体 | 'Comic Sans MS' 或系统圆体，36px |
| 说明文字 | 18px，`#333` |

### 动画规范

| 属性 | 规范值 |
|------|--------|
| 标准动画时长 | 600ms |
| 强调动画时长 | 300ms |
| 步骤间延迟 | 200ms |
| 缓动函数 | `easeOutElastic`（弹跳）用于出现；`easeInOutQuad` 用于移动 |

### 交互规范

- 页面底部固定控制栏：`[← 上一步]  步骤 2/5  [下一步 →]`  `[重置]`
- 动画播放期间按钮禁用，防止跳步
- 每个步骤配有文字说明区（顶部或底部）

---

## 开发约定

- 每个场景的 `scene.js` 导出一个 `init()` 函数，由页面加载时调用
- 场景内动画步骤用数组定义，每个元素是 `() => Promise` 或 `() => anime.timeline()`
- 不使用全局变量，场景状态封装在场景模块内部
- SVG 元素的 `id` 命名规则：`场景前缀-元素描述`，如 `add-group-a`、`add-plus-sign`

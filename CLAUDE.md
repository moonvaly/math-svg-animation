# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

小学算术 SVG 动画演示项目。每个算术知识点对应一个独立场景页面，使用内联 SVG + anime.js 实现分步交互动画，供课堂教学使用。浏览器直接打开 HTML 文件，无需构建工具。

## Running the Project

**必须通过 HTTP 服务器访问**（ES Module 在 `file://` 协议下被浏览器 CORS 策略拦截）：

```bash
# 在项目根目录启动服务器
python3 -m http.server 8080
# 然后访问 http://localhost:8080/src/
```

不要直接用 `open src/index.html` 打开文件，会导致 scene.js 加载失败。

## Architecture

详细设计见 `docs/design.md`。核心架构如下：

```
src/
├── lib/anime.min.js       # anime.js v3 动画库（唯一外部依赖）
├── css/common.css         # 全局样式
├── utils/
│   ├── stepper.js         # 分步控制器：管理 next/prev/reset 状态机
│   ├── animator.js        # 封装 anime.js 的公共动画原语
│   └── svg-builder.js     # SVG 元素工厂函数
└── scenes/<name>/
    ├── index.html         # 场景页面（内联 SVG 画布 800×500）
    └── scene.js           # 导出 init()，定义步骤数组
```

每个场景的 `scene.js` 结构：
```js
// 步骤数组，每个元素是返回 anime timeline 的函数
const steps = [ () => { /* step 1 */ }, () => { /* step 2 */ } ];
export function init() { stepper.setup(steps); }
```

## Key Conventions

- **画布尺寸**：800 × 500px，适合投影仪（16:10）
- **SVG id 命名**：`场景前缀-元素描述`，如 `add-group-a`、`carry-tens-digit`
- **颜色**：强调色 `#FF6B35`，已知数 `#4ECDC4`，结果 `#45B7D1`
- **动画时长**：标准 600ms，强调 300ms；缓动出现用 `easeOutElastic`，移动用 `easeInOutQuad`
- **动画期间禁用按钮**，防止步骤跳乱
- 场景状态不用全局变量，封装在场景模块内部

## Scene Inventory

已规划场景见 `docs/design.md` 的场景列表（S01–S11）。当前实现进度在 `docs/scenes.md`。

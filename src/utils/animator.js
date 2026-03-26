/**
 * animator.js — 公共动画原语
 *
 * 封装 anime.js，统一缓动曲线和时长。
 * 所有函数返回 Promise，resolve 于动画结束。
 *
 * 依赖：全局 window.anime（由页面加载 anime.min.js 提供）
 */

const DUR  = 600;   // 标准动画时长 ms
const DUR_S = 300;  // 短动画时长 ms

/** 等待指定毫秒 */
export const wait = (ms) => new Promise(r => setTimeout(r, ms));

/** 元素淡入（从透明到不透明） */
export function fadeIn(targets, { duration = DUR, delay = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity: [0, 1],
      duration,
      delay,
      easing: 'easeOutQuad',
      complete: resolve,
    });
  });
}

/** 元素淡出 */
export function fadeOut(targets, { duration = DUR_S, delay = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity: [1, 0],
      duration,
      delay,
      easing: 'easeInQuad',
      complete: resolve,
    });
  });
}

/**
 * 弹入出现（缩放 + 淡入）— 适合数字/图形首次出现
 */
export function popIn(targets, { duration = DUR, delay = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity:  [0, 1],
      scale:    [0.3, 1],
      duration,
      delay,
      easing: 'easeOutElastic(1, .6)',
      complete: resolve,
    });
  });
}

/**
 * 从指定方向滑入
 * @param {'left'|'right'|'top'|'bottom'} direction
 */
export function slideIn(targets, direction = 'left', { duration = DUR, delay = 0 } = {}) {
  const offset = 80;
  const from = {
    left:   { translateX: -offset, translateY: 0 },
    right:  { translateX:  offset, translateY: 0 },
    top:    { translateX: 0, translateY: -offset },
    bottom: { translateX: 0, translateY:  offset },
  }[direction];

  return new Promise(resolve => {
    anime({
      targets,
      opacity:    [0, 1],
      translateX: [from.translateX, 0],
      translateY: [from.translateY, 0],
      duration,
      delay,
      easing: 'easeOutQuad',
      complete: resolve,
    });
  });
}

/**
 * 高亮闪烁（用于强调某个数字或元素）
 */
export function highlight(targets, { color = '#FF6B35', times = 2 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      scale:    [1, 1.25, 1],
      duration: DUR_S * times,
      easing:   'easeInOutSine',
      loop:     false,
      complete: resolve,
    });
  });
}

/**
 * 将元素从当前位置移动到目标元素的位置
 * @param {SVGElement|HTMLElement} el       - 要移动的元素
 * @param {SVGElement|HTMLElement} targetEl - 目标位置参考元素
 */
export function moveToTarget(el, targetEl, { duration = DUR, delay = 0 } = {}) {
  const srcRect  = el.getBoundingClientRect();
  const dstRect  = targetEl.getBoundingClientRect();
  const dx = dstRect.left + dstRect.width  / 2 - (srcRect.left + srcRect.width  / 2);
  const dy = dstRect.top  + dstRect.height / 2 - (srcRect.top  + srcRect.height / 2);

  return new Promise(resolve => {
    anime({
      targets: el,
      translateX: dx,
      translateY: dy,
      duration,
      delay,
      easing: 'easeInOutQuad',
      complete: resolve,
    });
  });
}

/**
 * 数字滚动计数动画（更新元素 textContent）
 * @param {HTMLElement|SVGTextElement} el
 * @param {number} from
 * @param {number} to
 */
export function countUp(el, from, to, { duration = DUR } = {}) {
  return new Promise(resolve => {
    anime({
      targets:  { val: from },
      val:      to,
      round:    1,
      duration,
      easing:   'easeOutQuad',
      update(anim) {
        el.textContent = anim.animatables[0].target.val;
      },
      complete: resolve,
    });
  });
}

/**
 * 同时对多个元素执行 popIn，每个元素间隔 stagger ms
 */
export function popInStagger(targets, { duration = DUR, stagger = 80 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity: [0, 1],
      scale:   [0.3, 1],
      duration,
      delay:   anime.stagger(stagger),
      easing:  'easeOutElastic(1, .6)',
      complete: resolve,
    });
  });
}

/**
 * 绘制路径动画（stroke-dashoffset）
 * targets 应是 <path> 或 <line> 等带 stroke 的元素
 */
export function drawPath(targets, { duration = DUR * 1.5, delay = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      strokeDashoffset: [anime.setDashoffset, 0],
      duration,
      delay,
      easing:   'easeInOutSine',
      complete: resolve,
    });
  });
}

// ═══════════════════════════════════════════
//  升级新增动画原语
// ═══════════════════════════════════════════

/**
 * 抖动效果（错误提示、借位提醒）
 */
export function shake(targets, { intensity = 6, duration = 400 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      translateX: [0, -intensity, intensity, -intensity * 0.7, intensity * 0.7, 0],
      duration,
      easing: 'easeInOutSine',
      complete: resolve,
    });
  });
}

/**
 * 弹跳效果（正确反馈）
 */
export function bounce(targets, { height = 20, duration = 500 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      translateY: [0, -height, 0, -height * 0.4, 0],
      duration,
      easing: 'easeInOutSine',
      complete: resolve,
    });
  });
}

/**
 * 飞出效果（元素飞出画布并消失）
 * @param {'left'|'right'|'top'|'bottom'} direction
 */
export function flyAway(targets, direction = 'right', { duration = DUR, delay = 0 } = {}) {
  const dist = 600;
  const to = {
    left:   { translateX: -dist, translateY: 0 },
    right:  { translateX:  dist, translateY: 0 },
    top:    { translateX: 0, translateY: -dist },
    bottom: { translateX: 0, translateY:  dist },
  }[direction] || { translateX: dist, translateY: 0 };

  return new Promise(resolve => {
    anime({
      targets,
      translateX: to.translateX,
      translateY: to.translateY,
      opacity: 0,
      scale: 0.5,
      duration,
      delay,
      easing: 'easeInQuad',
      complete: resolve,
    });
  });
}

/**
 * 脉冲闪烁（透明度循环，引导注意力）
 */
export function pulse(targets, { times = 3, duration = 800 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity: [1, 0.3, 1],
      duration: duration / times,
      loop: times,
      easing: 'easeInOutSine',
      complete: resolve,
    });
  });
}

/**
 * 旋转动画（时钟指针等）
 * @param {number} fromDeg
 * @param {number} toDeg
 */
export function rotate(targets, fromDeg, toDeg, { duration = DUR, delay = 0, cx = 0, cy = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      rotate: [fromDeg, toDeg],
      transformOrigin: [`${cx}px ${cy}px`],
      duration,
      delay,
      easing: 'easeInOutQuad',
      complete: resolve,
    });
  });
}

/**
 * 缩放出现（先放大后归位，用于强调展示）
 */
export function zoomIn(targets, { duration = DUR, delay = 0, from = 0 } = {}) {
  return new Promise(resolve => {
    anime({
      targets,
      opacity: [0, 1],
      scale:   [from, 1.15, 1],
      duration,
      delay,
      easing: 'easeOutBack',
      complete: resolve,
    });
  });
}

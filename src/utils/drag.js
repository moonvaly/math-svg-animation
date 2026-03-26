/**
 * drag.js — SVG 拖拽系统
 *
 * 让 SVG 元素可拖拽，同时支持鼠标和触摸。
 * 使用 SVG 坐标系，避免 CSS transform 与 SVG transform 混用问题。
 */

/**
 * 将屏幕/页面坐标转换为 SVG 坐标
 * @param {SVGSVGElement} svg
 * @param {number} clientX
 * @param {number} clientY
 * @returns {{x: number, y: number}}
 */
function toSVGPoint(svg, clientX, clientY) {
  const pt  = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

/**
 * 从事件获取坐标（兼容鼠标和触摸）
 */
function getEventClient(evt) {
  if (evt.touches && evt.touches.length > 0) {
    return { clientX: evt.touches[0].clientX, clientY: evt.touches[0].clientY };
  }
  return { clientX: evt.clientX, clientY: evt.clientY };
}

/**
 * 使 SVG 元素可拖拽
 *
 * @param {SVGElement}    el    要拖拽的元素（通常是 <g>）
 * @param {SVGSVGElement} svg   画布
 * @param {object}        [opts]
 * @param {string}  [opts.axis]            'x'|'y'|'both'（默认 'both'）
 * @param {boolean} [opts.constrain]        是否限制在画布内（默认 false）
 * @param {(pos:{x,y}, el:SVGElement)=>void} [opts.onDrag]  拖拽中回调
 * @param {(pos:{x,y}, el:SVGElement)=>void} [opts.onDrop]  释放回调
 * @param {(el:SVGElement)=>void}            [opts.onStart] 开始拖拽回调
 * @returns {{ destroy: () => void }}
 */
export function makeDraggable(el, svg, opts = {}) {
  const { axis = 'both', constrain = false, onDrag, onDrop, onStart } = opts;

  let dragging  = false;
  let startSVG  = { x: 0, y: 0 };  // 拖拽开始时的 SVG 坐标
  let startTX   = 0;                // 拖拽开始时 el 的 translateX
  let startTY   = 0;

  // 获取元素当前 translate
  function getCurrentTranslate() {
    const t = el.transform.baseVal;
    for (let i = 0; i < t.numberOfItems; i++) {
      const item = t.getItem(i);
      if (item.type === SVGTransform.SVG_TRANSFORM_TRANSLATE) {
        return { x: item.matrix.e, y: item.matrix.f };
      }
    }
    return { x: 0, y: 0 };
  }

  // 设置元素 translate
  function setTranslate(dx, dy) {
    // 移除旧的 translate transform
    const t = el.transform.baseVal;
    for (let i = t.numberOfItems - 1; i >= 0; i--) {
      if (t.getItem(i).type === SVGTransform.SVG_TRANSFORM_TRANSLATE) {
        t.removeItem(i);
      }
    }
    const newT = svg.createSVGTransform();
    newT.setTranslate(dx, dy);
    t.appendItem(newT);
  }

  function onPointerDown(evt) {
    evt.preventDefault();
    dragging = true;
    el.style.cursor = 'grabbing';

    const { clientX, clientY } = getEventClient(evt);
    startSVG = toSVGPoint(svg, clientX, clientY);

    const cur = getCurrentTranslate();
    startTX = cur.x;
    startTY = cur.y;

    if (onStart) onStart(el);

    // 提升 z 层级
    svg.appendChild(el);
  }

  function onPointerMove(evt) {
    if (!dragging) return;
    evt.preventDefault();

    const { clientX, clientY } = getEventClient(evt);
    const cur = toSVGPoint(svg, clientX, clientY);

    let dx = startTX + (cur.x - startSVG.x);
    let dy = startTY + (cur.y - startSVG.y);

    if (axis === 'x') dy = startTY;
    if (axis === 'y') dx = startTX;

    setTranslate(dx, dy);
    if (onDrag) onDrag({ x: dx, y: dy }, el);
  }

  function onPointerUp(evt) {
    if (!dragging) return;
    dragging = false;
    el.style.cursor = 'grab';

    const cur = getCurrentTranslate();
    if (onDrop) onDrop({ x: cur.x, y: cur.y }, el);
  }

  // 绑定事件：在元素上 mousedown/touchstart，在 document 上 move/up（防止快速移出元素）
  el.addEventListener('mousedown',  onPointerDown);
  el.addEventListener('touchstart', onPointerDown, { passive: false });
  document.addEventListener('mousemove',  onPointerMove);
  document.addEventListener('touchmove',  onPointerMove, { passive: false });
  document.addEventListener('mouseup',    onPointerUp);
  document.addEventListener('touchend',   onPointerUp);

  el.style.cursor = 'grab';

  return {
    destroy() {
      el.removeEventListener('mousedown',  onPointerDown);
      el.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('mousemove',  onPointerMove);
      document.removeEventListener('touchmove',  onPointerMove);
      document.removeEventListener('mouseup',    onPointerUp);
      document.removeEventListener('touchend',   onPointerUp);
      el.style.cursor = '';
    },
  };
}

/**
 * 创建拖放区域（可视化 + 碰撞检测）
 *
 * @param {SVGSVGElement} svg
 * @param {{ x, y, w, h }} rect
 * @param {object} [opts]
 * @param {string} [opts.color='#4ECDC4']
 * @param {string} [opts.hoverColor='#FF6B35']
 * @param {string} [opts.label]
 * @returns {{
 *   el: SVGGElement,
 *   contains: (pos:{x,y}) => boolean,
 *   highlight: () => void,
 *   unhighlight: () => void,
 *   destroy: () => void
 * }}
 */
export function createDropZone(svg, { x, y, w, h }, opts = {}) {
  const { color = '#4ECDC4', hoverColor = '#FF6B35', label = '' } = opts;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
    return node;
  }

  const g = el('g', {});

  const bg = el('rect', {
    x, y, width: w, height: h,
    rx: 14,
    fill: color,
    opacity: 0.15,
    stroke: color,
    'stroke-width': 2.5,
    'stroke-dasharray': '6,4',
  });
  g.appendChild(bg);

  if (label) {
    const t = el('text', {
      x: x + w / 2,
      y: y + h / 2,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: color,
      'font-size': 18,
      'font-family': 'inherit',
    });
    t.textContent = label;
    g.appendChild(t);
  }

  svg.appendChild(g);

  return {
    el: g,
    contains({ x: px, y: py }) {
      return px >= x && px <= x + w && py >= y && py <= y + h;
    },
    highlight() {
      bg.setAttribute('stroke', hoverColor);
      bg.setAttribute('opacity', '0.25');
    },
    unhighlight() {
      bg.setAttribute('stroke', color);
      bg.setAttribute('opacity', '0.15');
    },
    destroy() { g.remove(); },
  };
}

/**
 * 将释放位置吸附到最近的锚点
 *
 * @param {{ x, y }} pos          释放位置（SVG 坐标 + translate）
 * @param {Array<{ x, y }>} anchors
 * @param {number} [threshold=50]  超出此距离不吸附
 * @returns {{ anchor: {x,y}, index: number } | null}
 */
export function snapToAnchor(pos, anchors, threshold = 50) {
  let best = null;
  let bestDist = threshold;

  anchors.forEach((a, i) => {
    const dist = Math.hypot(pos.x - a.x, pos.y - a.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = { anchor: a, index: i };
    }
  });

  return best;
}

/**
 * 将元素动画移动到指定 SVG 坐标（translate）
 *
 * @param {SVGElement} el
 * @param {{ x, y }} target  目标 translate
 * @param {number} [duration=300]
 * @returns {Promise<void>}
 */
export function animateToPos(el, target, duration = 300) {
  return new Promise(resolve => {
    anime({
      targets: el,
      translateX: target.x,
      translateY: target.y,
      duration,
      easing: 'easeOutQuad',
      complete: resolve,
    });
  });
}

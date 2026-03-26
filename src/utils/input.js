/**
 * input.js — SVG 数字输入组件
 *
 * 在 SVG 画布上显示可输入的数字框和虚拟键盘。
 * 支持鼠标点击和触摸操作。
 */

import { CORRECT, WRONG } from './colors.js';

// 使用全局 window.anime（由页面 script 标签加载），避免跨模块缓存问题
function _shake(targets) {
  anime({
    targets,
    translateX: [0, -6, 6, -4, 4, 0],
    duration: 400,
    easing: 'easeInOutSine',
  });
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

// ── 全局共享键盘实例 ──────────────────────────
let _sharedNumpad = null;
let _activeInput  = null;

/**
 * 创建数字输入框
 *
 * @param {SVGSVGElement} svg
 * @param {number} x, y        中心坐标
 * @param {object} [opts]
 * @param {number}  [opts.maxDigits=2]
 * @param {string}  [opts.placeholder='?']
 * @param {number}  [opts.width=80]
 * @param {number}  [opts.height=60]
 * @param {(value:number)=>void} [opts.onSubmit]
 * @returns {{
 *   el: SVGGElement,
 *   getValue: () => number|null,
 *   setValue: (v:number) => void,
 *   clear: () => void,
 *   focus: () => void,
 *   setCorrect: () => void,
 *   setWrong: () => void,
 *   destroy: () => void
 * }}
 */
export function createNumberInput(svg, x, y, opts = {}) {
  const {
    maxDigits   = 2,
    placeholder = '?',
    width       = 80,
    height      = 60,
    onSubmit    = null,
  } = opts;

  let value = '';

  const g = el('g', { opacity: 1 });

  const bg = el('rect', {
    x: x - width / 2, y: y - height / 2,
    width, height,
    rx: 10,
    fill: '#FFF8F0',
    stroke: '#CCC',
    'stroke-width': 2.5,
  });
  g.appendChild(bg);

  const textEl = el('text', {
    x, y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    fill: '#333',
    'font-size': 36,
    'font-weight': 'bold',
    'font-family': 'inherit',
  });
  textEl.textContent = placeholder;
  g.appendChild(textEl);

  svg.appendChild(g);

  function updateDisplay() {
    textEl.textContent = value === '' ? placeholder : value;
    textEl.setAttribute('fill', value === '' ? '#BBB' : '#333');
  }

  function appendDigit(d) {
    if (String(value).length >= maxDigits) return;
    value += d;
    updateDisplay();
  }

  function deleteLast() {
    if (value.length === 0) return;
    value = value.slice(0, -1);
    updateDisplay();
  }

  function focusInput() {
    _activeInput = api;
    bg.setAttribute('stroke', '#FF6B35');
    bg.setAttribute('stroke-width', '3');

    // 确保键盘可见
    if (_sharedNumpad) _sharedNumpad.show();
  }

  function blurInput() {
    bg.setAttribute('stroke', '#CCC');
    bg.setAttribute('stroke-width', '2.5');
  }

  // 点击激活输入框
  g.addEventListener('click', (evt) => {
    evt.stopPropagation();
    if (_activeInput && _activeInput !== api) _activeInput._blur();
    focusInput();
  });
  g.addEventListener('touchstart', (evt) => {
    evt.stopPropagation();
    if (_activeInput && _activeInput !== api) _activeInput._blur();
    focusInput();
  }, { passive: true });

  const api = {
    el: g,
    getValue() { return value === '' ? null : parseInt(value, 10); },
    setValue(v) { value = String(v); updateDisplay(); },
    clear()     { value = ''; updateDisplay(); },
    focus()     { focusInput(); },
    _blur()     { blurInput(); },
    _appendDigit: appendDigit,
    _deleteLast:  deleteLast,
    _submit() {
      if (value === '') return;
      if (onSubmit) onSubmit(parseInt(value, 10));
    },
    setCorrect() {
      bg.setAttribute('stroke', CORRECT);
      bg.setAttribute('stroke-width', '3');
      textEl.setAttribute('fill', CORRECT);
    },
    setWrong() {
      bg.setAttribute('stroke', WRONG);
      bg.setAttribute('stroke-width', '3');
      textEl.setAttribute('fill', WRONG);
      _shake(g);
    },
    destroy() {
      if (_activeInput === api) _activeInput = null;
      g.remove();
    },
  };

  return api;
}

/**
 * 创建虚拟数字键盘（0-9 + 删除 + 确定）
 * 一个页面只需一个，所有输入框共享。
 *
 * @param {SVGSVGElement} svg
 * @param {object} [opts]
 * @param {number} [opts.y=370]  键盘顶部 y 坐标
 * @returns {{ show, hide, destroy }}
 */
export function createNumpad(svg, opts = {}) {
  const { y: topY = 370 } = opts;

  const keys   = ['1','2','3','4','5','6','7','8','9','⌫','0','✓'];
  const cols   = 3;
  const bw     = 70, bh = 44, gap = 8;
  const totalW = cols * bw + (cols - 1) * gap;
  const startX = (800 - totalW) / 2;

  const g = el('g', { opacity: 0 });
  // 背景面板
  const panelH = Math.ceil(keys.length / cols) * (bh + gap) + gap;
  g.appendChild(el('rect', {
    x: startX - gap, y: topY - gap,
    width: totalW + gap * 2, height: panelH,
    rx: 14,
    fill: '#F5F5F5',
    stroke: '#DDD',
    'stroke-width': 1.5,
  }));

  keys.forEach((key, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const kx  = startX + col * (bw + gap) + bw / 2;
    const ky  = topY + row * (bh + gap) + bh / 2;

    const isDelete = key === '⌫';
    const isOk     = key === '✓';
    const btnColor = isOk ? '#FF6B35' : isDelete ? '#E0E0E0' : '#FFF';
    const txtColor = isOk ? '#FFF'    : '#333';

    const btn = el('g', { 'data-key': key });
    btn.appendChild(el('rect', {
      x: kx - bw / 2, y: ky - bh / 2,
      width: bw, height: bh,
      rx: 8,
      fill: btnColor,
      stroke: '#DDD',
      'stroke-width': 1,
    }));
    const t = el('text', {
      x: kx, y: ky,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: txtColor,
      'font-size': isOk || isDelete ? 20 : 24,
      'font-weight': 'bold',
      'font-family': 'inherit',
    });
    t.textContent = key;
    btn.appendChild(t);

    function handleKey(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (!_activeInput) return;

      // 按下视觉反馈
      anime({ targets: btn, scale: [1, 0.88, 1], duration: 150, easing: 'easeInOutSine' });

      if (key === '⌫') {
        _activeInput._deleteLast();
      } else if (key === '✓') {
        _activeInput._submit();
        _activeInput._blur();
        _activeInput = null;
        _sharedNumpad?.hide();
      } else {
        _activeInput._appendDigit(key);
      }
    }

    btn.addEventListener('mousedown', handleKey);
    btn.addEventListener('touchstart', handleKey, { passive: false });
    btn.style.cursor = 'pointer';

    g.appendChild(btn);
  });

  svg.appendChild(g);
  _sharedNumpad = {
    show() {
      anime({ targets: g, opacity: [0, 1], translateY: [20, 0], duration: 250, easing: 'easeOutQuad' });
    },
    hide() {
      anime({ targets: g, opacity: [1, 0], translateY: [0, 10], duration: 200, easing: 'easeInQuad' });
    },
    destroy() {
      g.remove();
      _sharedNumpad = null;
    },
  };

  return _sharedNumpad;
}

/**
 * 创建选择题选项按钮组（2-4 个选项）
 *
 * @param {SVGSVGElement} svg
 * @param {Array<{value: any, label: string}>} options
 * @param {number} [y=380]   选项中心 y
 * @param {(value:any)=>void} onSelect
 * @returns {{
 *   el: SVGGElement,
 *   setCorrect: (value) => void,
 *   setWrong: (value) => void,
 *   disable: () => void,
 *   destroy: () => void
 * }}
 */
export function createChoiceGroup(svg, options, y = 380, onSelect) {
  const count  = options.length;
  const bw     = 100, bh = 52, gap = 20;
  const totalW = count * bw + (count - 1) * gap;
  const startX = (800 - totalW) / 2;

  const g = el('g', {});
  const btnEls = [];

  options.forEach((opt, i) => {
    const cx = startX + i * (bw + gap) + bw / 2;

    const btn = el('g', {});
    const bg  = el('rect', {
      x: cx - bw / 2, y: y - bh / 2,
      width: bw, height: bh,
      rx: 12,
      fill: '#FFF',
      stroke: '#4ECDC4',
      'stroke-width': 2.5,
    });
    btn.appendChild(bg);

    const t = el('text', {
      x: cx, y,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: '#333',
      'font-size': 28,
      'font-weight': 'bold',
      'font-family': 'inherit',
    });
    t.textContent = String(opt.label ?? opt.value);
    btn.appendChild(t);

    function handleClick(evt) {
      evt.preventDefault();
      if (btn.dataset.disabled) return;
      anime({ targets: btn, scale: [1, 0.9, 1], duration: 150, easing: 'easeInOutSine' });
      onSelect(opt.value);
    }

    btn.addEventListener('click',      handleClick);
    btn.addEventListener('touchstart', handleClick, { passive: false });
    btn.style.cursor = 'pointer';

    g.appendChild(btn);
    btnEls.push({ btn, bg, t, value: opt.value });
  });

  svg.appendChild(g);

  function findBtn(value) {
    return btnEls.find(b => b.value === value);
  }

  return {
    el: g,
    setCorrect(value) {
      const b = findBtn(value);
      if (!b) return;
      b.bg.setAttribute('fill', CORRECT);
      b.bg.setAttribute('stroke', CORRECT);
      b.t.setAttribute('fill', '#FFF');
      anime({ targets: b.btn, scale: [1, 1.15, 1], duration: 400, easing: 'easeOutElastic(1,.5)' });
    },
    setWrong(value) {
      const b = findBtn(value);
      if (!b) return;
      b.bg.setAttribute('fill', WRONG);
      b.bg.setAttribute('stroke', WRONG);
      b.t.setAttribute('fill', '#FFF');
      _shake(b.btn);
    },
    disable() {
      btnEls.forEach(b => {
        b.btn.dataset.disabled = '1';
        b.btn.style.cursor = 'not-allowed';
        b.bg.setAttribute('opacity', '0.5');
      });
    },
    destroy() { g.remove(); },
  };
}

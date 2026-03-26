/**
 * stepper.js — 分步控制器
 *
 * 管理场景的步骤状态机：
 *   [初始] → [步骤1] → [步骤2] → ... → [完成]
 *       ↑_________________________________↓ (reset)
 *
 * 用法：
 *   import { Stepper } from '../utils/stepper.js';
 *   const stepper = new Stepper({ steps, onDescChange, btnNext, btnPrev, btnReset, indicator });
 *   stepper.init();
 */

export class Stepper {
  /**
   * @param {object} opts
   * @param {Array<{desc: string, run: () => Promise<void>}>} opts.steps - 步骤数组
   * @param {HTMLButtonElement} opts.btnNext
   * @param {HTMLButtonElement} opts.btnPrev
   * @param {HTMLButtonElement} opts.btnReset
   * @param {HTMLElement}       opts.indicator  - 显示"步骤 x/n"的元素
   * @param {HTMLElement}       opts.descEl     - 显示步骤说明的元素
   * @param {() => void}        opts.onReset    - 重置场景 SVG 的回调
   */
  constructor(opts) {
    this.steps     = opts.steps || [];
    this.btnNext   = opts.btnNext;
    this.btnPrev   = opts.btnPrev;
    this.btnReset  = opts.btnReset;
    this.indicator = opts.indicator;
    this.descEl    = opts.descEl;
    this.onReset   = opts.onReset || (() => {});

    this._current  = 0;   // 下一个要执行的步骤索引
    this._running  = false;
  }

  init() {
    if (this.btnNext)  this.btnNext.addEventListener('click',  () => this.next());
    if (this.btnPrev)  this.btnPrev.addEventListener('click',  () => this.prev());
    if (this.btnReset) this.btnReset.addEventListener('click', () => this.reset());
    this._updateUI();
  }

  async next() {
    if (this._running || this._current >= this.steps.length) return;
    this._running = true;
    this._updateUI();

    const step = this.steps[this._current];
    this._setDesc(step.desc || '');
    await step.run();

    this._current++;
    this._running = false;
    this._updateUI();
  }

  async prev() {
    if (this._running || this._current <= 0) return;
    // 回退：重置后重放到上一步
    const target = this._current - 1;
    this._doReset();
    for (let i = 0; i < target; i++) {
      await this.steps[i].run();
    }
    this._current = target;
    this._setDesc(target > 0 ? (this.steps[target - 1].desc || '') : '');
    this._updateUI();
  }

  reset() {
    if (this._running) return;
    this._doReset();
    this._updateUI();
  }

  _doReset() {
    this._current = 0;
    this._setDesc('');
    this.onReset();
  }

  _setDesc(text) {
    if (!this.descEl) return;
    this.descEl.style.opacity = '0';
    setTimeout(() => {
      this.descEl.textContent = text;
      this.descEl.style.opacity = '1';
    }, 150);
  }

  _updateUI() {
    const total    = this.steps.length;
    const done     = this._current >= total;
    const atStart  = this._current === 0;
    const busy     = this._running;

    if (this.btnNext)  this.btnNext.disabled  = busy || done;
    if (this.btnPrev)  this.btnPrev.disabled  = busy || atStart;
    if (this.btnReset) this.btnReset.disabled = busy || atStart;

    if (this.indicator) {
      this.indicator.textContent = total > 0
        ? `${Math.min(this._current, total)} / ${total}`
        : '';
    }
  }
}

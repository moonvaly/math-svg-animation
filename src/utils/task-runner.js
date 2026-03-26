/**
 * task-runner.js — 练习模式控制器
 *
 * 管理 出题 → 作答 → 判定 → 反馈 循环。
 * 与 Stepper 平行，专用于练习场景。
 *
 * 用法：
 *   const runner = new TaskRunner({ tasks, svg, questionEl, ... });
 *   runner.start();
 */

import { showCorrect, showWrong, celebrate, createStars, updateStars } from './feedback.js';
import { playSound } from './sounds.js';

/**
 * @typedef {object} Task
 * @property {string} question               题目说明文字
 * @property {() => Promise<void>} setup     渲染题目到画布
 * @property {(answer: any) => boolean} check 判定答案
 * @property {() => Promise<void>} [onCorrect] 答对后动画
 * @property {() => Promise<void>} [onWrong]   答错后动画
 * @property {() => void} cleanup            清理画布
 */

export class TaskRunner {
  /**
   * @param {object} opts
   * @param {Task[]|(()=>Task[])} opts.tasks    题目数组或生成函数
   * @param {SVGSVGElement}        opts.svg
   * @param {HTMLElement}         [opts.questionEl]  题目文字区域
   * @param {HTMLElement}         [opts.progressEl]  进度文字
   * @param {HTMLElement}         [opts.scoreEl]     得分文字
   * @param {HTMLButtonElement}   [opts.btnStart]
   * @param {HTMLButtonElement}   [opts.btnSkip]
   * @param {HTMLButtonElement}   [opts.btnRestart]
   * @param {() => void}          [opts.onComplete]  全部完成回调
   * @param {number}              [opts.maxWrong=2]  每题最多错几次再跳过
   */
  constructor(opts) {
    this.svg        = opts.svg;
    this.questionEl = opts.questionEl || null;
    this.progressEl = opts.progressEl || null;
    this.scoreEl    = opts.scoreEl || null;
    this.onComplete = opts.onComplete || (() => {});
    this.maxWrong   = opts.maxWrong ?? 2;

    this._tasksSource = opts.tasks;
    this._tasks    = [];
    this._index    = 0;
    this._score    = 0;
    this._wrongCnt = 0;
    this._state    = 'idle'; // idle | showing | waiting | checking | feedback | done
    this._starsEl  = null;

    // 绑定按钮
    if (opts.btnStart)   opts.btnStart.addEventListener('click',   () => this.start());
    if (opts.btnSkip)    opts.btnSkip.addEventListener('click',    () => this.skip());
    if (opts.btnRestart) opts.btnRestart.addEventListener('click', () => this.restart());
    this._btnSkip    = opts.btnSkip    || null;
    this._btnStart   = opts.btnStart   || null;
    this._btnRestart = opts.btnRestart || null;
  }

  // ── 公开 API ──────────────────────────────

  /** 开始练习 */
  async start() {
    if (this._state !== 'idle') return;
    this._tasks   = typeof this._tasksSource === 'function'
      ? this._tasksSource()
      : [...this._tasksSource];
    this._index   = 0;
    this._score   = 0;
    this._wrongCnt = 0;
    this._state   = 'showing';

    this._setBtnStart(false);
    this._setBtnSkip(true);
    this._setBtnRestart(false);

    // 进度星星
    this._starsEl = createStars(this.svg, this._tasks.length, 0);

    await this._showTask(0);
  }

  /**
   * 提交答案（由交互组件调用）
   * @param {any} answer
   */
  async submit(answer) {
    if (this._state !== 'waiting') return;
    this._state = 'checking';
    this._setBtnSkip(false);

    const task    = this._tasks[this._index];
    const correct = task.check(answer);

    this._state = 'feedback';

    if (correct) {
      playSound('correct');
      if (task.onCorrect) await task.onCorrect();
      await showCorrect(this.svg);
      this._score++;
      updateStars(this._starsEl, this._score);
      this._updateScore();
      await this._nextTask();
    } else {
      this._wrongCnt++;
      playSound('wrong');
      if (task.onWrong) await task.onWrong();
      await showWrong(this.svg);

      if (this._wrongCnt >= this.maxWrong) {
        // 超过最大错误次数，跳过并提示答案
        this._setQuestion(`正确答案是：${task.answer ?? '?'} 继续加油！`);
        await new Promise(r => setTimeout(r, 1500));
        await this._nextTask();
      } else {
        // 允许再试
        this._setQuestion(`再试一次！${task.question}`);
        this._state = 'waiting';
        this._setBtnSkip(true);
      }
    }
  }

  /** 跳过当前题 */
  async skip() {
    if (this._state !== 'waiting') return;
    await this._nextTask();
  }

  /** 重新开始 */
  async restart() {
    // 清理当前场景
    const task = this._tasks[this._index];
    if (task && task.cleanup) task.cleanup();
    if (this._starsEl) this._starsEl.remove();

    this._state = 'idle';
    this._setBtnStart(true);
    this._setBtnSkip(false);
    this._setBtnRestart(false);
    this._setQuestion('准备好了吗？点击开始！');
    this._updateProgress(0, 0);
    this._updateScore();
    await this.start();
  }

  // ── 内部方法 ──────────────────────────────

  async _showTask(index) {
    this._wrongCnt = 0;
    const task = this._tasks[index];
    if (!task) { await this._finish(); return; }

    this._updateProgress(index + 1, this._tasks.length);
    this._setQuestion(task.question);
    this._state = 'showing';

    await task.setup();
    this._state = 'waiting';
    this._setBtnSkip(true);
  }

  async _nextTask() {
    const task = this._tasks[this._index];
    if (task && task.cleanup) task.cleanup();

    this._index++;
    if (this._index >= this._tasks.length) {
      await this._finish();
    } else {
      this._state = 'showing';
      await this._showTask(this._index);
    }
  }

  async _finish() {
    this._state = 'done';
    this._setBtnSkip(false);
    this._setBtnRestart(true);

    const total = this._tasks.length;
    this._setQuestion(`完成！答对 ${this._score} / ${total} 题 🎉`);
    playSound('complete');
    await celebrate(this.svg);
    this.onComplete();
  }

  _setQuestion(text) {
    if (!this.questionEl) return;
    this.questionEl.style.opacity = '0';
    setTimeout(() => {
      this.questionEl.textContent = text;
      this.questionEl.style.opacity = '1';
    }, 150);
  }

  _updateProgress(current, total) {
    if (!this.progressEl) return;
    this.progressEl.textContent = total > 0 ? `${current} / ${total}` : '';
  }

  _updateScore() {
    if (!this.scoreEl) return;
    this.scoreEl.textContent = `⭐ ${this._score}`;
  }

  _setBtnStart(enabled) {
    if (this._btnStart) this._btnStart.disabled = !enabled;
  }
  _setBtnSkip(enabled) {
    if (this._btnSkip) this._btnSkip.disabled = !enabled;
  }
  _setBtnRestart(enabled) {
    if (this._btnRestart) this._btnRestart.disabled = !enabled;
  }
}

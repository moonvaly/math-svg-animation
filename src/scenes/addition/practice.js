/**
 * 加法练习模式
 *
 * 交互方式：选择题（4个选项），验证整个练习管线。
 * 题目：10以内加法，5道一组，全部完成后可重新开始。
 */

import { TaskRunner }    from '../../utils/task-runner.js';
import { genAddition, genChoices } from '../../utils/generator.js';
import { twoGroupLayout } from '../../utils/layout.js';
import { createDot, createOperator, createLabel } from '../../utils/svg-builder.js';
import { createChoiceGroup } from '../../utils/input.js';
import { initSounds, playSound, toggleMute, isMuted } from '../../utils/sounds.js';
import { KNOWN, EMPHASIS, RESULT } from '../../utils/colors.js';
import { popInStagger, popIn, fadeIn, wait } from '../../utils/animator.js';

const svg     = document.getElementById('canvas');
const descEl  = document.getElementById('desc');
const scoreEl = document.getElementById('score');
const progEl  = document.getElementById('indicator');

// 静音按钮
document.getElementById('btn-mute').addEventListener('click', (e) => {
  const muted = toggleMute();
  e.currentTarget.textContent = muted ? '🔇' : '🔊';
});

// 每次生成 5 道 10 以内加法题
function buildTasks() {
  const problems = genAddition({ maxSum: 10, count: 5 });

  return problems.map(p => {
    // 为每道题生成 4 个选项
    const choices = genChoices(p.answer, { min: 1, max: 15, count: 4 });

    // 场景内状态
    let dots     = [];
    let opEl     = null;
    let questionLabel = null;
    let choiceGroup   = null;

    return {
      question: `${p.a} + ${p.b} = ？`,
      answer:   p.answer,

      setup: async () => {
        await initSounds();

        // 两组圆点布局
        const { left, right } = twoGroupLayout(p.a, p.b, { yCenter: 190 });

        // 左组圆点（A）
        const dotsA = left.map(({ cx, cy }, i) => {
          const d = createDot(cx, cy, 24, KNOWN, i + 1);
          svg.appendChild(d);
          return d;
        });

        // 右组圆点（B）
        const dotsB = right.map(({ cx, cy }, i) => {
          const d = createDot(cx, cy, 24, EMPHASIS, i + 1);
          svg.appendChild(d);
          return d;
        });

        dots = [...dotsA, ...dotsB];

        // + 号
        opEl = createOperator(400, 190, '+', 44, '#888');
        svg.appendChild(opEl);

        // 题目标签
        questionLabel = createLabel(400, 310, `${p.a} + ${p.b} = ？`, {
          fontSize: 36, color: '#333',
        });
        questionLabel.setAttribute('font-weight', 'bold');
        svg.appendChild(questionLabel);

        // 动画出现
        await Promise.all([
          popInStagger(dotsA, { duration: 400, stagger: 60 }),
          popInStagger(dotsB, { duration: 400, stagger: 60 }),
        ]);
        await fadeIn(opEl, { duration: 300 });
        await popIn(questionLabel, { duration: 400 });

        // 创建选项（延迟出现，题目先完整展示）
        await wait(200);
        choiceGroup = createChoiceGroup(
          svg,
          choices.map(v => ({ value: v, label: String(v) })),
          430,
          (value) => runner.submit(value)
        );
        await fadeIn(choiceGroup.el, { duration: 400 });
      },

      check: (answer) => answer === p.answer,

      onCorrect: async () => {
        if (choiceGroup) {
          choiceGroup.setCorrect(p.answer);
          choiceGroup.disable();
        }
        // 题目标签变绿
        if (questionLabel) {
          questionLabel.textContent = `${p.a} + ${p.b} = ${p.answer} ✓`;
          questionLabel.setAttribute('fill', '#2ECC71');
        }
        await wait(300);
      },

      onWrong: async () => {
        // 错误答案已经在 submit 中高亮，这里只等一下
        await wait(200);
      },

      cleanup: () => {
        dots.forEach(d => d.remove());
        opEl?.remove();
        questionLabel?.remove();
        choiceGroup?.destroy();
        dots = [];
        opEl = questionLabel = choiceGroup = null;
      },
    };
  });
}

const runner = new TaskRunner({
  tasks:      buildTasks,
  svg,
  questionEl: descEl,
  progressEl: progEl,
  scoreEl,
  btnStart:   document.getElementById('btn-start'),
  btnSkip:    document.getElementById('btn-skip'),
  btnRestart: document.getElementById('btn-restart'),
  onComplete: () => {
    descEl.textContent = '太棒了！全部完成！再来一组？';
  },
});

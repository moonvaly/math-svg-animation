/**
 * generator.js — 随机题目生成器
 *
 * 按知识点和难度生成随机算术题目。
 * 保证题目合理（减法结果非负、除法整除等）。
 */

/**
 * @typedef {object} Problem
 * @property {number} a       第一个操作数
 * @property {number} b       第二个操作数
 * @property {string} op      运算符 '+' | '-' | '×' | '÷'
 * @property {number} answer  正确答案
 * @property {string} display 显示文字，如 '3 + 4 = ?'
 */

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 生成不重复的 N 道题（有限循环防死循环）
 */
function genUnique(genFn, count, maxTries = 200) {
  const seen = new Set();
  const result = [];
  let tries = 0;

  while (result.length < count && tries < maxTries) {
    const p = genFn();
    const key = `${p.a}${p.op}${p.b}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(p);
    }
    tries++;
  }

  // 如果去重后不够，允许重复
  while (result.length < count) result.push(genFn());

  return result;
}

/**
 * 生成加法题
 *
 * @param {object} [opts]
 * @param {number} [opts.maxSum=10]    和的上限
 * @param {boolean} [opts.carry=false] 是否包含进位（和 > 10）
 * @param {number} [opts.count=5]
 * @returns {Problem[]}
 */
export function genAddition({ maxSum = 10, carry = false, count = 5 } = {}) {
  return genUnique(() => {
    let a, b;
    if (carry) {
      // 进位：a + b > 10，且都是个位数
      do {
        a = rand(2, 9);
        b = rand(2, 9);
      } while (a + b <= 10 || a + b > maxSum);
    } else {
      a = rand(1, maxSum - 1);
      b = rand(1, maxSum - a);
    }
    return { a, b, op: '+', answer: a + b, display: `${a} + ${b} = ?` };
  }, count);
}

/**
 * 生成减法题
 *
 * @param {object} [opts]
 * @param {number} [opts.maxMinuend=10]  被减数上限
 * @param {boolean} [opts.borrow=false]  是否包含借位
 * @param {number} [opts.count=5]
 * @returns {Problem[]}
 */
export function genSubtraction({ maxMinuend = 10, borrow = false, count = 5 } = {}) {
  return genUnique(() => {
    let a, b;
    if (borrow) {
      // 借位：被减数是两位数，个位 < 减数个位
      a = rand(11, maxMinuend);
      b = rand(2, 9);
      // 确保确实需要借位
      const aUnits = a % 10;
      const bUnits = b;
      if (aUnits >= bUnits) b = bUnits + rand(1, 9 - bUnits);
    } else {
      a = rand(2, maxMinuend);
      b = rand(1, a - 1);
    }
    const answer = a - b;
    if (answer < 0) { return genSubtraction({ maxMinuend, borrow, count: 1 })[0]; }
    return { a, b, op: '-', answer, display: `${a} - ${b} = ?` };
  }, count);
}

/**
 * 生成乘法题（九九乘法表范围）
 *
 * @param {object} [opts]
 * @param {number} [opts.maxFactor=9]
 * @param {number} [opts.count=5]
 * @returns {Problem[]}
 */
export function genMultiplication({ maxFactor = 9, count = 5 } = {}) {
  return genUnique(() => {
    const a = rand(2, maxFactor);
    const b = rand(2, maxFactor);
    return { a, b, op: '×', answer: a * b, display: `${a} × ${b} = ?` };
  }, count);
}

/**
 * 生成除法题（保证整除）
 *
 * @param {object} [opts]
 * @param {number} [opts.maxDivisor=9]
 * @param {number} [opts.maxQuotient=9]
 * @param {number} [opts.count=5]
 * @returns {Problem[]}
 */
export function genDivision({ maxDivisor = 9, maxQuotient = 9, count = 5 } = {}) {
  return genUnique(() => {
    const b = rand(2, maxDivisor);
    const q = rand(2, maxQuotient);
    const a = b * q;
    return { a, b, op: '÷', answer: q, display: `${a} ÷ ${b} = ?` };
  }, count);
}

/**
 * 生成填空题（某个位置空缺）
 *
 * @param {'missing_result'|'missing_first'|'missing_second'} [type='missing_result']
 * @param {object} [opts]  同 genAddition 的参数
 * @returns {Problem & { blank: 'answer'|'a'|'b', questionDisplay: string }}
 */
export function genFillBlank(type = 'missing_result', opts = {}) {
  const base = genAddition({ ...opts, count: 1 })[0];

  switch (type) {
    case 'missing_first':
      return {
        ...base,
        blank: 'a',
        display: `? + ${base.b} = ${base.answer}`,
        answer:  base.a,
      };
    case 'missing_second':
      return {
        ...base,
        blank: 'b',
        display: `${base.a} + ? = ${base.answer}`,
        answer:  base.b,
      };
    default: // missing_result
      return { ...base, blank: 'answer' };
  }
}

/**
 * 生成比较题
 *
 * @param {object} [opts]  { max, count }
 * @returns {Array<{ left, right, answer: '>'|'<'|'=' }>}
 */
export function genComparison({ max = 20, count = 5 } = {}) {
  return Array.from({ length: count }, () => {
    const left  = rand(0, max);
    const right = rand(0, max);
    const answer = left > right ? '>' : left < right ? '<' : '=';
    return { left, right, answer, display: `${left}  ？  ${right}` };
  });
}

/**
 * 生成四个选项（包含一个正确答案）
 *
 * @param {number} correct  正确答案
 * @param {object} [opts]   { min, max, count }
 * @returns {number[]}  打乱顺序的选项数组
 */
export function genChoices(correct, { min = 0, max = 20, count = 4 } = {}) {
  const choices = new Set([correct]);
  let tries = 0;
  while (choices.size < count && tries < 50) {
    const delta = rand(1, Math.max(3, Math.ceil(max * 0.3)));
    const candidate = correct + (Math.random() < 0.5 ? delta : -delta);
    if (candidate >= min && candidate <= max && candidate !== correct) {
      choices.add(candidate);
    }
    tries++;
  }
  // 补够数量
  while (choices.size < count) choices.add(rand(min, max));
  return shuffle([...choices]);
}

/**
 * 按难度级别生成混合题目
 *
 * @param {1|2|3} [level=1]  1=简单(10以内加减), 2=中等(20以内+进退位), 3=较难(100以内+乘除)
 * @param {number} [count=5]
 * @returns {Problem[]}
 */
export function genByLevel(level = 1, count = 5) {
  switch (level) {
    case 1:
      return shuffle([
        ...genAddition({ maxSum: 10, count: Math.ceil(count / 2) }),
        ...genSubtraction({ maxMinuend: 10, count: Math.floor(count / 2) }),
      ]).slice(0, count);

    case 2:
      return shuffle([
        ...genAddition({ maxSum: 20, carry: true, count: Math.ceil(count / 2) }),
        ...genSubtraction({ maxMinuend: 20, borrow: true, count: Math.floor(count / 2) }),
      ]).slice(0, count);

    case 3:
      return shuffle([
        ...genMultiplication({ maxFactor: 9, count: Math.ceil(count / 2) }),
        ...genDivision({ maxDivisor: 9, maxQuotient: 9, count: Math.floor(count / 2) }),
      ]).slice(0, count);

    default:
      return genByLevel(1, count);
  }
}

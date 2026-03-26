/**
 * sounds.js — 音效管理器
 *
 * 使用 Web Audio API 合成短音效（无需外部文件）。
 * 支持静音开关，尊重用户偏好。
 */

let audioCtx = null;
let muted    = false;

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

/**
 * 合成一个简单音调
 * @param {number} frequency  Hz
 * @param {number} duration   秒
 * @param {string} [type]     波形 'sine'|'square'|'triangle'
 * @param {number} [volume]   0-1
 */
function beep(frequency, duration, type = 'sine', volume = 0.3) {
  if (muted) return;
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // 浏览器可能阻止 autoplay，静默忽略
  }
}

/**
 * 播放音效
 * @param {'correct'|'wrong'|'pop'|'complete'|'click'} name
 */
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'correct':
      // 上升两音：正确感
      beep(523, 0.12); // C5
      setTimeout(() => beep(784, 0.2), 120); // G5
      break;
    case 'wrong':
      // 下降沉音：错误感
      beep(330, 0.08, 'square', 0.2);
      setTimeout(() => beep(220, 0.25, 'square', 0.15), 80);
      break;
    case 'pop':
      // 清脆弹出音
      beep(880, 0.1, 'sine', 0.25);
      break;
    case 'complete':
      // 三连音庆祝
      beep(523, 0.1);
      setTimeout(() => beep(659, 0.1), 120);
      setTimeout(() => beep(784, 0.25), 240);
      break;
    case 'click':
      beep(440, 0.06, 'triangle', 0.15);
      break;
    default:
      beep(440, 0.1);
  }
}

/**
 * 初始化音效（确保 AudioContext 可用）
 * 应在用户首次交互后调用（浏览器策略）
 */
export async function initSounds() {
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch (e) {
    // 忽略
  }
}

/** 设置/取消静音 */
export function setMute(m) { muted = !!m; }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

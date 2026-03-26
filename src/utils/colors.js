/**
 * colors.js — 全局颜色常量
 *
 * 所有场景通过 import 使用，不再硬编码颜色值。
 */

// ── 语义角色色 ──
export const EMPHASIS   = '#FF6B35';  // 强调/操作色（橙红）
export const KNOWN      = '#4ECDC4';  // 已知数/第一组（青绿）
export const RESULT     = '#45B7D1';  // 结果/答案（蓝）
export const SECONDARY  = '#BB8FCE';  // 第二组/辅助（紫）
export const CORRECT    = '#2ECC71';  // 正确（绿）
export const WRONG      = '#E74C3C';  // 错误（红）
export const MUTED      = '#BDC3C7';  // 灰化/禁用

// ── 基础色 ──
export const BG          = '#FAFAFA';
export const TEXT        = '#333';
export const TEXT_LIGHT  = '#888';
export const BORDER      = '#E0E0E0';
export const CANVAS_BG   = '#FFF';

// ── 十位/个位专用 ──
export const TENS_COLOR  = '#45B7D1';  // 十位方块色（蓝）
export const BORROW_COLOR = '#BB8FCE'; // 借位色（紫）

// ── 10 色调色盘（用于数数等多色场景） ──
export const PALETTE = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#F1948A', '#82E0AA',
];

/**
 * 根据索引获取调色盘颜色
 * @param {number} i
 * @returns {string}
 */
export function paletteColor(i) {
  return PALETTE[i % PALETTE.length];
}

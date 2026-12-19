import type { ColorName, StatusColor } from '@/types';

export const COLOR_HEX: Record<ColorName, string> = {
  coral: '#f06a6a',
  orange: '#ec8d71',
  amber: '#f1bd6c',
  yellow: '#f8df72',
  lime: '#aecf55',
  green: '#5da283',
  teal: '#4ecbc4',
  aqua: '#9ee7e3',
  blue: '#4573d2',
  indigo: '#8d84e8',
  purple: '#b36bd4',
  magenta: '#f9aaef',
  pink: '#f26fb2',
  slate: '#8da3a6',
};

export const COLOR_NAMES = Object.keys(COLOR_HEX) as ColorName[];

/** Soft tinted background + readable foreground for pills. */
export const PILL_STYLE: Record<ColorName, { bg: string; fg: string }> = {
  coral: { bg: '#fcdede', fg: '#a8312f' },
  orange: { bg: '#fbe3da', fg: '#9b4625' },
  amber: { bg: '#fcecd2', fg: '#8a5a12' },
  yellow: { bg: '#fdf3c4', fg: '#7a6208' },
  lime: { bg: '#e7f3cb', fg: '#4c6515' },
  green: { bg: '#d6ece0', fg: '#2c6247' },
  teal: { bg: '#d2f2f0', fg: '#1f6863' },
  aqua: { bg: '#dcf6f4', fg: '#2c6965' },
  blue: { bg: '#dbe5f8', fg: '#264d9b' },
  indigo: { bg: '#e5e2fa', fg: '#4a3fb0' },
  purple: { bg: '#efdff6', fg: '#73329a' },
  magenta: { bg: '#fde4f9', fg: '#8f2f80' },
  pink: { bg: '#fcdcec', fg: '#9c2462' },
  slate: { bg: '#e4eaeb', fg: '#475a5d' },
};

export const STATUS_META: Record<StatusColor, { label: string; color: ColorName; dot: string }> = {
  green: { label: 'On track', color: 'green', dot: '#58a182' },
  yellow: { label: 'At risk', color: 'amber', dot: '#f1bd6c' },
  red: { label: 'Off track', color: 'coral', dot: '#e8384f' },
  blue: { label: 'On hold', color: 'blue', dot: '#4573d2' },
};

import { useEffect, useState } from 'react';

/**
 * Categorical palette for case-category charts.
 *
 * Both sets were checked with the palette validator rather than picked by eye:
 * each passes the lightness band, chroma floor, adjacent-pair CVD separation,
 * the normal-vision floor, and 3:1 contrast against its own surface. The dark
 * set is a deliberate re-step from the same hues, not an automatic lightening
 * of the light one — auto-flipping pushes every step out of the dark band.
 *
 * The order is fixed and assigned by category identity, never by rank, so
 * filtering the data does not repaint the surviving series. Hues are never
 * cycled: a 9th category folds into "Other".
 */
export const CHART_PALETTE_LIGHT = [
  '#2563eb', // blue
  '#059669', // green
  '#7c3aed', // violet
  '#d97706', // amber
  '#0891b2', // cyan
  '#db2777', // pink
  '#4d7c0f', // olive
  '#9333ea', // purple
] as const;

export const CHART_PALETTE_DARK = [
  '#3b82f6',
  '#059669',
  '#8b5cf6',
  '#d97706',
  '#0891b2',
  '#ec4899',
  '#65a30d',
  '#a855f7',
] as const;

/** Anything beyond the fixed order is folded here rather than given a new hue. */
export const OTHER_COLOR_LIGHT = '#64748b';
export const OTHER_COLOR_DARK = '#94a3b8';

const MAX_SERIES = 8;

export const useIsDarkMode = (): boolean => {
  const [isDark, setIsDark] = useState(() => resolveIsDark());

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setIsDark(resolveIsDark());

    media.addEventListener('change', update);
    // The theme toggle writes data-theme on <html>; watch for it directly.
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => {
      media.removeEventListener('change', update);
      observer.disconnect();
    };
  }, []);

  return isDark;
};

const resolveIsDark = (): boolean => {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export interface ChartTheme {
  series: readonly string[];
  other: string;
  grid: string;
  axis: string;
  surface: string;
  text: string;
}

export const useChartTheme = (): ChartTheme => {
  const isDark = useIsDarkMode();
  return isDark
    ? {
        series: CHART_PALETTE_DARK,
        other: OTHER_COLOR_DARK,
        grid: '#253449',
        axis: '#94a3b8',
        surface: '#172136',
        text: '#f1f5f9',
      }
    : {
        series: CHART_PALETTE_LIGHT,
        other: OTHER_COLOR_LIGHT,
        grid: '#e6eaf0',
        axis: '#64748b',
        surface: '#ffffff',
        text: '#14243c',
      };
};

/**
 * Keeps the top `MAX_SERIES` categories and rolls the tail into "Other", so the
 * palette is never cycled and the chart never grows an unreadable legend.
 */
export const foldToTopCategories = <T extends { category: string; count: number }>(
  rows: T[],
): Array<{ category: string; count: number }> => {
  if (rows.length <= MAX_SERIES) return rows.map((r) => ({ ...r }));

  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const head = sorted.slice(0, MAX_SERIES - 1).map((r) => ({ category: r.category, count: r.count }));
  const tail = sorted.slice(MAX_SERIES - 1).reduce((sum, r) => sum + r.count, 0);

  return [...head, { category: 'Other', count: tail }];
};

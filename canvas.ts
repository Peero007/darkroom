export const C = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  return c;
};
export const X = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;

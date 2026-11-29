// 100% = tamanho físico na tela (1 mm de CSS por milímetro da folha).
export const CSS_PX_PER_MM = 96 / 25.4;
export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2, 3, 4] as const;
const EPSILON = 0.005;
const SMALLEST = ZOOM_STEPS[0];
const LARGEST = ZOOM_STEPS[ZOOM_STEPS.length - 1] ?? SMALLEST;

export type Zoom = 'fit' | number;

export function fitZoom(
  page: { width: number; height: number },
  available: { width: number; height: number },
): number {
  if (available.width <= 0 || available.height <= 0) return 1;
  const byWidth = available.width / (page.width * CSS_PX_PER_MM);
  const byHeight = available.height / (page.height * CSS_PX_PER_MM);
  return Math.max(SMALLEST, Math.min(byWidth, byHeight));
}

export function zoomIn(current: number): number {
  return ZOOM_STEPS.find((step) => step > current + EPSILON) ?? LARGEST;
}

export function zoomOut(current: number): number {
  return [...ZOOM_STEPS].reverse().find((step) => step < current - EPSILON) ?? SMALLEST;
}

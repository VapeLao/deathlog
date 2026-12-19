export function alignCanvasResize(
  box: DOMRect,
  targets: DOMRect[],
  dx: number,
  dy: number,
  threshold: number,
  axes: { x?: boolean; y?: boolean; left?: boolean; top?: boolean } = { x: true, y: true }
) {
  let bestX = threshold + 1;
  let bestY = threshold + 1;
  let adjustX = 0;
  let adjustY = 0;
  let guideX: number | undefined;
  let guideY: number | undefined;
  // Compare each dragged edge with the targets' start, centre and end lines.
  const movingX = box.left + (axes.left ? 0 : box.width) + dx;
  const movingY = box.top + (axes.top ? 0 : box.height) + dy;
  for (const target of targets) {
    if (axes.x) {
      for (const b of [target.left, target.left + target.width / 2, target.left + target.width]) {
        const d = Math.abs(b - movingX);
        if (d < bestX) {
          bestX = d;
          adjustX = b - movingX;
          guideX = b;
        }
      }
    }
    if (axes.y) {
      for (const b of [target.top, target.top + target.height / 2, target.top + target.height]) {
        const d = Math.abs(b - movingY);
        if (d < bestY) {
          bestY = d;
          adjustY = b - movingY;
          guideY = b;
        }
      }
    }
  }
  return { adjustX, adjustY, guideX, guideY };
}

export function alignCanvasRect(
  moving: DOMRect,
  targets: DOMRect[],
  dx: number,
  dy: number,
  threshold: number
) {
  const axes = (start: number, size: number) => [start, start + size / 2, start + size];
  let bestX = threshold + 1;
  let bestY = threshold + 1;
  let adjustX = 0;
  let adjustY = 0;
  let guideX: number | undefined;
  let guideY: number | undefined;
  for (const target of targets) {
    for (const a of axes(moving.left + dx, moving.width)) {
      for (const b of axes(target.left, target.width)) {
        if (Math.abs(b - a) < bestX) {
          bestX = Math.abs(b - a);
          adjustX = b - a;
          guideX = b;
        }
      }
    }
    for (const a of axes(moving.top + dy, moving.height)) {
      for (const b of axes(target.top, target.height)) {
        if (Math.abs(b - a) < bestY) {
          bestY = Math.abs(b - a);
          adjustY = b - a;
          guideY = b;
        }
      }
    }
  }
  return { adjustX, adjustY, guideX, guideY };
}

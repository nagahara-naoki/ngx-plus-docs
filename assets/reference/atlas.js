/* A static isometric study of the plus mark. All coordinates share one projection. */
function drawAtlas(canvas) {
  const context = canvas.getContext('2d');
  if (!context) {
    return;
  }
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) {
    return;
  }
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const scale = Math.min(width / 320, height / 212);
  context.scale(ratio, ratio);
  context.translate(width * 0.49, height * 0.65);
  context.scale(scale, scale);
  const project = ([x, y], z) => [x - y, (x + y) * 0.47 - z];
  function polygon(points, fill, stroke) {
    context.beginPath();
    points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    if (fill) {
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke) {
      context.lineWidth = 0.8;
      context.strokeStyle = stroke;
      context.stroke();
    }
  }
  function prism(shape, bottom, top, face, sideA, sideB, outline) {
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i];
      const b = shape[(i + 1) % shape.length];
      if (b[1] <= a[1] && b[0] >= a[0]) {
        continue;
      }
      polygon(
        [project(a, bottom), project(b, bottom), project(b, top), project(a, top)],
        b[1] > a[1] ? sideA : sideB,
        outline,
      );
    }
    polygon(
      shape.map(point => project(point, top)),
      face,
      outline,
    );
  }
  const square = size => [
    [-size, -size],
    [size, -size],
    [size, size],
    [-size, size],
  ];
  const plus = [
    [-16, -49],
    [16, -49],
    [16, -16],
    [49, -16],
    [49, 16],
    [16, 16],
    [16, 49],
    [-16, 49],
    [-16, 16],
    [-49, 16],
    [-49, -16],
    [-16, -16],
  ];
  const halo = context.createRadialGradient(0, -6, 2, 0, -6, 126);
  halo.addColorStop(0, '#f052a34f');
  halo.addColorStop(1, '#f052a300');
  context.fillStyle = halo;
  context.fillRect(-140, -140, 280, 280);
  for (const size of [69, 82, 95]) {
    polygon(
      square(size).map(point => project(point, -15)),
      null,
      '#db9ec23a',
    );
  }
  prism(square(62), -4, 2, '#492a49', '#302035', '#57304f', '#ad6b9490');
  prism(square(57), 13, 18, '#734267', '#43263e', '#7d426b', '#d68bb680');
  const glass = context.createLinearGradient(-70, -60, 75, 30);
  glass.addColorStop(0, '#ed9cc7bb');
  glass.addColorStop(1, '#9a498155');
  prism(square(52), 30, 34, glass, '#754060', '#b06795', '#fac6dfaa');
  const enamel = context.createLinearGradient(-64, -110, 66, -20);
  enamel.addColorStop(0, '#fff0fa');
  enamel.addColorStop(0.43, '#ffadd5');
  enamel.addColorStop(1, '#ff4c9c');
  prism(plus, 48, 65, enamel, '#e24493', '#a22d72', '#ffd3e99c');
}
for (const canvas of document.querySelectorAll('canvas.atlas')) {
  drawAtlas(canvas);
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => drawAtlas(canvas)).observe(canvas);
  }
}

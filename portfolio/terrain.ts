export function terrain() {
  const lines: string[] = [];
  for (let j = 0; j < 47; j++) {
    const z = j / 46;
    const points = Array.from({ length: 141 }, (_, i) => {
      const x = i * 3;
      const peak = (u: number, v: number, w: number) =>
        Math.exp(-(((x - u) / w) ** 2 + ((z - v) * 3.8) ** 2));
      const h =
        155 * peak(247, 0.34, 49) +
        85 * peak(309, 0.44, 39) +
        81 * peak(150, 0.54, 56) +
        50 * peak(80, 0.81, 68) +
        28 * peak(403, 0.64, 42);
      const y =
        119 +
        z * 137 -
        h *
          (1 +
            0.048 * Math.cos(x / 5 + z * 22) +
            0.04 * Math.sin(x / 3 - z * 18)) +
        7 * Math.sin(x / 22 + z * 9) +
        4 * Math.sin(x / 10 - z * 16);
      return x + "," + y.toFixed(1);
    });
    lines.push(
      '<polyline points="' +
        points.join(" ") +
        ' 420,305 0,305" fill="var(--surface)" stroke="currentColor" stroke-opacity="' +
        (0.19 + 0.69 * Math.sin(z * Math.PI)) +
        '" stroke-width=".83"/>',
    );
  }
  return (
    '<svg class="terrain" aria-hidden="true" viewBox="0 -50 420 340" preserveAspectRatio="none">' +
    lines.join("") +
    "</svg>"
  );
}

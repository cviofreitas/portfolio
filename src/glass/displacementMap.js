// Builds the displacement map that gives liquid glass its refraction.
//
// For every pixel of a rounded rectangle it works out how far the backdrop
// should be shifted:
//   - near the edge (the "bezel") the backdrop is pulled inward along the
//     edge normal with a circular lens profile, so content bends at the rim;
//   - optionally, the whole surface samples toward its centre ("zoom"),
//     which magnifies what sits under it (used by the nav lens).
// The vectors are packed into the red/green channels of a PNG for
// feDisplacementMap. `scale` is the value to give feDisplacementMap so one
// unit of the map equals the intended shift in CSS pixels.

const cache = new Map();

export function buildDisplacementMap(width, height, radius, opts = {}) {
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  const r = Math.min(radius, w / 2, h / 2);
  const bezel = Math.max(1, Math.min(opts.bezel ?? 22, Math.min(w, h) / 2));
  const rim = opts.rim ?? 18;
  const zoom = opts.zoom ?? 0;

  const key = [w, h, r, bezel, rim, zoom].join('|');
  if (cache.has(key)) return cache.get(key);

  // Work at a reduced resolution; feImage stretches it back to full size.
  const k = Math.min(1, (opts.maxRes ?? 320) / Math.max(w, h));
  const W = Math.max(2, Math.round(w * k));
  const H = Math.max(2, Math.round(h * k));

  const dx = new Float32Array(W * H);
  const dy = new Float32Array(W * H);
  let max = 0.0001;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = (x + 0.5) / k;
      const py = (y + 0.5) / k;
      const lx = px - w / 2;
      const ly = py - h / 2;
      const qx = Math.abs(lx) - (w / 2 - r);
      const qy = Math.abs(ly) - (h / 2 - r);
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const sd = outside + Math.min(Math.max(qx, qy), 0) - r; // < 0 inside

      if (sd >= 0) continue;
      let vx = 0;
      let vy = 0;

      const d = -sd;
      if (d < bezel) {
        let nx;
        let ny;
        if (qx > 0 && qy > 0) {
          const l = Math.hypot(qx, qy) || 1;
          nx = qx / l;
          ny = qy / l;
        } else if (qx > qy) {
          nx = 1;
          ny = 0;
        } else {
          nx = 0;
          ny = 1;
        }
        nx *= Math.sign(lx) || 1;
        ny *= Math.sign(ly) || 1;
        const t = 1 - d / bezel;
        const mag = rim * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
        vx -= nx * mag;
        vy -= ny * mag;
      }

      if (zoom) {
        vx -= lx * zoom;
        vy -= ly * zoom;
      }

      const i = y * W + x;
      dx[i] = vx;
      dy[i] = vy;
      max = Math.max(max, Math.abs(vx), Math.abs(vy));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    img.data[i * 4] = Math.round(127.5 + (127.5 * dx[i]) / max);
    img.data[i * 4 + 1] = Math.round(127.5 + (127.5 * dy[i]) / max);
    img.data[i * 4 + 2] = 128;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const result = { url: canvas.toDataURL(), scale: 2 * max, width: w, height: h };
  cache.set(key, result);
  return result;
}

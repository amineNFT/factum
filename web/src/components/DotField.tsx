'use client';

import { useEffect, useRef } from 'react';

// Palette sampled from the reference image, softened into a low-contrast
// lavender/periwinkle texture (no harsh near-black, so it reads as a calm
// background rather than speckled noise).
const PALETTE = [
  '#5f5ac9',
  '#7d79e4',
  '#9a96ee',
  '#b3aef0',
  '#cabff0',
  '#e0d2f3',
  '#f1e7f8',
];

const GAP = 18; // distance between dot centers (px)
const R = 7; // dot radius (px)

export default function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (ts: number) => {
      const t = ts * 0.00024;
      const cols = Math.ceil(w / GAP) + 1;
      const rows = Math.ceil(h / GAP) + 1;
      const cx = cols / 2;
      const cy = rows / 2;

      ctx.clearRect(0, 0, w, h);

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          // Smooth flowing field from a few summed sine waves + a radial pulse,
          // producing drifting colour blobs like the reference halftone.
          const n =
            Math.sin(gx * 0.22 + t) +
            Math.sin(gy * 0.26 - t * 0.9) +
            Math.sin((gx + gy) * 0.16 + t * 0.6) +
            Math.sin(Math.hypot(gx - cx, gy - cy) * 0.18 - t * 1.1);

          const v = (n + 4) / 8; // normalize ~[-4,4] -> [0,1]
          let idx = Math.floor(v * PALETTE.length);
          if (idx < 0) idx = 0;
          else if (idx >= PALETTE.length) idx = PALETTE.length - 1;

          ctx.fillStyle = PALETTE[idx];
          ctx.beginPath();
          ctx.arc(gx * GAP + GAP / 2, gy * GAP + GAP / 2, R, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();

    if (reduced) {
      draw(0);
    } else {
      const loop = (ts: number) => {
        draw(ts);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="dotfield" aria-hidden="true" />;
}

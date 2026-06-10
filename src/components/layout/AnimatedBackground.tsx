'use client';

import { useEffect, useRef } from 'react';

// Two layers only — fewer dots = less main-thread time
const LAYERS = [
  { spacing: 64, speed: 7,  radius: 0.85, base: 0.07, breathAmp: 0.03, waveAmp: 0.035 },
  { spacing: 48, speed: 13, radius: 1.1,  base: 0.11, breathAmp: 0.04, waveAmp: 0.045 },
];

const BREATH_PERIOD = 12.0;
const WAVE_FREQ     = 0.008;
const WAVE_SPEED    = 8.0;
const TARGET_FPS    = 20;
const FRAME_MS      = 1000 / TARGET_FPS;

export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let innerCleanup: (() => void) | undefined;
    let cancelled = false;

    // Defer start until browser is idle — keeps LCP unblocked
    const schedule = typeof requestIdleCallback !== 'undefined'
      ? (cb: () => void) => requestIdleCallback(cb, { timeout: 2000 })
      : (cb: () => void) => setTimeout(cb, 200);

    schedule(() => {
      if (cancelled) return;
      innerCleanup = start();
    });

    return () => {
      cancelled = true;
      innerCleanup?.();
    };

    function start(): () => void {
      const canvas = canvasRef.current;
      if (!canvas) return () => {};
      const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
      if (!ctx) return () => {};

      let dpr    = Math.min(window.devicePixelRatio || 1, 2);
      let width  = 0;
      let height = 0;
      let rafId  = 0;
      let lastFrameTime = 0;
      const startTime   = performance.now();

      function resize() {
        dpr    = Math.min(window.devicePixelRatio || 1, 2);
        width  = window.innerWidth;
        height = window.innerHeight;
        canvas!.width  = Math.floor(width  * dpr);
        canvas!.height = Math.floor(height * dpr);
        canvas!.style.width  = `${width}px`;
        canvas!.style.height = `${height}px`;
        ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function draw(now: number) {
        rafId = requestAnimationFrame(draw);
        if (now - lastFrameTime < FRAME_MS) return;
        lastFrameTime = now;

        const t = (now - startTime) / 1000;
        ctx!.fillStyle = '#09090B';
        ctx!.fillRect(0, 0, width, height);
        ctx!.globalCompositeOperation = 'lighter';

        for (let li = 0; li < LAYERS.length; li++) {
          const L = LAYERS[li];
          const { spacing } = L;
          const cols = Math.ceil(width  / spacing) + 2;
          const rows = Math.ceil(height / spacing) + 2;

          const offsetY = (t * L.speed) % spacing;
          const breath  = Math.sin((t / BREATH_PERIOD) * Math.PI * 2);
          const offsetX = Math.sin(t * 0.05 + li) * spacing * 0.15;

          for (let iy = -1; iy < rows; iy++) {
            const gy = iy * spacing - offsetY;
            if (gy < -spacing || gy > height + spacing) continue;

            for (let ix = -1; ix < cols; ix++) {
              const gx =
                ix * spacing +
                offsetX * (li * 0.3 + 0.7) +
                (iy % 2 === 0 ? spacing * 0.5 : 0);
              if (gx < -spacing || gx > width + spacing) continue;

              const wave = Math.sin(
                gx * WAVE_FREQ * 0.7 +
                gy * WAVE_FREQ -
                t * WAVE_SPEED * WAVE_FREQ
              );
              const local = Math.sin(gx * 0.01 + gy * 0.01 + t * 0.3);

              let a =
                L.base +
                breath * L.breathAmp * 0.5 +
                wave   * L.waveAmp +
                local  * 0.008;

              const nx   = (gx / width  - 0.5) * 2;
              const ny   = (gy / height - 0.5) * 2;
              const edge = Math.max(Math.abs(nx), Math.abs(ny));
              a *= Math.max(0, 1 - edge * edge * edge * edge * 0.5);
              a  = Math.max(0, Math.min(0.22, a));
              if (a < 0.006) continue;

              ctx!.beginPath();
              ctx!.arc(gx, gy, L.radius, 0, Math.PI * 2);
              ctx!.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
              ctx!.fill();
            }
          }
        }

        ctx!.globalCompositeOperation = 'source-over';
      }

      function handleVisibility() {
        if (document.hidden) cancelAnimationFrame(rafId);
        else { lastFrameTime = 0; rafId = requestAnimationFrame(draw); }
      }

      function handleResize() {
        cancelAnimationFrame(rafId);
        resize();
        rafId = requestAnimationFrame(draw);
      }

      window.addEventListener('resize', handleResize, { passive: true });
      document.addEventListener('visibilitychange', handleVisibility);
      resize();
      rafId = requestAnimationFrame(draw);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 block h-full w-full"
      />
      <div aria-hidden className="bg-vignette pointer-events-none fixed inset-0 z-0" />
      <div aria-hidden className="bg-red-glow pointer-events-none fixed inset-x-0 top-0 z-0 h-80" />
    </>
  );
}

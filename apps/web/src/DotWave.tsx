import { useEffect, useRef } from "react";

// A pair of projected dot grids, leaving the middle clear for the sign-in controls.
export function DotWave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let visible = false;

    const draw = (time: number) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      const narrow = w < 760;
      const width = narrow ? w * .68 : Math.min(w * .39, (w - 335) / 2);
      const rows = narrow ? 19 : 32;
      const phase = time / 1750;
      ctx.fillStyle = narrow ? "#ac9ac9" : "#b578ff";
      for (const side of narrow ? [1] : [-1, 1]) {
        for (let i = -4; i < width/11; i++) {
          const u = i * 11 / width;
          const a = u * 5.4 + phase + side * .85;
          for (let j = 0; j < rows; j++) {
            const v = j / (rows-1);
            const offset = (v-.5) * Math.cos(a) * 52;
            const x = (side === 1 ? w : 0) - side * (i * 11 + offset);
            const ripple = Math.sin(a + v * 2.5) * .19 + .09 * Math.sin(u * 8 - phase);
            const y = h * (.51 + (v-.5) * .58 + ripple);
            const fade = Math.min(1, (1-u)*1.55) * Math.sin(v * Math.PI);
            ctx.globalAlpha = fade * (.48 + .24 * Math.cos(a + v*2));
            ctx.beginPath();
            ctx.arc(x, y, .5 + fade * 1.03, 0, 2*Math.PI);
            ctx.fill();
          }
        }
      }
    };
    const animate = (time: number) => {
      if (time - previous >= 1000/30) {
        draw(time);
        previous = time;
      }
      frame = requestAnimationFrame(animate);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      draw(reduced.matches ? 0 : performance.now());
      if (!reduced.matches) frame = requestAnimationFrame(animate);
    };
    const resize = new ResizeObserver(sync);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return <canvas className="dot-wave" ref={ref} aria-hidden="true" />;
}

import { useEffect, useRef } from 'react';

interface Props {
  fog: number; // 0.15 – 0.90
}

export function FogLayer({ fog }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const tRef = useRef(0);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    if (prefersReduced) {
      // Static haze
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const g = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, canvas.width * 0.6
      );
      g.addColorStop(0, `rgba(232,224,204,${fog * 0.6})`);
      g.addColorStop(1, 'rgba(232,224,204,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return () => ro.disconnect();
    }

    const draw = (ts: number) => {
      tRef.current = ts;
      const t = ts / 40000; // 40s cycle
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width * (0.5 + 0.15 * Math.sin(t));
      const cy = canvas.height * (0.5 + 0.1 * Math.cos(t * 1.3));

      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, canvas.width * 0.7);
      g.addColorStop(0, `rgba(232,224,204,${fog * 0.55})`);
      g.addColorStop(0.5, `rgba(232,224,204,${fog * 0.3})`);
      g.addColorStop(1, 'rgba(232,224,204,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
    };
  }, [fog, prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}

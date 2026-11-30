'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Tune these values to adjust the effect across the site.
const PARTICLES = {
  home: { spacing: 55, size: 1.7, opacity: 0.24, radius: 145, maxOffset: 22 },
  quiet: { spacing: 92, size: 1.4, opacity: 0.08, radius: 105, maxOffset: 12 },
  staticOpacity: 0.1,
  returnSpeed: 0.12,
  pointerIdleMs: 140,
  maxDpr: 2,
};

type Dot = { x: number; y: number; dx: number; dy: number; size: number; mint: boolean };

export default function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const ctx = context;
    const surface = canvas;
    const settings = pathname === '/' ? PARTICLES.home : PARTICLES.quiet;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)');
    let dots: Dot[] = [];
    let width = 0, height = 0, frame = 0, idleTimer = 0;
    let pointer: { x: number; y: number } | null = null;
    const isStatic = () => reduce.matches || touchOnly.matches;
    const stop = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };
    const seed = (n: number) => { const value = Math.sin(n * 127.1 + 311.7) * 43758.5453; return value - Math.floor(value); };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      dots.forEach((dot) => {
        const distance = Math.hypot(dot.dx, dot.dy);
        const alpha = (isStatic() ? Math.min(PARTICLES.staticOpacity, settings.opacity) : settings.opacity) * (0.65 + Math.min(distance / settings.maxOffset, 1) * 0.65);
        ctx.fillStyle = dot.mint ? `rgba(70, 153, 133, ${alpha})` : `rgba(8, 119, 110, ${alpha})`;
        ctx.save();
        ctx.translate(dot.x + dot.dx, dot.y + dot.dy);
        if (!isStatic() && distance > 5) {
          ctx.rotate(Math.atan2(dot.dy, dot.dx));
          ctx.beginPath();
          ctx.ellipse(0, 0, dot.size + Math.min(distance * 0.16, 3), dot.size, 0, 0, Math.PI * 2);
        } else { ctx.beginPath(); ctx.arc(0, 0, dot.size, 0, Math.PI * 2); }
        ctx.fill();
        ctx.restore();
      });
    };
    const tick = () => {
      frame = 0;
      if (document.hidden || isStatic()) return;
      let moving = false;
      dots.forEach((dot) => {
        let targetX = 0, targetY = 0;
        if (pointer) {
          const x = pointer.x - dot.x, y = pointer.y - dot.y;
          const distance = Math.hypot(x, y);
          if (distance > 0 && distance < settings.radius) {
            const pull = (1 - distance / settings.radius) * settings.maxOffset;
            targetX = x / distance * pull; targetY = y / distance * pull;
          }
        }
        dot.dx += (targetX - dot.dx) * PARTICLES.returnSpeed;
        dot.dy += (targetY - dot.dy) * PARTICLES.returnSpeed;
        if (Math.abs(targetX - dot.dx) + Math.abs(targetY - dot.dy) > 0.04) moving = true;
        else { dot.dx = targetX; dot.dy = targetY; }
      });
      draw();
      if (moving) frame = requestAnimationFrame(tick);
    };
    const start = () => { if (!frame && !document.hidden && !isStatic()) frame = requestAnimationFrame(tick); };
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, PARTICLES.maxDpr);
      surface.width = Math.round(width * dpr); surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const spacing = isStatic() ? PARTICLES.quiet.spacing : settings.spacing;
      let index = 0;
      for (let y = spacing / 2; y < height; y += spacing) for (let x = spacing / 2; x < width; x += spacing) {
        const n = ++index;
        dots.push({ x: x + (seed(n) - .5) * spacing * .6, y: y + (seed(n + 1000) - .5) * spacing * .6, dx: 0, dy: 0, size: settings.size * (.7 + seed(n + 2000) * .6), mint: n % 3 === 0 });
      }
      draw();
    };
    const release = () => { pointer = null; window.clearTimeout(idleTimer); start(); };
    const move = (event: PointerEvent) => {
      if (isStatic() || event.pointerType === 'touch') return;
      const rect = surface.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(release, PARTICLES.pointerIdleMs);
      start();
    };
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) release(); };
    const visibility = () => { if (document.hidden) { stop(); pointer = null; window.clearTimeout(idleTimer); } else { pointer = null; if (isStatic()) { resize(); } else start(); } };
    const preference = () => { stop(); pointer = null; window.clearTimeout(idleTimer); resize(); };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerout', leave);
    document.addEventListener('visibilitychange', visibility);
    reduce.addEventListener('change', preference);
    touchOnly.addEventListener('change', preference);
    return () => { stop(); window.clearTimeout(idleTimer); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', move); document.removeEventListener('pointerout', leave); document.removeEventListener('visibilitychange', visibility); reduce.removeEventListener('change', preference); touchOnly.removeEventListener('change', preference); };
  }, [pathname]);

  return <canvas ref={canvasRef} className="particle-background" aria-hidden="true" />;
}

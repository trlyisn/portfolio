import { useEffect, useRef } from 'react';
import { RAMP, createFrame, renderFrame, type Frame } from './raster.ts';
import { SPECIES, getModel, type Palette, type SpeciesId } from './species.ts';

export interface AsciiFlowerProps {
  species: SpeciesId;
  /** Draw stem / leaves / pad. Off for small decorative flowers. */
  withStem?: boolean;
  /** Glyph height in CSS px. Smaller = finer detail. */
  fontSize?: number;
  /** Allow drag / arrow keys to spin. */
  interactive?: boolean;
  /** Base spin speed in rad/s. */
  speed?: number;
  /** Colour palette or grayscale. */
  tone?: 'color' | 'mono';
  className?: string;
}

const FONT_STACK = '"IBM Plex Mono", ui-monospace, "Cascadia Mono", Consolas, monospace';
const LEVELS = RAMP.length;
const MATS = 5;
const DEFAULT_PITCH = -0.45;

/** Precompute a fillStyle per (material, brightness level). */
function buildColors(p: Palette): string[] {
  const out: string[] = [];
  for (let m = 0; m < MATS; m++) {
    const hex = p[m];
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    for (let l = 0; l < LEVELS; l++) {
      const k = 0.28 + 0.72 * (l / (LEVELS - 1));
      out.push(`rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`);
    }
  }
  return out;
}

export function AsciiFlower({
  species,
  withStem = true,
  fontSize = 12,
  interactive = true,
  speed = 0.45,
  tone = 'color',
  className,
}: AsciiFlowerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Spin state survives species changes so swapping flowers doesn't snap.
  const spin = useRef({ yaw: Math.random() * Math.PI * 2, pitch: DEFAULT_PITCH, vel: speed, dragging: false });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sp = SPECIES[species];
    const model = getModel(species, withStem);
    const colors = buildColors(tone === 'mono' ? sp.mono : sp.palette);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const font = `${fontSize}px ${FONT_STACK}`;
    const lineH = Math.round(fontSize * 1.15);

    let frame: Frame = createFrame(0, 0);
    let charW = fontSize * 0.6;
    let offX = 0, offY = 0;
    let order = new Int32Array(0);
    const counts = new Int32Array(MATS * LEVELS + 1);
    let visible = true;
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      ctx.textBaseline = 'top';
      charW = ctx.measureText('M').width || fontSize * 0.6;
      const cols = Math.floor(width / charW);
      const rows = Math.floor(height / lineH);
      frame = createFrame(cols, rows);
      order = new Int32Array(cols * rows);
      offX = (width - cols * charW) / 2;
      offY = (height - rows * lineH) / 2;
    };

    const draw = (time: number) => {
      const s = spin.current;
      renderFrame(model, frame, { yaw: s.yaw, pitch: s.pitch, aspect: charW / lineH, time, flicker: sp.flicker });

      // Counting sort cells by colour bucket → one fillStyle switch per bucket.
      const { glyph, mat, cols } = frame;
      const n = glyph.length;
      counts.fill(0);
      for (let i = 0; i < n; i++) if (glyph[i]) counts[mat[i] * LEVELS + glyph[i] + 1]++;
      for (let k = 1; k < counts.length; k++) counts[k] += counts[k - 1];
      const fill = counts.slice();
      for (let i = 0; i < n; i++) if (glyph[i]) order[fill[mat[i] * LEVELS + glyph[i]]++] = i;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let key = 0; key < MATS * LEVELS; key++) {
        const start = counts[key], end = counts[key + 1];
        if (start === end) continue;
        ctx.fillStyle = colors[key];
        const ch = RAMP[key % LEVELS];
        for (let j = start; j < end; j++) {
          const idx = order[j];
          const c = idx % cols, r = (idx / cols) | 0;
          ctx.fillText(ch, offX + c * charW, offY + r * lineH);
        }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const s = spin.current;
      const base = reduce.matches ? speed * 0.15 : speed;
      if (!s.dragging) {
        s.vel += (base - s.vel) * Math.min(1, dt * 1.2); // inertia eases back to cruise
        s.yaw += s.vel * dt;
        s.pitch += (DEFAULT_PITCH - s.pitch) * Math.min(1, dt * 0.6);
      }
      draw(now / 1000);
    };

    const ro = new ResizeObserver(() => { resize(); draw(performance.now() / 1000); });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(wrap);
    resize();
    raf = requestAnimationFrame(tick);
    // Glyph metrics change once the self-hosted font arrives.
    let alive = true;
    document.fonts?.load(font).then(() => { if (alive) resize(); });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [species, withStem, fontSize, speed, tone]);

  // Pointer + keyboard spin
  useEffect(() => {
    if (!interactive) return;
    const el = wrapRef.current!;
    let lastX = 0, lastY = 0, lastT = 0, id = -1;
    const s = spin.current;

    const down = (e: PointerEvent) => {
      id = e.pointerId;
      el.setPointerCapture(id);
      s.dragging = true;
      lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging || e.pointerId !== id) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      const dt = Math.max(1, e.timeStamp - lastT) / 1000;
      s.yaw += dx * 0.012;
      s.vel = (dx * 0.012) / dt;
      if (e.pointerType === 'mouse') s.pitch = Math.max(-1.3, Math.min(0.5, s.pitch + dy * 0.008));
      lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      s.dragging = false;
      s.vel = Math.max(-12, Math.min(12, s.vel));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') s.vel -= 2;
      else if (e.key === 'ArrowRight') s.vel += 2;
      else if (e.key === 'ArrowUp') s.pitch = Math.max(-1.3, s.pitch - 0.15);
      else if (e.key === 'ArrowDown') s.pitch = Math.min(0.5, s.pitch + 0.15);
      else return;
      e.preventDefault();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('keydown', key);
    };
  }, [interactive]);

  return (
    <div
      ref={wrapRef}
      className={`ascii-flower${interactive ? ' is-interactive' : ''}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={`ASCII art of a rotating ${SPECIES[species].name}${interactive ? ' — drag or use arrow keys to spin' : ''}`}
      tabIndex={interactive ? 0 : undefined}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

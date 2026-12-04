import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';

// Quadro de assinatura com dedo, caneta ou mouse (Pointer Events).
// - Traço suave (curvas entre pontos médios), nítido em telas de alta densidade.
// - Desfazer o último traço e limpar.
// - toDataURL(): PNG recortado na área assinada, fundo transparente, no máximo 900 px de largura.
// Cópia do componente do painel (Alex Sousa Tech Gestão): os dois projetos são separados.

const INK = '#0b1a2e';

export const SignaturePad = forwardRef(function SignaturePad({ onChange, height = 200, label = 'Quadro de assinatura' }, ref) {
  const canvasRef = useRef(null);
  const strokes = useRef([]);
  const current = useRef(null);
  const [empty, setEmpty] = useState(true);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return; // navegador sem canvas
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes.current) drawStroke(ctx, s);
  }, []);

  // Ajusta a resolução do canvas ao tamanho real na tela (e quando ele muda).
  useEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      redraw();
    };
    resize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [redraw]);

  const notify = () => {
    const isEmpty = strokes.current.length === 0;
    setEmpty(isEmpty);
    onChange?.(!isEmpty);
  };

  const point = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: e.pointerType === 'pen' && e.pressure ? 1.5 + e.pressure * 2.5 : 2.6 };
  };

  function down(e) {
    if (e.button > 0) return;
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    current.current = [point(e)];
    strokes.current.push(current.current);
    redraw();
  }
  function move(e) {
    if (!current.current) return;
    e.preventDefault();
    const events = e.getCoalescedEvents?.() ?? [e];
    for (const ev of events) current.current.push(point(ev));
    redraw();
  }
  function up() {
    if (!current.current) return;
    current.current = null;
    notify();
  }

  const undo = () => {
    strokes.current.pop();
    redraw();
    notify();
  };
  const clear = () => {
    strokes.current = [];
    redraw();
    notify();
  };

  useImperativeHandle(ref, () => ({
    isEmpty: () => strokes.current.length === 0,
    clear,
    toDataURL: () => exportPng(strokes.current),
  }));

  return (
    <div className="sig-pad">
      <div className="sig-pad__area" style={{ height }}>
        <canvas
          ref={canvasRef}
          className="sig-pad__canvas"
          role="img"
          aria-label={`${label}. Desenhe a sua assinatura com o dedo, a caneta ou o mouse.`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
        />
        <span className="sig-pad__line" aria-hidden="true" />
        {empty && (
          <span className="sig-pad__hint" aria-hidden="true">
            Assine aqui
          </span>
        )}
      </div>
      <div className="sig-pad__actions">
        <button type="button" className="sig-pad__btn" onClick={undo} disabled={empty}>
          <Undo2 size={16} aria-hidden="true" /> Desfazer
        </button>
        <button type="button" className="sig-pad__btn" onClick={clear} disabled={empty}>
          <Eraser size={16} aria-hidden="true" /> Limpar
        </button>
      </div>
    </div>
  );
});

function drawStroke(ctx, pts) {
  if (!pts.length) return;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.fillStyle = INK;
    ctx.arc(pts[0].x, pts[0].y, pts[0].w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (let i = 1; i < pts.length; i += 1) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const prev = pts[i - 2] ?? p0;
    ctx.beginPath();
    ctx.lineWidth = (p0.w + p1.w) / 2;
    ctx.moveTo((prev.x + p0.x) / 2, (prev.y + p0.y) / 2);
    ctx.quadraticCurveTo(p0.x, p0.y, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
    ctx.stroke();
  }
}

// PNG só da área assinada (com margem), fundo transparente, no máximo 900 × 300 px.
export function exportPng(strokes) {
  const all = strokes.flat();
  if (!all.length) return null;
  const pad = 12;
  const minX = Math.min(...all.map((p) => p.x)) - pad;
  const minY = Math.min(...all.map((p) => p.y)) - pad;
  const w = Math.max(...all.map((p) => p.x)) + pad - minX;
  const h = Math.max(...all.map((p) => p.y)) + pad - minY;
  const scale = Math.min(2, 900 / w, 300 / h);
  const out = document.createElement('canvas');
  out.width = Math.max(120, Math.round(w * scale));
  out.height = Math.max(60, Math.round(h * scale));
  const ctx = out.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) drawStroke(ctx, s);
  return out.toDataURL('image/png');
}

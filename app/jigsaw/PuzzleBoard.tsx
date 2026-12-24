'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { piecePath, puzzleGrid, type PuzzleCount } from './pieces';
import styles from './board.module.css';

type Props = {
  src: string;
  title: string;
  count: PuzzleCount;
  placed: number[];
  order: number[];
  onPlace: (piece: number) => void;
  onSelect?: () => void;
  hint: number;
  preview: boolean;
  completedPanel?: ReactNode;
};

type Drag = { piece: number; x: number; y: number; slot: number | null };
function PieceArt({ src, id, columns, rows, cellHeight, clipId, interactive = false }: {
  src: string; id: number; columns: number; rows: number; cellHeight: number; clipId: string; interactive?: boolean;
}) {
  const { d, x, y } = piecePath(id, columns, rows, 100, cellHeight);
  return <svg className={`${styles.pieceSvg} ${interactive ? styles.loosePiece : ''}`} viewBox={`0 0 100 ${cellHeight}`} aria-hidden="true">
    <defs><clipPath id={clipId}><path d={d} /></clipPath></defs>
    <image href={src} x={-x} y={-y} width={columns * 100} height={rows * cellHeight} preserveAspectRatio="none" clipPath={`url(#${clipId})`} />
    <path d={d} className={interactive ? styles.pieceOutline : styles.pieceEdge} />
  </svg>;
}

export default function PuzzleBoard({ src, title, count, placed, order, onPlace, onSelect, hint, preview, completedPanel }: Props) {
  const { columns, rows, cellHeight } = puzzleGrid(count);
  const uid = useId().replace(/:/g, '');
  const boardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerActivated = useRef(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const previousHint = useRef(hint);
  const isDone = placed.length === count;
  const tray = useMemo(() => order.filter((piece) => !placed.includes(piece)), [order, placed]);
  const targetPiece = selected ?? tray[0] ?? null;
  const hintedSlot = hint > 0 && targetPiece !== null ? targetPiece : null;

  useEffect(() => {
    if (hint > previousHint.current && selected === null && tray.length) setSelected(tray[0]);
    previousHint.current = hint;
  }, [hint, selected, tray]);

  useEffect(() => {
    const clearDragOnResize = () => {
      setDrag(null);
      pointerActivated.current = false;
    };
    window.addEventListener('resize', clearDragOnResize);
    return () => window.removeEventListener('resize', clearDragOnResize);
  }, []);

  const locate = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const cellW = rect.width / columns;
    const cellH = rect.height / rows;
    const col = Math.max(0, Math.min(columns - 1, Math.floor((clientX - rect.left) / cellW)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor((clientY - rect.top) / cellH)));
    const piece = row * columns + col;
    const dx = Math.abs(clientX - (rect.left + (col + .5) * cellW));
    const dy = Math.abs(clientY - (rect.top + (row + .5) * cellH));
    // Snap near an outside edge to the nearest boundary cell. The extra 12%
    // around each side makes drops forgiving while keeping the target clear.
    return dx <= cellW * .62 && dy <= cellH * .62 && !placed.includes(piece) ? piece : null;
  };

  const startDrag = (event: React.PointerEvent, piece: number) => {
    if (preview || placed.includes(piece)) return;
    event.preventDefault();
    pointerActivated.current = true;
    setSelected(piece);
    setDrag({ piece, x: event.clientX, y: event.clientY, slot: locate(event.clientX, event.clientY) });
    rootRef.current?.setPointerCapture(event.pointerId);
    onSelect?.();
  };
  const moveDrag = (event: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, x: event.clientX, y: event.clientY, slot: locate(event.clientX, event.clientY) });
  };
  const finishDrag = (event: React.PointerEvent) => {
    if (!drag) return;
    const slot = locate(event.clientX, event.clientY);
    if (slot === drag.piece) {
      onPlace(drag.piece);
      setSelected(null);
    }
    setDrag(null);
    window.setTimeout(() => { pointerActivated.current = false; }, 0);
  };

  return <div ref={rootRef} className={styles.root} onPointerMove={moveDrag} onPointerUp={finishDrag}
    onPointerCancel={() => { setDrag(null); pointerActivated.current = false; }}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && selected !== null) {
        event.preventDefault();
        event.stopPropagation();
        setSelected(null);
      }
    }}>
    <section className={styles.boardShell} aria-label={`${title}拼图`}>
      {!imageReady && <div className={styles.loading}>拼图准备中…</div>}
      {preview || isDone ? <img className={styles.completeImage} src={src} alt={title} onLoad={() => setImageReady(true)} onError={() => setImageReady(false)} /> : <>
        <svg className={styles.baseImage} viewBox={`0 0 ${columns * 100} ${rows * cellHeight}`} aria-hidden="true">
          <image href={src} width={columns * 100} height={rows * cellHeight} preserveAspectRatio="none" opacity=".37" />
        </svg>
        <div ref={boardRef} className={styles.boardGrid} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
          {Array.from({ length: count }, (_, piece) => {
            const { d } = piecePath(piece, columns, rows, 100, cellHeight);
            const correct = placed.includes(piece);
            const active = drag?.slot === piece || (hintedSlot === piece && !correct);
            return <button key={piece} type="button" data-slot={piece} className={`${styles.slot} ${correct ? styles.filled : ''} ${active ? styles.target : ''}`}
              aria-label={correct ? `第${piece + 1}块已拼好` : `放置到第${piece + 1}个位置`}
              disabled={correct} onClick={() => { if (selected !== null && selected === piece) { onPlace(selected); setSelected(null); } else if (selected !== null) setSelected(null); }}>
              {!correct && <svg viewBox={`0 0 100 ${cellHeight}`} aria-hidden="true"><path d={d} /></svg>}
              {correct && <PieceArt src={src} id={piece} columns={columns} rows={rows} cellHeight={cellHeight} clipId={`${uid}-slot-${piece}`} />}
            </button>;
          })}
        </div>
      </>}
    </section>
    {isDone && completedPanel ? <aside className={`${styles.tray} ${styles.completedTray}`} aria-label="拼图完成">{completedPanel}</aside> : !isDone && <aside className={styles.tray} aria-label="待拼拼片">
      <div className={`${styles.pieceGrid} ${styles[`grid${count}`]}`}>
        {order.map((piece) => placed.includes(piece) ? <span key={piece} className={styles.piecePlaceholder} aria-hidden="true" /> :
          <button key={piece} type="button" data-piece={piece} className={`${styles.pieceButton} ${selected === piece ? styles.selected : ''}`}
          disabled={preview}
          aria-label={`选取第${piece + 1}块拼片`} aria-pressed={selected === piece} onClick={() => {
            if (pointerActivated.current) { pointerActivated.current = false; return; }
            setSelected(selected === piece ? null : piece); onSelect?.();
          }}
          onPointerDown={(event) => startDrag(event, piece)} onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(piece); onSelect?.(); }
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setSelected(null); }
          }}>
          <PieceArt src={src} id={piece} columns={columns} rows={rows} cellHeight={cellHeight} clipId={`${uid}-piece-${piece}`} interactive />
        </button>)}
      </div>
      <div className={`${styles.selectedNote} ${selected === null ? styles.noteHidden : ''}`} aria-live="polite">
        {selected !== null ? '已拿起一片，点一下画板上的空位' : null}
      </div>
    </aside>}
    {drag && <div className={styles.floating} style={{ left: drag.x, top: drag.y, aspectRatio: `100 / ${cellHeight}` }} aria-hidden="true">
      <PieceArt src={src} id={drag.piece} columns={columns} rows={rows} cellHeight={cellHeight} clipId={`${uid}-drag`} interactive />
    </div>}
    <img className={styles.preload} src={src} alt="" onLoad={() => setImageReady(true)} onError={() => setImageReady(false)} />
  </div>;
}

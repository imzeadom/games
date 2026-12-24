export const puzzleCounts = [12, 16, 20, 30, 40] as const;
export type PuzzleCount = (typeof puzzleCounts)[number];
export type EdgeSide = 'top' | 'right' | 'bottom' | 'left';

export function puzzleGrid(count: PuzzleCount) {
  const columnsByCount: Record<PuzzleCount, number> = { 12: 4, 16: 4, 20: 5, 30: 6, 40: 8 };
  const columns = columnsByCount[count];
  const rows = count / columns;
  const cellHeight = (columns * 75) / rows;
  return { columns, rows, cellHeight };
}

// Every interior edge is derived from the same pair of neighboring cells, so
// the two silhouettes are exact complements and remain stable across renders.
export function edgeDirection(piece: number, side: EdgeSide, columns: number, rows: number) {
  const row = Math.floor(piece / columns);
  const column = piece % columns;
  if ((side === 'top' && row === 0) || (side === 'bottom' && row === rows - 1) ||
      (side === 'left' && column === 0) || (side === 'right' && column === columns - 1)) return 0;

  let owner: number;
  let axis: 'h' | 'v';
  if (side === 'top') { owner = piece - columns; axis = 'h'; }
  else if (side === 'bottom') { owner = piece; axis = 'h'; }
  else if (side === 'left') { owner = piece - 1; axis = 'v'; }
  else { owner = piece; axis = 'v'; }
  const bit = ((owner * 37 + (axis === 'h' ? 11 : 23)) ^ (owner >> 1)) & 1;
  const positive = bit === 1 ? 1 : -1;
  return positive;
}

export function piecePath(piece: number, columns: number, rows: number, width = 100, height = (columns * 75) / rows) {
  const row = Math.floor(piece / columns);
  const column = piece % columns;
  const tabX = Math.min(width * 0.19, height * 0.19);
  const tabY = tabX;
  const top = edgeDirection(piece, 'top', columns, rows);
  const right = edgeDirection(piece, 'right', columns, rows);
  const bottom = edgeDirection(piece, 'bottom', columns, rows);
  const left = edgeDirection(piece, 'left', columns, rows);
  const d: string[] = [`M 0 0`];
  if (!top) d.push(`H ${width}`);
  else d.push(`H ${width * .28} C ${width * .36} 0 ${width * .38} ${top * tabY * .16} ${width * .42} ${top * tabY * .34} C ${width * .47} ${top * tabY * .73} ${width * .61} ${top * tabY * .76} ${width * .62} ${top * tabY * .42} C ${width * .62} ${top * tabY * .18} ${width * .66} 0 ${width * .72} 0 H ${width}`);
  if (!right) d.push(`V ${height}`);
  else d.push(`V ${height * .28} C ${width} ${height * .36} ${width + right * tabX * .16} ${height * .38} ${width + right * tabX * .34} ${height * .42} C ${width + right * tabX * .73} ${height * .47} ${width + right * tabX * .76} ${height * .61} ${width + right * tabX * .42} ${height * .62} C ${width + right * tabX * .18} ${height * .62} ${width} ${height * .66} ${width} ${height * .72} V ${height}`);
  if (!bottom) d.push(`H 0`);
  else d.push(`H ${width * .72} C ${width * .66} ${height} ${width * .62} ${height + bottom * tabY * .18} ${width * .62} ${height + bottom * tabY * .42} C ${width * .61} ${height + bottom * tabY * .76} ${width * .47} ${height + bottom * tabY * .73} ${width * .42} ${height + bottom * tabY * .34} C ${width * .38} ${height + bottom * tabY * .16} ${width * .36} ${height} ${width * .28} ${height} H 0`);
  if (!left) d.push(`V 0`);
  else d.push(`V ${height * .72} C 0 ${height * .66} ${left * tabX * .18} ${height * .62} ${left * tabX * .42} ${height * .62} C ${left * tabX * .76} ${height * .61} ${left * tabX * .73} ${height * .47} ${left * tabX * .34} ${height * .42} C ${left * tabX * .16} ${height * .38} 0 ${height * .36} 0 ${height * .28} V 0`);
  d.push('Z');
  return { d: d.join(' '), x: column * width, y: row * height };
}

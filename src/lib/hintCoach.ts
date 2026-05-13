import { violatesSudoku } from "@/lib/sudoku";

const SIZE = 9;

function canPlace(
  grid: (number | null)[][],
  row: number,
  col: number,
  digit: number,
): boolean {
  return !violatesSudoku(grid, row, col, digit);
}

/** Кандидаты: пустые или с неверной цифрой, куда можно поставить digit по правилам. */
function positionsForDigitInRow(
  grid: (number | null)[][],
  row: number,
  digit: number,
): number[] {
  const cols: number[] = [];
  for (let c = 0; c < SIZE; c++) {
    const v = grid[row][c];
    if (v === digit) continue;
    if (v !== null && v !== digit) continue;
    if (canPlace(grid, row, c, digit)) cols.push(c);
  }
  return cols;
}

function positionsForDigitInCol(
  grid: (number | null)[][],
  col: number,
  digit: number,
): number[] {
  const rows: number[] = [];
  for (let r = 0; r < SIZE; r++) {
    const v = grid[r][col];
    if (v === digit) continue;
    if (v !== null && v !== digit) continue;
    if (canPlace(grid, r, col, digit)) rows.push(r);
  }
  return rows;
}

function positionsForDigitInBox(
  grid: (number | null)[][],
  br: number,
  bc: number,
  digit: number,
): { row: number; col: number }[] {
  const out: { row: number; col: number }[] = [];
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      const v = grid[r][c];
      if (v === digit) continue;
      if (v !== null && v !== digit) continue;
      if (canPlace(grid, r, c, digit)) out.push({ row: r, col: c });
    }
  }
  return out;
}

/**
 * Короткое объяснение, почему подсказанная цифра логична для клетки
 * (эвристики по строке / столбцу / квадрату).
 */
export function explainHintPlacement(
  grid: (number | null)[][],
  row: number,
  col: number,
  digit: number,
): string {
  const rowCols = positionsForDigitInRow(grid, row, digit);
  if (rowCols.length === 1 && rowCols[0] === col) {
    return `В строке ${row + 1} только эта ячейка может принять цифру ${digit}.`;
  }

  const colRows = positionsForDigitInCol(grid, col, digit);
  if (colRows.length === 1 && colRows[0] === row) {
    return `В столбце ${col + 1} только эта ячейка может принять цифру ${digit}.`;
  }

  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  const boxCells = positionsForDigitInBox(grid, br, bc, digit);
  if (
    boxCells.length === 1 &&
    boxCells[0].row === row &&
    boxCells[0].col === col
  ) {
    return `В малом квадрате 3×3 только эта ячейка подходит для цифры ${digit}.`;
  }

  if (rowCols.length <= 3) {
    return `Цифра ${digit} в строке ${row + 1} возможна лишь в ${rowCols.length} клетках — вы выбрали одну из ключевых позиций.`;
  }

  return `Цифра ${digit} здесь согласована с правилами: в строке, столбце и квадрате 3×3 она пока не повторяется.`;
}

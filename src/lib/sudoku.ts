export type Difficulty = "easy" | "medium" | "hard";

const SIZE = 9;

/**
 * Генерация в два этапа (гарантирует существование решения):
 * 1) Собираем полностью заполненную валидную сетку 9×9.
 * 2) Снимаем цифры с клеток, проверяя единственность решения — итоговый пазл
 *    всегда согласован с этим полным полем.
 */

const GIVENS_RANGE: Record<Difficulty, [number, number]> = {
  easy: [40, 45],
  medium: [30, 35],
  hard: [20, 25],
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function emptyBoard(): number[][] {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function isValidPlacement(
  board: number[][],
  row: number,
  col: number,
  num: number,
): boolean {
  for (let x = 0; x < SIZE; x++) {
    if (board[row][x] === num) return false;
    if (board[x][col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (board[r][c] === num) return false;
    }
  }
  return true;
}

/** Fills board in-place with a random valid complete grid. */
function fillRandomComplete(board: number[][]): boolean {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (board[row][col] === 0) {
        const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of digits) {
          if (isValidPlacement(board, row, col, num)) {
            board[row][col] = num;
            if (fillRandomComplete(board)) return true;
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

export function generateSolvedGrid(): number[][] {
  const board = emptyBoard();
  fillRandomComplete(board);
  return board;
}

function cloneAsNullable(solved: number[][]): (number | null)[][] {
  return solved.map((row) => row.map((v) => v));
}

function countFilled(puzzle: (number | null)[][]): number {
  let n = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (puzzle[r][c] !== null) n++;
    }
  }
  return n;
}

function toSolverBoard(puzzle: (number | null)[][]): number[][] {
  return puzzle.map((row) =>
    row.map((cell) => (cell === null || cell === undefined ? 0 : cell)),
  );
}

/** Count distinct solutions; stops after `limit` (default 2). */
export function countSolutions(
  puzzle: (number | null)[][],
  limit = 2,
): number {
  const b = toSolverBoard(puzzle);
  let count = 0;

  function dfs(): void {
    let r0 = -1;
    let c0 = -1;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (b[r][c] === 0) {
          r0 = r;
          c0 = c;
          break;
        }
      }
      if (r0 !== -1) break;
    }
    if (r0 === -1) {
      count++;
      return;
    }
    for (let num = 1; num <= SIZE; num++) {
      if (count >= limit) return;
      if (isValidPlacement(b, r0, c0, num)) {
        b[r0][c0] = num;
        dfs();
        b[r0][c0] = 0;
      }
    }
  }

  dfs();
  return count;
}

function randomIntInclusive(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function allCells(): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) out.push([r, c]);
  }
  return out;
}

/**
 * Двухфазная генерация: (1) полностью заполненная валидная сетка;
 * (2) снятие чисел с проверкой единственности решения — пазл всегда имеет решение,
 * совпадающее с исходным полным полем.
 */
export function createPuzzle(difficulty: Difficulty): {
  puzzle: (number | null)[][];
  solution: number[][];
} {
  const [gMin, gMax] = GIVENS_RANGE[difficulty];
  const wantGivens = randomIntInclusive(gMin, gMax);

  for (let attempt = 0; attempt < 40; attempt++) {
    const solution = generateSolvedGrid();
    const puzzle = cloneAsNullable(solution);
    const order = shuffle(allCells());

    for (const [r, c] of order) {
      if (countFilled(puzzle) <= wantGivens) break;
      if (puzzle[r][c] === null) continue;
      const saved = puzzle[r][c];
      puzzle[r][c] = null;
      if (countSolutions(puzzle, 2) !== 1) {
        puzzle[r][c] = saved;
      }
    }

    const filled = countFilled(puzzle);
    if (filled >= gMin && filled <= gMax) {
      return { puzzle, solution };
    }
  }

  // Fallback: unique puzzle but maybe slightly outside band
  const solution = generateSolvedGrid();
  const puzzle = cloneAsNullable(solution);
  const order = shuffle(allCells());
  for (const [r, c] of order) {
    if (countFilled(puzzle) <= gMin) break;
    if (puzzle[r][c] === null) continue;
    const saved = puzzle[r][c];
    puzzle[r][c] = null;
    if (countSolutions(puzzle, 2) !== 1) puzzle[r][c] = saved;
  }
  return { puzzle, solution };
}

/** Все ячейки заполнены и совпадают с эталонным решением пазла. */
export function isSolved(
  grid: (number | null)[][],
  solution: number[][],
): boolean {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = grid[r][c];
      if (v === null || v !== solution[r][c]) return false;
    }
  }
  return true;
}

/** Нарушение правил: та же цифра в строке, столбце или блоке 3×3 (текущая клетка не учитывается). */
export function violatesSudoku(
  grid: (number | null)[][],
  row: number,
  col: number,
  num: number,
): boolean {
  for (let c = 0; c < SIZE; c++) {
    if (c !== col && grid[row][c] === num) return true;
  }
  for (let r = 0; r < SIZE; r++) {
    if (r !== row && grid[r][col] === num) return true;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if ((r !== row || c !== col) && grid[r][c] === num) return true;
    }
  }
  return false;
}

export function labelDifficulty(d: Difficulty): string {
  switch (d) {
    case "easy":
      return "Лёгкий";
    case "medium":
      return "Средний";
    case "hard":
      return "Сложный";
    default:
      return d;
  }
}

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const resetButton = document.getElementById("resetBtn");
const moveList = document.getElementById("moveList");

const pieces = {
  w: { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙" },
  b: { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" },
};

const files = "abcdefgh";

let state = createInitialState();

function createInitialState() {
  return {
    board: [
      ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
      Array(8).fill("bP"),
      Array(8).fill(null),
      Array(8).fill(null),
      Array(8).fill(null),
      Array(8).fill(null),
      Array(8).fill("wP"),
      ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"],
    ],
    currentPlayer: "w",
    selected: null,
    legalMoves: [],
    moveHistory: [],
    enPassantTarget: null,
    castleRights: {
      wK: true,
      wQ: true,
      bK: true,
      bQ: true,
    },
    gameOver: false,
  };
}

function render() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement("button");
      square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
      square.type = "button";
      square.dataset.row = String(row);
      square.dataset.col = String(col);

      const piece = state.board[row][col];
      if (piece) {
        square.textContent = pieces[piece[0]][piece[1]];
      }

      if (state.selected?.row === row && state.selected?.col === col) {
        square.classList.add("selected");
      }

      if (state.legalMoves.some((m) => m.row === row && m.col === col)) {
        square.classList.add("legal");
      }

      square.addEventListener("click", onSquareClick);
      boardElement.appendChild(square);
    }
  }

  moveList.innerHTML = "";
  state.moveHistory.forEach((move) => {
    const li = document.createElement("li");
    li.textContent = move;
    moveList.appendChild(li);
  });

  if (state.gameOver) return;

  const current = state.currentPlayer === "w" ? "Beyaz" : "Siyah";
  if (isKingInCheck(state.board, state.currentPlayer)) {
    statusElement.textContent = `Sıra: ${current} — ŞAH TEHDİT ALTINDA!`;
  } else {
    statusElement.textContent = `Sıra: ${current}`;
  }
}

function onSquareClick(event) {
  if (state.gameOver) return;

  const target = event.currentTarget;
  const row = Number(target.dataset.row);
  const col = Number(target.dataset.col);
  const clickedPiece = state.board[row][col];

  if (!state.selected) {
    if (clickedPiece && clickedPiece[0] === state.currentPlayer) {
      selectSquare(row, col);
    }
    return;
  }

  const legalMove = state.legalMoves.find((m) => m.row === row && m.col === col);
  if (legalMove) {
    playMove(state.selected, legalMove);
    return;
  }

  if (clickedPiece && clickedPiece[0] === state.currentPlayer) {
    selectSquare(row, col);
  } else {
    state.selected = null;
    state.legalMoves = [];
    render();
  }
}

function selectSquare(row, col) {
  state.selected = { row, col };
  state.legalMoves = getLegalMovesForPiece(state.board, row, col, state.currentPlayer);
  render();
}

function playMove(from, move) {
  const boardCopy = cloneBoard(state.board);
  const movingPiece = boardCopy[from.row][from.col];
  const capturedPiece = boardCopy[move.row][move.col];

  boardCopy[from.row][from.col] = null;

  if (move.isEnPassant) {
    const capRow = movingPiece[0] === "w" ? move.row + 1 : move.row - 1;
    boardCopy[capRow][move.col] = null;
  }

  boardCopy[move.row][move.col] = move.promoteTo || movingPiece;

  if (move.castle === "king") {
    boardCopy[move.row][5] = boardCopy[move.row][7];
    boardCopy[move.row][7] = null;
  }

  if (move.castle === "queen") {
    boardCopy[move.row][3] = boardCopy[move.row][0];
    boardCopy[move.row][0] = null;
  }

  updateCastleRights(movingPiece, from, capturedPiece, move);
  state.enPassantTarget = null;
  if (movingPiece[1] === "P" && Math.abs(move.row - from.row) === 2) {
    state.enPassantTarget = {
      row: (move.row + from.row) / 2,
      col: from.col,
      color: movingPiece[0],
    };
  }

  const notation = `${coordToNotation(from.row, from.col)} → ${coordToNotation(move.row, move.col)}`;
  state.moveHistory.push(notation);

  state.board = boardCopy;
  state.selected = null;
  state.legalMoves = [];
  state.currentPlayer = state.currentPlayer === "w" ? "b" : "w";

  const legalExists = hasAnyLegalMove(state.board, state.currentPlayer);
  const playerName = state.currentPlayer === "w" ? "Beyaz" : "Siyah";

  if (!legalExists) {
    if (isKingInCheck(state.board, state.currentPlayer)) {
      statusElement.textContent = `ŞAH MAT! Kazanan: ${state.currentPlayer === "w" ? "Siyah" : "Beyaz"}`;
    } else {
      statusElement.textContent = `PAT! Oyun berabere.`;
    }
    state.gameOver = true;
  } else if (isKingInCheck(state.board, state.currentPlayer)) {
    statusElement.textContent = `Sıra: ${playerName} — ŞAH TEHDİT ALTINDA!`;
  }

  render();
}

function updateCastleRights(movingPiece, from, capturedPiece, to) {
  if (movingPiece === "wK") {
    state.castleRights.wK = false;
    state.castleRights.wQ = false;
  }
  if (movingPiece === "bK") {
    state.castleRights.bK = false;
    state.castleRights.bQ = false;
  }
  if (movingPiece === "wR" && from.row === 7 && from.col === 0) state.castleRights.wQ = false;
  if (movingPiece === "wR" && from.row === 7 && from.col === 7) state.castleRights.wK = false;
  if (movingPiece === "bR" && from.row === 0 && from.col === 0) state.castleRights.bQ = false;
  if (movingPiece === "bR" && from.row === 0 && from.col === 7) state.castleRights.bK = false;

  if (capturedPiece === "wR" && to.row === 7 && to.col === 0) state.castleRights.wQ = false;
  if (capturedPiece === "wR" && to.row === 7 && to.col === 7) state.castleRights.wK = false;
  if (capturedPiece === "bR" && to.row === 0 && to.col === 0) state.castleRights.bQ = false;
  if (capturedPiece === "bR" && to.row === 0 && to.col === 7) state.castleRights.bK = false;
}

function hasAnyLegalMove(board, player) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece[0] === player) {
        if (getLegalMovesForPiece(board, r, c, player).length > 0) return true;
      }
    }
  }
  return false;
}

function getLegalMovesForPiece(board, row, col, player) {
  const piece = board[row][col];
  if (!piece || piece[0] !== player) return [];

  const pseudo = getPseudoMoves(board, row, col, piece);
  return pseudo.filter((move) => {
    const simulated = simulateMove(board, { row, col }, move);
    return !isKingInCheck(simulated, player);
  });
}

function getPseudoMoves(board, row, col, piece) {
  const color = piece[0];
  const type = piece[1];
  const moves = [];

  if (type === "P") {
    const direction = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    const promotionRow = color === "w" ? 0 : 7;

    const oneStep = row + direction;
    if (inBounds(oneStep, col) && !board[oneStep][col]) {
      moves.push({ row: oneStep, col, promoteTo: oneStep === promotionRow ? `${color}Q` : null });

      const twoStep = row + direction * 2;
      if (row === startRow && !board[twoStep][col]) {
        moves.push({ row: twoStep, col });
      }
    }

    for (const dc of [-1, 1]) {
      const nr = row + direction;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;

      const target = board[nr][nc];
      if (target && target[0] !== color) {
        moves.push({ row: nr, col: nc, promoteTo: nr === promotionRow ? `${color}Q` : null });
      }

      if (
        state.enPassantTarget &&
        state.enPassantTarget.row === nr &&
        state.enPassantTarget.col === nc &&
        state.enPassantTarget.color !== color
      ) {
        moves.push({ row: nr, col: nc, isEnPassant: true });
      }
    }
  }

  if (type === "N") {
    const jumps = [
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
      [1, 2],
      [1, -2],
      [-1, 2],
      [-1, -2],
    ];
    addJumpMoves(board, row, col, color, jumps, moves);
  }

  if (type === "B") addSlideMoves(board, row, col, color, [[1, 1], [1, -1], [-1, 1], [-1, -1]], moves);
  if (type === "R") addSlideMoves(board, row, col, color, [[1, 0], [-1, 0], [0, 1], [0, -1]], moves);
  if (type === "Q") {
    addSlideMoves(
      board,
      row,
      col,
      color,
      [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]],
      moves
    );
  }

  if (type === "K") {
    const steps = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ];
    addJumpMoves(board, row, col, color, steps, moves);

    const rights = state.castleRights;
    const enemy = color === "w" ? "b" : "w";
    const homeRow = color === "w" ? 7 : 0;

    if (row === homeRow && col === 4 && !isKingInCheck(board, color)) {
      if (
        (color === "w" ? rights.wK : rights.bK) &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({ row: homeRow, col: 6, castle: "king" });
      }

      if (
        (color === "w" ? rights.wQ : rights.bQ) &&
        !board[homeRow][1] &&
        !board[homeRow][2] &&
        !board[homeRow][3] &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({ row: homeRow, col: 2, castle: "queen" });
      }
    }
  }

  return moves;
}

function addSlideMoves(board, row, col, color, directions, moves) {
  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;

    while (inBounds(r, c)) {
      const target = board[r][c];
      if (!target) {
        moves.push({ row: r, col: c });
      } else {
        if (target[0] !== color) moves.push({ row: r, col: c });
        break;
      }
      r += dr;
      c += dc;
    }
  }
}

function addJumpMoves(board, row, col, color, deltas, moves) {
  for (const [dr, dc] of deltas) {
    const r = row + dr;
    const c = col + dc;
    if (!inBounds(r, c)) continue;
    const target = board[r][c];
    if (!target || target[0] !== color) moves.push({ row: r, col: c });
  }
}

function isKingInCheck(board, color) {
  let kingPos = null;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === `${color}K`) kingPos = { r, c };
    }
  }
  if (!kingPos) return false;
  const enemy = color === "w" ? "b" : "w";
  return isSquareAttacked(board, kingPos.r, kingPos.c, enemy);
}

function isSquareAttacked(board, row, col, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece[0] !== byColor) continue;

      const type = piece[1];
      if (type === "P") {
        const direction = byColor === "w" ? -1 : 1;
        for (const dc of [-1, 1]) {
          if (r + direction === row && c + dc === col) return true;
        }
        continue;
      }

      if (type === "N") {
        const jumps = [
          [2, 1],
          [2, -1],
          [-2, 1],
          [-2, -1],
          [1, 2],
          [1, -2],
          [-1, 2],
          [-1, -2],
        ];
        if (jumps.some(([dr, dc]) => r + dr === row && c + dc === col)) return true;
        continue;
      }

      if (type === "K") {
        if (Math.max(Math.abs(r - row), Math.abs(c - col)) === 1) return true;
        continue;
      }

      const directions =
        type === "B"
          ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
          : type === "R"
            ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
            : [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

      for (const [dr, dc] of directions) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          if (nr === row && nc === col) return true;
          if (board[nr][nc]) break;
          nr += dr;
          nc += dc;
        }
      }
    }
  }
  return false;
}

function simulateMove(board, from, move) {
  const copy = cloneBoard(board);
  const piece = copy[from.row][from.col];
  copy[from.row][from.col] = null;

  if (move.isEnPassant) {
    const capRow = piece[0] === "w" ? move.row + 1 : move.row - 1;
    copy[capRow][move.col] = null;
  }

  copy[move.row][move.col] = move.promoteTo || piece;

  if (move.castle === "king") {
    copy[move.row][5] = copy[move.row][7];
    copy[move.row][7] = null;
  }
  if (move.castle === "queen") {
    copy[move.row][3] = copy[move.row][0];
    copy[move.row][0] = null;
  }

  return copy;
}

function coordToNotation(row, col) {
  return `${files[col]}${8 - row}`;
}

function cloneBoard(board) {
  return board.map((r) => [...r]);
}

function inBounds(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

resetButton.addEventListener("click", () => {
  state = createInitialState();
  render();
});

render();

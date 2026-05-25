const boardElement = document.getElementById("board");
const turnInfo = document.getElementById("turn-info");
const messageElement = document.getElementById("game-message");

let board = [];
let currentPlayer = "black";
let scores = { black: 0, white: 0 };
let isGameOver = false; // Penanda apakah game sudah selesai

function initBoard() {
  boardElement.innerHTML = "";
  board = [];
  isGameOver = false;
  for (let r = 0; r < 8; r++) {
    let row = [];
    for (let c = 0; c < 8; c++) {
      row.push(null);
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.addEventListener("click", () => handleMove(r, c));
      boardElement.appendChild(cell);
    }
    board.push(row);
  }
}

function handleMove(r, c) {
  // Jika game sudah selesai atau kotak sudah terisi, jangan lakukan apa-apa
  if (isGameOver || board[r][c] !== null) return;

  // 1. Validasi Maksimal 4 (termasuk Core)
  if (checkIfOverFour(r, c, currentPlayer)) {
    flashInvalid(r, c);
    showMessage("Gerakan Tidak Valid! (Maksimal 4)", true);
    return;
  }

  // 2. Cari pola PAS 4 untuk jadi CORE
  const patterns = getValidPatterns(r, c, currentPlayer);
  let movedAsCore = false;

  if (patterns.length > 0) {
    movedAsCore = true;
    patterns.forEach((lineCells) => {
      lineCells.forEach((pos) => {
        if (
          board[pos.r][pos.c] === "black" ||
          board[pos.r][pos.c] === "white"
        ) {
          removePiece(pos.r, pos.c);
        }
      });
    });
    scores[currentPlayer] += patterns.length;
    placePiece(r, c, currentPlayer, true, patterns.length);
  } else {
    placePiece(r, c, currentPlayer, false, patterns.length);
  }

  // 3. CEK APAKAH MENANG (Punya 4 Core Berderet)
  if (checkWinCondition(r, c, currentPlayer)) {
    isGameOver = true;
    showMessage(
      `SELAMAT! PLAYER ${currentPlayer.toUpperCase()} MENANG!`,
      false,
    );
    alert(
      `GAME OVER! Player ${currentPlayer.toUpperCase()} Berhasil Menyusun 4 Core!`,
    );
    updateUI();
    return; // Berhenti di sini
  }

  if (movedAsCore) {
    showMessage(`MANTAP! +${patterns.length} Poin`);
  } else {
    showMessage("");
  }

  // 4. Ganti giliran
  currentPlayer = currentPlayer === "black" ? "white" : "black";
  updateUI();
}

// FUNGSI CEK KEMENANGAN (Mencari 4 Core Sejajar)
function checkWinCondition(r, c, color) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  const targetCore = `core-${color}`;

  for (let [dr, dc] of directions) {
    let count = 1;
    // Cek dua arah untuk melihat apakah ada total 4 Core
    count += countCoreOnly(r, c, dr, dc, targetCore);
    count += countCoreOnly(r, c, -dr, -dc, targetCore);

    if (count >= 4) return true; // MENANG!
  }
  return false;
}

// Fungsi bantu hitung khusus Core
function countCoreOnly(r, c, dr, dc, targetCore) {
  let count = 0;
  let nr = r + dr,
    nc = c + dc;
  while (
    nr >= 0 &&
    nr < 8 &&
    nc >= 0 &&
    nc < 8 &&
    board[nr][nc] === targetCore
  ) {
    count++;
    nr += dr;
    nc += dc;
  }
  return count;
}

// --- LOGIKA DASAR (Masih sama dengan sebelumnya namun disesuaikan sedikit) ---

function isPlayerPiece(r, c, color) {
  if (r < 0 || r >= 8 || c < 0 || c >= 8) return false;
  const val = board[r][c];
  return color === "black"
    ? val === "black" || val === "core-black"
    : val === "white" || val === "core-white";
}

function countDirection(r, c, dr, dc, color) {
  let count = 0;
  let nr = r + dr,
    nc = c + dc;
  while (isPlayerPiece(nr, nc, color)) {
    count++;
    nr += dr;
    nc += dc;
  }
  return count;
}

function collectDirection(r, c, dr, dc, color) {
  let cells = [];
  let nr = r + dr,
    nc = c + dc;
  while (isPlayerPiece(nr, nc, color)) {
    cells.push({ r: nr, c: nc });
    nr += dr;
    nc += dc;
  }
  return cells;
}

function checkIfOverFour(r, c, color) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let [dr, dc] of directions) {
    if (
      1 +
        countDirection(r, c, dr, dc, color) +
        countDirection(r, c, -dr, -dc, color) >
      4
    )
      return true;
  }
  return false;
}

function getValidPatterns(r, c, color) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  let found = [];
  for (let [dr, dc] of directions) {
    let line = [
      ...collectDirection(r, c, dr, dc, color),
      ...collectDirection(r, c, -dr, -dc, color),
    ];
    if (line.length === 3) found.push(line);
  }
  return found;
}

function placePiece(r, c, color, isCore, patternCount = 1) {
  const cell = boardElement.children[r * 8 + c];
  const piece = document.createElement("div");
  piece.classList.add("piece");

  if (isCore) {
    board[r][c] = `core-${color}`;

    // Base core
    piece.classList.add(color === "black" ? "core-black" : "core-white");

    // Bentuk berdasarkan jumlah deret
    if (patternCount === 1) {
      piece.classList.add(
        color === "black" ? "core-black-circle" : "core-white-circle",
      );
    } else if (patternCount === 2) {
      piece.classList.add(
        color === "black" ? "core-black-oval" : "core-white-oval",
      );
    } else if (patternCount === 3) {
      piece.classList.add(
        color === "black" ? "core-black-triangle" : "core-white-triangle",
      );
    } else if (patternCount >= 4) {
      piece.classList.add(
        color === "black" ? "core-black-square" : "core-white-square",
      );
    }
  } else {
    board[r][c] = color;
    piece.classList.add(color);
  }

  cell.appendChild(piece);
}

function removePiece(r, c) {
  board[r][c] = null;
  boardElement.children[r * 8 + c].innerHTML = "";
}

function flashInvalid(r, c) {
  const cell = boardElement.children[r * 8 + c];
  cell.classList.add("invalid-flash");
  setTimeout(() => cell.classList.remove("invalid-flash"), 500);
}

function updateUI() {
  turnInfo.innerText = isGameOver
    ? "PERMAINAN SELESAI"
    : `Giliran: ${currentPlayer.toUpperCase()}`;
  document.getElementById("score-black").innerText = scores.black;
  document.getElementById("score-white").innerText = scores.white;
}

function showMessage(text, isWarning = false) {
  messageElement.innerText = text;
  if (isWarning)
    setTimeout(() => {
      if (!isGameOver) messageElement.innerText = "";
    }, 2000);
}

function resetGame() {
  scores = { black: 0, white: 0 };
  currentPlayer = "black";
  initBoard();
  updateUI();
  messageElement.innerText = "Game Di-reset!";
}

initBoard();

const boardElement = document.getElementById("board");
const turnInfo = document.getElementById("turn-info");
const messageElement = document.getElementById("game-message");
const modeModal = document.getElementById("mode-modal");

let board = [];
let currentPlayer = "black";
let scores = { black: 0, white: 0 };
let isGameOver = false;
let gameMode = "pvp"; 
let isAITurn = false;

// Tampilkan modal pemilihan mode
function showModal() {
  if(modeModal) modeModal.style.display = "flex";
}

// Memulai game berdasarkan mode
function startGame(mode) {
  gameMode = mode;
  modeModal.style.display = "none";
  resetGame();
}

function initBoard() {
  boardElement.innerHTML = "";
  board = [];
  isGameOver = false;
  isAITurn = false;
  for (let r = 0; r < 8; r++) {
    let row = [];
    for (let c = 0; c < 8; c++) {
      row.push(null);
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.addEventListener("click", () => {
        // Blokir klik jika game over atau sedang giliran bot
        if (isGameOver || (gameMode === "pve" && currentPlayer === "white")) return;
        handleMove(r, c);
      });
      boardElement.appendChild(cell);
    }
    board.push(row);
  }
}

function handleMove(r, c) {
  if (isGameOver || board[r][c] !== null) return;

  // 1. Validasi Maksimal 4 menggunakan papan utama (board)
  if (checkIfOverFour(board, r, c, currentPlayer)) {
    flashInvalid(r, c);
    showMessage("Gerakan Tidak Valid! (Maksimal 4)", true);
    return;
  }

  // 2. Cari pola PAS 4 untuk jadi CORE
  const patterns = getValidPatterns(board, r, c, currentPlayer);
  let movedAsCore = false;

  if (patterns.length > 0) {
    movedAsCore = true;
    patterns.forEach((lineCells) => {
      lineCells.forEach((pos) => {
        if (board[pos.r][pos.c] === "black" || board[pos.r][pos.c] === "white") {
          removePiece(pos.r, pos.c);
        }
      });
    });
    scores[currentPlayer] += patterns.length;
    placePiece(r, c, currentPlayer, true, patterns.length);
  } else {
    placePiece(r, c, currentPlayer, false, patterns.length);
  }

  // 3. CEK APAKAH MENANG
  if (checkWinCondition(board, r, c, currentPlayer)) {
    isGameOver = true;
    showMessage(`SELAMAT! PLAYER ${currentPlayer.toUpperCase()} MENANG!`, false);
    alert(`GAME OVER! Player ${currentPlayer.toUpperCase()} Berhasil Menyusun 4 Core!`);
    updateUI();
    return; 
  }

  if (movedAsCore) {
    showMessage(`MANTAP! +${patterns.length} Poin`);
  } else {
    showMessage("");
  }

  // 4. Ganti giliran
  currentPlayer = currentPlayer === "black" ? "white" : "black";
  updateUI();

  // 5. Trigger giliran AI jika PvE
  if (gameMode === "pve" && currentPlayer === "white" && !isGameOver) {
    isAITurn = true;
    showMessage("Bot sedang berpikir...", false);
    setTimeout(makeAIMove, 50); 
  } else {
    isAITurn = false;
  }
}

// ==========================================
// ====== LOGIKA DASAR (Diubah untuk AI) ====
// Semua fungsi menerima parameter boardArray
// ==========================================

function isPlayerPiece(boardArray, r, c, color) {
  if (r < 0 || r >= 8 || c < 0 || c >= 8) return false;
  const val = boardArray[r][c];
  return color === "black"
    ? val === "black" || val === "core-black"
    : val === "white" || val === "core-white";
}

function countDirection(boardArray, r, c, dr, dc, color) {
  let count = 0;
  let nr = r + dr, nc = c + dc;
  while (isPlayerPiece(boardArray, nr, nc, color)) {
    count++;
    nr += dr;
    nc += dc;
  }
  return count;
}

function collectDirection(boardArray, r, c, dr, dc, color) {
  let cells = [];
  let nr = r + dr, nc = c + dc;
  while (isPlayerPiece(boardArray, nr, nc, color)) {
    cells.push({ r: nr, c: nc });
    nr += dr;
    nc += dc;
  }
  return cells;
}

function checkIfOverFour(boardArray, r, c, color) {
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let [dr, dc] of directions) {
    if (1 + countDirection(boardArray, r, c, dr, dc, color) + countDirection(boardArray, r, c, -dr, -dc, color) > 4) {
      return true;
    }
  }
  return false;
}

function getValidPatterns(boardArray, r, c, color) {
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  let found = [];
  for (let [dr, dc] of directions) {
    let line = [
      ...collectDirection(boardArray, r, c, dr, dc, color),
      ...collectDirection(boardArray, r, c, -dr, -dc, color),
    ];
    if (line.length === 3) found.push(line);
  }
  return found;
}

function checkWinCondition(boardArray, r, c, color) {
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const targetCore = `core-${color}`;
  for (let [dr, dc] of directions) {
    let count = 1;
    count += countCoreOnly(boardArray, r, c, dr, dc, targetCore);
    count += countCoreOnly(boardArray, r, c, -dr, -dc, targetCore);
    if (count >= 4) return true;
  }
  return false;
}

function countCoreOnly(boardArray, r, c, dr, dc, targetCore) {
  let count = 0;
  let nr = r + dr, nc = c + dc;
  while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && boardArray[nr][nc] === targetCore) {
    count++;
    nr += dr;
    nc += dc;
  }
  return count;
}

// ==========================================
// ====== LOGIKA DOM & UI ===================
// ==========================================

function placePiece(r, c, color, isCore, patternCount = 1) {
  const cell = boardElement.children[r * 8 + c];
  const piece = document.createElement("div");
  piece.classList.add("piece");

  if (isCore) {
    board[r][c] = `core-${color}`;
    piece.classList.add(color === "black" ? "core-black" : "core-white");

    if (patternCount === 1) {
      piece.classList.add(color === "black" ? "core-black-circle" : "core-white-circle");
    } else if (patternCount === 2) {
      piece.classList.add(color === "black" ? "core-black-oval" : "core-white-oval");
    } else if (patternCount === 3) {
      piece.classList.add(color === "black" ? "core-black-triangle" : "core-white-triangle");
    } else if (patternCount >= 4) {
      piece.classList.add(color === "black" ? "core-black-square" : "core-white-square");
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

// function resetGame() {
//   scores = { black: 0, white: 0 };
  
//   if (gameMode === "pve") {
//     currentPlayer = "white"; // Bot jalan duluan jika PvE
//   } else {
//     currentPlayer = "black";
//   }

//   initBoard();
//   updateUI();

//   if (gameMode === "pve") {
//     showMessage("Game dimulai! Bot sedang memikirkan langkah...", false);
//     isAITurn = true;
//     setTimeout(makeAIMove, 100); 
//   } else {
//     showMessage("Game dimulai! Giliran Hitam.");
//   }
// }


function resetGame() {
  scores = { black: 0, white: 0 };
  
  // Hitam (Player) selalu jalan duluan, baik di mode PvP maupun PvE
  currentPlayer = "black"; 

  initBoard();
  updateUI();

  // Tampilkan pesan dan pastikan status AI sedang tidak berpikir
  showMessage("Game dimulai! Giliran Hitam.");
  isAITurn = false; 
}


// ==========================================
// ====== LOGIKA AI (MINIMAX + PRUNING) =====
// ==========================================

function makeAIMove() {
  const depth = 3; 
  let bestMove = getMinimaxMove(board, depth);
  
  if (bestMove) {
    handleMove(bestMove.r, bestMove.c);
  } else {
    isGameOver = true;
    showMessage("AI tidak memiliki langkah valid. Game Over.");
  }
}

function getAllValidMoves(boardArray, color) {
  let moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (boardArray[r][c] === null && !checkIfOverFour(boardArray, r, c, color)) {
        moves.push({ r, c });
      }
    }
  }
  return moves;
}

function copyBoardState(boardArray) {
  return boardArray.map(row => [...row]);
}

function simulateMoveLogic(tempBoard, r, c, color) {
  let isWin = false;
  const patterns = getValidPatterns(tempBoard, r, c, color);
  
  // Jika membentuk core, bersihkan bidak sekitarnya seperti di real game
  if (patterns.length > 0) {
    patterns.forEach((lineCells) => {
      lineCells.forEach((pos) => {
        if (tempBoard[pos.r][pos.c] === "black" || tempBoard[pos.r][pos.c] === "white") {
          tempBoard[pos.r][pos.c] = null; 
        }
      });
    });
    tempBoard[r][c] = `core-${color}`;
  } else {
    tempBoard[r][c] = color;
  }

  if (checkWinCondition(tempBoard, r, c, color)) {
    isWin = true;
  }
  return { newBoard: tempBoard, isWin };
}

// --- Fungsi Pembantu Baru: Mengecek Ujung Jalur Terbuka ---
// Fungsi ini menerima papan tiruan (tempBoard), koordinat bidak ujung (r, c),
// arah garis (dr, dc), dan warna bidak (color).
function isEndOpen(tempBoard, r, c, dr, dc, color) {
  let nr = r + dr;
  let nc = c + dc;
  
  // Terus telusuri garis selama masih menemukan bidak warna yang sama (Migo/Yugo)
  while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
    let cell = tempBoard[nr][nc];
    if (cell === color || cell === `core-${color}`) {
      nr += dr;
      nc += dc;
    } else {
      break;
    }
  }
  
  // Setelah mentok bidak sendiri, cek petak selanjutnya.
  // Jika masih di dalam papan dan kosong, berarti ujungnya terbuka (Open).
  if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && tempBoard[nr][nc] === null) {
    return true;
  }
  return false; // Mentok tembok atau diblokir musuh
}

const POSITION_WEIGHT = [
  [ 1,  2,  3,  3,  3,  3,  2,  1],
  [ 2,  4,  6,  6,  6,  6,  4,  2],
  [ 3,  6, 12, 15, 15, 12,  6,  3],
  [ 3,  6, 15, 25, 25, 15,  6,  3],
  [ 3,  6, 15, 25, 25, 15,  6,  3],
  [ 3,  6, 12, 15, 15, 12,  6,  3],
  [ 2,  4,  6,  6,  6,  6,  4,  2],
  [ 1,  2,  3,  3,  3,  3,  2,  1]
];

function evaluateBoard(tempBoard) {
  let score = 0;
  
  // --- VARIABEL ANCAMAN & PELUANG ---
  let playerThreats = 0;          // Ancaman 3-sejajar mentok sebelah
  let playerOpenThreats = 0;      // Ancaman 2/3-sejajar terbuka KANAN-KIRI (Bahaya!)
  let playerDoubleThreats = 0;    // Ancaman Forking musuh
  let aiDoubleThreats = 0;        // Peluang Forking AI
  let aiBlockerLost = 0;          // Menghitung jika AI merusak tamengnya sendiri

  // --- 1. MOBILITY (DERAJAT KEBEBASAN) ---
  // Kita hitung jumlah langkah legal masing-masing pemain
  const aiMovesCount = getAllValidMoves(tempBoard, 'white').length;
  const playerMovesCount = getAllValidMoves(tempBoard, 'black').length;
  
  // AI mendapat bonus jika memiliki lebih banyak opsi langkah daripada musuh
  score += (aiMovesCount - playerMovesCount) * 5; 

  // --- LOOP UTAMA (Memindai Papan) ---
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = tempBoard[r][c];

      // --- 2. EVALUASI BIDAK & POSISI ---
      if (cell === 'core-white') {
        score += 5000;
      } else if (cell === 'core-black') {
        score -= 5000;
      } else if (cell === 'white') {
        score += 50 + POSITION_WEIGHT[r][c];
        
        // --- 3. PERLINDUNGAN BLOCKER (Bidak Satpam) ---
        // Kita mengecek: Apakah bidak putih ini sedang bertugas memblokir 2 atau 3 bidak hitam?
        // Jika iya, bidak ini sangat berharga. Jika AI mencoba menyimulasikan pembuatan Yugo 
        // yang ternyata MENGHAPUS bidak putih ini, kita harus memberi tahu AI bahwa itu ide buruk.
        const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
        for (let [dr, dc] of directions) {
          // Cek ke satu arah: Apakah di sebelahnya ada rentetan bidak hitam?
          let blackCount = countDirection(tempBoard, r, c, dr, dc, 'black');
          
          if (blackCount >= 2) {
            // Ini adalah Bidak Satpam!
            // Karena fungsi evaluateBoard dijalankan SETELAH simulasi langkah (termasuk penghapusan bidak),
            // kita sebenarnya tidak bisa langsung mengecek "apakah bidak ini terhapus".
            // TAPI, kita bisa mencegahnya dengan logika kebalikan:
            // Kita BERIKAN bonus besar (+500) pada bidak putih yang BERHASIL bertahan di posisi blocking ini.
            // Dengan begini, jika AI mensimulasikan langkah yang menghapus bidak ini, 
            // AI akan kehilangan bonus +500 tersebut di hasil akhirnya.
            score += 500;
            break; // Cukup dihitung sekali untuk bidak ini
          }
        }

      } else if (cell === 'black') {
        score -= (50 + POSITION_WEIGHT[r][c]);
      }

      // --- 4. DETEKSI ANCAMAN DAN PELUANG DI PETAK KOSONG ---
      if (cell === null) {
        
        // A. Cek Potensi Player (Hitam)
        if (!checkIfOverFour(tempBoard, r, c, 'black')) {
          const patterns = getValidPatterns(tempBoard, r, c, 'black');
          
          if (patterns.length === 1) {
            let firstPiece = patterns[0][0];
            let dr = firstPiece.r > r ? 1 : (firstPiece.r < r ? -1 : 0);
            let dc = firstPiece.c > c ? 1 : (firstPiece.c < c ? -1 : 0);

            let openEnd1 = isEndOpen(tempBoard, r, c, dr, dc, 'black');
            let openEnd2 = isEndOpen(tempBoard, r, c, -dr, -dc, 'black');

            if (openEnd1 && openEnd2) {
              playerOpenThreats++; 
            } else {
              playerThreats++;     
            }
          } else if (patterns.length >= 2) {
            playerDoubleThreats++; 
          }
        }

        // B. Cek Potensi AI (Putih)
        if (!checkIfOverFour(tempBoard, r, c, 'white')) {
          const patterns = getValidPatterns(tempBoard, r, c, 'white');
          if (patterns.length >= 2) {
            aiDoubleThreats++;
          }
        }

      }
    }
  }

 // --- 5. KALKULASI SKOR AKHIR (RE-SCALED FOR BALANCE) --- 
  
  // Ancaman biasa (Mentok sebelah): Penalti dikurangi drastis agar AI tidak terlalu reaktif.
  // AI lebih baik mencetak Yugo (+5000) daripada memblokir ancaman lemah ini.
  score -= (playerThreats * 1500); 

  // Ancaman Terbuka Kanan-Kiri: Tetap bahaya, tapi skalanya disesuaikan.
  score -= (playerOpenThreats * 8000); 

  // Ancaman Forking musuh: Tetap penalti raksasa, WAJIB diblokir.
  score -= (playerDoubleThreats * 15000); 

  // Bonus peluang Forking AI dinaikkan agar AI lebih agresif mencari jebakan.
  score += (aiDoubleThreats * 4000);

  // Bonus pembuatan Yugo: Kita bisa berikan dorongan ekstra jika perlu.
  // (Note: `core-white` sudah diatur +5000 di atas, jadi kita biarkan saja).
  return score;
}

function getMinimaxMove(currentBoard, depth) {
  let bestScore = -Infinity;
  let bestMove = null;
  const validMoves = getAllValidMoves(currentBoard, 'white');

  for (let move of validMoves) {
    let tempBoard = copyBoardState(currentBoard);
    let result = simulateMoveLogic(tempBoard, move.r, move.c, 'white');
    
    if (result.isWin) return move; 

    let score = minimax(result.newBoard, depth - 1, -Infinity, Infinity, false);
    
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  
  return bestMove || validMoves[Math.floor(Math.random() * validMoves.length)]; 
}

function minimax(tempBoard, depth, alpha, beta, isMaximizing) {
  if (depth === 0) {
    return evaluateBoard(tempBoard);
  }

  if (isMaximizing) {
    let maxEval = -Infinity;
    let moves = getAllValidMoves(tempBoard, 'white');
    
    if (moves.length === 0) return evaluateBoard(tempBoard);

    for (let move of moves) {
      let nextBoard = copyBoardState(tempBoard);
      let res = simulateMoveLogic(nextBoard, move.r, move.c, 'white');
      
      if (res.isWin) return 9999999 + depth; 

      let ev = minimax(res.newBoard, depth - 1, alpha, beta, false);
      maxEval = Math.max(maxEval, ev);
      
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break; 
    }
    return maxEval;
    
  } else {
    let minEval = Infinity;
    let moves = getAllValidMoves(tempBoard, 'black');
    
    if (moves.length === 0) return evaluateBoard(tempBoard);

    for (let move of moves) {
      let nextBoard = copyBoardState(tempBoard);
      let res = simulateMoveLogic(nextBoard, move.r, move.c, 'black');
      
      if (res.isWin) return -9999999 - depth; 

      let ev = minimax(res.newBoard, depth - 1, alpha, beta, true);
      minEval = Math.min(minEval, ev);
      
      beta = Math.min(beta, ev);
      if (beta <= alpha) break; 
    }
    return minEval;
  }
}

// Panggil modal saat pertama kali dimuat
showModal();
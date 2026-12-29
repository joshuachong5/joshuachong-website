let engine;
let openingBook;

async function chooseBookMove(moves, legalMoves) {
  openingBook ??= fetch("opening_book_uci_large20.txt")
    .then((response) => {
      if (!response.ok) return "";
      return response.text();
    })
    .then((text) => text.trim().split(/\r?\n/).map((line) => line.trim().split(/\s+/)))
    .catch(() => []);

  const legal = new Set(legalMoves);
  const candidates = [];
  for (const line of await openingBook) {
    const next = line[moves.length];
    if (legal.has(next) && moves.every((move, index) => line[index] === move)) {
      // The desktop engine gives each matching line one entry, including repeated moves.
      candidates.push(next);
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

self.onmessage = async ({ data: { id, moves, legalMoves } }) => {
  try {
    const bookMove = await chooseBookMove(moves, legalMoves);
    if (bookMove) {
      self.postMessage({ id, move: bookMove });
      return;
    }

    engine ??= Promise.resolve().then(() => {
      self.importScripts("chess-engine.js");
      return self.createChessEngine();
    });
    const runtime = await engine;
    const move = runtime.ccall("choose_move", "string", ["string"], [moves.join(" ")]);
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) throw new Error("No engine move");
    self.postMessage({ id, move });
  } catch {
    self.postMessage({ id, error: true });
  }
};

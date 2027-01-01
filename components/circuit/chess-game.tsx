import { ArrowIcon } from "@/components/arrow-icon";
import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChessPiece } from "./chess-piece";
import styles from "./chess-exhibit.module.css";

const files = "abcdefgh";
const whiteSquares = Array.from({ length: 64 }, (_, index) => `${files[index % 8]}${8 - Math.floor(index / 8)}` as Square);
const blackSquares = [...whiteSquares].reverse();
const names = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const promotions = ["q", "r", "b", "n"] as const;

function positionFrom(moves: string[]) {
  const game = new Chess();
  for (const move of moves) game.move(move);
  return game;
}

function gameResult(game: Chess, playerColor: Color) {
  if (game.isCheckmate()) {
    return { title: game.turn() !== playerColor ? "You win" : "Engine wins", reason: "Checkmate." };
  }
  if (game.isStalemate()) return { title: "Draw", reason: "Stalemate." };
  if (game.isThreefoldRepetition()) return { title: "Draw", reason: "Threefold repetition." };
  if (game.isInsufficientMaterial()) return { title: "Draw", reason: "Insufficient material." };
  if (game.isDrawByFiftyMoves()) return { title: "Draw", reason: "Fifty-move rule." };
}

type EngineReply = { id: number; move?: string; error?: boolean };

export function ChessGame({ active }: { active: boolean }) {
  const [playerColor, setPlayerColor] = useState<Color>("w");
  const [moves, setMoves] = useState<string[]>([]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<Square | null>(null);
  const [focusedSquare, setFocusedSquare] = useState<Square>("e2");
  const [engineError, setEngineError] = useState(false);
  const worker = useRef<Worker | null>(null);
  const sequence = useRef(0);
  const buttons = useRef(new Map<Square, HTMLButtonElement>());
  const promotionControl = useRef<HTMLButtonElement>(null);
  const statusMessage = useRef<HTMLParagraphElement>(null);

  const game = useMemo(() => positionFrom(moves), [moves]);
  const result = gameResult(game, playerColor);
  const finished = Boolean(result);
  const engineTurn = game.turn() !== playerColor;
  const squares = playerColor === "w" ? whiteSquares : blackSquares;
  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];
  const lastMove = moves.at(-1);
  const lastNotation = game.history().at(-1);

  useEffect(() => {
    if (!active) return;
    return () => {
      sequence.current += 1;
      worker.current?.terminate();
      worker.current = null;
    };
  }, [active]);

  useEffect(() => {
    if (!active || !engineTurn || finished || engineError) return;

    const id = ++sequence.current;
    const legalMoves = game.moves({ verbose: true }).map(({ lan }) => lan);
    let engine: Worker;
    try {
      engine = worker.current ??= new Worker("/chess/engine/worker.js");
    } catch {
      const update = window.setTimeout(() => setEngineError(true), 0);
      return () => window.clearTimeout(update);
    }

    function fail() {
      if (id !== sequence.current) return;
      engine.terminate();
      worker.current = null;
      setEngineError(true);
    }

    function receive(event: MessageEvent<EngineReply>) {
      if (event.data.id !== id || id !== sequence.current) return;
      const { move } = event.data;
      if (event.data.error || !move || !legalMoves.includes(move)) {
        fail();
        return;
      }
      setMoves([...moves, move]);
    }

    engine.addEventListener("message", receive);
    engine.addEventListener("error", fail);
    const timeout = window.setTimeout(fail, 10000);
    engine.postMessage({ id, moves, legalMoves });
    return () => {
      window.clearTimeout(timeout);
      engine.removeEventListener("message", receive);
      engine.removeEventListener("error", fail);
    };
  }, [active, engineError, engineTurn, finished, game, moves]);

  useEffect(() => {
    if (promotion) promotionControl.current?.focus();
  }, [promotion]);

  useEffect(() => {
    if (finished) statusMessage.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [finished]);

  function resetGame(color: Color) {
    sequence.current += 1;
    worker.current?.terminate();
    worker.current = null;
    setPlayerColor(color);
    setMoves([]);
    setSelected(null);
    setPromotion(null);
    setFocusedSquare(color === "w" ? "e2" : "e7");
    setEngineError(false);
  }

  function play(to: Square, piece?: PieceSymbol) {
    const move = targets.find((target) => target.to === to && target.promotion === piece);
    if (!move) return;
    setMoves([...moves, move.lan]);
    setSelected(null);
    setPromotion(null);
    setFocusedSquare(to);
    buttons.current.get(to)?.focus({ preventScroll: true });
  }

  function select(square: Square) {
    if (engineTurn || result || promotion) return;
    if (targets.some(({ to, promotion }) => to === square && promotion)) {
      setPromotion(square);
    } else if (targets.some(({ to }) => to === square)) {
      play(square);
    } else {
      setSelected(square !== selected && game.get(square)?.color === playerColor ? square : null);
    }
  }

  const status = engineError ? "The engine couldn’t move. Start a new game to try again."
    : engineTurn ? "Engine thinking…" : game.isCheck() ? "Your king is in check." : "Your move.";

  return (
    <section className={styles.game} aria-labelledby="chess-play-title">
      <div className={styles.sectionHeading}>
        <div>
          <h3 id="chess-play-title">Play my engine</h3>
        </div>
        <button type="button" className={styles.control} onClick={() => resetGame(playerColor)}>New game</button>
      </div>
      <div className={styles.colorChoice} role="group" aria-label="Play as">
        <span aria-hidden="true">Play as</span>
        <button type="button" className={styles.control} aria-pressed={playerColor === "w"}
          onClick={() => { if (playerColor !== "w") resetGame("w"); }}>White</button>
        <button type="button" className={styles.control} aria-pressed={playerColor === "b"}
          onClick={() => { if (playerColor !== "b") resetGame("b"); }}>Black</button>
      </div>

      <div className={styles.board} role="group" aria-label="Chessboard">
        {squares.map((square, index) => {
          const piece = game.get(square);
          const file = index % 8;
          const rank = Math.floor(index / 8);
          const isTarget = targets.some(({ to }) => to === square);
          const isLastMove = lastMove?.slice(0, 2) === square || lastMove?.slice(2, 4) === square;
          return (
            <button
              key={square}
              ref={(node) => { if (node) buttons.current.set(square, node); else buttons.current.delete(square); }}
              type="button"
              className={styles.square}
              data-dark={(file + rank) % 2 === 1 || undefined}
              data-last-move={isLastMove || undefined}
              data-capture={isTarget && !!piece || undefined}
              aria-pressed={selected === square}
              aria-disabled={engineTurn || !!result || !!promotion}
              aria-label={`${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${names[piece.type]}` : ""}${isTarget ? ", legal move" : ""}`}
              tabIndex={focusedSquare === square ? 0 : -1}
              onFocus={() => setFocusedSquare(square)}
              onClick={() => select(square)}
              onKeyDown={(event) => {
                const next = {
                  ArrowLeft: file > 0 ? index - 1 : index,
                  ArrowRight: file < 7 ? index + 1 : index,
                  ArrowUp: rank > 0 ? index - 8 : index,
                  ArrowDown: rank < 7 ? index + 8 : index,
                  Home: rank * 8,
                  End: rank * 8 + 7,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                buttons.current.get(squares[next])?.focus();
              }}
            >
              {file === 0 && <span className={styles.rank} aria-hidden="true">{square[1]}</span>}
              {rank === 7 && <span className={styles.file} aria-hidden="true">{square[0]}</span>}
              {piece && <ChessPiece type={piece.type} color={piece.color} />}
              {isTarget && !piece && <span className={styles.target} aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {promotion && (
        <div className={styles.promotion} role="group" aria-label="Choose a promotion piece">
          <span>Promote to</span>
          {promotions.map((piece, index) => (
            <button key={piece} ref={index === 0 ? promotionControl : undefined} className={styles.control}
              aria-label={`Promote to ${names[piece]}`} type="button" onClick={() => play(promotion, piece)}>
              <ChessPiece type={piece} color={playerColor} />
            </button>
          ))}
          <button type="button" className={styles.control} onClick={() => {
            setPromotion(null);
            if (selected) buttons.current.get(selected)?.focus();
          }}>Cancel</button>
        </div>
      )}
      <div className={styles.gameFooter}>
        <p ref={statusMessage} role="status" aria-atomic="true" data-result={finished || undefined}>
          {result ? <><strong>{result.title}</strong><span>{result.reason}</span></>
            : <>{status}{lastNotation && !engineTurn ? ` Engine played ${lastNotation}.` : ""}</>}
        </p>
        <a href="https://github.com/joshuachong5/Chess-Engine" target="_blank" rel="noreferrer">Engine source <ArrowIcon /></a>
      </div>
    </section>
  );
}

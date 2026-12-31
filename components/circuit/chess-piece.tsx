import type { Color, PieceSymbol } from "chess.js";
import styles from "./chess-exhibit.module.css";

const silhouettes: Record<PieceSymbol, string> = {
  p: "M16 5a5 5 0 0 1 2.5 9.3c.4 2.7 1.7 5.7 4.5 8.7H9c2.8-3 4.1-6 4.5-8.7A5 5 0 0 1 16 5Z",
  n: "M9 23c.4-4 2.6-7.1 6.2-10.2l-5.8 2.3-3-2.9 5.3-6.2V2.5l4.2 2C23.1 4.7 26 10.8 24 23Z",
  b: "M16 5c2.8 2.7 6.8 5.5 6.8 9a6.8 6.8 0 0 1-4.1 5.6l2.7 3.4H10.6l2.7-3.4A6.8 6.8 0 0 1 9.2 14c0-3.5 4-6.3 6.8-9Z",
  r: "M7 5h4v4h3V5h4v4h3V5h4v8l-3.5 2 .6 5 2 3H7.9l2-3 .6-5L7 13Z",
  q: "m5 9 6 5 1-8 4 7 4-7 1 8 6-5-4.5 14h-13Z",
  k: "M14 2.5h4v3h3v3h-3v3.8c2-2 5.4-3.4 7.2-1.2 2 2.5-1.2 7.5-3.3 11.9H10.1C8 18.6 4.8 13.6 6.8 11.1c1.8-2.2 5.2-.8 7.2 1.2V8.5h-3v-3h3Z",
};

export function ChessPiece({ type, color }: { type: PieceSymbol; color: Color }) {
  return (
    <svg className={styles.piece} data-color={color} viewBox="0 0 32 32" aria-hidden="true"
      focusable="false" strokeWidth="1.15" strokeLinejoin="round">
      <path d={silhouettes[type]} />
      {type === "b" && <path d="m17 13 3.2-4.3" fill="none" strokeLinecap="round" />}
      {type === "n" && <circle cx="13.3" cy="8.6" r=".85" fill="var(--piece-outline)" stroke="none" />}
      {type === "q" && (
        <path d="M5 7.7v.01M12 4.9v.01M20 4.9v.01M27 7.7v.01"
          fill="none" strokeWidth="2.6" strokeLinecap="round" />
      )}
      <path d="M9 22.5h14l3 4v2.3H6v-2.3Z" />
    </svg>
  );
}

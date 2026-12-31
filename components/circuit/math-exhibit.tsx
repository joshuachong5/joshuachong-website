import type { RefObject } from "react";
import { mathMAddicts } from "@/data/site";
import styles from "./math-exhibit.module.css";

export function MathExhibit({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog
      ref={dialogRef}
      id="math-exhibit"
      className={styles.exhibit}
      aria-labelledby="math-exhibit-title"
      onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
    >
      <header className={styles.header}>
        <h2 id="math-exhibit-title">Competitive Math</h2>
        <form method="dialog">
          <button className={styles.control}>Close</button>
        </form>
      </header>
      <div className={styles.body}>
        <p>
          I qualified for the American Invitational Mathematics Examination three times.
          I practiced with the New York City Math Team and represented the city at the American
          Regions Mathematics League and the New York State Mathematics League in 2024.
          From fifth through eleventh grade, I attended the{" "}
          <a href={mathMAddicts.href}>{mathMAddicts.name}</a> enrichment program. I now serve on
          its junior board and grade student solutions part time.
        </p>
        <p>
          I still use the habits I learned in competitive math when I write code. I start with
          a small example, look for a pattern, and test whether it holds in trickier cases.
          What I like about computer science is that I can turn a mathematical idea into
          an algorithm and see it solve a real problem.
        </p>
      </div>
    </dialog>
  );
}

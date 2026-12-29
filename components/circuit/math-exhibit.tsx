import type { RefObject } from "react";
import { mathAccomplishments, mathMAddicts } from "@/data/site";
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
        <ul className={styles.accomplishments} aria-label="Competition highlights">
          {mathAccomplishments.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <section className={styles.program} aria-labelledby="math-program-title">
          <h3 id="math-program-title"><a href={mathMAddicts.href}>{mathMAddicts.name}</a></h3>
          <p>{mathMAddicts.summary}</p>
        </section>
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

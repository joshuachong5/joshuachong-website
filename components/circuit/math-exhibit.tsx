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
          I still start with a baseline when I work through a problem. At CMU Racing, I used
          the track centerline as a reference to see how much lap time my optimized racing
          line saved in simulation.
        </p>
      </div>
    </dialog>
  );
}

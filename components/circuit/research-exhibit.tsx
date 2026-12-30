import type { Ref } from "react";
import type { ResearchPublication } from "./research-publications";
import styles from "./math-exhibit.module.css";

export function ResearchExhibit({ paper, dialogRef }: { paper: ResearchPublication; dialogRef: Ref<HTMLDialogElement> }) {
  return (
    <dialog
      ref={dialogRef}
      id={`${paper.id}-exhibit`}
      className={styles.exhibit}
      aria-labelledby={`${paper.id}-title`}
      onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
    >
      <header className={styles.header}>
        <h2 id={`${paper.id}-title`}>{paper.shortTitle}</h2>
        <form method="dialog">
          <button className={styles.control}>Close</button>
        </form>
      </header>
      <article className={styles.body}>
        <div className="text-xs font-semibold uppercase tracking-wider text-[#f2c58a]">{paper.venue}</div>
        <h3 className="mt-2 text-lg leading-snug font-semibold">{paper.title}</h3>
        <p className="text-sm">
          {paper.role}
          {paper.institution && (
            <>
              {" · "}
              <a className="underline underline-offset-4" href={paper.institution.href}>
                {paper.institution.name}
              </a>
            </>
          )}
          <br />
          {paper.period}
        </p>
        <p className="font-semibold">{paper.question.join(" ")}</p>
        <p className="text-sm">
          <strong>Data it can collect</strong>
          <br />
          {paper.dataCollected.join(" · ")}
        </p>
        <p>{paper.summary}</p>
        <h4 className="mt-4 text-sm font-semibold text-[#f2c58a]">Key takeaways</h4>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#d0ddd4]">
          {paper.takeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}
        </ul>
        <a className="mt-3 inline-block font-semibold text-[#f2c58a] underline underline-offset-4" href={paper.href}>
          {paper.linkLabel} <span aria-hidden="true">↗</span>
        </a>
      </article>
    </dialog>
  );
}

import { ArrowIcon } from "@/components/arrow-icon";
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
        <h3 className="text-lg leading-snug font-semibold">{paper.question.join(" ")}</h3>
        <p className="mt-2!">{paper.answer}</p>
        <h4 className="mt-4 text-sm font-semibold text-(--dialog-accent)">Key takeaways</h4>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-(--dialog-muted)">
          {paper.takeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}
        </ul>
        <p className="text-sm">
          <strong>Data it can collect</strong>
          <br />
          {paper.dataCollected.join(" · ")}
        </p>
        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <h4 className="text-sm font-semibold text-(--dialog-accent)">My contribution</h4>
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
          <p>{paper.summary}</p>
        </div>
        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-(--dialog-accent)">{paper.venue}</div>
          <h4 className="mt-2 font-semibold">{paper.title}</h4>
          <a className="mt-3 inline-block font-semibold underline underline-offset-4" href={paper.href}>
            {paper.linkLabel} <ArrowIcon />
          </a>
        </div>
      </article>
    </dialog>
  );
}

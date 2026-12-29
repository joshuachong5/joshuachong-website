import { useState, type RefObject } from "react";
import { leadershipColumns } from "./track";
import boardStyles from "./leadership-station.module.css";
import styles from "./trajectory-station.module.css";

type LeadershipStage = (typeof leadershipColumns)[number]["id"];

const workflow = {
  plan: {
    title: "Set priorities and timelines",
    description: "As the captain of the Path Planning subteam, I organize and lead our weekly meetings, where we set priorities and timelines. I assign people to groups and projects, then use GitHub issues to track task owners, deadlines, and next steps.",
  },
  progress: {
    title: "Check in and clear blockers",
    description: "I check in with each teammate and follow progress across projects. I track blockers, issues, and open pull requests in GitHub, and post meeting recaps and project updates in Slack.",
  },
  review: {
    title: "Review the design and the code",
    description: "I lead design reviews to work through technical decisions and code reviews to give feedback on implementations. I record follow-up work in GitHub issues or pull requests and share review decisions in Slack.",
  },
} satisfies Record<LeadershipStage, { title: string; description: string }>;

export function LeadershipStation({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const [stage, setStage] = useState<LeadershipStage>("plan");
  const { title, description } = workflow[stage];

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.station} ${boardStyles.station}`}
      aria-labelledby="leadership-station-title"
      onClose={() => setStage("plan")}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
    >
      <header className={styles.header}>
        <h2 id="leadership-station-title">Technical Leadership</h2>
        <form method="dialog">
          <button type="submit" className={styles.close}>Back to garage</button>
        </form>
      </header>

      <div className={boardStyles.cards} role="group" aria-label="Project stages">
        {leadershipColumns.map(({ id, label, card, accent }) => (
          <button
            key={id}
            type="button"
            style={{ borderTopColor: accent }}
            aria-pressed={stage === id}
            onClick={() => setStage(id)}
          >
            <strong>{label}</strong>
            <span>{card.join(" ")}</span>
          </button>
        ))}
      </div>

      <section className={boardStyles.story} aria-live="polite" aria-atomic="true">
        <h3>{title}</h3>
        <p>{description}</p>
      </section>
    </dialog>
  );
}

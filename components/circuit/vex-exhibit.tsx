import Image from "next/image";
import type { RefObject } from "react";
import { VexPursuitDemo } from "./vex-pursuit-demo";
import circuit from "./circuit.module.css";
import dialog from "./trajectory-station.module.css";
import styles from "./vex-exhibit.module.css";

const controllers = [
  {
    name: "Straight driving",
    target: "Travel distance and heading",
    feedback: "Six drive-motor encoders and the inertial sensor",
    command: "Apply the distance output to both sides. Add the heading correction to one side and subtract it from the other to stay lined up.",
  },
  {
    name: "In-place turning",
    target: "Robot heading",
    feedback: "Inertial sensor",
    command: "Wrap the heading error to take the shorter turn, then send equal and opposite voltages to the left and right sides.",
  },
  {
    name: "Wall-stake arm angle",
    target: "Arm angle for receiving or scoring",
    feedback: "Current arm angle",
    command: "The scoring sequence chooses when to move. The controller drives the arm toward the requested angle so it can receive a ring or reach the wall stake.",
  },
];

type Props = { dialogRef: RefObject<HTMLDialogElement | null>; open: boolean; onClose: () => void; onReplay: () => void };

export function VexExhibit({ dialogRef, open, onClose, onReplay }: Props) {
  return (
    <dialog id="vex-exhibit" ref={dialogRef} className={`${dialog.station} ${styles.exhibit}`} aria-labelledby="vex-exhibit-title"
      onClose={onClose} onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}>
      <div className={dialog.header}>
        <h2 id="vex-exhibit-title">Team 955R</h2>
        <form method="dialog"><button type="submit" className={dialog.close}>Back to field</button></form>
      </div>
      <div className={styles.intro}>
        <p className={styles.role}>Lead and sole programmer</p>
        <p>VEX is where I got into robotics. I competed with Team 955R from 9th through 12th grade, and we qualified for the VEX Robotics World Championship three times.</p>
        <p>
          Our 103-point Robot Skills score ranked 169th worldwide in the 2024–25 High Stakes season. Relative to all 9,566 registered high-school VEX V5 teams, that’s about the <strong>top 1.8%</strong>.
        </p>
      </div>
      <div className={styles.replayCallout}>
        <p>Watch our one-minute skills run from above the field, with synced competition footage.</p>
        <button type="button" className={`${circuit.action} ${circuit.replayAction}`} onClick={onReplay}>
          Replay autonomous routine
        </button>
      </div>
      {open && <>
        <details className={styles.photos}>
          <summary>Team photos</summary>
          <div className={styles.photoGrid}>
            <figure>
              <Image src="/vex/955r-2023-24-robot.webp" alt="Team 955R’s robot with blue number plates beside a silver Tournament Champion trophy" width={1440} height={1080} unoptimized />
              <figcaption>2023–24 Over Under robot with its Vaughn College Tournament Champion trophy</figcaption>
            </figure>
            <figure>
              <Image src="/vex/955r-high-stakes-robot.webp" alt="Team 955R’s High Stakes robot on its equipment case beside the JFK Robotics trophy" width={1080} height={1440} unoptimized />
              <figcaption>2024–25 High Stakes robot with its JFK Robotics Tournament Champion trophy</figcaption>
            </figure>
          </div>
        </details>
        <section className={styles.section} aria-labelledby="vex-pid-title">
          <h3 id="vex-pid-title">Three PID controllers</h3>
          <p>PID stands for proportional, integral, and derivative. It adjusts motor power based on the gap between the target and the sensor reading. The proportional term responds to the current error, the integral term builds up correction for error that persists, and the derivative term reacts to how quickly the error changes to help prevent overshoot.</p>
          <div className={styles.controllers}>
            {controllers.map(({ name, target, feedback, command }) => (
              <article className={styles.controller} key={name}>
                <h4>{name}</h4>
                <dl>
                  <dt>Target</dt><dd>{target}</dd>
                  <dt>Feedback</dt><dd>{feedback}</dd>
                  <dt>Motor command</dt><dd>{command}</dd>
                </dl>
              </article>
            ))}
          </div>
        </section>
        <VexPursuitDemo />
      </>}
    </dialog>
  );
}

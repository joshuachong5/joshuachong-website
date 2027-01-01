import { useEffect, useRef, useState, type RefObject } from "react";
import { drawLocalizationDemo, plotHeight, plotWidth, type LocalizationStep } from "./localization-demo";
import demoStyles from "./localization-station.module.css";
import styles from "./trajectory-station.module.css";

const steps = {
  predict: {
    label: "Predict",
    title: "Estimate the pose from motion",
    description: "The filter rotates the car’s velocity into the map frame to predict position and integrates yaw rate to predict heading. The motion Jacobian carries the previous covariance forward, and process noise accounts for uncertainty in the motion inputs.",
    chart: "The predicted path ends at the saved car pose, with a heading arrow and a position uncertainty ellipse. A mapped cone sits ahead of the car.",
  },
  correct: {
    label: "Correct",
    title: "Apply the cone update at capture",
    description: "At the saved pose, the filter compares the cone’s expected range and bearing with the detection. The measurement Jacobian relates that difference to position and heading. The Kalman gain uses the pose covariance and measurement noise to weight the correction, and the filter updates the covariance along with the pose.",
    chart: "At the saved pose, the dashed ray reaches the mapped cone and the amber ray reaches the detected cone. The corrected pose shifts toward the mapped cone and has a smaller position uncertainty ellipse.",
  },
  replay: {
    label: "Replay",
    title: "Carry the correction forward",
    description: "The localizer reapplies the stored motion inputs from the corrected pose so both estimates can be compared at the same time.",
    chart: "The dashed prediction path and the solid corrected path show different poses at the same time. The corrected pose has a smaller position uncertainty ellipse.",
  },
} satisfies Record<LocalizationStep, {
  label: string;
  title: string;
  description: string;
  chart: string;
}>;
const stepOrder: LocalizationStep[] = ["predict", "correct", "replay"];

export function LocalizationStation({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const chart = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState<LocalizationStep>("predict");
  const { title, description, chart: chartDescription } = steps[step];

  useEffect(() => {
    const context = chart.current?.getContext("2d");
    if (!context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    drawLocalizationDemo(context, step);
  }, [step]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.station}
      aria-labelledby="localization-station-title"
      aria-describedby="localization-station-description"
      onClose={() => setStep("predict")}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
    >
      <header className={styles.header}>
        <h2 id="localization-station-title">EKF Localization</h2>
        <form method="dialog">
          <button type="submit" className={styles.close}>Back to garage</button>
        </form>
      </header>

      <p id="localization-station-description" className={styles.intro}>
        <strong>EKF stands for Extended Kalman Filter.</strong>{" "}
        The filter uses the car’s motion to predict its position and heading. The localizer matches cones the car sees to cones on a known track map, and the filter uses those matches to correct the estimate.
      </p>

      <div className={styles.layout}>
        <figure className={styles.figure}>
          <div className={styles.controls} role="group" aria-label="Localization demo steps">
            {stepOrder.map((id) => (
              <button key={id} type="button" aria-pressed={step === id} onClick={() => setStep(id)}>
                {steps[id].label}
              </button>
            ))}
          </div>
          <canvas
            ref={chart}
            className={styles.chart}
            width={plotWidth * 2}
            height={plotHeight * 2}
            role="img"
            aria-label={chartDescription}
          />
          <figcaption className={styles.caption}>
            <span className={styles.legend}><span className={styles.baselineKey} aria-hidden="true" /> Prediction</span>
            {step !== "predict" && <span className={styles.legend}><span className={demoStyles.correctedKey} aria-hidden="true" /> Corrected estimate</span>}
            <span className={styles.legend}><span className={demoStyles.coneKey} aria-hidden="true" /> Mapped cone</span>
            {step === "correct" && <span className={styles.legend}><span className={demoStyles.observedKey} aria-hidden="true" /> Detected cone</span>}
            <p>In this illustrative run, the ellipses show modeled position uncertainty.</p>
          </figcaption>
        </figure>

        <div className={styles.details}>
          <div className={`${styles.result} ${demoStyles.step}`} aria-live="polite" aria-atomic="true">
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          <div className={styles.method}>
            <h3>My contribution</h3>
            <p>I worked on the EKF’s motion prediction, cone-based pose correction, and matrix calculations. That included propagating pose covariance between measurements and updating it when a cone observation corrected the pose.</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}

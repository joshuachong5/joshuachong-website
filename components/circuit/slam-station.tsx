import { useEffect, useRef, useState, type RefObject } from "react";
import { drawSlamDemo, slamColors, slamPlotHeight, slamPlotWidth, type SlamMapView, type SlamStep } from "./slam-demo";
import stepStyles from "./localization-station.module.css";
import styles from "./trajectory-station.module.css";

const steps = {
  motion: {
    label: "First sighting",
    title: "Put Cone A on the map",
    description: "The car follows an estimated path into the turn. When it first sees Cone A, it uses its estimated position and heading to place the cone on the map.",
    chart: "An estimated path leads to the first car position. A dashed line from the car points to the newly mapped Cone A.",
  },
  observe: {
    label: "Second sighting",
    title: "Recognize Cone A again",
    description: "The car sees Cone A again. Its current pose estimate puts the new detection at the hollow white triangle, a little away from Cone A’s saved position. The system matches the detection to Cone A, and the gap gives it something to correct.",
    chart: "The first sighting ends at Cone A’s saved position. The second ends at a hollow white triangle nearby, with a dotted line showing the gap.",
  },
  update: {
    label: "Update the map",
    title: "Refine the path and map together",
    description: "Before and After show the same stretch of the turn up to the second sighting. The second reading stays the same relative to the car. With the revised pose, it lands closer to Cone A on the map.",
    chart: "The cone map and the car’s estimated path up to the second sighting, with Cone A and the projected second detection highlighted.",
  },
} satisfies Record<SlamStep, { label: string; title: string; description: string; chart: string }>;
const stepOrder: SlamStep[] = ["motion", "observe", "update"];
const mapViews = [{ id: "before", label: "Before" }, { id: "after", label: "After" }] as const;

export function SlamStation({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState<SlamStep>("motion");
  const [mapView, setMapView] = useState<SlamMapView>("after");
  const [showSearch, setShowSearch] = useState(false);
  const { title, description, chart } = steps[step];
  const updated = step === "update" && mapView === "after";
  let chartLabel = chart;
  if (step === "update") chartLabel = `${mapView === "before" ? "Before" : "After"} the update. ${chart}`;
  if (step === "observe" && showSearch) chartLabel += " A shaded circle highlights the nearby landmarks considered for matching.";

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    context.clearRect(0, 0, slamPlotWidth, slamPlotHeight);
    drawSlamDemo(context, step, { mapView, showSearch });
  }, [step, mapView, showSearch]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.station}
      aria-labelledby="slam-station-title"
      aria-describedby="slam-station-description"
      onClose={() => {
        setStep("motion");
        setMapView("after");
        setShowSearch(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
    >
      <header className={styles.header}>
        <h2 id="slam-station-title">SLAM</h2>
        <form method="dialog">
          <button type="submit" className={styles.close}>Back to garage</button>
        </form>
      </header>

      <p id="slam-station-description" className={styles.intro}>
        <strong>SLAM stands for Simultaneous Localization and Mapping.</strong>{" "}
        It lets the car estimate where it is while building a map of the track. In this demo, seeing the same cone twice helps refine both the car’s estimated path and the cone’s position on the map.
      </p>

      <div className={styles.layout}>
        <figure className={styles.figure}>
          <div className={styles.controls} role="group" aria-label="Cone mapping steps">
            {stepOrder.map((id) => (
              <button key={id} type="button" aria-pressed={step === id} onClick={() => setStep(id)}>
                {steps[id].label}
              </button>
            ))}
          </div>
          <canvas
            ref={canvas}
            className={styles.chart}
            width={slamPlotWidth * 2}
            height={slamPlotHeight * 2}
            role="img"
            aria-label={chartLabel}
          />
          <figcaption className={styles.caption}>
            <span className={styles.legend}>
              <span className={styles.optimizedKey} style={{ borderColor: updated ? slamColors.updated : slamColors.motion }} aria-hidden="true" />
              {updated ? "Updated path" : "Estimated path"}
            </span>
            <span className={styles.legend}><span className={stepStyles.coneKey} aria-hidden="true" /> Cone A</span>
            {step !== "motion" && <span className={styles.legend}><span aria-hidden="true">△</span> Second detection on the map</span>}
            <p>Illustrative turn.</p>
          </figcaption>
          {step === "update" && (
            <div className={styles.controls} role="group" aria-label="Compare the path and cone map">
              {mapViews.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={mapView === id} onClick={() => setMapView(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </figure>

        <div className={styles.details}>
          <div className={`${styles.result} ${stepStyles.step}`}>
            <div aria-live="polite" aria-atomic="true">
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            {step === "observe" && (
              <div className={styles.controls} style={{ padding: "0.75rem 0 0" }}>
                <button type="button" aria-pressed={showSearch} onClick={() => setShowSearch((shown) => !shown)}>
                  Show search radius
                </button>
              </div>
            )}
            {step === "observe" && showSearch && (
              <p className={styles.method}>The shaded area shows which nearby cones are candidates for matching the second sighting.</p>
            )}
          </div>
          {step === "update" && (
            <div className={styles.method}>
              <h3>How the factor graph works</h3>
              <p>Car poses and cone positions are nodes in the graph. Motion factors link consecutive poses. Each cone sighting adds a factor linking the car’s pose to the cone using the measured distance and direction.</p>
              <p style={{ marginTop: "0.5rem" }}>Both sightings link to the same Cone A node. iSAM2 adjusts the car poses and cone positions together to make the motion and cone measurements agree as closely as possible.</p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

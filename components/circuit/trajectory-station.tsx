import { ArrowIcon } from "@/components/arrow-icon";
import { useEffect, useRef, useState, type RefObject } from "react";
import silverstone from "@/data/silverstone-lines.json";
import styles from "./trajectory-station.module.css";

const chartWidth = 920;
const chartHeight = 600;
const views = [
  { id: "both", label: "Both lines" },
  { id: "centerline", label: "Centerline" },
  { id: "minimumCurvature", label: "Min. curvature" },
] as const;

type LineView = (typeof views)[number]["id"];

const cones = [...silverstone.left, ...silverstone.right];
const minX = Math.min(...cones.map(([x]) => x));
const maxX = Math.max(...cones.map(([x]) => x));
const minY = Math.min(...cones.map(([, y]) => y));
const maxY = Math.max(...cones.map(([, y]) => y));
const scale = Math.min((chartWidth - 100) / (maxX - minX), (chartHeight - 100) / (maxY - minY));

function project([x, y]: number[]) {
  return [chartWidth / 2 + (x - (minX + maxX) / 2) * scale, chartHeight / 2 - (y - (minY + maxY) / 2) * scale];
}

function trace(context: CanvasRenderingContext2D, points: number[][]) {
  const [start, ...rest] = points.map(project);
  context.moveTo(start[0], start[1]);
  rest.forEach(([x, y]) => context.lineTo(x, y));
  context.closePath();
}

function drawTrack(context: CanvasRenderingContext2D, view: LineView) {
  context.clearRect(0, 0, chartWidth, chartHeight);
  context.beginPath();
  trace(context, silverstone.left);
  trace(context, silverstone.right);
  context.fillStyle = "#24343e";
  context.fill("evenodd");
  context.lineWidth = 2;
  context.strokeStyle = "#526773";
  context.stroke();

  function drawLine(points: number[][], color: string, dash: number[]) {
    context.beginPath();
    trace(context, points);
    context.setLineDash(dash);
    context.lineJoin = "round";
    context.lineWidth = 4.5;
    context.strokeStyle = color;
    context.stroke();
    context.setLineDash([]);
  }

  if (view !== "minimumCurvature") drawLine(silverstone.centerline, "#c2cbd3", [10, 8]);
  if (view !== "centerline") drawLine(silverstone.minimumCurvature, "#70bcff", []);

  for (const [boundary, color] of [[silverstone.left, "#879eb1"], [silverstone.right, "#d5aa70"]] as const) {
    context.fillStyle = color;
    for (const cone of boundary) {
      const [x, y] = project(cone);
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    }
  }
}

export function TrajectoryStation({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const chart = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<LineView>("both");

  useEffect(() => {
    const context = chart.current?.getContext("2d");
    if (context) drawTrack(context, view);
  }, [view]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.station}
      aria-labelledby="trajectory-station-title"
      aria-describedby="trajectory-station-description"
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
    >
      <header className={styles.header}>
        <h2 id="trajectory-station-title">Trajectory Optimization</h2>
        <form method="dialog">
          <button type="submit" className={styles.close}>Back to garage</button>
        </form>
      </header>

      <p id="trajectory-station-description" className={styles.intro}>
        <strong>Trajectory optimization turns a known track map into an optimized racing line for the full lap.</strong>{" "}
        The planner uses the mapped cones to define the track boundaries and looks for a smoother line by minimizing curvature within them.
      </p>

      <div className={styles.layout}>
        <figure className={styles.figure}>
          <div className={styles.controls} role="group" aria-label="Racing lines to display">
            {views.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
            ))}
          </div>
          <canvas
            className={styles.chart}
            ref={chart}
            width={chartWidth}
            height={chartHeight}
            role="img"
            aria-label={`Test track cone boundaries with ${views.find(({ id }) => id === view)?.label.toLowerCase()} displayed`}
            aria-describedby="trajectory-chart-note"
          />
          <figcaption className={styles.caption} id="trajectory-chart-note">
            <span className={styles.legend}><span className={styles.baselineKey} /> Original centerline</span>
            <span className={styles.legend}><span className={styles.optimizedKey} /> Minimum-curvature line</span>
            <p>I generated both lines from the test track’s cone map using my Python planner. The timings come from the original CarMaker runs.</p>
          </figcaption>
        </figure>

        <div className={styles.details}>
          <div className={styles.result}>
            <p className={styles.label}>Simulated lap time</p>
            <p className={styles.delta}>16.7% <span>lower lap time</span></p>
            <dl>
              <div><dt>Original centerline</dt><dd>35.9 s</dd></div>
              <div><dt>Minimum curvature</dt><dd>29.9 s</dd></div>
              <div><dt>Time saved</dt><dd>6.0 s</dd></div>
            </dl>
          </div>
          <div className={styles.method}>
            <h3>From cones to CarMaker</h3>
            <p>I paired cones across the track and fit a closed B-spline to the resulting centerline. I optimized the spline control points with a quadratic objective on the spline’s second derivatives and bounded lateral offsets using nearby cones. The Python pipeline then sampled the racing line at one-meter spacing and exported it to OpenDRIVE for CarMaker.</p>
            <a href="https://arxiv.org/abs/2309.09186">B-spline method by Xue, Yue, and Dolan <ArrowIcon /></a>
          </div>
        </div>
      </div>
    </dialog>
  );
}

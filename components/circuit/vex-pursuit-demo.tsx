import { useEffect, useRef, useState } from "react";
import { pathHeight, pathWidth, tracePursuit, waypoints } from "./vex-pursuit-path";
import styles from "./vex-exhibit.module.css";

const lookaheads = { Shorter: 43, Longer: 79 } as const;
const traces = { Shorter: tracePursuit(lookaheads.Shorter), Longer: tracePursuit(lookaheads.Longer) };
const stages = [
  { title: "Estimate pose", description: "Tracking wheels measure forward and sideways movement. Rotate those changes by the inertial heading, then add them to the field position. The trail shows how the estimated position builds up." },
  { title: "Find lookahead", description: "A circle centered on the robot intersects the path ahead to find the steering target. The controller gets its target speed from the precomputed speed at the closest point on the path." },
  { title: "Command the wheels", description: "The robot aims along an arc toward the lookahead point. The outside drive wheels get a larger command than the inside wheels so the robot follows that arc." },
] as const;

const planned = "#8397aa";
const estimated = "#7bd2f9";
const steering = "#ffbd78";
const closest = "#a1e7c9";

export function VexPursuitDemo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState(0);
  const [lookahead, setLookahead] = useState<keyof typeof lookaheads>("Shorter");
  const [progress, setProgress] = useState(31);
  const trace = traces[lookahead];
  const index = Math.round(progress / 100 * (trace.length - 1));
  const frame = trace[index];

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const { pose, nearest, target, arc } = frame;
    function line(points: readonly { x: number; y: number }[], color: string, width = 2, dash: number[] = []) {
      if (!context || points.length < 2) return;
      context.beginPath();
      context.setLineDash(dash);
      context.strokeStyle = color;
      context.lineWidth = width;
      context.moveTo(points[0].x, points[0].y);
      for (const { x, y } of points.slice(1)) context.lineTo(x, y);
      context.stroke();
      context.setLineDash([]);
    }
    function dot({ x, y }: { x: number; y: number }, radius: number, color: string) {
      if (!context) return;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    }
    context.setTransform(2, 0, 0, 2, 0, 0);
    context.clearRect(0, 0, pathWidth, pathHeight);
    for (let x = 0; x < pathWidth; x += 28) line([{ x, y: 0 }, { x, y: pathHeight }], "#253542", 1);
    for (let y = 0; y < pathHeight; y += 28) line([{ x: 0, y }, { x: pathWidth, y }], "#253542", 1);
    line(waypoints, planned, 2, [5, 5]);
    line(trace.slice(0, index + 1).map(({ pose: sample }) => sample), estimated, 3);
    dot(waypoints[waypoints.length - 1], 4, planned);
    if (stage === 0) {
      for (let step = 0; step < index; step += 8) dot(trace[step].pose, 3, estimated);
      if (index > 0) {
        const previous = trace[Math.max(0, index - 7)].pose;
        line([previous, pose], steering, 2);
        dot(previous, 4, steering);
      }
    } else {
      if (stage === 1) {
        context.beginPath();
        context.arc(pose.x, pose.y, lookaheads[lookahead], 0, Math.PI * 2);
        context.setLineDash([4, 4]);
        context.lineWidth = 2;
        context.strokeStyle = steering;
        context.stroke();
        context.setLineDash([]);
        dot(nearest, 5, closest);
      } else {
        line(arc, steering, 3);
      }
      dot(target, 5, steering);
    }
    context.save();
    context.translate(pose.x, pose.y);
    context.rotate(pose.heading);
    context.fillStyle = "#172733";
    context.strokeStyle = estimated;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(-15, -11, 28, 22, 3);
    context.fill();
    context.stroke();
    line([{ x: 0, y: 0 }, { x: 22, y: 0 }, { x: 16, y: -5 }], estimated, 2);
    line([{ x: 22, y: 0 }, { x: 16, y: 5 }], estimated, 2);
    context.restore();
  }, [frame, index, lookahead, stage, trace]);

  const wheelBalance = frame.left === 0 && frame.right === 0 ? "Stopped" : Math.abs(frame.left - frame.right) < 0.035 ? "Even commands" : frame.left > frame.right ? "Left side faster" : "Right side faster";

  return (
    <section className={styles.section} aria-labelledby="vex-pursuit-title">
      <h3 id="vex-pursuit-title">Odometry and adaptive pure pursuit</h3>
      <p>I independently implemented the odometry and path follower in C++ for VEX V5. I used <a href="https://www.chiefdelphi.com/uploads/default/original/3X/b/8/b8add994cc28d4bfd770a43912969f6ed1622cf2.pdf">FRC Team 1712’s <cite>Implementation of the Adaptive Pure Pursuit Controller</cite></a> as a reference.</p>
      <div className={styles.pathPlanning}>
        <h4>How I generated the path</h4>
        <ol>
          <li><strong>Lay out the route.</strong> I chose a few waypoints on the field and filled in the gaps with evenly spaced points along each segment.</li>
          <li><strong>Smooth the turns.</strong> I repeatedly adjusted the interior points toward their neighbors, balancing a smoother path with staying close to the original route.</li>
          <li><strong>Assign target speeds.</strong> I estimated curvature from each point and its two neighbors, then capped speeds on tighter turns and applied an overall speed limit. Starting at zero speed at the finish, I worked backward to give the robot enough room to slow down within the braking limit.</li>
        </ol>
        <p>I generated the points and speeds offline and loaded them into the VEX program. During a run, odometry estimates where the robot is, and pure pursuit uses that estimate to follow the prepared path.</p>
      </div>
      <div className={styles.demo}>
        <div className={styles.choices} role="group" aria-label="Path following steps">
          {stages.map(({ title }, number) => <button key={title} type="button" aria-pressed={stage === number} onClick={() => setStage(number)}>{title}</button>)}
        </div>
        <div className={styles.demoGrid}>
          <figure className={styles.pathFigure}>
            <canvas ref={canvas} width={pathWidth * 2} height={pathHeight * 2} aria-hidden="true" />
            <figcaption className={styles.legend}>
              <span className={styles.planned}>Planned path</span><span className={styles.estimated}>Estimated path</span>
              {stage === 0 && <span className={styles.steering}>Recent pose update</span>}
              {stage === 1 && <span className={styles.closest}>Closest point</span>}
              {stage > 0 && <span className={styles.steering}>{stage === 1 ? "Lookahead point" : "Steering arc"}</span>}
            </figcaption>
          </figure>
          <div className={styles.demoDetail}>
            <p aria-live="polite">{stages[stage].description}</p>
            <label className={styles.progressControl}>
              Position along the demo
              <input type="range" min={0} max={100} value={progress} onChange={(event) => setProgress(event.target.valueAsNumber)} />
            </label>
            {stage > 0 && <div>
              <p className={styles.controlLabel}>Lookahead distance</p>
              <div className={styles.choices} role="group" aria-label="Lookahead distance">
                {Object.keys(lookaheads).map((option) => (
                  <button key={option} type="button" aria-pressed={lookahead === option} onClick={() => setLookahead(option as keyof typeof lookaheads)}>{option}</button>
                ))}
              </div>
            </div>}
            {stage === 2 && <div className={styles.wheelCommands}>
              <p className={styles.controlLabel}>Relative wheel commands <span>{wheelBalance}</span></p>
              <div>Left <meter aria-label="Left wheel command" min={0} max={1.3} value={frame.left} /></div>
              <div>Right <meter aria-label="Right wheel command" min={0} max={1.3} value={frame.right} /></div>
            </div>}
          </div>
        </div>
        <p className={styles.demoNote}>Illustrative demo showing path following on an example route.</p>
      </div>
    </section>
  );
}

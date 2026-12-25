import { useEffect, useEffectEvent, useRef, useState } from "react";
import { skillsRedRings, vexReferenceUrl, vexRingTransfers, vexRunChapters, vexRunDuration } from "./vex-run";
import styles from "./circuit.module.css";

function timeLabel(seconds: number) {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

type Props = {
  autoPlay: boolean;
  onTimeChange: (time: number) => void;
  onStop: () => void;
};

export function VexReplay({ autoPlay, onTimeChange, onStop }: Props) {
  const [playing, setPlaying] = useState(autoPlay);
  const [time, setTime] = useState(0);
  const position = useRef(0);
  const playButton = useRef<HTMLButtonElement>(null);
  const notify = useEffectEvent(onTimeChange);

  function seek(next: number) {
    position.current = next;
    setTime(next);
    onTimeChange(next);
  }

  useEffect(() => { playButton.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let request = requestAnimationFrame(tick);
    function tick(now: number) {
      // A background tab should resume from the last visible frame.
      const delta = last === undefined ? 0 : Math.min((now - last) / 1000, 0.12);
      last = now;
      const next = Math.min(vexRunDuration, position.current + delta);
      position.current = next;
      notify(next);
      setTime(next);
      if (next < vexRunDuration) request = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    return () => cancelAnimationFrame(request);
  }, [playing]);

  const chapter = vexRunChapters.findLast(({ time: start }) => start <= time) ?? vexRunChapters[0];
  const placed = vexRingTransfers.filter(({ score }) => score <= time).length;
  return (
    <section className={styles.vexReplay} aria-label="Autonomous replay">
      <div className={styles.replayHeading}>
        <div>
          <h2>Autonomous skills replay</h2>
          <p>955R follows the <a href={vexReferenceUrl} target="_blank" rel="noreferrer">2011D reference run</a>.</p>
        </div>
        <button type="button" onClick={onStop}>Back to field</button>
      </div>
      <div className={styles.replayTimeline}>
        <span>{chapter.label}</span>
        <span>{timeLabel(time)} / {timeLabel(vexRunDuration)}</span>
        <input
          aria-label="Replay timeline"
          aria-valuetext={`${timeLabel(time)} of ${timeLabel(vexRunDuration)}`}
          type="range"
          min={0}
          max={vexRunDuration}
          step={0.05}
          value={time}
          onChange={(event) => {
            setPlaying(false);
            seek(event.target.valueAsNumber);
          }}
        />
      </div>
      <div className={styles.replayButtons}>
        <button
          ref={playButton}
          type="button"
          onClick={() => {
            if (time >= vexRunDuration) seek(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : time >= vexRunDuration ? "Play again" : "Play"}
        </button>
        <button type="button" onClick={() => seek(0)}>Restart</button>
        <span className={styles.redRingCount}>{placed} / {skillsRedRings.length} red rings placed</span>
      </div>
    </section>
  );
}

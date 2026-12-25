import { useEffect, useEffectEvent, useRef, useState } from "react";
import { vexRunChapters, vexRunDuration } from "./vex-run";
import styles from "./circuit.module.css";

// Match the first goal score, Lady Brown handoff, wall score, and row pickup
// in the 27–35 s clip. The original robot and model take different times
// between those events.
const comparisonSync = [
  { replay: 5.98, clip: 0 },
  { replay: 6.45, clip: 0.42 },
  { replay: 8.28, clip: 1.72 },
  { replay: 11.23, clip: 5.72 },
  { replay: 13.22, clip: 7.25 },
  { replay: 13.80, clip: 8 },
] as const;

function syncComparison(video: HTMLVideoElement, time: number, playing: boolean) {
  if (video.readyState === 0 || time < comparisonSync[0].replay) return;
  const index = comparisonSync.findIndex(({ replay }) => time < replay);
  if (index < 1) return;
  const from = comparisonSync[index - 1];
  const to = comparisonSync[index];
  const rate = (to.clip - from.clip) / (to.replay - from.replay);
  const target = from.clip + (time - from.replay) * rate;
  if (video.playbackRate !== rate) video.playbackRate = rate;
  if (Math.abs(video.currentTime - target) > (playing ? 0.12 : 0.01)) video.currentTime = target;
}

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
  const comparison = useRef<HTMLVideoElement>(null);
  const notify = useEffectEvent(onTimeChange);
  const showingComparison = time >= comparisonSync[0].replay && time < comparisonSync[comparisonSync.length - 1].replay;

  function seek(next: number) {
    position.current = next;
    setTime(next);
    onTimeChange(next);
  }

  useEffect(() => { playButton.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (comparison.current) syncComparison(comparison.current, time, playing);
  }, [time, playing]);
  useEffect(() => {
    const video = comparison.current;
    if (!video) return;
    if (playing && showingComparison) void video.play().catch(() => {});
    else video.pause();
    return () => video.pause();
  }, [playing, showingComparison]);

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
  return (
    <>
      <figure className={styles.replayComparison} hidden={!showingComparison}>
        <video
          ref={comparison}
          src="/vex/955r-left-side.mp4"
          preload="auto"
          muted
          playsInline
          onLoadedMetadata={(event) => syncComparison(event.currentTarget, time, playing)}
        />
        <figcaption>955R footage <span>0:27–0:35</span></figcaption>
      </figure>
      <section className={styles.vexReplay} aria-label="Autonomous replay">
        <div className={styles.replayHeading}>
          <div>
            <h2>Autonomous skills replay</h2>
            <p>Our autonomous routine helped 955R place in the top 150 worldwide in VEX Robot Skills.</p>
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
        </div>
      </section>
    </>
  );
}

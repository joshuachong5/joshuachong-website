import { ArrowIcon } from "@/components/arrow-icon";
import { useEffect, useRef, useState } from "react";
import { circuitStopIds, circuitStops, TRACK_LENGTH, trackPoint, type CircuitStopId } from "./track";
import styles from "./circuit.module.css";

const MAP_WIDTH = 55;
const MAP_HEIGHT = 84;
const MAP_PADDING = 6;
const routeSamples = Array.from({ length: Math.ceil(TRACK_LENGTH) + 1 }, (_, index) => trackPoint(Math.min(index, TRACK_LENGTH)));
const minX = Math.min(...routeSamples.map(({ x }) => x));
const maxX = Math.max(...routeSamples.map(({ x }) => x));
const minY = Math.min(...routeSamples.map(({ y }) => y));
const maxY = Math.max(...routeSamples.map(({ y }) => y));
const scale = Math.min((MAP_WIDTH - 2 * MAP_PADDING) / (maxX - minX), (MAP_HEIGHT - 2 * MAP_PADDING) / (maxY - minY));
const centerX = (minX + maxX) / 2;
const centerY = (minY + maxY) / 2;

function mapPoint(distance: number) {
  const point = trackPoint(distance);
  return {
    x: MAP_WIDTH / 2 + (point.x - centerX) * scale,
    y: MAP_HEIGHT / 2 - (point.y - centerY) * scale,
  };
}

function traceRoute(context: CanvasRenderingContext2D) {
  const start = mapPoint(0);
  context.beginPath();
  context.moveTo(start.x, start.y);
  for (let distance = 2; distance < TRACK_LENGTH; distance += 2) {
    const point = mapPoint(distance);
    context.lineTo(point.x, point.y);
  }
  const end = mapPoint(TRACK_LENGTH);
  context.lineTo(end.x, end.y);
}

function MapPreview({ distance }: { distance: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = mapPoint(distance);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const ratio = Math.min(window.devicePixelRatio, 2);
    element.width = MAP_WIDTH * ratio;
    element.height = MAP_HEIGHT * ratio;
    context.scale(ratio, ratio);
    context.lineCap = "round";
    context.lineWidth = 5;
    context.strokeStyle = "#2d4354";
    traceRoute(context);
    context.stroke();
    context.lineWidth = 1.6;
    context.strokeStyle = "#57a9f4";
    context.stroke();

    context.fillStyle = "#f0b76b";
    for (const { stop } of Object.values(circuitStops)) {
      const point = mapPoint(stop);
      context.beginPath();
      context.arc(point.x, point.y, 2.5, 0, Math.PI * 2);
      context.fill();
    }
  }, []);

  return (
    <span className={styles.mapGraphic} aria-hidden="true">
      <canvas ref={canvas} width={MAP_WIDTH} height={MAP_HEIGHT} />
      <span className={styles.mapPosition} style={{ left: `${marker.x / MAP_WIDTH * 100}%`, top: `${marker.y / MAP_HEIGHT * 100}%` }} />
    </span>
  );
}

type MapProps = {
  distance: number;
  currentStop: CircuitStopId | null;
  onVisitStop: (id: CircuitStopId) => void;
};

export function CircuitMap({ distance, currentStop, onVisitStop }: MapProps) {
  const map = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !map.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [open]);

  function closeMap() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <aside
      ref={map}
      className={styles.map}
      aria-label="Circuit navigation"
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape") return;
        event.preventDefault();
        closeMap();
      }}
    >
      <button
        ref={toggle}
        type="button"
        className={styles.mapToggle}
        aria-expanded={open}
        aria-controls="circuit-map-content"
        onClick={() => setOpen(!open)}
      >
        <span>Map</span>
        <span className={styles.mapToggleIcon} aria-hidden="true">{open ? "−" : "+"}</span>
        <MapPreview distance={distance} />
      </button>
      <ul id="circuit-map-content" className={styles.mapStops} hidden={!open} aria-label="Circuit stops">
        {circuitStopIds.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-current={currentStop === id ? "location" : undefined}
              onClick={() => {
                closeMap();
                onVisitStop(id);
              }}
            >
              <span>{circuitStops[id].label}</span>
              <ArrowIcon className={styles.mapArrow} />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

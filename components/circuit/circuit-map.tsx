import { useEffect, useRef, useState } from "react";
import { garageNumber, garages, TRACK_LENGTH, trackPoint } from "./track";
import styles from "./circuit.module.css";

const MAP_WIDTH = 55;
const MAP_HEIGHT = 84;
const MAP_SCALE = 0.45;

function mapPoint(distance: number) {
  const point = trackPoint(distance);
  return {
    x: 16 + point.x * MAP_SCALE,
    y: 78 - point.y * MAP_SCALE,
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

    garages.forEach((garage) => {
      const stop = mapPoint(garage.stop);
      context.fillStyle = "#f0b76b";
      context.beginPath();
      context.arc(stop.x, stop.y, 1.65, 0, Math.PI * 2);
      context.fill();
    });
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
  activeGarage: number;
  onJump: (distance: number) => void;
};

export function CircuitMap({ distance, activeGarage, onJump }: MapProps) {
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
      <ol id="circuit-map-content" className={styles.mapStops} hidden={!open} aria-label="Garage stops">
        {garages.map((garage, index) => (
          <li key={garage.id}>
            <button
              type="button"
              aria-current={activeGarage === index ? "location" : undefined}
              onClick={() => {
                onJump(garage.stop);
                closeMap();
              }}
            >
              <span className={styles.garageNumber}>{garageNumber(index)}</span>
              <span>{garage.label}</span>
              <span aria-hidden="true" className={styles.mapArrow}>↗</span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

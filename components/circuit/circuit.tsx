"use client";

import { useEffect, useRef, useState } from "react";
import { CircuitMap } from "./circuit-map";
import { currentGarage, garageNumber, garages, TRACK_LENGTH } from "./track";
import type { createCircuitScene } from "./scene";
import styles from "./circuit.module.css";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function scrollRange(run: HTMLElement, stage: HTMLElement) {
  const stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
  return {
    start: window.scrollY + run.getBoundingClientRect().top - stickyTop,
    length: Math.max(1, run.offsetHeight - stage.offsetHeight),
  };
}

function scrollToDistance(run: HTMLElement, stage: HTMLElement, distance: number) {
  const { start, length } = scrollRange(run, stage);
  window.scrollTo({ top: start + distance / TRACK_LENGTH * length, behavior: "instant" });
}

export function Circuit() {
  const run = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const garageAction = useRef<HTMLButtonElement>(null);
  const scene = useRef<ReturnType<typeof createCircuitScene> | null>(null);
  const position = useRef(0);
  const garageView = useRef<number | null>(null);

  const [distance, setDistance] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [view, setView] = useState<"loading" | "ready" | "unavailable">("loading");
  const [openGarage, setOpenGarage] = useState<number | null>(null);

  const activeGarage = currentGarage(distance);
  const displayedGarage = openGarage ?? activeGarage;
  const garage = garages[displayedGarage];
  const starting = activeGarage === -1 && distance < garages[0].stop;
  const ending = distance >= TRACK_LENGTH - 0.5;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;

    function unavailable() {
      scene.current?.destroy();
      scene.current = null;
      garageView.current = null;
      setOpenGarage(null);
      setView("unavailable");
    }

    element.addEventListener("webglcontextlost", unavailable);
    import("./scene").then(({ createCircuitScene }) => {
      if (cancelled) return;
      scene.current = createCircuitScene(element);
      scene.current.setPosition(position.current, true);
      setView("ready");
    }).catch(() => {
      if (!cancelled) unavailable();
    });

    return () => {
      cancelled = true;
      element.removeEventListener("webglcontextlost", unavailable);
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const runElement = run.current;
    const stageElement = stage.current;
    if (!runElement || !stageElement) return;

    function followScroll(instant = false) {
      if (media.matches || garageView.current !== null || !runElement || !stageElement) return;
      const { start, length } = scrollRange(runElement, stageElement);
      const progress = Math.max(0, Math.min(1, (window.scrollY - start) / length));
      const next = progress * TRACK_LENGTH;
      // A map jump may round the browser's scroll offset to the nearest pixel.
      if (!instant && Math.abs(next - position.current) < 0.1) return;
      position.current = next;
      setDistance(next);
      scene.current?.setPosition(next, instant);
    }

    function syncMotion() {
      setReducedMotion(media.matches);
      if (media.matches) {
        scene.current?.setPosition(position.current, true);
        scene.current?.setGarage(garageView.current, true);
      } else if (runElement && stageElement) {
        scrollToDistance(runElement, stageElement, position.current);
      }
    }

    const onScroll = () => followScroll();
    const onResize = () => followScroll(true);
    setReducedMotion(media.matches);
    followScroll(true);
    media.addEventListener("change", syncMotion);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      media.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (openGarage !== null) garageAction.current?.focus({ preventScroll: true });
  }, [openGarage]);

  function lookIntoGarage(index: number | null, instant = false) {
    garageView.current = index;
    setOpenGarage(index);
    scene.current?.setGarage(index, instant || window.matchMedia(reducedMotionQuery).matches);
  }

  function returnToTrack() {
    if (!window.matchMedia(reducedMotionQuery).matches && run.current && stage.current) {
      scrollToDistance(run.current, stage.current, position.current);
    }
    lookIntoGarage(null);
  }

  function jump(next: number) {
    lookIntoGarage(null, true);
    const runElement = run.current;
    const stageElement = stage.current;
    if (!window.matchMedia(reducedMotionQuery).matches && runElement && stageElement) {
      scrollToDistance(runElement, stageElement, next);
    }
    position.current = next;
    setDistance(next);
    scene.current?.setPosition(next, true);
  }

  let actionLabel: string | undefined;
  let onAction: (() => void) | undefined;
  let actionIcon = "↗";
  if (openGarage !== null) {
    actionLabel = "Back to track";
    actionIcon = "↶";
    onAction = returnToTrack;
  } else if (starting) {
    actionLabel = "Go to garage 01";
    onAction = () => jump(garages[0].stop);
  } else if (activeGarage !== -1 && view === "ready") {
    actionLabel = "Open garage";
    onAction = () => lookIntoGarage(activeGarage);
  } else if (ending) {
    actionLabel = "Back to start";
    actionIcon = "↶";
    onAction = () => jump(0);
  }

  return (
    <main
      ref={run}
      className={styles.run}
      aria-labelledby="circuit-title"
      data-open-garage={openGarage === null ? undefined : garage.id}
      onKeyDown={(event) => {
        if (openGarage === null || event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        returnToTrack();
      }}
    >
      <div ref={stage} className={styles.stage} data-view={view} data-driving={!starting || openGarage !== null}>
        <div className={styles.scenery} aria-hidden="true">
          <div className={styles.fallbackRoad} />
          <canvas
            ref={canvas}
            className={styles.scene}
            onPointerMove={(event) => {
              const hit = openGarage === null ? scene.current?.garageAt(event.clientX, event.clientY) : null;
              event.currentTarget.style.cursor = hit != null ? "pointer" : "";
            }}
            onClick={(event) => {
              if (openGarage !== null) return;
              const hit = scene.current?.garageAt(event.clientX, event.clientY);
              if (hit != null) lookIntoGarage(hit);
            }}
          />
        </div>
        <div className={styles.vignette} aria-hidden="true" />

        <div className={styles.intro}>
          <p className={styles.eyebrow}><span />Carnegie Mellon Racing</p>
          <h1 id="circuit-title">Pit straight</h1>
          <p className={styles.instructions}>
            {reducedMotion ? "Choose a garage on the map to explore the pit lane." : "Scroll to drive. Use the map to jump to a garage."}
          </p>
        </div>

        <CircuitMap distance={distance} activeGarage={displayedGarage} onJump={jump} />

        <div className={styles.bottom}>
          <div className={styles.location}>
            <p className={styles.locationLabel}>{garage ? `Garage ${garageNumber(displayedGarage)}` : "Circuit position"}</p>
            <p className={styles.locationName}>{garage?.label ?? (starting ? "Pit entry" : ending ? "Turn 1 exit" : "Turn 1")}</p>
            <div className={styles.progress} role="progressbar" aria-label="Progress through the pit straight" aria-valuenow={Math.round(distance / TRACK_LENGTH * 100)}>
              <span style={{ width: `${distance / TRACK_LENGTH * 100}%` }} />
            </div>
          </div>

          <div className={styles.actions}>
            {view === "unavailable" && <p className={styles.viewStatus} role="status">3D view unavailable. Explore with the map.</p>}
            {actionLabel && (
              <button ref={garageAction} type="button" className={styles.action} onClick={onAction}>
                {actionLabel} <span aria-hidden="true">{actionIcon}</span>
              </button>
            )}
          </div>
        </div>
      </div>

    </main>
  );
}

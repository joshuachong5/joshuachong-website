"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { profile } from "@/data/site";
import { CircuitMap } from "./circuit-map";
import { LeadershipStation } from "./leadership-station";
import { LocalizationStation } from "./localization-station";
import { SlamStation } from "./slam-station";
import { cmrGarage, isNearGarage, leadershipColumns, projectStations, TRACK_LENGTH, trackHeading } from "./track";
import { TrajectoryStation } from "./trajectory-station";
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

function scrollToDistance(run: HTMLElement, stage: HTMLElement, distance: number, behavior: ScrollBehavior = "instant") {
  const { start, length } = scrollRange(run, stage);
  window.scrollTo({ top: start + distance / TRACK_LENGTH * length, behavior });
}

export function Circuit() {
  const run = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const garageAction = useRef<HTMLButtonElement>(null);
  const trajectoryDialog = useRef<HTMLDialogElement>(null);
  const localizationDialog = useRef<HTMLDialogElement>(null);
  const slamDialog = useRef<HTMLDialogElement>(null);
  const leadershipDialog = useRef<HTMLDialogElement>(null);
  const stationPanels = useRef<Partial<Record<(typeof projectStations)[number]["id"], HTMLElement | null>>>({});
  const scene = useRef<ReturnType<typeof createCircuitScene> | null>(null);
  const position = useRef(0);
  const garageView = useRef(false);

  const [distance, setDistance] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [view, setView] = useState<"loading" | "ready" | "unavailable">("loading");
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageVisitPending, setGarageVisitPending] = useState(false);

  const atGarage = garageOpen || isNearGarage(distance);
  const starting = !atGarage && distance < cmrGarage.stop;
  const ending = distance >= TRACK_LENGTH - 0.5;
  const trackSection = starting ? "Pit entry" : ending ? "Turn 1 exit" : trackHeading(distance) > 0 ? "Turn 1" : "Pit straight";

  const finishGarageVisit = useEffectEvent(() => {
    if (garageVisitPending) lookIntoGarage(true);
  });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;

    function unavailable() {
      trajectoryDialog.current?.close();
      localizationDialog.current?.close();
      slamDialog.current?.close();
      leadershipDialog.current?.close();
      scene.current?.destroy();
      scene.current = null;
      garageView.current = false;
      setGarageOpen(false);
      setGarageVisitPending(false);
      setView("unavailable");
    }

    element.addEventListener("webglcontextlost", unavailable);
    import("./scene").then(({ createCircuitScene }) => {
      if (cancelled) return;
      scene.current = createCircuitScene(element, (id, projection) => {
        const panel = stationPanels.current[id];
        if (!panel) return;
        panel.hidden = !projection;
        if (!projection) return;
        const { width, height, transform } = projection;
        Object.assign(panel.style, { width: `${width}px`, height: `${height}px`, transform });
      });
      scene.current.setPosition(position.current, true);
      if (garageView.current) scene.current.setGarage(true, true);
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
      if (media.matches || garageView.current || !runElement || !stageElement) return;
      const { start, length } = scrollRange(runElement, stageElement);
      const offset = window.scrollY - start;
      const progress = Math.max(0, Math.min(1, offset / length));
      const next = progress * TRACK_LENGTH;
      if (instant || Math.abs(next - position.current) >= 0.1) {
        position.current = next;
        setDistance(next);
        scene.current?.setPosition(next, instant);
      }

      // The browser may round the target scroll offset to the nearest pixel.
      if (Math.abs(offset - cmrGarage.stop / TRACK_LENGTH * length) <= 1) finishGarageVisit();
    }

    function syncMotion() {
      setReducedMotion(media.matches);
      if (media.matches) {
        setGarageVisitPending(false);
        scene.current?.setPosition(position.current, true);
        scene.current?.setGarage(garageView.current, true);
      } else if (runElement && stageElement) {
        scrollToDistance(runElement, stageElement, position.current);
      }
    }

    function cancelGarageVisit() {
      setGarageVisitPending(false);
    }

    function onScrollEnd() {
      followScroll();
      cancelGarageVisit();
    }

    function onScrollKey(event: KeyboardEvent) {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) cancelGarageVisit();
    }

    const onScroll = () => followScroll();
    const onResize = () => followScroll(true);
    setReducedMotion(media.matches);
    followScroll(true);
    media.addEventListener("change", syncMotion);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("wheel", cancelGarageVisit, { passive: true });
    window.addEventListener("pointerdown", cancelGarageVisit);
    window.addEventListener("keydown", onScrollKey);

    return () => {
      media.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("wheel", cancelGarageVisit);
      window.removeEventListener("pointerdown", cancelGarageVisit);
      window.removeEventListener("keydown", onScrollKey);
    };
  }, []);

  useEffect(() => {
    if (garageOpen) garageAction.current?.focus({ preventScroll: true });
  }, [garageOpen]);

  function lookIntoGarage(open: boolean) {
    setGarageVisitPending(false);
    garageView.current = open;
    setGarageOpen(open);
    scene.current?.setGarage(open, window.matchMedia(reducedMotionQuery).matches);
  }

  function returnToTrack() {
    if (!window.matchMedia(reducedMotionQuery).matches && run.current && stage.current) {
      scrollToDistance(run.current, stage.current, position.current);
    }
    lookIntoGarage(false);
  }

  function jump(next: number) {
    const runElement = run.current;
    const stageElement = stage.current;
    if (!window.matchMedia(reducedMotionQuery).matches && runElement && stageElement) {
      // Keep the cockpit and map in sync with the animated scroll.
      scrollToDistance(runElement, stageElement, next, "smooth");
      return;
    }
    position.current = next;
    setDistance(next);
    scene.current?.setPosition(next, true);
  }

  function visitGarage() {
    if (garageView.current || garageVisitPending) return;
    if (view === "unavailable") {
      jump(cmrGarage.stop);
    } else if (isNearGarage(position.current)) {
      lookIntoGarage(true);
    } else if (window.matchMedia(reducedMotionQuery).matches) {
      jump(cmrGarage.stop);
      lookIntoGarage(true);
    } else {
      setGarageVisitPending(true);
      jump(cmrGarage.stop);
    }
  }

  let actionLabel: string | undefined;
  let onAction: (() => void) | undefined;
  let actionIcon = "↗";
  if (garageOpen) {
    actionLabel = "Back to track";
    actionIcon = "↶";
    onAction = returnToTrack;
  } else if (starting) {
    actionLabel = "Visit CMR garage";
    onAction = visitGarage;
  } else if (atGarage && view === "ready") {
    actionLabel = "Open garage";
    onAction = () => lookIntoGarage(true);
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
      data-open-garage={garageOpen ? "cmr" : undefined}
      onKeyDown={(event) => {
        if (!garageOpen || event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        returnToTrack();
      }}
    >
      <div ref={stage} className={styles.stage} data-view={view} data-driving={!starting}>
        <div className={styles.scenery} aria-hidden="true">
          <div className={styles.fallbackRoad} />
          <canvas
            ref={canvas}
            className={styles.scene}
            onPointerMove={(event) => {
              const hit = !garageOpen && scene.current?.hitsGarage(event.clientX, event.clientY);
              event.currentTarget.style.cursor = hit ? "pointer" : "";
            }}
            onClick={(event) => {
              if (!garageOpen && scene.current?.hitsGarage(event.clientX, event.clientY)) visitGarage();
            }}
          />
        </div>
        <div className={styles.vignette} aria-hidden="true" />

        <div className={styles.intro}>
          <p className={styles.eyebrow}>{profile.tagline}</p>
          <h1 id="circuit-title">{profile.name}</h1>
          <p className={styles.summary}>
            I build software for robotics and autonomous systems, including path planning for driverless race cars.
          </p>
          <p className={styles.instructions}>
            {reducedMotion ? "Choose a stop on the circuit map." : "Scroll to drive or use the map."}
          </p>
        </div>

        <CircuitMap distance={distance} atGarage={atGarage} onVisitGarage={visitGarage} />

        {projectStations.map(({ id, sign }) => {
          const title = sign.join(" ");
          const bindPanel = (element: HTMLElement | null) => { stationPanels.current[id] = element; };
          const dialog = {
            "trajectory-optimization": trajectoryDialog,
            localization: localizationDialog,
            slam: slamDialog,
            "technical-leadership": leadershipDialog,
          }[id];
          return (
            <button
              key={id}
              ref={bindPanel}
              type="button"
              className={`${styles.stationPanel} ${styles.exhibitMonitor}`}
              data-station={id}
              hidden
              aria-label={`View details for ${title}`}
              aria-haspopup="dialog"
              onClick={() => dialog.current?.showModal()}
            >
              <span className={styles.monitorTitle} aria-hidden="true">{title}</span>
              {id === "technical-leadership" && (
                <>
                  <span className={styles.leadershipColumns} aria-hidden="true">
                    {leadershipColumns.map(({ id, label }) => <span key={id}>{label}</span>)}
                  </span>
                  <span className={styles.leadershipCards} aria-hidden="true">
                    {leadershipColumns.map(({ id, card }) => (
                      <span key={id}>{card[0]}<br />{card[1]}</span>
                    ))}
                  </span>
                </>
              )}
              <span className={styles.monitorExpand} aria-hidden="true" />
              <span className={styles.monitorTooltip} aria-hidden="true">View details</span>
            </button>
          );
        })}

        {garageOpen && (
          <ul className="sr-only" aria-label="Garage project stations">
            {projectStations.map((station) => <li key={station.id}>{station.sign.join(" ")}</li>)}
          </ul>
        )}

        <div className={styles.bottom}>
          <div className={styles.location}>
            <p className={styles.locationLabel}>{garageOpen ? "Inside the garage" : atGarage ? "Pit stop" : "Circuit position"}</p>
            <p className={styles.locationName}>{atGarage ? cmrGarage.label : trackSection}</p>
            <div className={styles.progress} role="progressbar" aria-label="Progress through the pit straight" aria-valuenow={Math.round(distance / TRACK_LENGTH * 100)}>
              <span style={{ width: `${distance / TRACK_LENGTH * 100}%` }} />
            </div>
          </div>

          <div className={styles.actions}>
            {view === "unavailable" && <p className={styles.viewStatus} role="status">3D view unavailable. Explore with the map.</p>}
            {garageVisitPending && <p className={styles.viewStatus} role="status">Driving to CMR garage</p>}
            {actionLabel && !garageVisitPending && (
              <button ref={garageAction} type="button" className={styles.action} onClick={onAction}>
                {actionLabel} <span aria-hidden="true">{actionIcon}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      <TrajectoryStation dialogRef={trajectoryDialog} />
      <LocalizationStation dialogRef={localizationDialog} />
      <SlamStation dialogRef={slamDialog} />
      <LeadershipStation dialogRef={leadershipDialog} />
    </main>
  );
}

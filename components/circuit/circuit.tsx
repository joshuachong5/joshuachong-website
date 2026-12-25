"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { profile } from "@/data/site";
import { CircuitMap } from "./circuit-map";
import { LeadershipStation } from "./leadership-station";
import { LocalizationStation } from "./localization-station";
import { SlamStation } from "./slam-station";
import { circuitStopIds, circuitStops, isNearStop, leadershipColumns, projectStations, TRACK_LENGTH, trackHeading, type CircuitExhibitId, type CircuitStopId } from "./track";
import { TrajectoryStation } from "./trajectory-station";
import { VexReplay } from "./vex-replay";
import type { createCircuitScene } from "./scene";
import styles from "./circuit.module.css";
import dialogStyles from "./trajectory-station.module.css";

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
  const trackAction = useRef<HTMLButtonElement>(null);
  const trajectoryDialog = useRef<HTMLDialogElement>(null);
  const localizationDialog = useRef<HTMLDialogElement>(null);
  const slamDialog = useRef<HTMLDialogElement>(null);
  const leadershipDialog = useRef<HTMLDialogElement>(null);
  const robotDialog = useRef<HTMLDialogElement>(null);
  const stationPanels = useRef<Partial<Record<CircuitExhibitId, HTMLElement | null>>>({});
  const scene = useRef<ReturnType<typeof createCircuitScene> | null>(null);
  const position = useRef(0);
  const destinationView = useRef<CircuitStopId | null>(null);

  const [distance, setDistance] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [view, setView] = useState<"loading" | "ready" | "unavailable">("loading");
  const [openStop, setOpenStop] = useState<CircuitStopId | null>(null);
  const [pendingStop, setPendingStop] = useState<CircuitStopId | null>(null);
  const [replayingVex, setReplayingVex] = useState(false);

  const currentStop = openStop ?? circuitStopIds.find((id) => isNearStop(distance, id)) ?? null;
  const starting = !currentStop && distance < circuitStops.cmr.stop;
  const ending = distance >= TRACK_LENGTH - 0.5;
  const trackSection = starting ? "Pit entry" : ending ? "Turn 1 exit" : trackHeading(distance) > 0 ? "Turn 1" : "Pit straight";

  const finishVisit = useEffectEvent((offset: number, length: number) => {
    // The browser may round the target scroll offset to the nearest pixel.
    if (pendingStop && Math.abs(offset - circuitStops[pendingStop].stop / TRACK_LENGTH * length) <= 1) {
      lookIntoStop(pendingStop);
    }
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
      robotDialog.current?.close();
      scene.current?.destroy();
      scene.current = null;
      destinationView.current = null;
      setOpenStop(null);
      setPendingStop(null);
      setReplayingVex(false);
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
      if (destinationView.current) scene.current.setDestination(destinationView.current, true);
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
      if (media.matches || destinationView.current || !runElement || !stageElement) return;
      const { start, length } = scrollRange(runElement, stageElement);
      const offset = window.scrollY - start;
      const progress = Math.max(0, Math.min(1, offset / length));
      const next = progress * TRACK_LENGTH;
      if (instant || Math.abs(next - position.current) >= 0.1) {
        position.current = next;
        setDistance(next);
        scene.current?.setPosition(next, instant);
      }

      finishVisit(offset, length);
    }

    function syncMotion() {
      setReducedMotion(media.matches);
      if (media.matches) {
        setPendingStop(null);
        scene.current?.setPosition(position.current, true);
        scene.current?.setDestination(destinationView.current, true);
      } else if (runElement && stageElement) {
        scrollToDistance(runElement, stageElement, position.current);
      }
    }

    function cancelVisit() {
      setPendingStop(null);
    }

    function onScrollEnd() {
      followScroll();
      cancelVisit();
    }

    function onScrollKey(event: KeyboardEvent) {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) cancelVisit();
    }

    const onScroll = () => followScroll();
    const onResize = () => followScroll(true);
    setReducedMotion(media.matches);
    followScroll(true);
    media.addEventListener("change", syncMotion);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("wheel", cancelVisit, { passive: true });
    window.addEventListener("pointerdown", cancelVisit);
    window.addEventListener("keydown", onScrollKey);

    return () => {
      media.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("wheel", cancelVisit);
      window.removeEventListener("pointerdown", cancelVisit);
      window.removeEventListener("keydown", onScrollKey);
    };
  }, []);

  useEffect(() => {
    if (openStop) trackAction.current?.focus({ preventScroll: true });
  }, [openStop]);

  useLayoutEffect(() => {
    // Wait for the current interior to release the scroll lock before driving on.
    if (!pendingStop || !run.current || !stage.current) return;
    scrollToDistance(run.current, stage.current, circuitStops[pendingStop].stop, "smooth");
  }, [pendingStop]);

  function lookIntoStop(id: CircuitStopId | null) {
    setPendingStop(null);
    if (id !== "vex") setReplayingVex(false);
    destinationView.current = id;
    setOpenStop(id);
    scene.current?.setDestination(id, window.matchMedia(reducedMotionQuery).matches);
  }

  function startVexReplay() {
    robotDialog.current?.close();
    scene.current?.setVexReplayTime(0);
    setReplayingVex(true);
  }

  function closeVexReplay() {
    setReplayingVex(false);
    scene.current?.setVexReplayTime(null);
    stationPanels.current["vex-robot"]?.focus({ preventScroll: true });
  }

  function returnToTrack() {
    if (!window.matchMedia(reducedMotionQuery).matches && run.current && stage.current) {
      scrollToDistance(run.current, stage.current, position.current);
    }
    lookIntoStop(null);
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

  function visitStop(id: CircuitStopId) {
    if (destinationView.current === id || pendingStop === id) return;
    if (view === "unavailable") {
      jump(circuitStops[id].stop);
    } else if (isNearStop(position.current, id)) {
      lookIntoStop(id);
    } else if (window.matchMedia(reducedMotionQuery).matches) {
      jump(circuitStops[id].stop);
      lookIntoStop(id);
    } else {
      if (destinationView.current) lookIntoStop(null);
      setPendingStop(id);
    }
  }

  let actionLabel: string | undefined;
  let onAction: (() => void) | undefined;
  let actionIcon = "↗";
  if (openStop) {
    actionLabel = "Back to track";
    actionIcon = "↶";
    onAction = returnToTrack;
  } else if (starting) {
    actionLabel = "Visit CMR garage";
    onAction = () => visitStop("cmr");
  } else if (currentStop && view === "ready") {
    actionLabel = currentStop === "cmr" ? "Open garage" : "Visit field";
    onAction = () => visitStop(currentStop);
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
      data-open-stop={openStop ?? undefined}
      data-vex-replay={replayingVex || undefined}
      onKeyDown={(event) => {
        if (!openStop || event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        if (replayingVex) closeVexReplay();
        else returnToTrack();
      }}
    >
      <div ref={stage} className={styles.stage} data-view={view} data-driving={!starting}>
        <div className={styles.scenery} aria-hidden="true">
          <div className={styles.fallbackRoad} />
          <canvas
            ref={canvas}
            className={styles.scene}
            onPointerMove={(event) => {
              const hit = !openStop && scene.current?.hitDestination(event.clientX, event.clientY);
              event.currentTarget.style.cursor = hit ? "pointer" : "";
            }}
            onClick={(event) => {
              if (openStop) return;
              const hit = scene.current?.hitDestination(event.clientX, event.clientY);
              if (hit) visitStop(hit);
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

        <CircuitMap distance={distance} currentStop={currentStop} onVisitStop={visitStop} />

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

        <button
          ref={(element) => { stationPanels.current["vex-robot"] = element; }}
          type="button"
          className={`${styles.stationPanel} ${styles.robotTarget}`}
          hidden
          aria-label="View VEX robot"
          aria-haspopup="dialog"
          onClick={() => robotDialog.current?.showModal()}
        >
          <span aria-hidden="true">View robot <span>↗</span></span>
        </button>

        {openStop === "cmr" && (
          <ul className="sr-only" aria-label="Garage project stations">
            {projectStations.map((station) => <li key={station.id}>{station.sign.join(" ")}</li>)}
          </ul>
        )}

        {replayingVex && (
          <VexReplay
            autoPlay={!reducedMotion}
            onTimeChange={(time) => scene.current?.setVexReplayTime(time)}
            onStop={closeVexReplay}
          />
        )}

        <div className={styles.bottom} hidden={replayingVex}>
          <div className={styles.location}>
            <p className={styles.locationLabel}>{openStop ? circuitStops[openStop].interior : currentStop ? "Pit stop" : "Circuit position"}</p>
            <p className={styles.locationName}>{currentStop ? circuitStops[currentStop].label : trackSection}</p>
            <div className={styles.progress} role="progressbar" aria-label="Progress through the circuit" aria-valuenow={Math.round(distance / TRACK_LENGTH * 100)}>
              <span style={{ width: `${distance / TRACK_LENGTH * 100}%` }} />
            </div>
          </div>

          <div className={styles.actions}>
            {view === "unavailable" && <p className={styles.viewStatus} role="status">3D view unavailable. Explore with the map.</p>}
            {pendingStop && <p className={styles.viewStatus} role="status">Driving to {circuitStops[pendingStop].shortName}</p>}
            {actionLabel && !pendingStop && (
              <button ref={trackAction} type="button" className={styles.action} onClick={onAction}>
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
      <dialog
        ref={robotDialog}
        className={`${dialogStyles.station} ${styles.robotDialog}`}
        aria-labelledby="vex-robot-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") event.stopPropagation();
        }}
      >
        <div className={dialogStyles.header}>
          <h2 id="vex-robot-title">955R</h2>
          <form method="dialog">
            <button type="submit" className={dialogStyles.close}>Back to field</button>
          </form>
        </div>
        <button type="button" className={styles.action} onClick={startVexReplay}>Replay autonomous routine</button>
      </dialog>
    </main>
  );
}

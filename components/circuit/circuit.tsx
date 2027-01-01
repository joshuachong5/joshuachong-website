"use client";

import { ArrowIcon } from "@/components/arrow-icon";
import { SiteHeader } from "@/components/site-header";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { profile } from "@/data/site";
import { CircuitMap } from "./circuit-map";
import { ChessExhibit } from "./chess-exhibit";
import { LeadershipStation } from "./leadership-station";
import { LocalizationStation } from "./localization-station";
import { MathExhibit } from "./math-exhibit";
import { ResearchExhibit } from "./research-exhibit";
import { researchPublications, type ResearchPublication } from "./research-publications";
import { nycSolarElevation } from "./nyc-daylight";
import { SlamStation } from "./slam-station";
import { circuitStopIds, circuitStops, isApproachingStop, isNearStop, leadershipColumns, projectStations, TRACK_LENGTH, trackSectionLabel, type CircuitExhibitId, type CircuitStopId } from "./track";
import { TrajectoryStation } from "./trajectory-station";
import { VexExhibit } from "./vex-exhibit";
import { VexReplay } from "./vex-replay";
import type { createCircuitScene } from "./scene";
import styles from "./circuit.module.css";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const circuitSize = { "--track-length": TRACK_LENGTH } as CSSProperties;
const visitLabels = {
  cmr: "Visit CMR garage",
  vex: "Visit VEX field",
  chess: "Visit chess plaza",
  research: "Visit research stop",
  math: "Visit math stop",
  hobbies: "Visit Off the Track",
} satisfies Record<CircuitStopId, string>;

const approachTitles = {
  cmr: {
    title: circuitStops.cmr.label,
    description: "I’m the Path Planning Captain. I work on how our driverless race car finds its position, maps the track, and chooses a faster racing line.",
  },
  vex: {
    title: "VEX Robotics · Team 955R",
    description: "VEX is where I got into robotics. I programmed Team 955R’s autonomous routines, and we qualified for the World Championship three times.",
  },
  chess: {
    title: circuitStops.chess.label,
    description: "I played competitively from ages 5 to 13. Chess taught me to analyze problems logically and plan strategically. I later wrote my own C++ engine.",
  },
  research: {
    title: "Research · Technology Ethics",
    description: "I studied safety and inclusion in immersive workplaces and data ethics in self-driving cars.",
  },
  math: {
    title: circuitStops.math.label,
    description: "I qualified for AIME three times and competed with the NYC Math Team.",
  },
  hobbies: {
    title: circuitStops.hobbies.label,
    description: "Under construction",
  },
};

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

export function Circuit({ headingFontClassName }: { headingFontClassName: string }) {
  const run = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const returnAction = useRef<HTMLButtonElement>(null);
  const trajectoryDialog = useRef<HTMLDialogElement>(null);
  const localizationDialog = useRef<HTMLDialogElement>(null);
  const slamDialog = useRef<HTMLDialogElement>(null);
  const leadershipDialog = useRef<HTMLDialogElement>(null);
  const robotDialog = useRef<HTMLDialogElement>(null);
  const chessDialog = useRef<HTMLDialogElement>(null);
  const researchDialogs = useRef<Partial<Record<ResearchPublication["id"], HTMLDialogElement | null>>>({});
  const mathDialog = useRef<HTMLDialogElement>(null);
  const vexExhibitAction = useRef<HTMLButtonElement>(null);
  const stationPanels = useRef<Partial<Record<CircuitExhibitId, HTMLElement | null>>>({});
  const scene = useRef<ReturnType<typeof createCircuitScene> | null>(null);
  const position = useRef(0);
  const destinationView = useRef<CircuitStopId | null>(null);
  const pendingDestination = useRef<CircuitStopId | null>(null);

  const [distance, setDistance] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [view, setView] = useState<"loading" | "ready" | "unavailable">("loading");
  const [openStop, setOpenStop] = useState<CircuitStopId | null>(null);
  const [pendingStop, setPendingStop] = useState<CircuitStopId | null>(null);
  const [robotExhibitOpen, setRobotExhibitOpen] = useState(false);
  const [chessExhibitOpen, setChessExhibitOpen] = useState(false);
  const [vexReplayPhase, setVexReplayPhase] = useState<"field" | "entering" | "playing" | "leaving">("field");
  const replayViewOpen = vexReplayPhase !== "field";

  const currentStop = openStop ?? circuitStopIds.findLast((id) => isApproachingStop(distance, id)) ?? null;
  const approachStop = !openStop && (!pendingStop || pendingStop === currentStop) ? currentStop : null;
  const starting = !currentStop && distance < circuitStops.cmr.stop;
  const ending = distance >= TRACK_LENGTH - 0.5;
  const trackSection = starting ? "Pit entry" : ending ? "Finish" : trackSectionLabel(distance);

  const cancelVisit = useCallback(() => {
    if (!pendingDestination.current) return;
    pendingDestination.current = null;
    scene.current?.cancelTravel();
    setPendingStop(null);
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;

    function syncSky() {
      const elevation = nycSolarElevation(new Date());
      if (stage.current) stage.current.dataset.sky = elevation > 2 ? "day" : elevation > -9 ? "twilight" : "night";
      scene.current?.setSunElevation(elevation);
    }

    function unavailable() {
      trajectoryDialog.current?.close();
      localizationDialog.current?.close();
      slamDialog.current?.close();
      leadershipDialog.current?.close();
      robotDialog.current?.close();
      chessDialog.current?.close();
      scene.current?.destroy();
      scene.current = null;
      destinationView.current = null;
      pendingDestination.current = null;
      setOpenStop(null);
      setPendingStop(null);
      setVexReplayPhase("field");
      setView("unavailable");
    }

    element.addEventListener("webglcontextlost", unavailable);
    syncSky();
    const skyClock = window.setInterval(syncSky, 60_000);
    document.addEventListener("visibilitychange", syncSky);
    import("./scene").then(({ createCircuitScene }) => {
      if (cancelled) return;
      scene.current = createCircuitScene(element, (id, projection) => {
        const panel = stationPanels.current[id];
        if (!panel) return;
        panel.hidden = !projection;
        if (!projection) return;
        const { width, height, transform } = projection;
        Object.assign(panel.style, { width: `${width}px`, height: `${height}px`, transform });
      }, (projection) => {
        const button = vexExhibitAction.current;
        if (!button) return;
        button.hidden = !projection;
        if (!projection) return;
        const { width, height, transform } = projection;
        Object.assign(button.style, { width: `${width}px`, height: `${height}px`, transform });
      });
      syncSky();
      scene.current.setPosition(position.current, true);
      if (destinationView.current) scene.current.setDestination(destinationView.current, true);
      setView("ready");
    }).catch(() => {
      if (!cancelled) unavailable();
    });

    return () => {
      cancelled = true;
      window.clearInterval(skyClock);
      document.removeEventListener("visibilitychange", syncSky);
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
      if (media.matches || destinationView.current || pendingDestination.current || !runElement || !stageElement) return;
      const { start, length } = scrollRange(runElement, stageElement);
      const offset = window.scrollY - start;
      const progress = Math.max(0, Math.min(1, offset / length));
      const next = progress * TRACK_LENGTH;
      if (instant || Math.abs(next - position.current) >= 0.1) {
        position.current = next;
        setDistance(next);
        scene.current?.setPosition(next, instant);
      }
    }

    function syncMotion() {
      setReducedMotion(media.matches);
      if (media.matches) {
        cancelVisit();
        scene.current?.setPosition(position.current, true);
        scene.current?.setDestination(destinationView.current, true);
      } else if (runElement && stageElement) {
        scrollToDistance(runElement, stageElement, position.current);
      }
    }

    function onScrollKey(event: KeyboardEvent) {
      if (event.target instanceof Element && event.target.closest("button, a, input, select")) return;
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) cancelVisit();
    }

    const onScroll = () => followScroll();
    const onResize = () => followScroll(true);
    setReducedMotion(media.matches);
    followScroll(true);
    media.addEventListener("change", syncMotion);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", cancelVisit, { passive: true });
    stageElement.addEventListener("touchmove", cancelVisit, { passive: true });
    window.addEventListener("keydown", onScrollKey);

    return () => {
      media.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", cancelVisit);
      stageElement.removeEventListener("touchmove", cancelVisit);
      window.removeEventListener("keydown", onScrollKey);
    };
  }, [cancelVisit]);

  useEffect(() => {
    if (openStop) returnAction.current?.focus({ preventScroll: true });
  }, [openStop]);

  function lookIntoStop(id: CircuitStopId | null) {
    const fromTravel = id !== null && pendingDestination.current === id;
    cancelVisit();
    if (id !== "vex") setVexReplayPhase("field");
    destinationView.current = id;
    setOpenStop(id);
    scene.current?.setDestination(id, window.matchMedia(reducedMotionQuery).matches, fromTravel);
  }

  function startVexReplay() {
    if (!scene.current || vexReplayPhase !== "field") return;
    robotDialog.current?.close();
    run.current?.focus({ preventScroll: true });
    setVexReplayPhase("entering");
    scene.current.setVexReplayView(true, reducedMotion, () => setVexReplayPhase("playing"));
  }

  function closeVexReplay() {
    if (!scene.current || vexReplayPhase === "leaving") return;
    run.current?.focus({ preventScroll: true });
    setVexReplayPhase("leaving");
    scene.current.setVexReplayView(false, reducedMotion, () => {
      setVexReplayPhase("field");
      requestAnimationFrame(() => vexExhibitAction.current?.focus({ preventScroll: true }));
    });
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
    if (destinationView.current === id || pendingDestination.current === id) return;
    const instant = window.matchMedia(reducedMotionQuery).matches;
    if (view === "unavailable" && id !== "hobbies") {
      jump(circuitStops[id].stop);
      if (id === "math") mathDialog.current?.showModal();
    } else if (!destinationView.current && !pendingDestination.current && isNearStop(position.current, id)) {
      lookIntoStop(id);
    } else if (instant || !scene.current) {
      cancelVisit();
      const next = circuitStops[id].stop;
      position.current = next;
      setDistance(next);
      if (!instant && run.current && stage.current) {
        scrollToDistance(run.current, stage.current, next);
      }
      scene.current?.setPosition(next, true);
      lookIntoStop(id);
    } else {
      destinationView.current = null;
      pendingDestination.current = id;
      setOpenStop(null);
      setPendingStop(id);
      setVexReplayPhase("field");
      const runElement = run.current;
      const stageElement = stage.current;
      scene.current.travelTo(id, (next) => {
        position.current = next;
        setDistance(next);
        if (runElement && stageElement) scrollToDistance(runElement, stageElement, next);
      }, () => lookIntoStop(id));
    }
  }

  return (<>
    <SiteHeader onHome={() => {
      lookIntoStop(null);
      jump(0);
    }} />
    <main
      ref={run}
      className={`${styles.run} ${headingFontClassName}`}
      style={circuitSize}
      tabIndex={-1}
      aria-labelledby="circuit-title"
      data-open-stop={openStop ?? undefined}
      data-traveling={pendingStop ?? undefined}
      data-vex-replay={replayViewOpen || undefined}
      onKeyDown={(event) => {
        if ((!openStop && !pendingStop) || event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        if (pendingStop) cancelVisit();
        else if (replayViewOpen) closeVexReplay();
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
              const hit = !openStop && !pendingStop && scene.current?.hitDestination(event.clientX, event.clientY);
              event.currentTarget.style.cursor = hit ? "pointer" : "";
            }}
            onClick={(event) => {
              if (openStop || pendingStop) return;
              const hit = scene.current?.hitDestination(event.clientX, event.clientY);
              if (hit) visitStop(hit);
            }}
          />
        </div>
        <div className={styles.vignette} aria-hidden="true" />

        <div className={styles.intro}>
          <h1 id="circuit-title">{profile.name}</h1>
          <p className={styles.summary}>
            I’m from New York City and study computer science at Carnegie Mellon. I build software for robotics and autonomous systems, including path planning for driverless race cars.
          </p>
          <p className={styles.instructions}>
            {reducedMotion ? "Choose a stop on the circuit map." : "Scroll to drive or use the map."}
          </p>
        </div>

        {circuitStopIds.map((id) => (
          <div key={id} className={styles.approachTitle} data-visible={approachStop === id} aria-hidden={approachStop !== id}>
            <h2>{approachTitles[id].title}</h2>
            <p>{approachTitles[id].description}</p>
            {approachStop === id && !pendingStop && view === "ready" && (
              <button type="button" className={`${styles.action} ${styles.bannerAction}`} onClick={() => visitStop(id)}>
                {visitLabels[id]} <ArrowIcon />
              </button>
            )}
          </div>
        ))}

        {openStop === "cmr" && (
          <p className={styles.garageHint}>Click a project station to learn more about what I’ve done.</p>
        )}

        {openStop === "research" && (
          <div className={`${styles.approachTitle} ${styles.stopIntro}`} data-visible="true">
            <h2>Technology Ethics</h2>
            <p>
              As AI and immersive technologies advance, it’s worth asking who can use them safely, what data they collect,
              and who gets to decide how that data is used. Select either poster to see what I found in my research.
            </p>
          </div>
        )}

        {openStop === "hobbies" && (
          <div className={`${styles.approachTitle} ${styles.stopIntro}`} data-visible="true">
            <h2>{circuitStops.hobbies.label}</h2>
            <p>Section in progress</p>
          </div>
        )}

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
          ref={(element) => { stationPanels.current["chess-board"] = element; }}
          type="button"
          className={`${styles.stationPanel} ${styles.chessBoard}`}
          hidden
          aria-label="Read my chess story"
          aria-haspopup="dialog"
          aria-controls="chess-exhibit"
          onClick={() => {
            chessDialog.current?.showModal();
            setChessExhibitOpen(true);
          }}
        >
          <span aria-hidden="true">Read my chess story <ArrowIcon /></span>
        </button>

        <button
          ref={(element) => { stationPanels.current["math-sculpture"] = element; }}
          type="button"
          className={`${styles.stationPanel} ${styles.mathSculpture}`}
          hidden
          aria-label="View details about competitive math from the puzzle sculpture"
          aria-haspopup="dialog"
          aria-controls="math-exhibit"
          onClick={() => mathDialog.current?.showModal()}
        >
          <span aria-hidden="true">View details <ArrowIcon /></span>
        </button>

        {researchPublications.map(({ id, shortTitle }) => (
          <button
            key={id}
            ref={(element) => { stationPanels.current[id] = element; }}
            type="button"
            className={`${styles.stationPanel} ${styles.researchPoster}`}
            hidden
            aria-label={`Read paper: ${shortTitle}`}
            aria-haspopup="dialog"
            aria-controls={`${id}-exhibit`}
            onClick={() => researchDialogs.current[id]?.showModal()}
          />
        ))}

        {openStop === "cmr" && (
          <ul className="sr-only" aria-label="Garage project stations">
            {projectStations.map((station) => <li key={station.id}>{station.sign.join(" ")}</li>)}
          </ul>
        )}

        <button
          ref={vexExhibitAction}
          type="button"
          className={`${styles.action} ${styles.vexExploreAction}`}
          hidden
          aria-haspopup="dialog"
          aria-controls="vex-exhibit"
          onClick={() => {
            robotDialog.current?.showModal();
            setRobotExhibitOpen(true);
          }}
        >
          Explore Team 955R <ArrowIcon />
        </button>

        {vexReplayPhase === "playing" && (
          <VexReplay
            autoPlay={!reducedMotion}
            onTimeChange={(time) => scene.current?.setVexReplayTime(time)}
            onStop={closeVexReplay}
          />
        )}

        <div className={styles.bottom} hidden={replayViewOpen}>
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
            {view === "unavailable" && currentStop === "research" && researchPublications.map(({ id, shortTitle }) => (
              <button
                key={id}
                type="button"
                className={styles.action}
                aria-haspopup="dialog"
                aria-controls={`${id}-exhibit`}
                onClick={() => researchDialogs.current[id]?.showModal()}
              >
                {shortTitle} <ArrowIcon />
              </button>
            ))}
            {currentStop === "math" && view === "unavailable" && (
              <button
                type="button"
                className={styles.action}
                aria-haspopup="dialog"
                aria-controls="math-exhibit"
                onClick={() => mathDialog.current?.showModal()}
              >
                Open math exhibit <ArrowIcon />
              </button>
            )}
            {(openStop || ending) && !pendingStop && (
              <button ref={returnAction} type="button" className={styles.action} onClick={openStop ? returnToTrack : () => jump(0)}>
                {openStop ? "Back to track" : "Back to start"} <ArrowIcon direction="back" />
              </button>
            )}
          </div>
        </div>
      </div>
      <TrajectoryStation dialogRef={trajectoryDialog} />
      <LocalizationStation dialogRef={localizationDialog} />
      <SlamStation dialogRef={slamDialog} />
      <LeadershipStation dialogRef={leadershipDialog} />
      <VexExhibit dialogRef={robotDialog} open={robotExhibitOpen} onClose={() => setRobotExhibitOpen(false)} onReplay={startVexReplay} />
      <ChessExhibit dialogRef={chessDialog} active={chessExhibitOpen} onClose={() => setChessExhibitOpen(false)} />
      {researchPublications.map((paper) => (
        <ResearchExhibit
          key={paper.id}
          paper={paper}
          dialogRef={(element) => { researchDialogs.current[paper.id] = element; }}
        />
      ))}
      <MathExhibit dialogRef={mathDialog} />
    </main>
  </>);
}

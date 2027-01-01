import { ArrowIcon } from "@/components/arrow-icon";
import Image from "next/image";
import { type RefObject, useEffect, useState } from "react";
import { ChessGame } from "./chess-game";
import styles from "./chess-exhibit.module.css";

const photos = [
  { id: "early", caption: "Early chess, 2013", alt: "Joshua reaching to move a piece on a chessboard", width: 960, height: 1440 },
  { id: "may-2013-tournament", caption: "U.S. Junior Open Chess Championship, Tarrytown, New York · 2013", alt: "Joshua at the near end of a row of tournament boards", width: 1440, height: 1080 },
  { id: "grade-nationals-2013", caption: "National K–12 Grade Championships, Lake Buena Vista, Florida · 2013", alt: "Joshua writing on his scoresheet in front of the chessboard", width: 1080, height: 1440 },
  { id: "world-youth", caption: "FIDE World Youth & Cadets Chess Championships, Porto Carras, Greece · 2015", alt: "Joshua shaking hands with an opponent across the board", width: 1440, height: 1080 },
  { id: "world-youth-portrait", caption: "FIDE World Youth & Cadets Chess Championships, Porto Carras, Greece · 2015", alt: "Joshua at a tournament board with a scoresheet and pen", width: 1080, height: 1440 },
  { id: "supernationals-2017", caption: "SuperNationals VI, Nashville, Tennessee · 2017", alt: "Joshua holding a pen beside his board in a packed tournament hall", width: 1440, height: 1080 },
  { id: "pan-american-game", caption: "28th Pan-American Youth Chess Championships, San José, Costa Rica · 2017", alt: "Joshua recording a move on his scoresheet during play", width: 1080, height: 1440 },
  { id: "pan-american-portrait", caption: "28th Pan-American Youth Chess Championships, San José, Costa Rica · 2017", alt: "Joshua seated behind a chessboard in the tournament hall", width: 1080, height: 1440 },
  { id: "world-cadet-2017", caption: "FIDE World Cadets Chess Championship, Poços de Caldas, Brazil · 2017", alt: "Joshua seated at the board beside the under-10 sign", width: 1440, height: 1080 },
];

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  active: boolean;
  onClose: () => void;
};

export function ChessExhibit({ dialogRef, active, onClose }: Props) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photo = photos[photoIndex];

  useEffect(() => {
    if (active) dialogRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [active, dialogRef]);

  function stepPhoto(step: number) {
    setPhotoIndex((index) => (index + step + photos.length) % photos.length);
  }

  return (
    <dialog
      ref={dialogRef}
      id="chess-exhibit"
      className={styles.exhibit}
      aria-labelledby="chess-exhibit-title"
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
    >
      <header className={styles.header}>
        <h2 id="chess-exhibit-title">Chess</h2>
        <form method="dialog">
          <button type="submit" className={styles.control}>Close</button>
        </form>
      </header>
      <div className={styles.body}>
        <div className={styles.columns}>
          <section className={styles.story} aria-labelledby="chess-story-title">
            <h3 id="chess-story-title">How chess shaped me</h3>
            <p>
              I played chess from ages 5 to 13 and reached a peak USCF rating of 1912 when I was 12.
              I was consistently ranked in the top 100 in the U.S. for my age and reached the top 10 at one point.
              My best finishes at the U.S. Chess Grade National Championships were 9th in 2015 and 10th in 2013.
            </p>
            <p>
              I’ve always loved the calculating side of chess. When I sat down at the board, the room
              faded away and I could focus completely on the game, picturing the pieces moving in my head.
              Predicting my opponent’s replies, identifying candidate moves, and calculating the best line
              several moves ahead taught me how to solve problems. Memorizing openings can help you prepare,
              but once you’re on your own, it comes down to how well you calculate, whether you can see one
              move further, and what your intuition tells you about the position.
            </p>
            <p>
              Google DeepMind’s AlphaZero chess engine inspired me to study computer science. In 2017,
              I watched AI change a game I loved. AlphaZero learned through self-play and went undefeated
              in a 100-game match against Stockfish, one of the strongest chess engines at the time.
              If AI could do that in a board game I’d spent years playing, what else could it do?{" "}
              <a href="https://arxiv.org/abs/1712.01815" target="_blank" rel="noreferrer">AlphaZero paper <ArrowIcon /></a>
            </p>
            <p>
              While I stopped playing chess competitively at 13, I still use the same analytical thinking
              to solve problems in robotics, computer science, and math.
            </p>
          </section>
          <div>
            <ChessGame active={active} />
            <section className={styles.engineNote} aria-labelledby="chess-engine-title">
              <h3 id="chess-engine-title">My chess engine</h3>
              <p>
                I wrote this engine in C++. It tests candidate moves against the opponent’s strongest
                replies, searching one move deeper at a time. It uses alpha-beta pruning to skip lines
                that can’t change which move it chooses.
              </p>
              <p>
                To score a position, it weighs material, how freely the pieces can move, and how safe
                each king is. It also looks beyond the usual search depth at tactical moves like
                captures so it can judge a position after the dust settles.
              </p>
            </section>
          </div>
        </div>

        <section className={styles.gallery} aria-labelledby="chess-gallery-title">
          <div className={styles.sectionHeading}>
            <h3 id="chess-gallery-title">Chess photos</h3>
            <div className={styles.galleryControls}>
              <button type="button" className={styles.control} onClick={() => stepPhoto(-1)} aria-label="Previous photo"><ArrowIcon direction="left" /></button>
              <span aria-hidden="true">{photoIndex + 1} / {photos.length}</span>
              <button type="button" className={styles.control} onClick={() => stepPhoto(1)} aria-label="Next photo"><ArrowIcon direction="right" /></button>
            </div>
          </div>
          {active && (
            <>
              <figure className={styles.photo}>
                <Image src={`/chess/photos/${photo.id}.jpg`} alt={photo.alt}
                  width={photo.width} height={photo.height} sizes="(max-width: 720px) 90vw, 50rem" />
                <figcaption aria-live="polite">{photo.caption}</figcaption>
              </figure>
              <div className={styles.thumbnails} role="group" aria-label="Choose a chess photo">
                {photos.map((entry, index) => (
                  <button key={entry.id} type="button" aria-label={`${entry.caption}. ${entry.alt}`} aria-pressed={photoIndex === index}
                    onClick={() => setPhotoIndex(index)}>
                    <Image src={`/chess/photos/${entry.id}.jpg`} alt="" width={72} height={62} sizes="72px" />
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </dialog>
  );
}

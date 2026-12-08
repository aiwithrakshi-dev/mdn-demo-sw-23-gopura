/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import React, { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { FILM_TOKENS } from "./tokens";

export type FilmBeat = {
  id: string;
  kind: string;
  anchor: string;
  onScreen: string;
  narration: string;
};
export type MeasuredFilmBeat = {
  id: string;
  anchor: string;
  start: number;
  end: number;
  duration: number;
};
export type MeasuredFilmScene = {
  id: string;
  start: number;
  end: number;
  duration: number;
  beats: MeasuredFilmBeat[];
};
export type FilmTimeline = {
  fps: number;
  total: number;
  scenes: MeasuredFilmScene[];
};
export type FilmSceneData = {
  id: string;
  counter: string;
  type: "intro" | "chapter" | "outro";
  eyebrow: string;
  headline: string;
  subline?: string;
  bullets?: string[];
  chips?: string[];
  highlight?: { title: string; subline: string };
  route?: string | null;
  clip?: string | null;
  beats: FilmBeat[];
};

export function FilmScene({
  scene,
  clipUrl,
  posterUrl,
  timeline,
}: {
  scene: FilmSceneData;
  clipUrl?: string;
  posterUrl?: string;
  timeline?: MeasuredFilmScene;
}) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const master = gsap.timeline({ paused: true });
      gsap.set(".film-headline", {
        y: FILM_TOKENS.motion.entrancePx,
        opacity: 0,
      });
      gsap.set(".film-bullet", {
        y: FILM_TOKENS.motion.entrancePx,
        opacity: 0,
      });
      gsap.set(".film-browser", { scale: 0.98, opacity: 0 });
      gsap.set(".film-highlight", {
        y: FILM_TOKENS.motion.entrancePx,
        opacity: 0,
      });
      master.to(
        ".film-headline",
        {
          y: 0,
          opacity: 1,
          duration: FILM_TOKENS.motion.md + 0.1,
          ease: FILM_TOKENS.motion.enterEase,
        },
        0
      );
      if (!scene.type || scene.type !== "outro")
        master.to(
          ".film-browser",
          {
            scale: 1,
            opacity: 1,
            duration: FILM_TOKENS.motion.lg,
            ease: FILM_TOKENS.motion.enterEase,
          },
          0
        );
      const timelineStart = timeline?.start ?? 0;
      for (const beat of timeline?.beats ?? []) {
        const source = scene.beats.find(item => item.id === beat.id);
        if (!source) continue;
        const selector = `[data-beat="${CSS.escape(beat.id)}"]`;
        if (
          source.kind === "bullet" ||
          source.kind === "highlight" ||
          source.kind === "callout"
        ) {
          master.to(
            selector,
            {
              y: 0,
              opacity: 1,
              duration: FILM_TOKENS.motion.md,
              ease: FILM_TOKENS.motion.enterEase,
            },
            beat.start - timelineStart
          );
        }
      }
      master.seek(0).pause();
    }, root);
    return () => ctx.revert();
  }, [scene, timeline]);

  const isOutro = scene.type === "outro";
  const bulletBeats = scene.beats.filter(beat => beat.kind === "bullet");
  return (
    <main
      ref={root}
      className={`film-scene film-${scene.type}`}
      data-scene={scene.id}
    >
      {!isOutro && (
        <header className="film-topbar">
          <div className="film-brand">
            <span className="film-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M5 8h30v4H5zM8 15h24v4H8zM11 22h18v4H11zM14 29h12v4H14zM16 34h8v3H16zM16 37v-6a4 4 0 0 1 8 0v6h-3v-6a1 1 0 0 0-2 0v6z" />
              </svg>
            </span>
            <strong>Gopura</strong>
          </div>
          <span className="film-counter">{scene.counter}</span>
        </header>
      )}
      <section className="film-copy">
        {scene.eyebrow && <div className="film-eyebrow">{scene.eyebrow}</div>}
        <h1 className="film-headline">{scene.headline}</h1>
        {scene.subline && <p className="film-subline">{scene.subline}</p>}
        {scene.chips && (
          <div className="film-chips">
            {scene.chips.map(chip => (
              <span key={chip}>{chip}</span>
            ))}
          </div>
        )}
        {scene.bullets && (
          <div className="film-bullets">
            {scene.bullets.map((bullet, index) => (
              <p
                className="film-bullet"
                data-beat={bulletBeats[index]?.id}
                key={bullet}
              >
                <b>✓</b>
                {bullet}
              </p>
            ))}
          </div>
        )}
        {scene.highlight && (
          <aside
            className="film-highlight"
            data-beat={scene.beats.find(beat => beat.kind === "highlight")?.id}
          >
            <strong>{scene.highlight.title}</strong>
            <span>{scene.highlight.subline}</span>
          </aside>
        )}
        {scene.type === "intro" && (
          <aside
            className="film-highlight"
            data-beat={scene.beats.find(beat => beat.kind === "callout")?.id}
          >
            <strong>Every call checked and logged</strong>
            <span>Secrets never leave the vault</span>
          </aside>
        )}
      </section>
      {!isOutro && clipUrl && (
        <div
          className="film-browser"
          aria-label={`Real Gopura app capture: ${scene.route ?? "overview"}`}
        >
          <div className="browser-bar">
            <i />
            <i />
            <i />
            <span>
              {scene.route ? `gopura.app${scene.route}` : "gopura.app/app"}
            </span>
          </div>
          <video
            src={clipUrl}
            poster={posterUrl}
            muted
            playsInline
            preload="auto"
            data-clip="real-app-capture"
          />
        </div>
      )}
      {isOutro && (
        <section className="film-outro">
          <div className="film-mark film-mark-large" aria-hidden="true">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M5 8h30v4H5zM8 15h24v4H8zM11 22h18v4H11zM14 29h12v4H14zM16 34h8v3H16zM16 37v-6a4 4 0 0 1 8 0v6h-3v-6a1 1 0 0 0-2 0v6z" />
            </svg>
          </div>
          <strong>Gopura</strong>
          <h1 className="film-headline">{scene.headline}</h1>
          <p>{scene.subline}</p>
          <div className="film-contact">
            WhatsApp Contact: +91 8861 241984 · Start Free Today
          </div>
          <div className="film-credit">
            Design &amp; developed by mydesignnexus —
            https://www.mydesignnexus.in/
          </div>
        </section>
      )}
      <div className="film-badge">
        <strong>mydesignnexus</strong>
        <span>mydesignnexus.in</span>
      </div>
    </main>
  );
}

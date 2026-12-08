/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Play, FileText, Volume2 } from "lucide-react";
import { useApi, list } from "../lib/api";
import { WhatsApp } from "./GopuraUI";
import scriptRaw from "../../../tutorial/script.json?raw";
import assetsRaw from "../../../tutorial/assets.json?raw";
const assets = JSON.parse(assetsRaw);
const script = JSON.parse(scriptRaw);
export function TutorialPlayer({ fallback }: { fallback?: ReactNode }) {
  const query = useApi("/videos");
  const entries = list(query.data?.items);
  const item = entries.find(
    (entry: any) =>
      entry.kind === "tutorial" &&
      Number(entry.sync_passed) === 1 &&
      entry.app_version === script.metadata.appVersion
  );
  const video = useRef<HTMLVideoElement>(null);
  const pendingSeek = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [small] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches
  );
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState(false);
  if (!item)
    return (
      fallback || (
        <p className="muted">
          The complete tutorial is being prepared. The written guide remains
          available below.
        </p>
      )
    );
  const chapters = entries
    .filter(
      (entry: any) =>
        entry.kind === "tutorial-chapter" &&
        Number(entry.sync_passed) === 1 &&
        entry.app_version === item.app_version
    )
    .sort((a: any, b: any) => Number(a.chapter) - Number(b.chapter));
  function play(start = 0, retry = false) {
    pendingSeek.current = start;
    setError("");
    flushSync(() => setPlaying(true));
    if (video.current) {
      if (retry || video.current.error) video.current.load();
      if (video.current.readyState >= 1) video.current.currentTime = start;
      void video.current
        .play()
        .catch(() =>
          setError("Playback could not start. Try again or download the MP4.")
        );
    }
  }
  return (
    <section aria-label="Complete Gopura demonstration tutorial">
      <div className="film-player">
        {playing ? (
          <video
            ref={video}
            controls
            playsInline
            crossOrigin="anonymous"
            preload="none"
            poster={item.poster_path}
            onPlaying={() => setError("")}
            onLoadedMetadata={() => {
              if (video.current)
                video.current.currentTime = pendingSeek.current;
            }}
            onError={() =>
              setError(
                "The tutorial download was interrupted. Reload or choose a chapter below."
              )
            }
          >
            {item.webm_path && !small && (
              <source src={item.webm_path} type="video/webm" />
            )}
            <source
              src={small && assets.mp4_720 ? assets.mp4_720 : item.mp4_path}
              type="video/mp4"
              onError={() =>
                setError("The tutorial could not download. Retry playback or download the MP4.")
              }
            />
            {item.captions_path && (
              <track
                kind="captions"
                label="English"
                src={item.captions_path}
                srcLang="en"
                default
              />
            )}
            {item.chapters_path && (
              <track kind="chapters" src={item.chapters_path} srcLang="en" />
            )}
          </video>
        ) : (
          <button
            id="film-play"
            className="film-poster"
            aria-label="Play the complete narrated Gopura tutorial"
            onClick={() => play()}
          >
            <img
              src={item.poster_path}
              loading="lazy"
              width="1920"
              height="1080"
              alt="Complete Gopura demonstration tutorial with real application visuals"
            />
            <span className="play-circle">
              <Play size={24} fill="currentColor" />
            </span>
          </button>
        )}
      </div>
      <p className="muted" style={{ marginTop: "var(--s4)" }}>
        13 chapters · {Math.ceil(Number(item.duration_s) / 60)} minutes ·
        Current demonstration, not a certified production release.
        {" "}One-time secrets are deliberately hidden in the recording.
      </p>
      {error && (
        <div role="alert" className="form-error">
          <p>{error}</p>
          <button
            className="btn secondary"
            onClick={() => play(pendingSeek.current, true)}
          >
            Retry playback
          </button>
          <a
            className="text-link"
            href={item.mp4_path}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download the full MP4
          </a>
        </div>
      )}
      <div className="film-chapters">
        {chapters.map((chapter: any, index: number) => {
          const start = Number(
            script.chapters.find(
              (row: any) => Number(row.id) === Number(chapter.chapter)
            )?.start ?? NaN
          );
          const title =
            script.chapters.find(
              (row: any) => Number(row.id) === Number(chapter.chapter)
            )?.title || `Chapter ${chapter.chapter}`;
          return (
            <button
              key={chapter.id}
              disabled={!Number.isFinite(start)}
              onClick={() => play(start)}
            >
              {title}
            </button>
          );
        })}
      </div>
      <div className="film-meta">
        <button
          className="text-link"
          onClick={() => setTranscript(!transcript)}
          aria-expanded={transcript}
        >
          <FileText size={14} />
          {transcript ? "Hide transcript" : "Read the complete transcript"}
        </button>
        <span>
          <Volume2 size={14} /> Indian-English voiceover generated with AI
        </span>
        <WhatsApp />
      </div>
      {transcript && (
        <div className="panel panel-body" style={{ marginTop: "var(--s6)" }}>
          {script.chapters.map((chapter: any) => (
            <section key={chapter.id} style={{ marginBottom: "var(--s6)" }}>
              <h3>{chapter.title}</h3>
              <p>{chapter.spokenTranscript || chapter.narration}</p>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

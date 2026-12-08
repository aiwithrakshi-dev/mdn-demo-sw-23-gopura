/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, ArrowUpRight, FileText, Volume2 } from "lucide-react";
import { WhatsApp } from "./GopuraUI";
import { useApi } from "../lib/api";
export function FilmPlayer() {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const media = useApi("/videos");
  const item =
    media.data?.film ||
    media.data?.items?.find((v: any) => v.kind === "product_film");
  const available = !!item?.mp4_path && !!item?.sync_passed;
  const chapterList = item?.chapter_times || [
    { title: "Introduction", start: 0 },
    { title: "Connectors", start: 13 },
    { title: "Toolsets", start: 26 },
    { title: "Keys & OAuth", start: 39 },
    { title: "The vault", start: 52 },
    { title: "Call traces", start: 65 },
    { title: "Limits & usage", start: 78 },
    { title: "Health & alerts", start: 91 },
  ];
  function play(start = 0) {
    if (!available) return;
    setPlaying(true);
    setError("");
    setTimeout(() => {
      if (video.current) {
        video.current.currentTime = start;
        video.current.play().catch(() => {});
      }
    }, 150);
  }
  return (
    <>
      <div className="film-player">
        {playing ? (
          <video
            ref={video}
            controls
            playsInline
            preload="none"
            autoPlay
            onError={() => {
              setPlaying(false);
              setError("The video could not load. Please try again.");
            }}
          >
            {item?.webm_path && (
              <source src={item.webm_path} type="video/webm" />
            )}
            <source
              src={
                window.innerWidth < 768 && item.mp4_720_path
                  ? item.mp4_720_path
                  : item.mp4_path
              }
              type="video/mp4"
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
            aria-label={
              available
                ? "Play the Gopura product film"
                : "Product film awaits verified release"
            }
            aria-disabled={!available}
            onClick={() => play()}
          >
            {item?.poster_path ? (
              <img
                src={item.poster_path}
                alt="Gopura product film poster"
                width="1920"
                height="1080"
              />
            ) : (
              <>
                <div className="poster-brand">
                  <span className="brand small">
                    <svg
                      width="24"
                      height="28"
                      viewBox="0 0 34 38"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M14 2h6v4h-6zM10 8h14v4H10zM7 14h20v4H7zM4 20h26v4H4zM1 26h32v11H21v-5a4 4 0 0 0-8 0v5H1z" />
                    </svg>
                    <span>
                      Gopura<span className="brand-dot">.</span>
                    </span>
                  </span>
                  <span className="badge simulated">PRODUCT WALKTHROUGH</span>
                </div>
                <div className="poster-content">
                  <div>
                    <span className="eyebrow">
                      ONE KEY. TEN INDIAN BUSINESS RAILS.
                    </span>
                    <h3>
                      Meet your agent's
                      <br />
                      gateway to India.
                    </h3>
                    <p>Secure by design. Useful from the first call.</p>
                  </div>
                  <div className="poster-gate">
                    <svg
                      viewBox="0 0 170 180"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M70 5h30v19H70zM52 33h66v19H52zM34 61h102v19H34zM17 89h136v19H17zM0 117h170v63h-60v-27a25 25 0 0 0-50 0v27H0z" />
                    </svg>
                    <span className="play-circle">
                      <Play size={24} fill="currentColor" />
                    </span>
                  </div>
                </div>
                <div className="poster-foot">
                  <span>
                    <Volume2 size={15} />
                    {available
                      ? `Narrated product walkthrough · ${Math.round(item.duration_s)} seconds`
                      : "Film production gated on passing audits"}
                  </span>
                  <span className="watermark">
                    mydesignnexus<small>mydesignnexus.in</small>
                  </span>
                </div>
              </>
            )}
          </button>
        )}
      </div>
      {!available && (
        <p
          className="muted"
          role="status"
          style={{ marginTop: "var(--s4)", fontSize: "var(--text-sm)" }}
        >
          The product film has not been released. UI, feature and narration-sync
          verification must pass first.
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {available && (
        <div className="film-chapters">
          {chapterList.map((chapter: any) => (
            <button key={chapter.title} onClick={() => play(chapter.start)}>
              {chapter.title}
            </button>
          ))}
        </div>
      )}
      <div className="film-meta">
        <Link to="/guides">
          <FileText size={14} />{" "}
          {available ? "Read the transcript" : "Read the planned walkthrough"}{" "}
          <ArrowUpRight size={14} />
        </Link>
        <span>
          {available
            ? "Voiceover generated with AI"
            : "Narration not yet generated"}
        </span>
        <WhatsApp />
      </div>
    </>
  );
}

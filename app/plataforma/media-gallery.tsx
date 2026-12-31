"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import styles from "./media-gallery.module.css";

export type GalleryMedia = {
  type: "foto" | "video";
  src: string;
  title?: string;
  thumbnail?: string;
  duration?: string;
};

function MediaTile({ item, index, onOpen }: { item: GalleryMedia; index: number; onOpen: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(item.type !== "video");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || shouldLoadVideo) return;
    if (!("IntersectionObserver" in window)) {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoadVideo(true);
        observer.disconnect();
      }
    }, { rootMargin: "220px 0px" });
    observer.observe(video);
    return () => observer.disconnect();
  }, [shouldLoadVideo]);

  return (
    <button className={styles.tile} type="button" onClick={onOpen} aria-label={`Abrir ${item.type === "video" ? "vídeo" : "foto"} ${index + 1}`}>
      {item.type === "foto" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.src} alt="" loading="lazy" decoding="async" />
      ) : item.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnail} alt="" loading="lazy" decoding="async" onLoad={() => setVideoReady(true)} onError={() => setVideoReady(true)} />
      ) : (
        <video
          ref={videoRef}
          src={shouldLoadVideo ? item.src : undefined}
          muted
          playsInline
          preload={shouldLoadVideo ? "metadata" : "none"}
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoReady(true)}
        />
      )}
      {item.type === "video" && !videoReady && <span className={styles.videoSkeleton} aria-hidden="true" />}
      {item.type === "video" && <span className={styles.play}><IconPlay /></span>}
      {item.type === "video" && item.duration && <span className={styles.duration}>{item.duration}</span>}
    </button>
  );
}

type Filter = "todos" | "foto" | "video";

const IconBack = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7" /></svg>;
const IconAll = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14.4 9.6 21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3.5Z" /></svg>;
const IconPhoto = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>;
const IconVideo = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="3" /><path d="m16 10 5-3v10l-5-3z" /></svg>;
const IconPlay = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z" /></svg>;
const IconPause = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>;
const IconClose = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12" /></svg>;
const IconPrev = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>;
const IconNext = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;

function formatVideoTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function ViewerVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setPlaying(false);
      }
    } else {
      video.pause();
    }
  }

  return (
    <div className={styles.videoPlayer}>
      <video
        ref={videoRef}
        src={src}
        autoPlay
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />
      <div className={styles.videoControls}>
        <button type="button" className={styles.videoPlayPause} onClick={togglePlayback} aria-label={playing ? "Pausar vídeo" : "Reproduzir vídeo"}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <input
          className={styles.videoProgress}
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          aria-label="Progresso do vídeo"
          onChange={(event) => {
            const nextTime = Number(event.target.value);
            if (videoRef.current) videoRef.current.currentTime = nextTime;
            setCurrentTime(nextTime);
          }}
        />
        <span className={styles.videoTime}>{formatVideoTime(currentTime)} / {formatVideoTime(duration)}</span>
      </div>
    </div>
  );
}

const filterItems: { id: Filter; label: string; icon: typeof IconAll }[] = [
  { id: "todos", label: "Tudo", icon: IconAll },
  { id: "foto", label: "Fotos", icon: IconPhoto },
  { id: "video", label: "Vídeos", icon: IconVideo },
];

export default function MediaGallery({ name, media }: { name: string; media: GalleryMedia[] }) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [active, setActive] = useState<GalleryMedia | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const orderedMedia = [...media.filter((item) => item.type === "foto"), ...media.filter((item) => item.type === "video")];
  const filtered = filter === "todos" ? orderedMedia : orderedMedia.filter((item) => item.type === filter);
  const activeIndex = active ? filtered.indexOf(active) : -1;

  function move(delta: number) {
    if (activeIndex < 0 || filtered.length < 2) return;
    setActive(filtered[(activeIndex + delta + filtered.length) % filtered.length]);
  }

  function startSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  }

  function finishSwipe(event: ReactPointerEvent<HTMLDivElement>) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) move(dx < 0 ? 1 : -1);
  }

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link className={styles.back} href="/plataforma" aria-label="Voltar para perfis"><IconBack /><span>Perfis</span></Link>
        <img className={styles.logo} src="/images/happy-hot-logo.svg" alt="Happy Hot" />
        <span className={styles.topbarSpacer} aria-hidden="true" />
      </header>

      <main className={styles.main}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>COLEÇÃO EXCLUSIVA</span>
          <h1>{name}</h1>
        </div>

        <nav className={styles.filters} aria-label="Filtrar conteúdo">
          {filterItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`${styles.filter} ${filter === id ? styles.filterActive : ""}`}
              aria-pressed={filter === id}
              onClick={() => { setFilter(id); setActive(null); }}
            >
              <Icon /><span>{label}</span>
            </button>
          ))}
        </nav>

        {filtered.length ? (
          <section className={styles.grid} aria-label={`Conteúdo de ${name}`}>
            {filtered.map((item, index) => (
              <MediaTile key={`${item.src}-${index}`} item={item} index={index} onOpen={() => setActive(item)} />
            ))}
          </section>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}><IconPhoto /></span>
            <p>{filter === "video" ? "Vídeos novos em breve" : "Conteúdo novo em breve"}</p>
          </div>
        )}
      </main>

      {active && (
        <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={`Visualizando conteúdo de ${name}`} onClick={() => setActive(null)}>
          <div className={styles.viewerTop}>
            <span className={styles.viewerName}>{name}</span>
            <span className={styles.viewerCount}>{String(activeIndex + 1).padStart(2, "0")} <i>/</i> {String(filtered.length).padStart(2, "0")}</span>
            <button className={styles.close} type="button" aria-label="Fechar visualização" onClick={() => setActive(null)}><IconClose /></button>
          </div>
          {filtered.length > 1 && <button className={`${styles.nav} ${styles.navPrev}`} type="button" aria-label="Conteúdo anterior" onClick={(event) => { event.stopPropagation(); move(-1); }}><IconPrev /></button>}
          <div
            className={styles.viewerMedia}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={startSwipe}
            onPointerUp={finishSwipe}
            onPointerCancel={() => { pointerStart.current = null; }}
          >
            {active.type === "video" ? (
              <ViewerVideo src={active.src} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={active.src} alt={active.title || `Foto de ${name}`} />
            )}
          </div>
          {filtered.length > 1 && <button className={`${styles.nav} ${styles.navNext}`} type="button" aria-label="Próximo conteúdo" onClick={(event) => { event.stopPropagation(); move(1); }}><IconNext /></button>}
        </div>
      )}
    </div>
  );
}

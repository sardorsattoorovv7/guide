'use client';
import { useEffect, useRef, useState } from 'react';

type Player = {
  mute(): void;
  playVideo(): void;
  destroy(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(options: { videoId: string; startSeconds: number; endSeconds?: number }): void;
};
type YTApi = {
  Player: new (element: HTMLIFrameElement, options: {
    events: {
      onReady: (event: { target: Player }) => void;
      onStateChange: (event: { data: number; target: Player }) => void;
      onError: (event: { data: number }) => void;
    };
  }) => Player;
};
declare global {
  interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void }
}
let readyApi: Promise<YTApi> | undefined;
function loadYoutube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!readyApi) readyApi = new Promise<YTApi>((resolve, reject) => {
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { old?.(); if (window.YT) resolve(window.YT); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => reject(new Error('Video unavailable'));
    document.head.appendChild(script);
  });
  return readyApi;
}
export function youtubeId(url: string) {
  let id = '';
  try {
    const u = new URL(url);
    if (['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com'].includes(u.hostname)) {
      id = u.searchParams.get('v') ?? u.pathname.match(/\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/)?.[1] ?? '';
    }
    if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
  } catch { /* A local media path is not a YouTube URL. */ }
  return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
}

function YoutubeBackground({ url, title, onUnavailable }: { url: string; title: string; onUnavailable: () => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const container = mount.current;
    if (!container) return;
    const id = youtubeId(url);
    const source = new URL(url);
    const clipStart = Math.min(86400, Math.max(0, Math.trunc(Number(source.searchParams.get('start')) || 0)));
    const requestedEnd = Math.trunc(Number(source.searchParams.get('end')) || 0);
    const clipEnd = requestedEnd > clipStart ? Math.min(86400, requestedEnd) : undefined;
    const params = new URLSearchParams({ autoplay: '1', mute: '1', controls: '0', loop: '1', playlist: id, playsinline: '1', rel: '0', disablekb: '1', enablejsapi: '1', origin: window.location.origin, start: String(clipStart) });
    if (clipEnd) params.set('end', String(clipEnd));
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?${params}`;
    iframe.title = title;
    iframe.tabIndex = -1;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    container.replaceChildren(iframe);
    let disposed = false;
    let player: Player | undefined;
    const resume = () => { if (document.visibilityState === 'visible') { player?.mute(); player?.playVideo(); } };
    loadYoutube().then(api => {
      if (disposed) return;
      player = new api.Player(iframe, { events: {
        onReady: event => { if (!disposed) { event.target.mute(); event.target.playVideo(); } },
        onStateChange: event => {
          if (disposed) return;
          if (event.data === 1) setPlaying(true);
          if (event.data === 0) { event.target.loadVideoById({ videoId: id, startSeconds: clipStart, endSeconds: clipEnd }); }
          if (event.data === 2 && document.visibilityState === 'visible') event.target.playVideo();
        },
        onError: event => { if (!disposed) { console.warn('Hero video playback issue', id, event.data); onUnavailable(); } },
      } });
    }).catch(() => { if (!disposed) onUnavailable(); });
    document.addEventListener('visibilitychange', resume);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', resume);
      player?.destroy();
      container.replaceChildren();
    };
  }, [url, onUnavailable]);
  return <div className={`hero-video-frame ${playing ? 'is-playing' : ''}`} ref={mount} aria-hidden="true"/>;
}

export function HeroMedia({ video, fallback = '', poster, alt }: { video: string; fallback?: string; poster: string; alt: string }) {
  const nativeVideo = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const current = failed ? fallback : video;
  const id = youtubeId(current);
  useEffect(() => { setFailed(false); }, [video, fallback]);
  useEffect(() => {
    if (!nativeVideo.current) return;
    nativeVideo.current.muted = true;
    const resume = () => { if (document.visibilityState === 'visible') nativeVideo.current?.play().catch(() => {}); };
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [current]);
  // A stable callback keeps language changes from restarting the background.
  const unavailable = useRef(() => setFailed(true));
  return <>
    <img src={poster} alt={alt} fetchPriority="high" className="hero-photo"/>
    {current && (id ? <YoutubeBackground key={current} url={current} title={alt} onUnavailable={unavailable.current}/> : <video ref={nativeVideo} className="hero-video" src={current} poster={poster} autoPlay muted loop playsInline preload="auto" controls={false} disablePictureInPicture aria-hidden="true" onError={() => { if (!failed && fallback) setFailed(true); }}/>) }
  </>;
}

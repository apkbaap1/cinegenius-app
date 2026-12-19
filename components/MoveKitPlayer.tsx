import React, { useEffect, useRef, useState } from 'react';
import type { MoveKitClip } from 'virtual:movekit-clips';

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduce;
}

// Poster first, then a muted, looping, inline clip that plays only while on screen.
// With reduced motion, or if the video fails, the poster stays.
export function MoveKitPlayer({ clip, className = '' }: { clip: MoveKitClip; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => setFailed(false), [clip.video]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (reduceMotion) { video.pause(); return; }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [reduceMotion, clip.video, failed]);

  const frame = `aspect-video w-full object-contain bg-black ${className}`;

  if (failed) {
    return clip.poster
      ? <img src={clip.poster} alt={clip.name} className={frame} />
      : <div role="img" aria-label={clip.name} className={frame} />;
  }

  return (
    <video
      key={clip.video}
      ref={ref}
      src={clip.video}
      poster={clip.poster ?? undefined}
      muted
      loop
      playsInline
      preload={reduceMotion ? 'none' : 'metadata'}
      controls={reduceMotion}
      controlsList="nodownload"
      disablePictureInPicture
      onContextMenu={(e) => e.preventDefault()}
      aria-label={clip.name}
      className={frame}
      onError={() => setFailed(true)}
    />
  );
}

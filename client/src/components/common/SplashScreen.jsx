import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Play } from 'lucide-react';

const PORTRAIT_QUERY = '(orientation: portrait)';
// Use object-cover on close-match phones (<= 2:3) and laptops (>= 3:2); contain on square-ish tablets
const COVER_QUERY = '(max-aspect-ratio: 2/3), (min-aspect-ratio: 3/2)';

export default function SplashScreen({ onFinish }) {
  const videoRef = useRef(null);
  const progressBarRef = useRef(null);
  const doneRef = useRef(false);
  const prevSrcRef = useRef('');
  const [muted, setMuted] = useState(true);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(PORTRAIT_QUERY).matches : false
  );
  const [shouldCover, setShouldCover] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(COVER_QUERY).matches : true
  );

  useEffect(() => {
    const portraitMq = window.matchMedia(PORTRAIT_QUERY);
    const coverMq = window.matchMedia(COVER_QUERY);
    const onPortraitChange = (e) => setIsPortrait(e.matches);
    const onCoverChange = (e) => setShouldCover(e.matches);

    portraitMq.addEventListener('change', onPortraitChange);
    coverMq.addEventListener('change', onCoverChange);
    return () => {
      portraitMq.removeEventListener('change', onPortraitChange);
      coverMq.removeEventListener('change', onCoverChange);
    };
  }, []);

  const videoSrc = isPortrait ? '/splash-mobile.mp4' : '/splash-desktop.mp4';

  const finishOnce = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    videoRef.current?.pause();
    onFinish?.();
  }, [onFinish]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const tryPlay = async () => {
      try {
        // Only call load() when orientation flips src; avoids double download on initial mount
        if (prevSrcRef.current && prevSrcRef.current !== videoSrc) {
          video.load();
        }
        prevSrcRef.current = videoSrc;
        await video.play();
        setNeedsInteraction(false);
      } catch {
        setNeedsInteraction(true);
      }
    };

    tryPlay();
  }, [videoSrc]);

  const handleManualPlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      await video.play();
      setNeedsInteraction(false);
    } catch {
      finishOnce();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !muted;
    video.muted = next;
    setMuted(next);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration || !progressBarRef.current) return;
    const ratio = Math.min(1, video.currentTime / video.duration);
    progressBarRef.current.style.transform = `scaleX(${ratio})`;
  };

  return (
    <motion.div
      key="splash-video"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-[200] flex h-[100dvh] w-screen items-center justify-center overflow-hidden ${
        isPortrait
          ? 'bg-gradient-to-b from-[#fbf5e6] via-[#f1fae9] to-[#5ec340]'
          : 'bg-gradient-to-b from-[#f8f9ee] via-[#f4f8eb] to-[#eef5e4]'
      }`}
    >
      {/* Orientation-matched splash video: vertical on mobile/portrait, 16:9 on laptop/landscape */}
      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        muted={muted}
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishOnce}
        onError={finishOnce}
        className={`relative z-10 h-full max-h-[100dvh] w-full max-w-full ${
          shouldCover ? 'object-cover' : 'object-contain'
        }`}
      />

      {/* Fallback play button only if browser blocks autoplay */}
      {needsInteraction && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/20 backdrop-blur-[2px]">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleManualPlay}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-white shadow-2xl ring-4 ring-white/80 transition hover:bg-brand-700"
            aria-label="Play intro video"
          >
            <Play className="ml-1 h-9 w-9 fill-current" />
          </motion.button>
          <p className="mt-3 rounded-full bg-slate-900/60 px-4 py-1 text-xs font-bold text-white">
            Tap to play intro
          </p>
        </div>
      )}

      {/* Safe-area-aware top controls: Sound toggle & Skip */}
      <div
        style={{
          top: 'max(1rem, env(safe-area-inset-top, 1rem))',
          right: 'max(1rem, env(safe-area-inset-right, 1rem))',
        }}
        className="absolute z-30 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute splash video' : 'Mute splash video'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/45 text-white backdrop-blur-md transition hover:bg-slate-900/65 sm:h-10 sm:w-10"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={finishOnce}
          className="rounded-full bg-slate-900/45 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-slate-900/65 sm:px-4"
        >
          Skip
        </button>
      </div>

      {/* Safe-area-aware bottom playback progress bar */}
      <div
        style={{ bottom: 'env(safe-area-inset-bottom, 0px)' }}
        className="absolute inset-x-0 z-30 h-1.5 bg-black/10"
      >
        <div
          ref={progressBarRef}
          style={{ transform: 'scaleX(0)' }}
          className="h-full w-full origin-left bg-gradient-to-r from-brand-500 via-brand-400 to-accent-500 will-change-transform"
        />
      </div>
    </motion.div>
  );
}

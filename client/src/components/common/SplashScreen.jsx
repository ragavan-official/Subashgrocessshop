import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const PORTRAIT_QUERY = '(orientation: portrait)';
// Use object-cover on close-match phones (<= 2:3) and laptops (>= 3:2); contain on square-ish tablets
const COVER_QUERY = '(max-aspect-ratio: 2/3), (min-aspect-ratio: 3/2)';

export default function SplashScreen({ onFinish }) {
  const videoRef = useRef(null);
  const doneRef = useRef(false);
  const prevSrcRef = useRef('');
  const fallbackTimerRef = useRef(null);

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

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const finishOnce = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearFallbackTimer();
    videoRef.current?.pause();
    onFinish?.();
  }, [clearFallbackTimer, onFinish]);

  useEffect(() => {
    // Safety timeout in case the video fails to load on a very slow connection
    fallbackTimerRef.current = window.setTimeout(finishOnce, 7000);
    return clearFallbackTimer;
  }, [clearFallbackTimer, finishOnce]);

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
      } catch {
        // If autoplay is blocked by browser policy, proceed cleanly without showing play overlays
        finishOnce();
      }
    };

    tryPlay();
  }, [finishOnce, videoSrc]);

  const handlePlaying = () => {
    // Once playback starts, give the 3s video plenty of room to finish naturally via onEnded
    clearFallbackTimer();
    fallbackTimerRef.current = window.setTimeout(finishOnce, 6000);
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
      {/* Orientation-matched silent splash video — no skip button, no progress bar, no overlays */}
      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        onPlaying={handlePlaying}
        onEnded={finishOnce}
        onError={finishOnce}
        className={`pointer-events-none relative z-10 h-full max-h-[100dvh] w-full max-w-full select-none ${
          shouldCover ? 'object-cover' : 'object-contain'
        }`}
      />
    </motion.div>
  );
}

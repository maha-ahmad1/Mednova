const SOUND_SRC = "/sounds/notification.mp3";

let audioEl: HTMLAudioElement | null = null;
let unlocked = false;
let unlocking: Promise<boolean> | null = null;

const getAudio = (): HTMLAudioElement | null => {
  if (typeof window === "undefined") return null;
  if (!audioEl) {
    audioEl = new Audio(SOUND_SRC);
    audioEl.preload = "auto";
  }
  return audioEl;
};

/**
 * Browsers block unsolicited audio until a real user gesture has
 * successfully started playback at least once. Call this from a
 * click/keydown/touchstart handler; it plays muted-volume + pauses
 * immediately so later programmatic `play()` calls are allowed.
 */
export const unlockNotificationAudio = (): Promise<boolean> => {
  if (unlocked) return Promise.resolve(true);
  // A second attempt would read the muted volume and "restore" silence.
  if (unlocking) return unlocking;

  const el = getAudio();
  if (!el) return Promise.resolve(false);

  const restoreVolume = el.volume;
  el.volume = 0;
  unlocking = el
    .play()
    .then(() => {
      el.pause();
      el.currentTime = 0;
      unlocked = true;
      return true;
    })
    .catch(() => false)
    .finally(() => {
      el.volume = restoreVolume;
      unlocking = null;
    });

  return unlocking;
};

export const isNotificationAudioUnlocked = (): boolean => unlocked;

/**
 * Fire-and-forget playback. Never throws, never awaited by callers —
 * a rejected promise (autoplay block, unlock not yet granted, tab
 * backgrounded) is swallowed so it can never interrupt UI work.
 */
export const playNotificationSound = (muted: boolean): void => {

  if (muted) {
    return;
  }
  if (!unlocked) {
    return;
  }
  const el = getAudio();
  if (!el) {
    return;
  }
  el.currentTime = 0;
  void el.play().catch(() => {
    // Autoplay blocked or tab backgrounded: intentionally ignored.
  });
};

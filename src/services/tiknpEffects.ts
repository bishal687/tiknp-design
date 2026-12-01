import { useEffect, useState } from 'react';
import { VideoPost } from '../types/tiknp';

// ============================================================================
// 1. Haptic Feedback Service
// ============================================================================
export type HapticPattern = 'tap' | 'button3d' | 'gift' | 'surge' | 'victory';

export function triggerHaptic(pattern: HapticPattern, enabled = true): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  try {
    switch (pattern) {
      case 'tap':
        navigator.vibrate(10);
        break;
      case 'button3d':
        navigator.vibrate([12, 18, 16]);
        break;
      case 'gift':
        navigator.vibrate([18, 25, 24, 20, 35]);
        break;
      case 'surge':
        navigator.vibrate([30, 30, 45]);
        break;
      case 'victory':
        navigator.vibrate([40, 30, 50, 30, 90]);
        break;
    }
  } catch {
    // Ignore vibration errors on restricted devices
  }
}

// ============================================================================
// 2. Web Audio API 3D-Spatial PK SFX Engine
// ============================================================================
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export type PkSpatialCue = 'surge' | 'lead_change' | 'rank_up' | 'gift_host' | 'gift_opponent' | 'victory' | 'reaction';

export function playPkSpatialSfx(cue: PkSpatialCue, enabled = true, panOverride?: number): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    const panValue =
      panOverride !== undefined
        ? Math.max(-1, Math.min(1, panOverride))
        : cue === 'gift_host'
          ? -0.65
          : cue === 'gift_opponent'
            ? 0.65
            : 0;

    if (panner) {
      panner.pan.setValueAtTime(panValue, now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(gain);
      gain.connect(ctx.destination);
    }

    if (cue === 'surge') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.24);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (cue === 'lead_change') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.09);
      osc.frequency.setValueAtTime(880, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (cue === 'rank_up') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.2);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (cue === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.11);
      osc.frequency.setValueAtTime(783.99, now + 0.22);
      osc.frequency.setValueAtTime(1046.5, now + 0.34);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (cue === 'reaction') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(cue === 'gift_host' ? 587.33 : 493.88, now);
      osc.frequency.exponentialRampToValueAtTime(cue === 'gift_host' ? 880 : 740, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  } catch {
    // Audio playback safely ignored if blocked
  }
}

export function playGiftCelebrationSfx(
  giftId?: string,
  rarity?: string,
  enabled = true
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playNote = (
      freqStart: number,
      freqEnd: number,
      delay: number,
      dur: number,
      type: OscillatorType = 'triangle',
      vol = 0.08
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + dur);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (giftId === 'g_supercar') {
      playNote(130, 520, 0, 0.28, 'sawtooth', 0.075);
      playNote(260, 740, 0.14, 0.22, 'triangle', 0.06);
    } else if (giftId === 'g_sarangi') {
      playNote(392, 440, 0, 0.16, 'triangle', 0.07);
      playNote(493.88, 523.25, 0.14, 0.18, 'triangle', 0.07);
      playNote(587.33, 659.25, 0.28, 0.24, 'sine', 0.08);
    } else if (giftId === 'g_khukuri') {
      playNote(920, 260, 0, 0.16, 'sawtooth', 0.07);
      playNote(1180, 440, 0.1, 0.18, 'triangle', 0.07);
    } else if (giftId === 'g_galaxy' || rarity === 'Exclusive') {
      playNote(261.63, 523.25, 0, 0.3, 'sine', 0.08);
      playNote(392, 783.99, 0.12, 0.35, 'triangle', 0.075);
      playNote(523.25, 1046.5, 0.24, 0.42, 'sine', 0.085);
    } else if (giftId === 'g_palace' || rarity === 'Legendary') {
      playNote(440, 440, 0, 0.14, 'triangle', 0.08);
      playNote(554.37, 554.37, 0.11, 0.14, 'triangle', 0.08);
      playNote(659.25, 880, 0.22, 0.32, 'triangle', 0.09);
    } else if (rarity === 'Epic') {
      playNote(523.25, 659.25, 0, 0.14, 'sine', 0.075);
      playNote(659.25, 987.77, 0.12, 0.24, 'triangle', 0.08);
    } else if (rarity === 'Rare') {
      playNote(587.33, 880, 0, 0.18, 'sine', 0.07);
    } else {
      playNote(659.25, 880, 0, 0.14, 'sine', 0.065);
    }
  } catch {
    // Audio playback safely ignored if blocked
  }
}

// ============================================================================
// 3. Battery & Power-Efficiency Mode Hook (<20% auto or manual forced)
// ============================================================================
interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

export function usePowerEfficiency(autoEnabled: boolean, forcedEnabled: boolean) {
  const [batteryLevel, setBatteryLevel] = useState<number>(1);
  const [isCharging, setIsCharging] = useState<boolean>(true);
  const [batterySupported, setBatterySupported] = useState<boolean>(false);

  useEffect(() => {
    const nav = navigator as unknown as { getBattery?: () => Promise<BatteryManagerLike> };
    if (typeof nav?.getBattery !== 'function') return;

    let mounted = true;
    let batRef: BatteryManagerLike | null = null;
    const sync = () => {
      if (!mounted || !batRef) return;
      setBatteryLevel(batRef.level);
      setIsCharging(batRef.charging);
    };

    nav
      .getBattery()
      .then((bat) => {
        if (!mounted) return;
        batRef = bat;
        setBatterySupported(true);
        sync();
        bat.addEventListener('levelchange', sync);
        bat.addEventListener('chargingchange', sync);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      if (batRef) {
        batRef.removeEventListener('levelchange', sync);
        batRef.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  const lowBatteryTriggered = autoEnabled && batterySupported && !isCharging && batteryLevel < 0.2;
  const isPowerSaving = forcedEnabled || lowBatteryTriggered;

  return {
    isPowerSaving,
    lowBatteryTriggered,
    batteryPct: Math.round(batteryLevel * 100),
    isCharging,
    batterySupported,
  };
}

// ============================================================================
// 4. FPS Performance Monitor Hook (adaptive 3D complexity in LiveRoomScreen)
// ============================================================================
export type RenderQualityTier = 'high' | 'balanced' | 'eco';

export function useFpsPerformance(active: boolean, powerSaving = false) {
  const [fps, setFps] = useState<number>(60);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    let frameCount = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frameCount += 1;
      const elapsed = now - lastTime;
      if (elapsed >= 1000) {
        const measured = Math.min(60, Math.max(15, Math.round((frameCount * 1000) / elapsed)));
        setFps(measured);
        frameCount = 0;
        lastTime = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const qualityTier: RenderQualityTier =
    powerSaving || fps < 32 ? 'eco' : fps < 48 ? 'balanced' : 'high';
  const confettiParticleLimit = qualityTier === 'eco' ? 18 : qualityTier === 'balanced' ? 42 : 76;
  const glowIntensityClass =
    qualityTier === 'eco' ? 'opacity-40' : qualityTier === 'balanced' ? 'opacity-75' : 'opacity-100';

  return {
    fps: powerSaving ? Math.min(fps, 30) : fps,
    qualityTier,
    confettiParticleLimit,
    glowIntensityClass,
  };
}

// ============================================================================
// 5. Last-5 Video Offline Cache + Search History Local Storage
// ============================================================================
const OFFLINE_VIDEO_CACHE_KEY = 'tiknp_offline_last5_videos_v1';
const SEARCH_HISTORY_KEY = 'tiknp_discover_search_history_v1';

export function cacheLatestVideos(posts: VideoPost[]): VideoPost[] {
  const top5 = posts.slice(0, 5);
  try {
    localStorage.setItem(OFFLINE_VIDEO_CACHE_KEY, JSON.stringify(top5));
  } catch {
    // Ignore quota errors
  }
  return top5;
}

export function getCachedOfflineVideos(): VideoPost[] {
  try {
    const raw = localStorage.getItem(OFFLINE_VIDEO_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function loadSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return ['#Pokhara', 'Sarangi', 'Momo'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function saveSearchHistoryTerm(term: string): string[] {
  const clean = term.trim();
  if (!clean) return loadSearchHistory();
  const prev = loadSearchHistory().filter((t) => t.toLowerCase() !== clean.toLowerCase());
  const next = [clean, ...prev].slice(0, 8);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore errors
  }
  return next;
}

export function removeSearchHistoryTerm(term: string): string[] {
  const next = loadSearchHistory().filter((t) => t !== term);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore errors
  }
  return next;
}

export function clearSearchHistory(): string[] {
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify([]));
  } catch {
    // Ignore errors
  }
  return [];
}

// ============================================================================
// 6. Bilingual EN / Nepali Translation Helper
// ============================================================================
const I18N_MAP = {
  en: {
    home: 'Home',
    discover: 'Discover',
    create: 'Create',
    inbox: 'Inbox',
    profile: 'Profile',
    liveHub: 'LIVE Hub',
    alerts: 'Alerts',
    wallet: 'Wallet',
    gifts: 'Gifts',
    settings: 'Settings',
    backend: 'Backend',
    forYou: 'For You',
    following: 'Following',
    live: 'LIVE',
    trendingNepal: 'Trending in Nepal',
    offlineBanner: 'Offline Mode — Playing from last 5 cached Nepal videos',
    settingsTitle: 'Settings & Privacy',
    languageLabel: 'App Language',
    powerModeLabel: 'Power-Efficiency Mode',
    hapticsLabel: '3D Haptic Feedback',
    spatialAudioLabel: '3D Spatial PK Audio',
    insightsTitle: 'Creator Insights (D3 Analytics)',
  },
  ne: {
    home: 'गृहपृष्ठ',
    discover: 'खोज्नुहोस्',
    create: 'सिर्जना',
    inbox: 'सन्देश',
    profile: 'प्रोफाइल',
    liveHub: 'लाइभ हब',
    alerts: 'सूचनाहरू',
    wallet: 'वालेट',
    gifts: 'उपहार',
    settings: 'सेटिङहरू',
    backend: 'ब्याकएन्ड',
    forYou: 'तपाईंको लागि',
    following: 'फलो गरिएको',
    live: 'लाइभ',
    trendingNepal: 'नेपालमा ट्रेन्डिङ',
    offlineBanner: 'अफलाइन मोड — सुरक्षित ५ भिडियोहरू देखाइँदैछ',
    settingsTitle: 'सेटिङ र गोपनीयता',
    languageLabel: 'एप भाषा',
    powerModeLabel: 'पावर-बचत मोड',
    hapticsLabel: '३डी ह्याप्टिक कम्पन',
    spatialAudioLabel: '३डी स्पेसियल अडियो',
    insightsTitle: 'क्रिएटर इनसाइट्स (D3 विश्लेषण)',
  },
} as const;

export function getTikNpCopy(language: string) {
  const isNepali = language.toLowerCase().includes('नेपाली') || language.toLowerCase().includes('nepali');
  return isNepali ? I18N_MAP.ne : I18N_MAP.en;
}

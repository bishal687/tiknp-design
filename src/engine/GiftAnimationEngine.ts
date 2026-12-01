import { useSyncExternalStore } from 'react';
import { GiftCelebrationEvent, GiftRarity } from '../types/tiknp';

export interface GiftAnimationSpec {
  id: string;
  primaryClass: string;
  secondaryClass: string;
  accentClass?: string;
  ringClass?: string;
  baseDurationMs: number;
  priority: number;
  stageEffectLabel: string;
}

export const GIFT_ANIMATION_SPECS: Record<string, GiftAnimationSpec> = {
  g_chiya: {
    id: 'g_chiya',
    primaryClass: 'gift-chiya-cup',
    secondaryClass: 'gift-steam-rise',
    baseDurationMs: 2700,
    priority: 1,
    stageEffectLabel: 'Warm Cup Tilt & Steam',
  },
  g_momo: {
    id: 'g_momo',
    primaryClass: 'gift-momo-bounce',
    secondaryClass: 'gift-steam-rise',
    ringClass: 'gift-shockwave-ring',
    baseDurationMs: 2800,
    priority: 1,
    stageEffectLabel: 'Steamer Bounce & Shockwave',
  },
  g_rose: {
    id: 'g_rose',
    primaryClass: 'gift-rose-bloom',
    secondaryClass: 'gift-petal-fall',
    baseDurationMs: 2900,
    priority: 1,
    stageEffectLabel: '3D Rose Bloom & Petals',
  },
  g_selroti: {
    id: 'g_selroti',
    primaryClass: 'gift-selroti-spin',
    secondaryClass: 'gift-steam-rise',
    baseDurationMs: 3000,
    priority: 2,
    stageEffectLabel: 'Golden Ring Spin',
  },
  g_laphing: {
    id: 'g_laphing',
    primaryClass: 'gift-spice-shake',
    secondaryClass: 'gift-steam-rise',
    ringClass: 'gift-shockwave-ring',
    baseDurationMs: 3000,
    priority: 2,
    stageEffectLabel: 'Fiery Spice Quake',
  },
  g_marigold: {
    id: 'g_marigold',
    primaryClass: 'gift-garland-sway',
    secondaryClass: 'gift-petal-fall',
    baseDurationMs: 3200,
    priority: 2,
    stageEffectLabel: 'Festival Garland Sway',
  },
  g_khukuri: {
    id: 'g_khukuri',
    primaryClass: 'gift-slash-left',
    secondaryClass: 'gift-slash-right',
    accentClass: 'gift-steam-rise',
    ringClass: 'gift-shockwave-ring',
    baseDurationMs: 3300,
    priority: 2,
    stageEffectLabel: 'Twin Blade Cross Slash',
  },
  g_dhaka: {
    id: 'g_dhaka',
    primaryClass: 'gift-crown-drop',
    secondaryClass: 'gift-steam-rise',
    ringClass: 'gift-shockwave-ring',
    baseDurationMs: 3400,
    priority: 3,
    stageEffectLabel: 'Royal Crown Drop',
  },
  g_lantern: {
    id: 'g_lantern',
    primaryClass: 'gift-lantern-ascent',
    secondaryClass: 'gift-steam-rise',
    baseDurationMs: 3600,
    priority: 3,
    stageEffectLabel: 'Lantern Sky Ascent',
  },
  g_sarangi: {
    id: 'g_sarangi',
    primaryClass: 'gift-garland-sway',
    secondaryClass: 'gift-sarangi-wave',
    accentClass: 'gift-note-float',
    baseDurationMs: 3600,
    priority: 3,
    stageEffectLabel: 'Sarangi Resonance & Notes',
  },
  g_yacht: {
    id: 'g_yacht',
    primaryClass: 'gift-yacht-cruise',
    secondaryClass: 'gift-steam-rise',
    baseDurationMs: 3800,
    priority: 3,
    stageEffectLabel: 'Phewa Wave Cruise',
  },
  g_supercar: {
    id: 'g_supercar',
    primaryClass: 'gift-supercar-drift',
    secondaryClass: 'gift-laser-streak',
    accentClass: 'gift-steam-rise',
    baseDurationMs: 4200,
    priority: 4,
    stageEffectLabel: 'Neon Drift & Laser Streaks',
  },
  g_palace: {
    id: 'g_palace',
    primaryClass: 'gift-palace-rise',
    secondaryClass: 'gift-firework-burst',
    baseDurationMs: 4400,
    priority: 4,
    stageEffectLabel: 'Royal Palace Rise & Fireworks',
  },
  g_everest: {
    id: 'g_everest',
    primaryClass: 'gift-palace-rise',
    secondaryClass: 'gift-everest-snow',
    accentClass: 'gift-crown-drop',
    baseDurationMs: 4600,
    priority: 4,
    stageEffectLabel: 'Summit Crown & Blizzard',
  },
  g_galaxy: {
    id: 'g_galaxy',
    primaryClass: 'gift-crown-drop',
    secondaryClass: 'gift-galaxy-orbit',
    baseDurationMs: 5000,
    priority: 5,
    stageEffectLabel: 'Cosmic Orbit & Crown',
  },
  package: {
    id: 'package',
    primaryClass: 'gift-pack-parade',
    secondaryClass: 'gift-firework-burst',
    baseDurationMs: 4200,
    priority: 4,
    stageEffectLabel: 'Bundle Parade & Orbit',
  },
};

const DEFAULT_FALLBACK_SPEC: GiftAnimationSpec = {
  id: 'default',
  primaryClass: 'float-3d',
  secondaryClass: 'gift-steam-rise',
  baseDurationMs: 2800,
  priority: 1,
  stageEffectLabel: '3D Gift Spotlight',
};

function priorityFromRarity(rarity?: GiftRarity): number {
  switch (rarity) {
    case GiftRarity.EXCLUSIVE:
      return 5;
    case GiftRarity.LEGENDARY:
      return 4;
    case GiftRarity.EPIC:
      return 3;
    case GiftRarity.RARE:
      return 2;
    default:
      return 1;
  }
}

function durationFromRarity(rarity?: GiftRarity): number {
  switch (rarity) {
    case GiftRarity.EXCLUSIVE:
      return 5000;
    case GiftRarity.LEGENDARY:
      return 4400;
    case GiftRarity.EPIC:
      return 3800;
    case GiftRarity.RARE:
      return 3200;
    default:
      return 2700;
  }
}

export function resolveGiftAnimationSpec(celebration: GiftCelebrationEvent): GiftAnimationSpec {
  if (celebration.isPackage) {
    return GIFT_ANIMATION_SPECS.package;
  }
  if (celebration.giftId && GIFT_ANIMATION_SPECS[celebration.giftId]) {
    return GIFT_ANIMATION_SPECS[celebration.giftId];
  }
  return {
    ...DEFAULT_FALLBACK_SPEC,
    id: celebration.giftId ?? 'default',
    priority: priorityFromRarity(celebration.rarity),
    baseDurationMs: durationFromRarity(celebration.rarity),
  };
}

export interface GiftAnimationQueueSnapshot {
  active: GiftCelebrationEvent | null;
  activeSpec: GiftAnimationSpec | null;
  queue: GiftCelebrationEvent[];
  pendingCount: number;
  isTransitioning: boolean;
  isPowerSaving: boolean;
}

const INTER_GIFT_GAP_MS = 140;

class GiftAnimationEngine {
  private active: GiftCelebrationEvent | null = null;
  private activeSpec: GiftAnimationSpec | null = null;
  private queue: GiftCelebrationEvent[] = [];
  private isTransitioning = false;
  private isPowerSaving = false;
  private activeTimerId: number | null = null;
  private gapTimerId: number | null = null;
  private listeners = new Set<() => void>();
  private snapshot: GiftAnimationQueueSnapshot = {
    active: null,
    activeSpec: null,
    queue: [],
    pendingCount: 0,
    isTransitioning: false,
    isPowerSaving: false,
  };

  private emit() {
    this.snapshot = {
      active: this.active,
      activeSpec: this.activeSpec,
      queue: [...this.queue],
      pendingCount: this.queue.length,
      isTransitioning: this.isTransitioning,
      isPowerSaving: this.isPowerSaving,
    };
    this.listeners.forEach((listener) => listener());
  }

  private clearTimers() {
    if (this.activeTimerId !== null) {
      window.clearTimeout(this.activeTimerId);
      this.activeTimerId = null;
    }
    if (this.gapTimerId !== null) {
      window.clearTimeout(this.gapTimerId);
      this.gapTimerId = null;
    }
  }

  private computeDurationMs(spec: GiftAnimationSpec): number {
    if (!this.isPowerSaving) return spec.baseDurationMs;
    return Math.max(1900, Math.round(spec.baseDurationMs * 0.78));
  }

  private startPlayback(event: GiftCelebrationEvent) {
    this.clearTimers();
    const spec = resolveGiftAnimationSpec(event);
    this.active = event;
    this.activeSpec = spec;
    this.isTransitioning = false;
    this.emit();

    const durationMs = this.computeDurationMs(spec);
    this.activeTimerId = window.setTimeout(() => {
      this.dismissCurrent();
    }, durationMs);
  }

  private insertByPriority(event: GiftCelebrationEvent) {
    const incomingPriority = resolveGiftAnimationSpec(event).priority;
    // Preserve strict FIFO ordering among gifts of equal or higher priority
    let insertAt = this.queue.length;
    for (let i = 0; i < this.queue.length; i += 1) {
      const existingPriority = resolveGiftAnimationSpec(this.queue[i]).priority;
      if (incomingPriority > existingPriority) {
        insertAt = i;
        break;
      }
    }
    this.queue.splice(insertAt, 0, event);
  }

  public enqueue(event: GiftCelebrationEvent): void {
    // Guarantee non-overlapping display: only start immediately when idle and not mid-reset
    if (!this.active && !this.isTransitioning) {
      this.startPlayback(event);
      return;
    }
    this.insertByPriority(event);
    this.emit();
  }

  public dismissCurrent(): void {
    this.clearTimers();
    if (!this.active && this.queue.length === 0) {
      this.isTransitioning = false;
      this.emit();
      return;
    }

    this.active = null;
    this.activeSpec = null;

    if (this.queue.length === 0) {
      this.isTransitioning = false;
      this.emit();
      return;
    }

    // Brief reset gap ensures clean DOM unmount so CSS keyframe animations restart fresh
    this.isTransitioning = true;
    this.emit();

    this.gapTimerId = window.setTimeout(() => {
      this.gapTimerId = null;
      this.isTransitioning = false;
      const next = this.queue.shift();
      if (next) {
        this.startPlayback(next);
      } else {
        this.emit();
      }
    }, INTER_GIFT_GAP_MS);
  }

  public clearAll(): void {
    this.clearTimers();
    this.active = null;
    this.activeSpec = null;
    this.queue = [];
    this.isTransitioning = false;
    this.emit();
  }

  public setPowerSaving(enabled: boolean): void {
    if (this.isPowerSaving === enabled) return;
    this.isPowerSaving = enabled;
    this.emit();
  }

  public getSnapshot = (): GiftAnimationQueueSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}

export const giftAnimationEngine = new GiftAnimationEngine();

export function useGiftAnimationQueue(): GiftAnimationQueueSnapshot {
  return useSyncExternalStore(
    giftAnimationEngine.subscribe,
    giftAnimationEngine.getSnapshot,
    giftAnimationEngine.getSnapshot
  );
}

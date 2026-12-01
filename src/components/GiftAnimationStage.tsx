import React from 'react';
import { GiftCelebrationEvent } from '../types/tiknp';
import { getRarityColor } from '../data/seedData';
import { resolveGiftAnimationSpec } from '../engine/GiftAnimationEngine';
import { translateRarity, useTikNpI18n } from '../i18n/translations';

interface StageVisualProfile {
  gradient: string;
  borderGlow: string;
  accentHex: string;
  particleEmojis: string[];
}

const STAGE_PROFILES: Record<string, StageVisualProfile> = {
  g_chiya: {
    gradient: 'from-[#3B1E0E] via-[#1E110B] to-[#0D0807]',
    borderGlow: 'rgba(245, 158, 11, 0.65)',
    accentHex: '#F59E0B',
    particleEmojis: ['♨️', '✨', '🫖', '🌿'],
  },
  g_momo: {
    gradient: 'from-[#3E1A0E] via-[#22100B] to-[#0F0807]',
    borderGlow: 'rgba(255, 123, 84, 0.68)',
    accentHex: '#FF7B54',
    particleEmojis: ['🥟', '🌶️', '💨', '✨'],
  },
  g_rose: {
    gradient: 'from-[#4A0E27] via-[#240B1A] to-[#0E0710]',
    borderGlow: 'rgba(242, 56, 104, 0.72)',
    accentHex: '#F23868',
    particleEmojis: ['🌺', '🌸', '🥀', '✨'],
  },
  g_selroti: {
    gradient: 'from-[#422607] via-[#221506] to-[#0E0906]',
    borderGlow: 'rgba(255, 209, 102, 0.72)',
    accentHex: '#FFD166',
    particleEmojis: ['✨', '🌟', '🍯', '🎉'],
  },
  g_laphing: {
    gradient: 'from-[#4C0D0D] via-[#250A0A] to-[#100608]',
    borderGlow: 'rgba(239, 68, 68, 0.78)',
    accentHex: '#EF4444',
    particleEmojis: ['🔥', '💥', '🌶️', '⚡'],
  },
  g_marigold: {
    gradient: 'from-[#472905] via-[#281806] to-[#110B05]',
    borderGlow: 'rgba(251, 191, 36, 0.75)',
    accentHex: '#FBBF24',
    particleEmojis: ['🌼', '🏵️', '🪔', '✨'],
  },
  g_khukuri: {
    gradient: 'from-[#1B2738] via-[#101723] to-[#080B12]',
    borderGlow: 'rgba(56, 189, 248, 0.75)',
    accentHex: '#38BDF8',
    particleEmojis: ['⚡', '🗡️', '🛡️', '✨'],
  },
  g_dhaka: {
    gradient: 'from-[#3B1246] via-[#210D2C] to-[#0C0714]',
    borderGlow: 'rgba(255, 209, 102, 0.78)',
    accentHex: '#FFD166',
    particleEmojis: ['💎', '✨', '👑', '🎊'],
  },
  g_lantern: {
    gradient: 'from-[#441E08] via-[#231209] to-[#0E0808]',
    borderGlow: 'rgba(251, 146, 60, 0.8)',
    accentHex: '#FB923C',
    particleEmojis: ['🏮', '🕯️', '✨', '🪔'],
  },
  g_sarangi: {
    gradient: 'from-[#31174E] via-[#1C0E2E] to-[#0B0714]',
    borderGlow: 'rgba(167, 139, 250, 0.82)',
    accentHex: '#A78BFA',
    particleEmojis: ['🎶', '🎵', '🎼', '✨'],
  },
  g_yacht: {
    gradient: 'from-[#0A304A] via-[#0B1E30] to-[#060C16]',
    borderGlow: 'rgba(37, 244, 238, 0.8)',
    accentHex: '#25F4EE',
    particleEmojis: ['🌊', '🐬', '✨', '💦'],
  },
  g_supercar: {
    gradient: 'from-[#320D4F] via-[#1B0930] to-[#080512]',
    borderGlow: 'rgba(192, 132, 252, 0.85)',
    accentHex: '#C084FC',
    particleEmojis: ['⚡', '💨', '🔥', '🏁'],
  },
  g_palace: {
    gradient: 'from-[#421B0D] via-[#26101B] to-[#0C0712]',
    borderGlow: 'rgba(255, 209, 102, 0.88)',
    accentHex: '#FFD166',
    particleEmojis: ['🎆', '🎇', '✨', '👑'],
  },
  g_everest: {
    gradient: 'from-[#0F3154] via-[#101E38] to-[#070B16]',
    borderGlow: 'rgba(56, 189, 248, 0.9)',
    accentHex: '#38BDF8',
    particleEmojis: ['❄️', '⚡', '👑', '🏔️'],
  },
  g_galaxy: {
    gradient: 'from-[#2A0E5C] via-[#120A2E] to-[#05030D]',
    borderGlow: 'rgba(168, 85, 247, 0.92)',
    accentHex: '#A855F7',
    particleEmojis: ['🪐', '🌠', '⭐', '✨'],
  },
};

export function getStageProfile(giftId?: string): StageVisualProfile {
  return (
    (giftId && STAGE_PROFILES[giftId]) || {
      gradient: 'from-[#2A1848] via-[#150E26] to-[#0B0714]',
      borderGlow: 'rgba(242, 56, 104, 0.72)',
      accentHex: '#F23868',
      particleEmojis: ['✨', '🎉', '💫', '🎊'],
    }
  );
}

export const GiftAnimationStage: React.FC<{
  celebration: GiftCelebrationEvent;
}> = ({ celebration }) => {
  const { t } = useTikNpI18n();
  const profile = getStageProfile(celebration.giftId);
  const spec = resolveGiftAnimationSpec(celebration);
  const rarityLabel = celebration.rarity
    ? translateRarity(celebration.rarity, t)
    : celebration.isPremium
      ? t.rarityEpic
      : t.rarityCommon;
  const rarityColor = celebration.rarity
    ? getRarityColor(celebration.rarity)
    : profile.accentHex;

  // Package parade choreography driven dynamically by GiftAnimationEngine spec
  if (celebration.isPackage && celebration.packageEmojis && celebration.packageEmojis.length > 0) {
    return (
      <div
        key={celebration.id}
        data-gift-anim={spec.id}
        className="relative h-40 w-full flex items-center justify-center overflow-hidden rounded-2xl bg-black/35 border border-white/10"
      >
        <svg viewBox="0 0 220 140" className="absolute inset-0 w-full h-full opacity-55" aria-hidden="true">
          <ellipse
            cx="110"
            cy="72"
            rx="84"
            ry="34"
            fill="none"
            stroke="#FFD166"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle cx="110" cy="72" r="46" fill="none" stroke="#F23868" strokeWidth="1" strokeOpacity="0.45" />
        </svg>

        <div
          className="absolute w-28 h-28 rounded-full blur-2xl opacity-55"
          style={{ background: 'radial-gradient(circle, #FFD166 0%, #F23868 65%, transparent 100%)' }}
        />

        <span className={`${spec.secondaryClass} absolute top-3 left-4 text-xl`}>🎆</span>
        <span className={`${spec.secondaryClass} absolute bottom-3 right-5 text-xl`} style={{ animationDelay: '360ms' }}>
          🎇
        </span>

        <div className="relative z-10 flex items-center justify-center gap-3 px-4">
          {celebration.packageEmojis.map((emoji, idx) => (
            <div
              key={`${emoji}-${idx}`}
              className={`${spec.primaryClass} flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 border border-[#FFD166]/45 shadow-xl text-4xl`}
              style={{ animationDelay: `${idx * 160}ms` }}
            >
              {emoji}
            </div>
          ))}
        </div>

        <span
          className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border"
          style={{
            backgroundColor: `${rarityColor}25`,
            borderColor: `${rarityColor}70`,
            color: rarityColor,
          }}
        >
          {rarityLabel}
        </span>
      </div>
    );
  }

  const gid = celebration.giftId;

  return (
    <div
      key={celebration.id}
      data-gift-anim={spec.id}
      className="relative h-40 w-full flex items-center justify-center overflow-hidden rounded-2xl bg-black/35 border border-white/10"
    >
      {/* Ambient Stage Aura */}
      <div
        className="absolute w-32 h-32 rounded-full blur-2xl opacity-55"
        style={{
          background: `radial-gradient(circle, ${profile.accentHex} 0%, transparent 72%)`,
        }}
      />

      {/* Rarity Corner Chip */}
      <span
        className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border"
        style={{
          backgroundColor: `${rarityColor}25`,
          borderColor: `${rarityColor}70`,
          color: rarityColor,
        }}
      >
        {rarityLabel}
      </span>

      {/* Optional Expanding Shockwave Ring from engine spec */}
      {spec.ringClass && gid !== 'g_sarangi' && (
        <div
          className={`${spec.ringClass} absolute w-24 h-24 rounded-full border-2`}
          style={{ borderColor: `${profile.accentHex}B8` }}
        />
      )}

      {/* Bespoke Ambient Scenery & Secondary Particles by Gift Type */}
      {gid === 'g_selroti' && (
        <svg viewBox="0 0 160 160" className="animate-spin-slow absolute w-36 h-36 opacity-45" aria-hidden="true">
          <circle cx="80" cy="80" r="64" fill="none" stroke="#FFD166" strokeWidth="2" strokeDasharray="10 8" />
          <circle cx="80" cy="80" r="46" fill="none" stroke="#FF7B54" strokeWidth="1.5" strokeDasharray="5 6" />
        </svg>
      )}

      {gid === 'g_sarangi' && (
        <>
          <div className={`${spec.secondaryClass} absolute w-20 h-20 rounded-full border-2 border-[#A78BFA]/75`} />
          <div
            className={`${spec.secondaryClass} absolute w-20 h-20 rounded-full border-2 border-[#FFD166]/65`}
            style={{ animationDelay: '600ms' }}
          />
          <span className={`${spec.accentClass ?? spec.secondaryClass} absolute left-[26%] bottom-8 text-xl`}>
            🎶
          </span>
          <span
            className={`${spec.accentClass ?? spec.secondaryClass} absolute right-[24%] bottom-10 text-xl`}
            style={{ animationDelay: '500ms' }}
          >
            🎵
          </span>
        </>
      )}

      {gid === 'g_yacht' && (
        <svg
          viewBox="0 0 240 60"
          className="absolute bottom-0 inset-x-0 w-full h-14 opacity-75"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 32 Q30 16 60 32 T120 32 T180 32 T240 32 L240 60 L0 60 Z"
            fill="#25F4EE"
            fillOpacity="0.28"
          />
          <path
            d="M0 40 Q30 26 60 40 T120 40 T180 40 T240 40 L240 60 L0 60 Z"
            fill="#38BDF8"
            fillOpacity="0.35"
          />
        </svg>
      )}

      {gid === 'g_supercar' && (
        <>
          <div
            className={`${spec.secondaryClass} absolute top-1/3 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#25F4EE] to-transparent`}
          />
          <div
            className={`${spec.secondaryClass} absolute top-2/3 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#F23868] to-transparent`}
            style={{ animationDelay: '350ms' }}
          />
          <span className={`${spec.accentClass ?? 'gift-steam-rise'} absolute left-[20%] bottom-6 text-xl`}>💨</span>
          <span
            className={`${spec.accentClass ?? 'gift-steam-rise'} absolute right-[20%] top-8 text-lg`}
            style={{ animationDelay: '220ms' }}
          >
            ⚡
          </span>
        </>
      )}

      {gid === 'g_khukuri' && (
        <>
          <span className={`${spec.secondaryClass} absolute z-20 text-5xl opacity-90`}>🗡️</span>
          <span className={`${spec.accentClass ?? 'gift-steam-rise'} absolute bottom-3 right-[24%] text-lg`}>⚡</span>
        </>
      )}

      {gid === 'g_lantern' && (
        <>
          <span
            className={`${spec.primaryClass} absolute left-[18%] bottom-4 text-3xl opacity-85`}
            style={{ animationDelay: '200ms' }}
          >
            🏮
          </span>
          <span
            className={`${spec.primaryClass} absolute right-[18%] bottom-6 text-3xl opacity-85`}
            style={{ animationDelay: '550ms' }}
          >
            🏮
          </span>
          <span className={`${spec.secondaryClass} absolute left-[48%] top-8 text-base`}>🕯️</span>
        </>
      )}

      {gid === 'g_galaxy' && (
        <>
          <div className={`${spec.secondaryClass} absolute w-32 h-32 flex items-center justify-between pointer-events-none`}>
            <span className="text-xl">🪐</span>
            <span className="text-xl">🌠</span>
          </div>
          <svg viewBox="0 0 180 140" className={`${spec.secondaryClass} absolute w-36 h-36 opacity-55`} aria-hidden="true">
            <circle cx="90" cy="70" r="56" fill="none" stroke="#A855F7" strokeWidth="1.5" strokeDasharray="8 6" />
            <circle cx="90" cy="70" r="38" fill="none" stroke="#25F4EE" strokeWidth="1.2" strokeDasharray="4 6" />
          </svg>
        </>
      )}

      {/* Dynamic Secondary Particle Stream driven by GiftAnimationEngine spec */}
      {gid !== 'g_sarangi' &&
        gid !== 'g_supercar' &&
        gid !== 'g_khukuri' &&
        gid !== 'g_lantern' &&
        gid !== 'g_galaxy' &&
        profile.particleEmojis.map((particle, idx) => (
          <span
            key={`${spec.id}-p-${idx}`}
            className={`${spec.secondaryClass} absolute text-lg`}
            style={{
              left: `${16 + idx * 21}%`,
              top: gid === 'g_rose' || gid === 'g_marigold' || gid === 'g_everest' ? '8%' : idx % 2 === 0 ? '26%' : '18%',
              animationDelay: `${idx * 280}ms`,
            }}
          >
            {particle}
          </span>
        ))}

      {/* Primary Hero Gift Subject with Injected CSS Animation Class */}
      {gid === 'g_marigold' ? (
        <div
          className={`${spec.primaryClass} relative z-10 flex items-center gap-1 text-5xl`}
          style={{ filter: `drop-shadow(0 12px 24px ${profile.borderGlow})` }}
        >
          <span>🌼</span>
          <span className="text-6xl">🌼</span>
          <span>🌼</span>
        </div>
      ) : gid === 'g_everest' ? (
        <div className="relative z-10 flex flex-col items-center">
          <span className={`${spec.accentClass ?? 'gift-crown-drop'} text-2xl -mb-2`}>👑</span>
          <span
            className={`${spec.primaryClass} text-6xl`}
            style={{ filter: `drop-shadow(0 14px 30px ${profile.borderGlow})` }}
          >
            🏔️
          </span>
        </div>
      ) : (
        <div
          className={`${spec.primaryClass} relative z-10 text-6xl`}
          style={{ filter: `drop-shadow(0 12px 24px ${profile.borderGlow})` }}
        >
          {celebration.giftEmoji}
        </div>
      )}
    </div>
  );
};

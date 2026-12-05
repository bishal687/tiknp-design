import React, { useMemo, useState } from 'react';
import { Calendar, Check, ChevronDown, Palette, Sparkles, X } from 'lucide-react';
import { TikNpThemeMode } from '../types/tiknp';
import { useTikNp } from '../context/TikNpContext';
import { formatT, useTikNpI18n } from '../i18n/translations';
import {
  playGiftCelebrationSfx,
  triggerHaptic,
  triggerNepaliFolkHaptic,
} from '../services/tiknpEffects';
import { getDynamicFestiveGreeting } from '../utils/nepaliCalendar';
import { generateDhakaPatternDataUri } from '../utils/nepaliPatterns';

export interface FestiveHeaderProps {
  onOpenFestivals?: () => void;
  referenceDate?: Date;
  className?: string;
}

export const FestiveHeader: React.FC<FestiveHeaderProps> = ({
  onOpenFestivals,
  referenceDate,
  className = '',
}) => {
  const { preferences, setThemeMode, showMessage } = useTikNp();
  const { t, locale, isNe } = useTikNpI18n();
  const [isMinimized, setIsMinimized] = useState(false);

  const greeting = useMemo(
    () => getDynamicFestiveGreeting(locale, referenceDate),
    [locale, referenceDate]
  );

  const dhakaOverlayUri = useMemo(
    () =>
      generateDhakaPatternDataUri({
        size: 44,
        primaryColor: greeting.festival.palette.maroon,
        accentColor: greeting.festival.palette.mustard,
        secondaryColor: greeting.festival.palette.green,
        opacity: 0.16,
        variant: 'festive',
      }),
    [greeting.festival.palette]
  );

  const isFestiveThemeActive = preferences.themeKey === TikNpThemeMode.NEPALI_FESTIVE;

  const handleOpenFestivals = () => {
    triggerNepaliFolkHaptic(greeting.festival.folkBeatId, preferences.hapticsEnabled);
    onOpenFestivals?.();
  };

  const handleToggleFestiveTheme = () => {
    if (isFestiveThemeActive) {
      triggerHaptic('tap', preferences.hapticsEnabled);
      setThemeMode(TikNpThemeMode.DARK);
      showMessage(t.festiveThemeRevertedToast);
    } else {
      triggerNepaliFolkHaptic('festive_celebrate', preferences.hapticsEnabled);
      playGiftCelebrationSfx(
        greeting.festival.recommendedGiftId,
        'Rare',
        preferences.soundEffectsEnabled
      );
      setThemeMode(TikNpThemeMode.NEPALI_FESTIVE);
      showMessage(
        formatT(t.festiveThemeAppliedToast, {
          festival: isNe ? greeting.festival.nameNe : greeting.festival.nameEn,
        })
      );
    }
  };

  if (isMinimized) {
    return (
      <div
        className={`relative z-[var(--z-sticky)] w-full shrink-0 px-3 py-1.5 flex items-center justify-between border-b border-[#eab308]/25 bg-[#240a13]/82 backdrop-blur-md ${className}`}
        style={{ backgroundImage: dhakaOverlayUri, backgroundRepeat: 'repeat' }}
      >
        <button
          type="button"
          onClick={() => {
            triggerHaptic('tap', preferences.hapticsEnabled);
            setIsMinimized(false);
          }}
          className="inline-flex items-center gap-2 min-h-[36px] text-xs font-bold text-[#FEF6E4] hover:text-[#EAB308] transition-colors cursor-pointer truncate"
        >
          <Sparkles size={14} className="text-[#EAB308] shrink-0" />
          <span className="truncate">{greeting.headline}</span>
          <ChevronDown size={14} className="text-[#DEC3A8] shrink-0" />
        </button>

        {onOpenFestivals && (
          <button
            type="button"
            onClick={handleOpenFestivals}
            className="min-h-[36px] px-2.5 text-[11px] font-bold text-[#EAB308] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.feedFestivalsTab}
          </button>
        )}
      </div>
    );
  }

  return (
    <header
      aria-label={t.festiveModuleTitle}
      className={`relative z-[var(--z-sticky)] w-full shrink-0 border-b border-[#eab308]/25 text-[#FEF6E4] overflow-hidden backdrop-blur-md ${className}`}
      style={{
        backgroundColor: 'rgba(39, 12, 21, 0.80)',
        backgroundImage: `${dhakaOverlayUri}, linear-gradient(105deg, ${greeting.festival.palette.maroon}a8 0%, rgba(39, 12, 21, 0.82) 58%, rgba(24, 140, 72, 0.22) 100%)`,
        backgroundRepeat: 'repeat, no-repeat',
      }}
    >
      <div className="max-w-[1180px] mx-auto px-3 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={handleOpenFestivals}
          className="min-w-0 flex-1 flex items-center gap-2.5 text-left min-h-[40px] cursor-pointer group"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#5e1328] border border-[#eab308]/55 flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
          >
            <Sparkles size={15} className="text-[#EAB308]" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="font-display text-xs sm:text-sm font-extrabold text-[#FEF6E4] group-hover:text-[#EAB308] transition-colors truncate">
              {greeting.headline}
            </div>
            <div className="text-[11px] text-[#DEC3A8] truncate">
              {greeting.subline}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenFestivals && (
            <button
              type="button"
              onClick={handleOpenFestivals}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#1b070e]/75 border border-[#5c2234] hover:border-[#EAB308] text-xs font-bold text-[#FEF6E4] whitespace-nowrap cursor-pointer transition-colors"
            >
              <Calendar size={13} className="text-[#EAB308]" />
              <span>{t.feedFestivalsTab}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleFestiveTheme}
            aria-pressed={isFestiveThemeActive}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
              isFestiveThemeActive
                ? 'bg-[#188c48] text-white border border-[#22c55e]/60 shadow-[0_6px_16px_rgba(24,140,72,0.35)]'
                : 'bg-[#eab308] text-[#1b070e] border border-[#fde047]/60 hover:bg-[#facc15] shadow-[0_6px_16px_rgba(234,179,8,0.25)]'
            }`}
          >
            {isFestiveThemeActive ? <Check size={13} /> : <Palette size={13} />}
            <span className="hidden xs:inline sm:inline">
              {isFestiveThemeActive ? t.festiveThemeActive : t.festiveApplyTheme}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap', preferences.hapticsEnabled);
              setIsMinimized(true);
            }}
            aria-label={t.festiveHeaderHideAria}
            title={t.festiveHeaderHideAria}
            className="md:hidden w-10 h-10 rounded-xl bg-[#1b070e]/60 border border-[#5c2234] text-[#DEC3A8] hover:text-[#FEF6E4] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </header>
  );
};

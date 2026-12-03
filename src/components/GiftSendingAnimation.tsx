import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { AutonomousGiftSendSuccessEvent } from '../types/tiknp';
import { generateDhakaPatternDataUri } from '../utils/nepaliPatterns';
import { formatT, useTikNpI18n } from '../i18n/translations';

/**
 * Traditional Nepali Dhaka weave palette:
 * - Crimson Maroon (#9e1b32 / #b91c3c)
 * - Mustard Gold (#eab308 / #ffd166)
 * - Forest Green (#188c48 / #22c55e)
 * - Cotton Ivory (#fef6e4)
 */
const DHAKA_PARTICLE_COLORS = [
  '#b91c3c',
  '#eab308',
  '#188c48',
  '#fef6e4',
  '#9e1b32',
  '#ffd166',
] as const;

interface DhakaParticle {
  id: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
  shape: 'diamond' | 'dot';
  delay: number;
  duration: number;
  rotateTo: number;
}

function buildDhakaParticles(seed: number): DhakaParticle[] {
  const count = 20;
  const particles: DhakaParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    // Deterministic radial-upward arc spread
    const pseudo = ((seed * 31 + i * 73) % 997) / 997;
    const angle = -Math.PI + (i / (count - 1)) * Math.PI + (pseudo - 0.5) * 0.28;
    const radius = 64 + ((seed + i * 19) % 72);
    particles.push({
      id: i,
      startX: (pseudo - 0.5) * 44,
      startY: 8 + (i % 3) * 4,
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * (radius * 0.65) - 22,
      size: i % 3 === 0 ? 9 : 6,
      color: DHAKA_PARTICLE_COLORS[i % DHAKA_PARTICLE_COLORS.length],
      shape: i % 2 === 0 ? 'diamond' : 'dot',
      delay: (i % 5) * 0.035,
      duration: 1.25 + (i % 4) * 0.14,
      rotateTo: i % 2 === 0 ? 45 + (i % 3) * 45 : 0,
    });
  }
  return particles;
}

export const GiftSendingAnimation: React.FC<{
  event: AutonomousGiftSendSuccessEvent | null;
  onComplete: () => void;
}> = ({ event, onComplete }) => {
  const { t } = useTikNpI18n();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [event, onComplete]);

  const dhakaPatternBg = useMemo(
    () =>
      generateDhakaPatternDataUri({
        size: 44,
        primaryColor: '#b91c3c',
        accentColor: '#eab308',
        secondaryColor: '#188c48',
        opacity: 0.16,
        variant: 'festive',
      }),
    []
  );

  const particles = useMemo(
    () => (event ? buildDhakaParticles(event.id) : []),
    [event]
  );

  if (typeof document === 'undefined') return null;

  const content = (
    <AnimatePresence>
      {event && (
        <motion.div
          key={event.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          data-dhaka-send-animation="active"
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-14 z-[115] flex flex-col items-center justify-start px-4"
        >
          <div className="relative flex flex-col items-center">
            {/* Subtle Dhaka-Palette Send-Success Particle Burst */}
            {!prefersReducedMotion && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                {particles.map((p) => (
                  <motion.span
                    key={p.id}
                    initial={{
                      opacity: 0,
                      x: p.startX,
                      y: p.startY,
                      scale: 0.4,
                      rotate: p.shape === 'diamond' ? 45 : 0,
                    }}
                    animate={{
                      opacity: [0, 0.92, 0.78, 0],
                      x: p.startX + p.dx,
                      y: p.startY + p.dy,
                      scale: [0.45, 1.05, 0.7],
                      rotate: p.rotateTo,
                    }}
                    transition={{
                      duration: p.duration,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      position: 'absolute',
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.color,
                      borderRadius: p.shape === 'dot' ? '9999px' : '2px',
                      boxShadow: `0 0 8px ${p.color}55`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Compact Dhaka-Woven Send-Success Card */}
            <motion.button
              type="button"
              onClick={onComplete}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{
                backgroundImage: `${dhakaPatternBg}, linear-gradient(135deg, rgba(27, 7, 14, 0.94), rgba(39, 12, 21, 0.94))`,
                backgroundSize: '44px 44px, cover',
                borderColor: 'rgba(234, 179, 8, 0.45)',
              }}
              className="pointer-events-auto relative flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-[0_12px_32px_rgba(27,7,14,0.55)] text-left max-w-sm cursor-pointer"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border"
                style={{
                  backgroundColor: 'rgba(158, 27, 50, 0.38)',
                  borderColor: 'rgba(234, 179, 8, 0.42)',
                }}
              >
                <span>{event.giftEmoji}</span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#fef6e4]">
                  <CheckCircle2 size={13} className="text-[#188c48] shrink-0" />
                  <span className="truncate">{t.autoGiftSendAnimTitle}</span>
                  <Sparkles size={11} className="text-[#eab308] shrink-0" />
                </div>
                <div className="text-[11px] font-medium text-[#dec3a8] truncate font-mono-num tabular-nums">
                  {formatT(t.autoGiftSendAnimSub, {
                    gift:
                      event.quantity > 1
                        ? `${event.giftName} ×${event.quantity}`
                        : event.giftName,
                    username: event.recipientUsername,
                    coins: event.totalCoins.toLocaleString(),
                  })}
                </div>
              </div>
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
};

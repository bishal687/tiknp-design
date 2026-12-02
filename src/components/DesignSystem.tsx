import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Info, RefreshCw, Sparkles, WifiOff, X } from 'lucide-react';
import { useTikNpI18n } from '../i18n/translations';

export const TikNpCard: React.FC<{
  level?: 1 | 2 | 3 | 4 | 5;
  interactive?: boolean;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ level = 1, interactive = false, className = '', onClick, children }) => {
  const surfaceClass = `tiknp-surface-${level}`;
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`rounded-2xl ${surfaceClass} ${
        interactive ? 'card-3d cursor-pointer hover:border-[var(--accent)]/60' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const TikNpButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'cyan';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...rest }) => {
  const sizeCls =
    size === 'sm'
      ? 'min-h-[36px] px-3 py-1.5 text-xs'
      : size === 'lg'
        ? 'min-h-[48px] px-6 py-3 text-sm'
        : 'min-h-[44px] px-4 py-2 text-xs';

  const variantCls =
    variant === 'primary'
      ? 'bg-gradient-to-r from-[#F23868] to-[#FF3158] text-white btn-3d font-bold'
      : variant === 'cyan'
        ? 'bg-[#25F4EE] text-[#0B0C10] font-extrabold hover:opacity-90'
        : variant === 'danger'
          ? 'bg-[#EF4444] text-white font-bold hover:opacity-90'
          : variant === 'ghost'
            ? 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] font-semibold'
            : 'bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent)]/60 font-semibold';

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizeCls} ${variantCls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const TikNpTabs: React.FC<{
  tabs: { id: string; label: string; badge?: string | number; icon?: React.ReactNode }[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, activeId, onChange, className = '' }) => (
  <div
    className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] ${className}`}
    role="tablist"
  >
    {tabs.map((tab) => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            active
              ? 'bg-gradient-to-r from-[#F23868] to-[#B388FF] text-white shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
          }`}
        >
          {tab.icon}
          <span>{tab.label}</span>
          {tab.badge !== undefined && (
            <span
              className={`px-1.5 py-0.5 rounded-full font-mono-num text-[10px] font-bold ${
                active ? 'bg-black/25 text-white' : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
              }`}
            >
              {tab.badge}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export const TikNpSectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, badge, action }) => (
  <div className="flex items-start justify-between gap-3 flex-wrap">
    <div className="min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
          {title}
        </h2>
        {badge && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#25F4EE]/15 text-[#25F4EE] border border-[#25F4EE]/35">
            {badge}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const TikNpSkeleton: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div className={`rounded-2xl skeleton-3d ${className}`} aria-hidden="true" />
);

export const TikNpStatusBanner: React.FC<{
  tone: 'preview' | 'offline' | 'error' | 'info' | 'warning';
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}> = ({ tone, message, onRetry, retryLabel, className = '' }) => {
  const { t } = useTikNpI18n();
  const styles: Record<typeof tone, string> = {
    preview: 'border-[#B388FF]/40 bg-[#B388FF]/10 text-[var(--text-primary)]',
    offline: 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[var(--text-primary)]',
    error: 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[var(--text-primary)]',
    warning: 'border-[#FFD166]/45 bg-[#FFD166]/12 text-[var(--text-primary)]',
    info: 'border-[#25F4EE]/40 bg-[#25F4EE]/10 text-[var(--text-primary)]',
  };

  const Icon =
    tone === 'offline'
      ? WifiOff
      : tone === 'error' || tone === 'warning'
        ? AlertTriangle
        : tone === 'preview'
          ? Sparkles
          : Info;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border text-xs ${styles[tone]} ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon size={15} className="shrink-0 opacity-90" />
        <span className="font-medium leading-snug">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[11px] font-bold shrink-0 cursor-pointer"
        >
          <RefreshCw size={12} />
          <span>{retryLabel ?? t.retryBtn}</span>
        </button>
      )}
    </div>
  );
};

export const TikNpMetricTile: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  accentColor?: string;
}> = ({ label, value, hint, accentColor }) => (
  <TikNpCard level={2} className="p-3.5">
    <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{label}</div>
    <div
      className="font-mono-num text-lg sm:text-xl font-extrabold mt-1 truncate"
      style={accentColor ? { color: accentColor } : undefined}
    >
      {value}
    </div>
    {hint && <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">{hint}</div>}
  </TikNpCard>
);

export const TikNpConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel, cancelLabel, danger = false, onConfirm, onCancel }) => {
  const { t } = useTikNpI18n();
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl tiknp-surface-5 p-5 space-y-4 gift-pop-3d"
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.modalCloseAria}
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{message}</p>
        <div className="flex items-center gap-2 pt-1">
          <TikNpButton variant="secondary" className="flex-1" onClick={onCancel}>
            {cancelLabel ?? t.cancel}
          </TikNpButton>
          <TikNpButton
            variant={danger ? 'danger' : 'primary'}
            className="flex-1"
            onClick={onConfirm}
          >
            {confirmLabel}
          </TikNpButton>
        </div>
      </div>
    </div>,
    document.body
  );
};

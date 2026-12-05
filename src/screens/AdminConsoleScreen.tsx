import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Lock,
  LogOut,
  Radio,
  RefreshCw,
  Server,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { useTikNp } from '../context/TikNpContext';
import { useTikNpI18n } from '../i18n/translations';
import { platformApi } from '../services/platformClient';
import {
  CrystalGlassCard,
  TikNpButton,
  TikNpMetricTile,
  TikNpPageHeader,
  TikNpStatusBanner,
} from '../components/DesignSystem';
import { HealthIndicator, LoadingState } from '../components/StudioPrimitives';

export const AdminConsoleScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { showMessage } = useTikNp();
  const { t } = useTikNpI18n();

  // Memory-only admin bearer token (never stored in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string>('');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof platformApi.adminOverview>> | null>(
    null
  );
  const [loadingOverview, setLoadingOverview] = useState(false);

  const checkStatus = async (tokenToUse?: string) => {
    try {
      const st = await platformApi.adminStatus(tokenToUse);
      setConfigured(st.configured);
      if (st.authenticated && tokenToUse) {
        await refreshOverview(tokenToUse);
      }
    } catch {
      setConfigured(false);
    }
  };

  const refreshOverview = async (token: string) => {
    setLoadingOverview(true);
    try {
      const data = await platformApi.adminOverview(token);
      setOverview(data);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to fetch admin overview.');
      setAdminToken('');
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    void checkStatus();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res =
        configured === false
          ? await platformApi.adminBootstrap(passcodeInput)
          : await platformApi.adminLogin(passcodeInput);
      setAdminToken(res.token);
      setPasscodeInput('');
      setConfigured(true);
      await refreshOverview(res.token);
      showMessage('Admin session authenticated in memory.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (adminToken) {
      await platformApi.adminLogout(adminToken).catch(() => {});
    }
    setAdminToken('');
    setOverview(null);
    showMessage('Admin session cleared.');
  };

  const toggleFlag = async (key: string, nextValue: boolean) => {
    if (!adminToken) return;
    try {
      await platformApi.adminUpdateFlag(adminToken, key, nextValue);
      await refreshOverview(adminToken);
      showMessage(`Updated flag ${key} -> ${nextValue ? 'ON' : 'OFF'}`);
    } catch (err) {
      showMessage(err instanceof Error ? err.message : 'Flag update failed.');
    }
  };

  return (
    <div className="tiknp-page-container space-y-6">
      <TikNpPageHeader
        onBack={onBack}
        title={t.adminTitle}
        subtitle={t.adminSub}
        actions={
          adminToken ? (
            <>
              <TikNpButton
                size="sm"
                variant="secondary"
                onClick={() => void refreshOverview(adminToken)}
              >
                <RefreshCw size={13} /> Refresh
              </TikNpButton>
              <TikNpButton size="sm" variant="danger" onClick={() => void handleSignOut()}>
                <LogOut size={13} /> Lock Console
              </TikNpButton>
            </>
          ) : undefined
        }
      />

      {!adminToken ? (
        <div className="max-w-md mx-auto pt-4">
          <CrystalGlassCard className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl lg-floating flex items-center justify-center text-[#25F4EE]">
                <Shield size={20} />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  {configured === false ? 'First-Run Admin Setup' : 'Admin Authentication'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {configured === false
                    ? 'Create an initial 8+ char scrypt-hashed admin passcode on the server.'
                    : 'Enter server admin passcode. Session token stays in memory only.'}
                </p>
              </div>
            </div>

            {authError && <TikNpStatusBanner tone="error" message={authError} />}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">
                  Admin Passcode
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-primary)]/70 border border-[var(--border-color)] text-sm focus:outline-none focus:border-[#25F4EE]"
                />
              </div>
              <TikNpButton
                type="submit"
                disabled={submitting || configured === null}
                className="w-full"
              >
                <Lock size={14} />
                {submitting
                  ? 'Verifying...'
                  : configured === false
                    ? 'Bootstrap Admin Passcode'
                    : 'Unlock Admin Console'}
              </TikNpButton>
            </form>
          </CrystalGlassCard>
        </div>
      ) : loadingOverview && !overview ? (
        <LoadingState rows={4} />
      ) : overview ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <TikNpMetricTile
              label="Active LIVE Rooms"
              value={overview.counts.liveRoomsActive}
              hint={`${overview.counts.totalRooms} total registered`}
              accentColor="#FF3158"
            />
            <TikNpMetricTile
              label="Active PK Option B"
              value={overview.counts.activeBattles}
              hint="Cross-room matches"
              accentColor="#B388FF"
            />
            <TikNpMetricTile
              label="Verified Clips"
              value={overview.counts.verifiedRecordings}
              hint="MediaRecorder metadata"
              accentColor="#25F4EE"
            />
            <TikNpMetricTile
              label="Ledger Balanced"
              value={overview.ledger.invariantBalanced ? 'TRUE' : 'CHECK'}
              hint={`${overview.ledger.count} atomic tx`}
              accentColor={overview.ledger.invariantBalanced ? '#22C55E' : '#EF4444'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Infrastructure Health */}
            <div className="p-4 sm:p-5 rounded-3xl lg-primary space-y-3">
              <div className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Server size={15} className="text-[#25F4EE]" /> Infrastructure & Provider Health
              </div>
              <HealthIndicator
                reachable={overview.mediaMtx.reachable}
                label="MediaMTX Control API"
                detail={overview.mediaMtx.detail}
                latencyMs={overview.mediaMtx.latencyMs}
              />
              <HealthIndicator
                reachable={overview.aiConfigured}
                label="Server Gemini AI Gateway"
                detail={
                  overview.aiConfigured
                    ? 'GEMINI_API_KEY configured on server'
                    : 'GEMINI_API_KEY missing on server (AI routes return 503)'
                }
              />
              <div className="p-3 rounded-2xl lg-frosted text-xs space-y-1">
                <div className="font-bold text-[#FFD166]">Financial Policy Guardrails</div>
                <div className="text-[var(--text-secondary)]">
                  Coin Purchase Fee: <strong className="font-mono-num text-[var(--text-primary)]">10%</strong> · Proposed 20% Rule:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {overview.financialPolicy.twentyPercentRuleStatus}
                  </strong>
                </div>
              </div>
            </div>

            {/* Feature Flag Switchboard */}
            <div className="p-4 sm:p-5 rounded-3xl lg-primary space-y-3">
              <div className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <SlidersHorizontal size={15} className="text-[#F23868]" /> Feature Flags Registry
              </div>
              <div className="divide-y divide-[var(--border-color)] max-h-72 overflow-y-auto pr-1">
                {overview.flags.map((flag) => (
                  <label
                    key={flag.key}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {flag.label}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {flag.key} · {flag.environmentScope}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={flag.enabled}
                      onChange={(e) => void toggleFlag(flag.key, e.target.checked)}
                      className="w-4 h-4 accent-[#25F4EE] shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Domain Audit Log */}
          <div className="p-4 sm:p-5 rounded-3xl lg-primary space-y-3">
            <div className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Activity size={15} className="text-[#B388FF]" /> Recent Server Domain & Audit Events
            </div>
            {overview.domainEvents.length === 0 ? (
              <div className="text-xs text-[var(--text-secondary)]">No recent events recorded yet.</div>
            ) : (
              <div className="divide-y divide-[var(--border-color)] max-h-60 overflow-y-auto text-xs">
                {overview.domainEvents.map((ev) => (
                  <div key={ev.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 size={13} className="text-[#25F4EE] shrink-0" />
                      <span className="font-bold text-[var(--text-primary)] truncate">{ev.type}</span>
                      <span className="text-[var(--text-secondary)] truncate">
                        ({ev.aggregateId}) by @{ev.actor}
                      </span>
                    </div>
                    <span className="font-mono-num text-[10px] text-[var(--text-secondary)] shrink-0">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

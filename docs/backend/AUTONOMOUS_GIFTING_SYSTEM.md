# TikNP Autonomous Gifting System — Backend Schema & Cron Dispatch Architecture

## 1. Overview

The **TikNP Autonomous Gifting System** automates date-based virtual gift dispatching across both the **Gregorian (AD)** calendar and the Nepali **Bikram Sambat (BS)** festival calendar in `Asia/Kathmandu` (NPT, `UTC+05:45`). Users configure recurring or one-time gift schedules for favorite creators (e.g., Dashain blessings, Tihar Deusi-Bhailo drops, creator anniversaries, or monthly appreciation), while the platform simultaneously runs **Seasonal Collection** campaigns that activate festival-gated gifts and trigger bespoke 3D festive animations.

---

## 2. Cron Trigger Topology

The backend scheduler uses distributed Cron triggers synchronized to `Asia/Kathmandu`:

| Cron Schedule | Job Name | Responsibility | Concurrency / Lock |
| :--- | :--- | :--- | :--- |
| `* * * * *` | `dispatch_due_gifts_cron` | Scans due `scheduled_gift_rules` matching the current NPT date/minute window, verifies wallet balance & guardrails, executes atomic coin ledger settlement, and emits WebSocket 3D animation payloads. | Advisory lease + `FOR UPDATE SKIP LOCKED` (batch size 100) |
| `0 0 * * *` | `daily_calendar_sync_cron` | Converts midnight NPT Gregorian date into Bikram Sambat `(bs_year, bs_month_index, bs_day)`, activates/expires `seasonal_gift_campaigns`, and pre-computes `next_trigger_at_utc` for `bs_festival` rules. | Single leader lock (`pg_try_advisory_lock`) |
| `*/15 * * * *` | `retry_dead_letter_cron` | Replays transient `retryable_failed` dispatches using exponential backoff (`1m`, `5m`, `15m`) without risking double-debit via `idempotency_key`. | Row-level status lease |
| `0 */6 * * *` | `low_balance_precheck_cron` | Looks ahead 24h at upcoming rules and queues Khalti/eSewa top-up reminders if `coin_balance < gross_coins + min_reserve_coins`. | Idempotent daily notification key |

---

## 3. Relational Database Schema (PostgreSQL)

### 3.1 `scheduled_gift_rules`
Stores user-defined autonomous gift schedules and calendar trigger metadata.

```sql
CREATE TABLE scheduled_gift_rules (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_user_id           UUID NOT NULL,
  recipient_creator_id     UUID NOT NULL,
  gift_id                  VARCHAR(64) NOT NULL,
  quantity                 INTEGER NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 99),
  title                    VARCHAR(120) NOT NULL,
  personal_note            VARCHAR(280) DEFAULT '',

  -- Calendar & Cron trigger configuration
  trigger_mode             VARCHAR(32) NOT NULL CHECK (
                             trigger_mode IN ('gregorian_date', 'bs_festival', 'creator_anniversary', 'recurring_day')
                           ),
  recurrence               VARCHAR(32) NOT NULL CHECK (
                             recurrence IN ('once', 'monthly', 'yearly', 'festival_yearly')
                           ),
  cron_expression          VARCHAR(64) NOT NULL DEFAULT '15 9 * * *',
  timezone                 VARCHAR(64) NOT NULL DEFAULT 'Asia/Kathmandu',
  target_date_ad           DATE,
  bs_month_index           SMALLINT CHECK (bs_month_index BETWEEN 0 AND 11),
  bs_day                   SMALLINT CHECK (bs_day BETWEEN 1 AND 32),
  festival_id              VARCHAR(64),
  send_time_local          TIME NOT NULL DEFAULT '09:00:00',

  -- Guardrails
  min_reserve_coins        INTEGER NOT NULL DEFAULT 50 CHECK (min_reserve_coins >= 0),
  max_daily_spend_coins    INTEGER NOT NULL DEFAULT 2500 CHECK (max_daily_spend_coins >= 1),
  pause_on_low_balance     BOOLEAN NOT NULL DEFAULT TRUE,
  skip_if_blocked          BOOLEAN NOT NULL DEFAULT TRUE,

  -- Execution cursor & state machine
  status                   VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (
                             status IN ('active', 'paused', 'completed', 'insufficient_balance')
                           ),
  next_trigger_at_utc      TIMESTAMPTZ,
  last_executed_nst_date   DATE,
  execution_count          INTEGER NOT NULL DEFAULT 0,
  total_coins_spent        BIGINT NOT NULL DEFAULT 0,

  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_due_gift_rules
  ON scheduled_gift_rules (status, next_trigger_at_utc)
  WHERE status = 'active';

CREATE INDEX idx_festival_gift_rules
  ON scheduled_gift_rules (festival_id, bs_month_index, bs_day)
  WHERE trigger_mode = 'bs_festival' AND status = 'active';
```

### 3.2 `seasonal_gift_campaigns`
Controls date-driven **Seasonal Collection** availability in `GiftCatalogScreen` and special festive 3D animation overrides in `GiftAnimationEngine`.

```sql
CREATE TABLE seasonal_gift_campaigns (
  id                       VARCHAR(64) PRIMARY KEY,
  festival_id              VARCHAR(64),
  season_name_en           VARCHAR(96) NOT NULL,
  season_name_ne           VARCHAR(96) NOT NULL,
  bs_month_index           SMALLINT NOT NULL CHECK (bs_month_index BETWEEN 0 AND 11),
  bs_start_day             SMALLINT NOT NULL CHECK (bs_start_day BETWEEN 1 AND 32),
  window_days_before       SMALLINT NOT NULL DEFAULT 14,
  window_days_after        SMALLINT NOT NULL DEFAULT 3,
  featured_gift_ids        JSONB NOT NULL DEFAULT '[]'::jsonb,
  festive_beat_id          VARCHAR(32) NOT NULL DEFAULT 'panche_baja',
  animation_trigger_key    VARCHAR(64) NOT NULL DEFAULT 'festive_aura_burst',
  accent_hex               VARCHAR(16) NOT NULL DEFAULT '#FFD166',
  is_active                BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.3 `gift_dispatch_cron_runs`
Audit trail for every Cron sweep tick so operators can monitor latency, throughput, and failure spikes.

```sql
CREATE TABLE gift_dispatch_cron_runs (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name                 VARCHAR(64) NOT NULL,
  scheduled_nst_date       DATE NOT NULL,
  bs_year                  SMALLINT NOT NULL,
  bs_month_index           SMALLINT NOT NULL,
  bs_day                   SMALLINT NOT NULL,
  scanned_count            INTEGER NOT NULL DEFAULT 0,
  executed_count           INTEGER NOT NULL DEFAULT 0,
  skipped_count            INTEGER NOT NULL DEFAULT 0,
  failed_count             INTEGER NOT NULL DEFAULT 0,
  started_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at              TIMESTAMPTZ
);
```

### 3.4 `autonomous_gift_executions`
Immutable idempotent execution log guaranteeing **exactly-once** wallet settlement per `(rule_id, scheduled_nst_date)`.

```sql
CREATE TABLE autonomous_gift_executions (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id                  UUID NOT NULL REFERENCES scheduled_gift_rules(id) ON DELETE CASCADE,
  cron_run_id              UUID REFERENCES gift_dispatch_cron_runs(id),
  idempotency_key          VARCHAR(128) NOT NULL UNIQUE, -- format: "{rule_id}:{YYYY-MM-DD_NST}"
  scheduled_nst_date       DATE NOT NULL,
  status                   VARCHAR(32) NOT NULL CHECK (
                             status IN ('executed', 'skipped_guardrail', 'retryable_failed', 'dead_letter')
                           ),
  reason                   TEXT NOT NULL DEFAULT '',
  gift_id                  VARCHAR(64) NOT NULL,
  quantity                 INTEGER NOT NULL,
  coins_debited            INTEGER NOT NULL DEFAULT 0,
  creator_credited_coins   INTEGER NOT NULL DEFAULT 0,
  platform_fee_coins       INTEGER NOT NULL DEFAULT 0,
  festive_trigger_key      VARCHAR(64),
  retry_count              SMALLINT NOT NULL DEFAULT 0,
  next_retry_at_utc        TIMESTAMPTZ,
  executed_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exec_sender_date
  ON autonomous_gift_executions (rule_id, scheduled_nst_date);
```

### 3.5 `wallet_ledger_entries`
Double-entry accounting table enforcing the canonical TikNP creator/platform split (`70%` Creator / `30%` Platform Pool, or `100%` Creator for `1`-coin micro tips).

```sql
CREATE TABLE wallet_ledger_entries (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id             UUID REFERENCES autonomous_gift_executions(id),
  account_user_id          UUID NOT NULL,
  entry_type               VARCHAR(24) NOT NULL CHECK (
                             entry_type IN ('sender_debit', 'creator_credit', 'platform_fee')
                           ),
  coin_delta               INTEGER NOT NULL,
  balance_after            BIGINT NOT NULL,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Cron Dispatch Execution Pipeline

```text
Cron Tick (* * * * * Asia/Kathmandu)
  │
  ├─► 1. Acquire advisory lease & insert gift_dispatch_cron_runs row
  ├─► 2. Resolve NST date (YYYY-MM-DD) + Bikram Sambat (bs_year, bs_month_index, bs_day)
  ├─► 3. SELECT * FROM scheduled_gift_rules
  │      WHERE status = 'active' AND next_trigger_at_utc <= NOW()
  │      ORDER BY next_trigger_at_utc ASC LIMIT 100 FOR UPDATE SKIP LOCKED
  │
  ├─► 4. Per-Rule Guardrail Pipeline (DB Transaction):
  │      a. Check idempotency_key = "{rule.id}:{nst_date}" not already executed
  │      b. Lookup canonical unit_coin_cost from server catalog (never trust client cost)
  │      c. Verify sender NOT blocked by recipient & sender != recipient
  │      d. Check balance - gross_coins >= min_reserve_coins
  │         └─ If low & pause_on_low_balance -> mark rule 'insufficient_balance'
  │      e. Check daily_auto_spend + gross_coins <= max_daily_spend_coins
  │      f. Execute atomic debit/credit ledger entries (70/30 split)
  │      g. Advance next_trigger_at_utc (once -> 'completed'; monthly/yearly/bs_festival -> next occurrence)
  │
  └─► 5. Post-Commit Side Effects (Outbox / WebSocket Fanout):
         ├─► Push GiftCelebrationEvent with festiveEventId & festiveBeatId
         └─► Client GiftAnimationEngine triggers bespoke 3D choreography + Nepali folk beat haptics
```

---

## 5. Frontend Integration Contract

- **`src/services/giftScheduler.ts` (`GiftScheduler`)**:
  - Mirrors the backend BS/AD seasonal campaign resolver on the client so `GiftCatalogScreen` dynamically filters gifts into a **Seasonal Collection** based on the active date or selected upcoming festival preview.
  - Exposes `previewUpcomingEventGifts(date, limit)` for inspecting upcoming event-based gift dispatches, Bikram Sambat dates, countdowns, and simulated Cron trigger schedules (`cronExpression`, `nextCronRunLabel`).
  - Connects directly to **`src/engine/GiftAnimationEngine.ts`** (`giftAnimationEngine.enqueueFestiveGift`) to launch special festive 3D animation triggers and Nepali folk beat cues.

# TikNP Date-Based Autonomous Gift System — Backend Architecture & Design Analysis

This document specifies the backend architecture, domain schema, dual-calendar scheduler (`Gregorian AD + Bikram Sambat BS`), idempotency guarantees, financial guardrails, REST API contract, and security controls for TikNP's **Date-Based Autonomous Gift System**.

---

## 1. System Objectives & Design Constraints

1. **Zero-Intervention Autonomous Delivery**: Creators and supporters configure date-triggered gifting rules once (for fixed Gregorian dates, monthly/yearly recurrences, creator anniversaries, or Bikram Sambat Nepali cultural festivals such as Dashain, Tihar, Yomari Punhi, Maghe Sankranti, and Holi) and the backend dispatches gifts automatically at the scheduled Nepal Standard Time (`Asia/Kathmandu`, `UTC+05:45`) window.
2. **Dual-Calendar Determinism (AD + Bikram Sambat)**: Cultural festivals move every Gregorian year because they follow the lunar/solar Bikram Sambat calendar. The scheduler evaluates dates against a deterministic BS-to-AD lookup engine (`2075 BS – 2092 BS`) anchored at `2075 Baisakh 1 = 2018-04-14` in NST, preventing off-by-one timezone shifts.
3. **Exactly-Once Financial Execution**: Every rule dispatch produces a deterministic idempotency key (`{ruleId}:{scheduledDateKey}`) backed by a unique constraint and atomic ledger commit so retries, server restarts, or concurrent workers never double-charge a user's coin wallet.
4. **Strict Budget & Reserve Guardrails**: Users define `minReserveCoins`, `maxDailySpendCoins`, and `pauseOnInsufficientCoins`. No autonomous sweep may violate these invariants or create a negative balance.
5. **Server-Authoritative Pricing & Split**: The server resolves gift unit costs from the canonical catalog (`70%` creator net credit / `30%` platform fee) and never trusts client-supplied totals.

---

## 2. High-Level Architecture & Data Flow

```text
+-----------------------+        REST / JSON         +-----------------------------------+
|  TikNP Web / Mobile   | -------------------------> |  Express API Gateway (server.ts)  |
|  AutonomousGifts UI   | <------------------------- |  /api/autonomous-gifts/*          |
+-----------------------+     Rule & Ledger Sync     +-----------------------------------+
            ^                                                         |
            | 3D Celebration / Toast / Ledger                         v
            |                                        +-----------------------------------+
+-----------------------+                            |  Autonomous Evaluation Engine     |
|   Notification &      | <------------------------- |  - NST Date + BS Calendar Matcher |
|   3D Gift Event Bus   |   autonomous_gift.executed |  - Guardrail & Cap Verifier       |
+-----------------------+                            |  - Idempotency Key Claim          |
                                                     +-----------------------------------+
                                                                      |
                                             Atomic Transaction       v
                                                     +-----------------------------------+
                                                     |  Persistent Store / Ledger DB     |
                                                     |  - autonomous_gift_rules          |
                                                     |  - autonomous_gift_executions     |
                                                     |  - wallet_ledger_entries          |
                                                     +-----------------------------------+
```

### Execution Lifecycle
1. **Sweep Trigger**: A periodic worker (`60s` tick in production; `20s` client/API sync in preview, plus on-demand `POST /api/autonomous-gifts/evaluate` for deterministic date simulation) scans `active` rules where `next_trigger_date_iso <= todayNstIso`.
2. **Lock & Claim**: In PostgreSQL, workers claim due rows using `SELECT ... FOR UPDATE SKIP LOCKED` and verify the `idempotency_key = rule_id + ':' + scheduled_date_key` has not already succeeded.
3. **Pre-Flight Guardrails**:
   - Check recipient is not blocked (`skip_if_blocked`) and `sender_user_id !== recipient_creator_id`.
   - Recompute `gross_coins = server_catalog[gift_id].coinCost * quantity`.
   - Verify `wallet.coin_balance - gross_coins >= rule.min_reserve_coins`.
   - Verify `today_auto_spent + gross_coins <= rule.max_daily_spend_coins`.
4. **Atomic Coin Settlement**:
   - Debit `gross_coins` from sender wallet (`wallet_ledger_entries`).
   - Credit `creator_net_coins = round(gross_coins * 0.70)` to creator coin account and `platform_fee_coins = gross_coins - creator_net_coins` to platform ledger.
   - Insert `autonomous_gift_executions` row with `status = 'executed'`.
   - Advance `next_trigger_date_iso` (for `monthly`, `yearly`, or `festival_yearly`) or transition `status = 'completed'` (for `once`).
5. **Post-Commit Fanout**: Emit notification (`NotificationItem`), update live room/supporter leaderboard if recipient is currently LIVE, and push a 3D `GiftCelebrationEvent` (`autonomous_gift.executed`).

---

## 3. Relational Database Schema (Production Target)

### 3.1 `autonomous_gift_rules`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` / `VARCHAR(48)` | Primary Key |
| `owner_user_id` | `VARCHAR(48)` | Indexed; authenticated sender user ID |
| `title` | `VARCHAR(100)` | Human-readable rule label |
| `recipient_creator_id` | `VARCHAR(48)` | Target creator ID |
| `recipient_username` | `VARCHAR(48)` | Normalized lowercase handle |
| `recipient_name` | `VARCHAR(80)` | Display name snapshot |
| `gift_id` | `VARCHAR(32)` | Canonical ID from gift catalog |
| `quantity` | `SMALLINT` | `CHECK (quantity BETWEEN 1 AND 99)` |
| `trigger_mode` | `VARCHAR(24)` | `'gregorian_date' \| 'bs_festival' \| 'creator_anniversary' \| 'recurring_day'` |
| `recurrence` | `VARCHAR(24)` | `'once' \| 'monthly' \| 'yearly' \| 'festival_yearly'` |
| `target_date_iso` | `CHAR(10)` | `YYYY-MM-DD` anchor date |
| `bs_month_index` | `SMALLINT` | Nullable `0..11` for BS festivals |
| `bs_day` | `SMALLINT` | Nullable `1..32` for BS festivals |
| `festival_id` | `VARCHAR(32)` | Nullable (`'dashain'`, `'tihar'`, `'yomari_punhi'`, etc.) |
| `send_time_local` | `CHAR(5)` | `HH:mm` in `timezone` (default `'09:00'`) |
| `timezone` | `VARCHAR(40)` | Default `'Asia/Kathmandu'` |
| `note` | `VARCHAR(160)` | Custom greeting message |
| `min_reserve_coins` | `INTEGER` | `CHECK (min_reserve_coins >= 0)` |
| `max_daily_spend_coins` | `INTEGER` | `CHECK (max_daily_spend_coins >= 1)` |
| `pause_on_low_balance` | `BOOLEAN` | Default `true` |
| `skip_if_blocked` | `BOOLEAN` | Default `true` |
| `status` | `VARCHAR(24)` | `'active' \| 'paused' \| 'completed' \| 'insufficient_balance'` |
| `next_trigger_date_iso` | `CHAR(10)` | Indexed scan key (`YYYY-MM-DD`) |
| `last_executed_date_key` | `CHAR(10)` | Nullable; prevents same-day replay |
| `last_executed_at` | `TIMESTAMPTZ` | Nullable |
| `execution_count` | `INTEGER` | Default `0` |
| `total_coins_spent` | `INTEGER` | Default `0` |
| `version` | `INTEGER` | Optimistic concurrency counter |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | Audit timestamps |

**Key Indexes**:
- `CREATE INDEX idx_auto_rules_due ON autonomous_gift_rules (status, next_trigger_date_iso, send_time_local) WHERE status = 'active';`
- `CREATE INDEX idx_auto_rules_owner ON autonomous_gift_rules (owner_user_id, created_at DESC);`

### 3.2 `autonomous_gift_executions`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | Primary Key |
| `rule_id` | `VARCHAR(48)` | Foreign Key -> `autonomous_gift_rules(id)` (`ON DELETE CASCADE`) |
| `idempotency_key` | `VARCHAR(96)` | `UNIQUE NOT NULL` (`"{rule_id}:{scheduled_date_key}"`) |
| `scheduled_date_key` | `CHAR(10)` | `YYYY-MM-DD` (NST) |
| `status` | `VARCHAR(24)` | `'executed' \| 'skipped_guardrail' \| 'failed'` |
| `reason` | `VARCHAR(240)` | Human-readable decision / failure reason |
| `coins_debited` | `INTEGER` | `0` when skipped/failed |
| `creator_credited_coins` | `INTEGER` | `70%` net creator credit |
| `platform_fee_coins` | `INTEGER` | `30%` platform fee |
| `wallet_tx_id` | `VARCHAR(64)` | Reference to `wallet_ledger_entries` |
| `executed_at` | `TIMESTAMPTZ` | Server execution timestamp |

---

## 4. Dual-Calendar Matching Rules (AD & Bikram Sambat)

1. **Nepal Standard Time Normalization**:
   - All date boundaries convert timestamps to `Asia/Kathmandu` (`+05:45`) before extracting `YYYY-MM-DD` and `HH:mm`.
2. **Gregorian Rules (`gregorian_date` / `recurring_day` / `creator_anniversary`)**:
   - **`once`**: Fires when `currentDateIso === targetDateIso` and `currentTimeHHmm >= sendTimeLocal`. Marks rule `completed` after execution.
   - **`monthly`**: Fires when `currentDay === clampedDayOfMonth(targetDay, daysInMonth(currentYear, currentMonth))`. For example, a rule scheduled on the `31st` clamps cleanly to the `28th/29th` in February and `30th` in April.
   - **`yearly` / `creator_anniversary`**: Fires when `(currentMonth, currentDay) === (targetMonth, targetDay)` (clamping `Feb 29 -> Feb 28` in non-leap years).
3. **Nepali Cultural Festival Rules (`bs_festival`)**:
   - Converts `currentDate` to Bikram Sambat `(bsYear, bsMonthIndex, bsDay)` using exact `BS_MONTH_DAYS` tables (`2075–2092 BS`).
   - Fires when `bsMonthIndex === rule.bsMonthIndex && bsDay === rule.bsDay` (or within a pre-configured `festivalWindow` when simulated).
   - After execution, `nextTriggerDateIso` advances forward to the next BS year occurrence converted back to Gregorian ISO.

---

## 5. Rule State Machine & Guardrails

```text
                    +-----------+
   Create Rule ---> |  active   | <---- Resume / Recharge Top-Up
                    +-----------+
                     |    |    |
  User Pauses -------+    |    +------- One-Time Rule Fired
       v                  |                    v
  +---------+             |             +-------------+
  | paused  |             |             |  completed  |
  +---------+             |             +-------------+
                          |
         Balance < cost + minReserve (when pauseOnLowBalance=true)
                          v
              +----------------------+
              | insufficient_balance |
              +----------------------+
```

### Guardrail Evaluation Order
1. **Rule Status Check**: Only `status === 'active'` rules are eligible during autonomous sweeps.
2. **Idempotency Check**: Reject/skip if `idempotencyKey` already exists with `status === 'executed'`.
3. **Recipient Safety Check**: Skip if `recipientUsername` is in the sender's blocklist or equals `senderUsername`.
4. **Wallet Reserve Floor**: Require `coinBalance - grossCoins >= guardrails.minReserveCoins`. If violated and `pauseOnInsufficientCoins` is true, transition rule to `insufficient_balance` and emit a low-balance alert instead of failing repeatedly.
5. **Daily Autonomous Spend Cap**: Sum all `executed` autonomous gifts for `scheduledDateKey`; require `spentToday + grossCoins <= guardrails.maxDailySpendCoins`.

---

## 6. REST API Contract (Implemented in `server.ts`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/autonomous-gifts/rules` | List all autonomous gift rules and recent execution logs |
| `POST` | `/api/autonomous-gifts/rules` | Create or upsert an autonomous gift rule with server-validated cost & next trigger ISO |
| `PATCH` | `/api/autonomous-gifts/rules/:id` | Pause/resume rule, update trigger date/time, gift quantity, or guardrails |
| `DELETE` | `/api/autonomous-gifts/rules/:id` | Delete a rule (preserves historical audit entries) |
| `POST` | `/api/autonomous-gifts/evaluate` | Run an autonomous sweep for `evaluationDateIso`, checking guardrails & idempotency |
| `POST` | `/api/autonomous-gifts/rules/:id/run-now` | Trigger immediate evaluation/execution for a single rule |
| `GET` | `/api/autonomous-gifts/executions` | Fetch immutable autonomous execution & guardrail-skip ledger |

### Sample Evaluation Request & Response (`POST /api/autonomous-gifts/evaluate`)
```json
{
  "evaluationDateIso": "2026-12-02",
  "evaluationTimeHHmm": "09:15",
  "coinBalance": 2500,
  "blockedUsernames": [],
  "ignoreTimeWindow": false
}
```

```json
{
  "evaluatedAt": "2026-12-02T14:34:00.000Z",
  "dateKey": "2026-12-02",
  "bsDate": { "year": 2083, "monthIndex": 7, "day": 17 },
  "executed": [
    {
      "id": "exec_1764686040000_rule_1",
      "ruleId": "rule_1",
      "idempotencyKey": "rule_1:2026-12-02",
      "status": "executed",
      "coinsDebited": 50,
      "creatorCreditedCoins": 35,
      "platformFeeCoins": 15
    }
  ],
  "skipped": [],
  "rules": []
}
```

---

## 7. Security, Reliability & Failure Recovery

- **Server-Side Gift Cost Lookup**: `server.ts` maintains a canonical `SERVER_GIFT_CATALOG_PRICES` map. Even if a modified client submits an altered `unitCoinCost`, the server overwrites it using the authoritative catalog price before checking guardrails or computing the 70/30 coin split.
- **Input Sanitization & Bounds**: Strings (`title`, `note`, `recipientUsername`) are trimmed and length-capped; `quantity` is clamped to `1..99`; `minReserveCoins` (`0..1_000_000`) and `maxDailySpendCoins` (`1..1_000_000`) are bounded integers.
- **Retry & Reconciliation**: In distributed deployments, failed downstream notifications or transient DB locks trigger exponential backoff (`1m`, `5m`, `15m`) while wallet debits remain protected by `UNIQUE(idempotency_key)`. In offline/PWA mode, client-side state reconciles pending sweeps once connectivity resumes.

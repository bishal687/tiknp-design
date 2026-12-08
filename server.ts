import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPlatformRouter } from './server/modules/platformRoutes.ts';
import { createAdminRouter } from './server/modules/adminRoutes.ts';

try {
  if (fs.existsSync('.env') && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env');
  }
} catch {
  // Ignore missing or unreadable .env
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'tiknp',
    });
  });

    }
  });

  /**
   * 7. Date-Based Autonomous Gift Rules Sync & Evaluation
   */
  const syncedRulesStore = new Map<string, unknown[]>();
  app.post('/api/autonomous-gifts/sync', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { rules?: unknown[] };
    const rules = Array.isArray(body.rules) ? body.rules : [];
    syncedRulesStore.set('default', rules);
    res.json({ ok: true, count: rules.length, syncedAt: new Date().toISOString() });
  });

  app.post('/api/autonomous-gifts/evaluate', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      rules?: Array<{
        id: string;
        status?: string;
        triggerMode?: string;
        targetDateIso?: string;
        nextTriggerDateIso?: string;
        sendTimeLocal?: string;
        unitCoinCost?: number;
        quantity?: number;
        lastExecutedDateKey?: string | null;
        recipientUsername?: string;
        guardrails?: { minReserveCoins?: number; maxDailySpendCoins?: number; skipIfBlocked?: boolean };
      }>;
      evaluationDateIso?: string;
      evaluationTimeHHmm?: string;
      coinBalance?: number;
      todayAutoSpentCoins?: number;
      myUsername?: string;
      blockedUsernames?: string[];
      executedIdempotencyKeys?: string[];
      ignoreTimeWindow?: boolean;
    };

    const rules = Array.isArray(body.rules) ? body.rules : [];
    const dateKey = typeof body.evaluationDateIso === 'string' ? body.evaluationDateIso : new Date().toISOString().slice(0, 10);
    const timeHHmm = typeof body.evaluationTimeHHmm === 'string' ? body.evaluationTimeHHmm : '12:00';
    const coinBalance = Number(body.coinBalance ?? 0);
    const todayAutoSpentCoins = Number(body.todayAutoSpentCoins ?? 0);
    const myUsername = String(body.myUsername ?? '').trim().toLowerCase();
    const blocked = new Set((body.blockedUsernames ?? []).map((u) => String(u).trim().toLowerCase()));
    const executedKeys = new Set(body.executedIdempotencyKeys ?? []);
    const ignoreTimeWindow = Boolean(body.ignoreTimeWindow);

    const evaluations = rules.map((rule) => {
      const idempotencyKey = `${rule.id}:${dateKey}`;
      const grossCoins = Math.max(1, Number(rule.unitCoinCost ?? 1)) * Math.max(1, Number(rule.quantity ?? 1));
      const receiverCreditCoins = Math.floor(grossCoins * 0.9);
      const platformFeeCoins = grossCoins - receiverCreditCoins;
      const matchesDate = rule.nextTriggerDateIso === dateKey || rule.targetDateIso === dateKey;

      let decision: 'due' | 'not_due' | 'already_executed' | 'skipped_guardrail' = 'not_due';
      let reason = `Next scheduled trigger is ${rule.nextTriggerDateIso ?? dateKey}.`;

      if (rule.status !== 'active') {
        reason = `Rule is ${rule.status ?? 'paused'}.`;
      } else if (rule.lastExecutedDateKey === dateKey || executedKeys.has(idempotencyKey)) {
        decision = 'already_executed';
        reason = `Already dispatched for ${dateKey}.`;
      } else if (!matchesDate) {
        decision = 'not_due';
      } else if (!ignoreTimeWindow && (rule.sendTimeLocal ?? '00:00') > timeHHmm) {
        decision = 'not_due';
        reason = `Scheduled for ${rule.sendTimeLocal} NST today.`;
      } else if (String(rule.recipientUsername ?? '').trim().toLowerCase() === myUsername) {
        decision = 'skipped_guardrail';
        reason = 'Self-gifting blocked.';
      } else if (rule.guardrails?.skipIfBlocked && blocked.has(String(rule.recipientUsername ?? '').trim().toLowerCase())) {
        decision = 'skipped_guardrail';
        reason = 'Recipient is blocked.';
      } else if (coinBalance - grossCoins < (rule.guardrails?.minReserveCoins ?? 200)) {
        decision = 'skipped_guardrail';
        reason = 'Protected coin reserve floor would be breached.';
      } else if (todayAutoSpentCoins + grossCoins > (rule.guardrails?.maxDailySpendCoins ?? 1500)) {
        decision = 'skipped_guardrail';
        reason = 'Daily autonomous spend cap exceeded.';
      } else {
        decision = 'due';
        reason = 'Date, time, and wallet guardrails satisfied.';
      }

      return {
        ruleId: rule.id,
        shouldExecute: decision === 'due',
        decision,
        reason,
        dateKey,
        idempotencyKey,
        grossCoins,
        creatorCreditedCoins: receiverCreditCoins,
        platformFeeCoins,
      };
    });

    res.json({ ok: true, evaluations });
  });

  app.use('/api/v1/admin', createAdminRouter());
  app.use('/api/v1', createPlatformRouter());

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TikNP server listening on http://0.0.0.0:${port}`);
  });
}

createApp();

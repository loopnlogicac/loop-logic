// Alerts to the team's phone: server errors, a new payment to check, the site-wide AI allowance
// running low, and a daily summary. Sent to Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID)
// and/or any webhook that accepts {"text": "..."} (ALERT_WEBHOOK_URL: Slack, Discord via /slack,
// Google Chat and similar). With neither set, nothing is sent.
//
// Error alerts are throttled: the first error is sent at once, then at most one message per
// window that says how many more happened. Messages never include secrets, tokens or request bodies.
import { payName } from '../core/payments.ts';

export type AlertFetch = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number }>;

export interface AlertConfig {
  telegramToken?: string | null;
  telegramChatId?: string | null;
  webhookUrl?: string | null;
  site?: string;
  fetchImpl?: AlertFetch;
  now?: () => Date;
  /** Errors in one window are grouped into one message. */
  errorWindowMs?: number;
}

export interface DailyFacts {
  aiCalls?: number; aiCap?: number; pendingOrders?: number; newOrders?: number; revenueToday?: number;
  certificates?: number; newMembers?: number;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export class AlertService {
  private readonly cfg: Required<Pick<AlertConfig, 'site' | 'errorWindowMs'>> & AlertConfig;
  private readonly fetchImpl: AlertFetch;
  private readonly now: () => Date;
  private lastErrorAlert = 0;
  private pendingErrors = 0;
  private pendingSample = '';
  private errors24h: number[] = [];
  private aiWarned = new Set<string>();
  readonly sent: string[] = []; // last messages, for tests and the admin page

  constructor(cfg: AlertConfig = {}) {
    this.cfg = { site: 'Loop & Logic', errorWindowMs: 10 * 60_000, ...cfg };
    this.fetchImpl = cfg.fetchImpl ?? (globalThis.fetch as unknown as AlertFetch);
    this.now = cfg.now ?? (() => new Date());
  }

  get channels() {
    return { telegram: Boolean(this.cfg.telegramToken && this.cfg.telegramChatId), webhook: Boolean(this.cfg.webhookUrl) };
  }
  get enabled() { return this.channels.telegram || this.channels.webhook; }

  /** Sends one message to every configured channel. Never throws. */
  async send(text: string): Promise<boolean> {
    const msg = clip(`${this.cfg.site}: ${text}`, 3500);
    this.sent.push(msg);
    if (this.sent.length > 50) this.sent.shift();
    if (!this.enabled) return false;
    const jobs: Promise<unknown>[] = [];
    const post = (url: string, body: unknown) => this.fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    if (this.channels.telegram) jobs.push(post(`https://api.telegram.org/bot${this.cfg.telegramToken}/sendMessage`, { chat_id: this.cfg.telegramChatId, text: msg, disable_web_page_preview: true }));
    if (this.channels.webhook) jobs.push(post(this.cfg.webhookUrl!, { text: msg }));
    const results = await Promise.allSettled(jobs);
    return results.some((r) => r.status === 'fulfilled' && (r.value as { ok: boolean }).ok);
  }

  /** A request failed with an unexpected error (HTTP 500). */
  error(where: string, err: unknown) {
    const t = this.now().getTime();
    this.errors24h.push(t);
    this.errors24h = this.errors24h.filter((x) => t - x < 86_400_000);
    const what = clip(`${where}: ${err instanceof Error ? err.message : String(err)}`, 300);
    if (t - this.lastErrorAlert >= this.cfg.errorWindowMs) {
      this.lastErrorAlert = t;
      const extra = this.pendingErrors ? ` (+${this.pendingErrors} more since the last alert)` : '';
      this.pendingErrors = 0;
      this.pendingSample = '';
      void this.send(`⚠️ Server error on ${what}${extra}`);
    } else {
      this.pendingErrors += 1;
      this.pendingSample ||= what;
    }
  }

  /** Sends the grouped errors once the window has passed (called by a timer). */
  flushErrors() {
    if (!this.pendingErrors || this.now().getTime() - this.lastErrorAlert < this.cfg.errorWindowMs) return;
    this.lastErrorAlert = this.now().getTime();
    const n = this.pendingErrors, sample = this.pendingSample;
    this.pendingErrors = 0; this.pendingSample = '';
    void this.send(`⚠️ ${n} more server error${n === 1 ? '' : 's'} in the last few minutes, e.g. ${sample}`);
  }

  errorsLast24h() { const t = this.now().getTime(); return this.errors24h.filter((x) => t - x < 86_400_000).length; }

  /** A student sent a payment to check. */
  payment(o: { total: number; courseTitle: string; method: string; email: string }) {
    const who = o.email.replace(/^(.).*?(@.*)$/, '$1***$2'); // never the full email in a chat app
    void this.send(`💳 New ${payName(o.method)} payment to check: ৳${o.total} for "${clip(o.courseTitle, 80)}" from ${who}. Admin → Orders.`);
  }

  /** Warns once a day at 80% and at 100% of the site-wide AI allowance. */
  aiUsage(calls: number, cap: number) {
    if (!cap) return;
    const day = this.now().toISOString().slice(0, 10);
    for (const [level, label] of [[1, '100%: AI answers are paused for everyone until tomorrow'], [0.8, '80%']] as const) {
      const key = `${day}:${level}`;
      if (calls >= cap * level && !this.aiWarned.has(key)) {
        this.aiWarned.add(key);
        if (level === 1) this.aiWarned.add(`${day}:0.8`);
        void this.send(`🤖 AI use today is at ${label} (${calls} of ${cap} calls). Raise AI_DAILY_CAP if this is expected.`);
        break;
      }
    }
  }

  daily(f: DailyFacts) {
    const lines = [
      `📊 Daily summary, ${this.now().toISOString().slice(0, 10)}`,
      f.aiCalls !== undefined ? `AI calls today: ${f.aiCalls}${f.aiCap ? ` of ${f.aiCap}` : ''}` : null,
      f.newOrders !== undefined ? `New payments: ${f.newOrders}; waiting to be checked: ${f.pendingOrders ?? 0}` : null,
      f.revenueToday !== undefined ? `Approved today: ৳${f.revenueToday}` : null,
      f.certificates !== undefined ? `Certificates issued: ${f.certificates}` : null,
      f.newMembers !== undefined ? `New signed-in learners: ${f.newMembers}` : null,
      `Server errors (24 h): ${this.errorsLast24h()}`,
    ].filter(Boolean);
    return this.send(lines.join('\n'));
  }
}

/** Milliseconds until the next hh:mm in Bangladesh time (UTC+6). */
export function msUntilDhaka(hour: number, minute: number, now: Date = new Date()): number {
  const target = new Date(now);
  target.setUTCHours(hour - 6, minute, 0, 0);
  if (target.getTime() <= now.getTime()) target.setUTCDate(target.getUTCDate() + 1);
  return target.getTime() - now.getTime();
}

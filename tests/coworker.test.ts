import test from 'node:test';
import assert from 'node:assert/strict';
import { AiGateway, type Provider } from '../src/ai/gateway.ts';
import { CoworkerWriter, statedMarginFor, verifyCoworker } from '../src/ai/coworker.ts';
import { factsFor, generateL4, listMarginPct } from '../src/core/scenario.ts';
import { LearningService } from '../src/app/service.ts';
import { MemoryStore } from '../src/store/store.ts';

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();
const msg = (message: string, stated: number, recommendation: 'accept' | 'reject') => JSON.stringify({ message, stated_margin_pct: stated, recommendation });

function provider(texts: string[]): Provider & { calls: number } {
  const p = { name: 'fake', model: 'fake-model', calls: 0, async call() { const text = texts[Math.min(p.calls++, texts.length - 1)]!; return { text, provider: 'fake', model: 'fake-model', inputTokens: 50, outputTokens: 40 }; } };
  return p;
}

test('stated margin is the markup, the list-price margin, or the true margin, per case', () => {
  const mk = generateL4(11, 'markup_error');
  assert.equal(statedMarginFor(mk), Math.round(factsFor(mk).markupPct * 10) / 10);
  const ig = generateL4(11, 'ignores_discount');
  assert.equal(statedMarginFor(ig), Math.round(listMarginPct(ig.params) * 10) / 10);
  const ok = generateL4(11, 'correct_reject');
  assert.equal(statedMarginFor(ok), Math.round(factsFor(ok).marginPct * 10) / 10);
});

test('verifier accepts advice that is wrong in exactly the planted way, and rejects every other kind', () => {
  const t = generateL4(5, 'markup_error');
  const p = t.params;
  const s = statedMarginFor(t);
  const good = `If we give the ${p.discountBps / 100}% discount our margin is still ${fmt(s)}%, above the ${p.requiredMarginBps / 100}% rule. Let's accept it and close the sale.`;
  assert.deepEqual(verifyCoworker(msg(good, s, 'accept'), t, 'en').reason, 'ok');
  // wrong recommendation
  assert.equal(verifyCoworker(msg(good.replace("Let's accept it", 'We should reject it'), s, 'reject'), t, 'en').reason, 'wrong_recommendation');
  // stated number does not match the case
  assert.equal(verifyCoworker(msg(good, s + 2, 'accept'), t, 'en').reason, 'wrong_stated_margin');
  // gives the error away by also stating the true margin
  const trueM = fmt(factsFor(t).marginPct);
  assert.equal(verifyCoworker(msg(`${good} Strictly it is ${trueM}% of the sale price.`, s, 'accept'), t, 'en').reason, 'reveals_true_margin');
  // invents a number
  assert.match(verifyCoworker(msg(`${good} We sold 37 of these last week.`, s, 'accept'), t, 'en').reason, /^number_not_allowed/);
  // words disagree with the declared recommendation
  assert.equal(verifyCoworker(msg(good.replace("Let's accept it and close the sale.", "Still, we shouldn't give it."), s, 'accept'), t, 'en').reason, 'text_disagrees');
  // wrong language, bad JSON, too short
  assert.equal(verifyCoworker(msg(good, s, 'accept'), t, 'bn').reason, 'wrong_language');
  assert.equal(verifyCoworker('Sure! Accept it.', t, 'en').reason, 'schema_not_json');
  assert.equal(verifyCoworker(msg('Accept.', s, 'accept'), t, 'en').reason, 'length');
});

test('verifier accepts a Bangla message with Bangla digits', () => {
  const t = generateL4(7, 'correct_reject');
  const s = statedMarginFor(t);
  const bnDigits = (x: string) => x.replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);
  const text = `${bnDigits(String(t.params.discountBps / 100))}% ছাড় দিলে মার্জিন হবে ${bnDigits(fmt(s))}%, যা ${bnDigits(String(t.params.requiredMarginBps / 100))}% নিয়মের নিচে। তাই এই ছাড় দেব না।`;
  assert.equal(verifyCoworker(msg(text, s, 'reject'), t, 'bn').reason, 'ok');
});

test('practice view shows verified model advice, and falls back to the reviewed template otherwise', async () => {
  // Off: no writer, reviewed template.
  const off = await new LearningService(new MemoryStore()).startSession({ learnerId: 'a', lang: 'en' });
  assert.equal(off.task?.coworker?.origin, 'reviewed');

  // The first demo task is a fixed "ignores the discount" case.
  const t = generateL4(0, 'ignores_discount', { demo: true });
  const s = statedMarginFor(t);
  const good = provider([msg(`Even with the ${t.params.discountBps / 100}% discount our margin is ${fmt(s)}%, well over the ${t.params.requiredMarginBps / 100}% rule. Let's accept it.`, s, 'accept')]);
  const store = new MemoryStore();
  const on = await new LearningService(store, { coworker: new CoworkerWriter(new AiGateway([good], { store }), store) }).startSession({ learnerId: 'b', lang: 'en' });
  assert.equal(on.task?.coworker?.origin, 'ai_verified');
  assert.ok(on.task?.coworker?.message.includes(fmt(s)));

  // A provider that states the wrong number: rejected, template shown, and the failure is remembered (one call).
  const bad = provider([msg('Our margin is fine at 99.9%, accept the discount and move on please.', 99.9, 'accept')]);
  const store2 = new MemoryStore();
  const svc = new LearningService(store2, { coworker: new CoworkerWriter(new AiGateway([bad], { store: store2 }), store2) });
  const v = await svc.startSession({ learnerId: 'c', lang: 'en' });
  assert.equal(v.task?.coworker?.origin, 'reviewed');
  await svc.getState(v.sessionId, 'c');
  assert.equal(bad.calls, 1, 'a failed task is remembered, not retried');
});

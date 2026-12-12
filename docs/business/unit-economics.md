# Unit economics (template: fill in with real numbers only)

Every input must come from an invoice, a provider's current price page, the admin AI page (`/api/admin/ai`), or the eval harness's cost output (`eval/online.ts --price-in --price-out`). Leave a cell blank rather than guess. Write the source and date next to every number.

## Inputs

| Input | Value | Source and date |
| --- | --- | --- |
| Model price, input (USD per 1M tokens) | | Provider pricing page |
| Model price, output (USD per 1M tokens) | | Provider pricing page |
| Average input tokens per Ask answer | | `eval/online.ts` report or `ll_llm_calls` |
| Average output tokens per Ask answer | | same |
| Share of answers served without a model call (instant + cached) | | Admin AI page, "saved %" |
| Ask questions per active learner per month | | `ll_llm_calls` / active learners |
| Hosting per month (Hostinger + Supabase + Cloudflare) | | Invoices |
| USD → BDT rate | | Bangladesh Bank, date |
| Price per learner per month (B2C) / per seat per term (B2B) | | Price page / LOI |
| Payment fees (SSLCommerz / bKash) | | Merchant agreement |
| Active learners (month) | | Admin dashboard |

## Formulas

- Model cost per answer = (input tokens × input price + output tokens × output price) / 1,000,000
- AI cost per learner per month = questions per learner × (1 − saved share) × model cost per answer (plus coworker and project-review calls, measured the same way)
- Hosting per learner = hosting per month / active learners
- Contribution per learner = price × (1 − payment fee) − AI cost per learner − hosting per learner
- Break-even learners = fixed monthly costs / contribution per learner

## Result (fill in after the inputs)

| Metric | Value | Computed on |
| --- | --- | --- |
| Model cost per answer | | |
| AI cost per learner per month | | |
| Contribution per learner per month | | |
| Break-even learners | | |

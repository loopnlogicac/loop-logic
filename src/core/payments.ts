// The mobile wallets a student can pay with, in the order the buy page shows them.
export const PAY_METHODS = ['bkash', 'nagad', 'rocket'] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_NAMES: Record<PayMethod, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket' };

export const isPayMethod = (v: unknown): v is PayMethod => PAY_METHODS.includes(v as PayMethod);
export const payName = (v: unknown) => (isPayMethod(v) ? PAY_NAMES[v] : String(v ?? ''));

/** A typed or pasted number without spaces, dashes or the +88 country code. */
export const cleanPayNumber = (v: unknown) => (typeof v === 'string' ? v : '').trim().slice(0, 30).replace(/[\s-]/g, '').replace(/^(\+|00)?88(?=01)/, '');
/** bKash and Nagad use the 11-digit mobile number; a Rocket account has one more digit at the end. */
export const payNumberOk = (m: PayMethod, n: string) => (m === 'rocket' ? /^01\d{10}$/ : /^01\d{9}$/).test(n);

// Types for premium-ui.js (used by the tests; the browser loads the .js file).
export declare const GROUP_ORDER: string[];
export declare function groupOf(c: { group?: string | null } | null | undefined): string;
export declare function fmtDay(iso: string, lang?: 'en' | 'bn', now?: Date): string;
export declare function launchLabel(c: { listPrice?: string | null; offerEnds?: string | null } | null | undefined, lang?: 'en' | 'bn', now?: Date): string | null;
export declare function batchLine(c: { batchStart?: string | null; batchDays?: string | null } | null | undefined, lang?: 'en' | 'bn', now?: Date): string | null;
export declare function svgEl(tag: string, cls: string, markup: string): HTMLElement;
export declare function seatsInfo(seats: { total: number; left: number } | null | undefined, lang?: 'en' | 'bn'): { full: boolean; low: boolean; text: string } | null;
export declare function ratingInfo(r: { avg: number | null; count: number } | null | undefined, lang?: 'en' | 'bn'): { avg: number; short: string; count: string; label: string } | null;
export declare function starsEl(value: number, cls?: string): HTMLElement;
export declare function moneyText(m: { kind: string; value: number } | null | undefined, lang?: 'en' | 'bn'): string;
export declare function bonusInfo(c: { bonus?: { price?: string | null } | null; freeWithOthers?: boolean } | null | undefined, lang?: 'en' | 'bn'): { text: string; value: string | null } | null;
export declare function bonusEl(c: object | null | undefined, lang?: 'en' | 'bn'): HTMLElement | null;

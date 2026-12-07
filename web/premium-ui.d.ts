// Types for premium-ui.js (used by the tests; the browser loads the .js file).
export declare const GROUP_ORDER: string[];
export declare function groupOf(c: { group?: string | null } | null | undefined): string;
export declare function fmtDay(iso: string, lang?: 'en' | 'bn', now?: Date): string;
export declare function launchLabel(c: { listPrice?: string | null; offerEnds?: string | null } | null | undefined, lang?: 'en' | 'bn', now?: Date): string | null;
export declare function batchLine(c: { batchStart?: string | null; batchDays?: string | null } | null | undefined, lang?: 'en' | 'bn', now?: Date): string | null;
export declare function svgEl(tag: string, cls: string, markup: string): HTMLElement;

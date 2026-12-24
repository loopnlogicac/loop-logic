// Types for course-thumbs.js (used by the tests; the browser loads the .js file).
export declare const THUMB_IDS: Set<string>;
export declare function thumbSrc(id: string | null | undefined): string | null;
export declare function thumbEl(c: { id: string } | null | undefined, cls?: string, eager?: boolean): HTMLImageElement | null;
export declare function parseOutlineLine(text: string): { kind: 'class' | 'test' | 'topic'; n: number | null; title: string; detail: string };
export declare function splitModuleTitle(title: string): { label: string; title: string };

// Types for course-resources.js (used by the tests; the browser loads the .js file).
export type ResourceKind = 'pdf' | 'slides' | 'doc' | 'sheet' | 'image' | 'video' | 'file';
export declare const RESOURCES: Record<string, [string, [string, string, ResourceKind][]][]>;
export declare function driveUrl(id: string): string;
export declare function previewUrl(id: string): string;
export declare function resourceGroups(courseId: string): { key: string; files: { title: string; url: string; preview: string; kind: ResourceKind }[] }[];

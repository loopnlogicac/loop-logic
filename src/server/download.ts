/** Explicit file response; route authorization runs before any bytes are sent. */
export class Download {
  readonly body: string | Buffer;
  readonly contentType: string;
  readonly filename: string;
  /** Shown in the page (an image) rather than saved, and cached for this many seconds (0 = no-store). */
  readonly inline: boolean;
  readonly cacheSeconds: number;
  constructor(body: string | Buffer, contentType: string, filename: string, opts: { inline?: boolean; cacheSeconds?: number } = {}) {
    this.body = body; this.contentType = contentType; this.filename = filename;
    this.inline = opts.inline === true; this.cacheSeconds = opts.cacheSeconds ?? 0;
  }
}

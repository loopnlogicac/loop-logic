// Keeps the site's YouTube numbers live (needs YOUTUBE_API_KEY):
//
// - Channel: subscribers, public videos and public playlists, every 3 hours (2 API units).
// - Course playlists: every playlist the built-in courses use, read again once a day, so a new
//   video appears in its course, a deleted or private one drops out and a renamed one shows
//   its new title (about 50 units a day; the free quota is 10,000).
//
// Some playlist ids in the built-in catalog were read short from the channel page; those are
// matched to the channel's playlists by title. A playlist that can't be read, or comes back
// empty, keeps its last good copy (or the snapshot in src/content/videos.ts), so a YouTube
// outage never empties a course. Results are stored (docs kind "yt_sync") and survive restarts.

import type { Store } from '../store/store.ts';
import { COURSES, CHANNEL, setLiveChannel, type LiveChannel } from '../content/courses.ts';
import { PLAYLISTS, setLiveVideos, formatDuration, type ChannelPlaylist, type ChannelVideo } from '../content/videos.ts';
import { isoSeconds, type YtFetch } from './admin.ts';

const KIND = 'yt_sync';
const CHANNEL_EVERY = 3 * 3_600_000;
const PLAYLISTS_EVERY = 23 * 3_600_000;
const MANUAL_GAP = 2 * 60_000;
/** The promise: the numbers are never more than a week old. Past that, the team is told (once a day). */
const STALE_AFTER = 7 * 24 * 3_600_000;

interface Snapshot {
  channel: LiveChannel | null;
  channelId: string | null;
  /** Our playlist id → the playlist as YouTube has it now. */
  playlists: Record<string, { youtubeId: string; title: string; videoIds: string[]; at: string }>;
  videos: Record<string, ChannelVideo>;
  channelAt: string | null;
  playlistsAt: string | null;
  error: { at: string; message: string } | null;
  /** When the team was last told the numbers are over a week old. */
  staleAlertAt?: string | null;
  /** First time the server tried to sync (to tell "never synced" apart from "just started"). */
  firstTryAt?: string | null;
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const empty = (): Snapshot => ({ channel: null, channelId: null, playlists: {}, videos: {}, channelAt: null, playlistsAt: null, error: null });

export class YoutubeSync {
  private readonly store: Store;
  private readonly key: string | null;
  private readonly fetchImpl: YtFetch;
  private readonly now: () => Date;
  private readonly handle: string;
  private snap: Snapshot = empty();
  private running: Promise<unknown> | null = null;
  private readonly notify: ((text: string) => unknown) | null;
  private lastManual = 0;

  constructor(store: Store, opts: { youtubeKey?: string | null; fetchImpl?: YtFetch; now?: () => Date; timers?: boolean; notify?: (text: string) => unknown } = {}) {
    this.store = store;
    this.key = opts.youtubeKey || null;
    this.fetchImpl = opts.fetchImpl ?? (globalThis.fetch as unknown as YtFetch);
    this.now = opts.now ?? (() => new Date());
    this.handle = CHANNEL.url.split('/@')[1] ?? 'loopNlogic';
    this.notify = opts.notify ?? null;
    if (opts.timers !== false && this.key) setInterval(() => void this.tick(), 15 * 60_000).unref();
  }

  get enabled() { return Boolean(this.key); }

  /** Loads the last sync and puts it live; then refreshes whatever is due (in the background). */
  async init() {
    const d = await this.store.getDoc(KIND, 'channel').catch(() => null);
    if (d?.data) this.snap = { ...empty(), ...(d.data as Snapshot) };
    this.apply();
    if (this.key) void this.tick();
  }

  /** Runs whatever is due: channel numbers every 3 hours, playlists once a day. */
  tick() {
    const t = this.now().getTime();
    const due = (at: string | null, every: number) => !at || t - Date.parse(at) >= every;
    return this.run(due(this.snap.channelAt, CHANNEL_EVERY), due(this.snap.playlistsAt, PLAYLISTS_EVERY));
  }

  /** "Sync now" from the admin site: everything, at most every 2 minutes. */
  async syncNow() {
    if (!this.key) return this.status();
    const t = this.now().getTime();
    if (t - this.lastManual >= MANUAL_GAP) { this.lastManual = t; await this.run(true, true); }
    return this.status();
  }

  /** True when the last good sync is more than a week old (or a week of tries never worked). */
  stale() {
    if (!this.key) return false;
    const last = Date.parse(this.snap.channelAt ?? this.snap.firstTryAt ?? '');
    return Number.isFinite(last) && this.now().getTime() - last > STALE_AFTER;
  }

  status() {
    const synced = Object.keys(this.snap.playlists).length;
    const wanted = this.coursePlaylists().length;
    return {
      enabled: this.enabled,
      channel: this.snap.channel,
      channelAt: this.snap.channelAt,
      playlistsAt: this.snap.playlistsAt,
      playlists: { synced, total: wanted },
      videos: Object.keys(this.snap.videos).length,
      error: this.snap.error,
      stale: this.stale(),
      snapshot: { subscribers: CHANNEL.subscribers, videos: CHANNEL.videos, playlists: CHANNEL.playlists, checkedOn: CHANNEL.checkedOn },
    };
  }

  // ── internals ──
  private run(channel: boolean, playlists: boolean) {
    if (!this.key || (!channel && !playlists)) return Promise.resolve();
    if (this.running) return this.running;
    this.snap.firstTryAt ??= this.now().toISOString();
    this.running = (async () => {
      try {
        if (channel || playlists) await this.syncChannel();
        if (playlists) await this.syncPlaylists();
        this.snap.error = null;
      } catch (e) {
        this.snap.error = { at: this.now().toISOString(), message: (e as Error).message.slice(0, 300) };
        console.warn('YouTube sync:', this.snap.error.message);
      } finally {
        await this.warnIfStale();
        this.apply();
        await this.store.putDoc({ kind: KIND, id: 'channel', data: this.snap as unknown as Record<string, unknown>, updatedAt: this.now().toISOString() }).catch(() => undefined);
        this.running = null;
      }
    })();
    return this.running;
  }

  private async get(path: string) {
    const r = await this.fetchImpl(`https://www.googleapis.com/youtube/v3/${path}&key=${encodeURIComponent(this.key!)}`);
    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      throw new Error(`YouTube ${r.status}: ${body?.error?.errors?.[0]?.reason ?? body?.error?.message ?? 'request failed'}`);
    }
    return r.json();
  }

  private async syncChannel() {
    const ch = await this.get(`channels?part=statistics&forHandle=${encodeURIComponent(this.handle)}`);
    const c = ch.items?.[0];
    if (!c) throw new Error(`YouTube has no channel @${this.handle}`);
    this.snap.channelId = String(c.id);
    const st = c.statistics ?? {};
    const pls = await this.get(`playlists?part=id&maxResults=1&channelId=${encodeURIComponent(this.snap.channelId)}`);
    this.snap.channel = {
      subscribers: st.hiddenSubscriberCount ? null : Number(st.subscriberCount ?? 0) || null,
      videos: Number(st.videoCount ?? 0),
      playlists: Number(pls.pageInfo?.totalResults ?? 0),
      at: this.now().toISOString(),
    };
    this.snap.channelAt = this.snap.channel.at;
  }

  /** Our playlists (built-in courses), with the snapshot title used to find a short id. */
  private coursePlaylists() {
    const ids = new Set(COURSES.flatMap((c) => c.playlists.filter((p) => !p.youtubeId).map((p) => p.id)));
    return PLAYLISTS.filter((p) => ids.has(p.id));
  }

  private async syncPlaylists() {
    if (!this.snap.channelId) return;
    // Every public playlist on the channel, to match short ids by title.
    const onChannel: { id: string; title: string }[] = [];
    let page = '';
    for (let i = 0; i < 10; i++) {
      const r = await this.get(`playlists?part=snippet&maxResults=50&channelId=${encodeURIComponent(this.snap.channelId)}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`);
      for (const p of r.items ?? []) onChannel.push({ id: String(p.id), title: String(p.snippet?.title ?? '') });
      page = r.nextPageToken ?? '';
      if (!page) break;
    }
    const byId = new Map(onChannel.map((p) => [p.id, p]));
    const byTitle = new Map(onChannel.map((p) => [norm(p.title), p]));
    const at = this.now().toISOString();
    const lists: { ours: ChannelPlaylist; yt: { id: string; title: string }; ids: string[] }[] = [];
    for (const ours of this.coursePlaylists()) {
      const yt = byId.get(ours.id) ?? byTitle.get(norm(ours.title)) ?? (ours.id.length >= 18 ? { id: ours.id, title: ours.title } : undefined);
      if (!yt) continue; // not found on the channel: keep the last good copy
      try { lists.push({ ours, yt, ids: await this.items(yt.id) }); } catch { /* keep the last good copy */ }
    }
    // Titles, lengths and owners for every video, 50 per request.
    const all = [...new Set(lists.flatMap((l) => l.ids))];
    const videos = new Map<string, ChannelVideo>();
    for (let i = 0; i < all.length; i += 50) {
      const r = await this.get(`videos?part=snippet,contentDetails&id=${all.slice(i, i + 50).map(encodeURIComponent).join(',')}`);
      for (const v of r.items ?? []) {
        const seconds = isoSeconds(v.contentDetails?.duration ?? '');
        videos.set(String(v.id), {
          id: String(v.id), title: String(v.snippet?.title ?? v.id).slice(0, 200), seconds, duration: formatDuration(seconds),
          by: v.snippet?.channelId && v.snippet.channelId !== this.snap.channelId ? String(v.snippet.channelTitle ?? '').slice(0, 80) || null : null,
        });
      }
    }
    for (const l of lists) {
      const ids = l.ids.filter((id) => videos.has(id)); // deleted or private videos have no details
      if (!ids.length) continue; // an empty answer never empties a course
      this.snap.playlists[l.ours.id] = { youtubeId: l.yt.id, title: l.yt.title || l.ours.title, videoIds: ids, at };
    }
    // Keep details only for videos still in a synced playlist.
    const keep = new Set(Object.values(this.snap.playlists).flatMap((p) => p.videoIds));
    this.snap.videos = Object.fromEntries([...Object.entries(this.snap.videos), ...videos.entries()].filter(([id]) => keep.has(id)));
    this.snap.playlistsAt = at;
  }

  private async items(playlistId: string) {
    const ids: string[] = [];
    let page = '';
    for (let i = 0; i < 20; i++) {
      const r = await this.get(`playlistItems?part=contentDetails,status&maxResults=50&playlistId=${encodeURIComponent(playlistId)}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`);
      for (const it of r.items ?? []) {
        const vid = it.contentDetails?.videoId;
        if (vid && it.status?.privacyStatus !== 'private' && !ids.includes(vid)) ids.push(String(vid));
      }
      page = r.nextPageToken ?? '';
      if (!page) break;
    }
    return ids;
  }

  /** Tells the team (Telegram or webhook) once a day while the numbers are over a week old. */
  private async warnIfStale() {
    if (!this.notify || !this.stale()) return;
    const t = this.now().getTime();
    if (this.snap.staleAlertAt && t - Date.parse(this.snap.staleAlertAt) < 24 * 3_600_000) return;
    this.snap.staleAlertAt = this.now().toISOString();
    const since = this.snap.channelAt ? `since ${this.snap.channelAt.slice(0, 10)}` : 'since the server started';
    try { await this.notify(`⚠️ YouTube numbers on loopnlogic.com have not updated ${since} (over a week).${this.snap.error ? ` Last error: ${this.snap.error.message}` : ''} Check YOUTUBE_API_KEY, then press Sync now in Admin → Content → Video courses.`); } catch { /* alerts are best-effort */ }
  }

  /** Puts the stored numbers and playlists live (or clears them, back to the snapshot). */
  private apply() {
    setLiveChannel(this.snap.channel);
    setLiveVideos(
      Object.entries(this.snap.playlists).map(([id, p]) => ({ id, title: p.title, videoIds: p.videoIds })),
      Object.values(this.snap.videos),
    );
  }
}

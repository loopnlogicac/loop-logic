// Live YouTube numbers: channel statistics, playlist count and the built-in course playlists,
// against a fake YouTube Data API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/store.ts';
import { YoutubeSync } from '../src/app/youtube-sync.ts';
import { WatchService, courseVideoOrder } from '../src/app/watch.ts';
import { CHANNEL, channelInfo, getCourse, setLiveChannel } from '../src/content/courses.ts';
import { PLAYLISTS, getPlaylist, getVideo, setLiveVideos } from '../src/content/videos.ts';

const ML = getCourse('machine-learning')!;
const SHORT = PLAYLISTS.find((p) => p.id === 'PLZrRnQlMJw08')!; // read short from the channel page
const FULL = PLAYLISTS.find((p) => p.id === 'PL66eeXZhO4z6egM60wj2oDm8WzMY4v1Lw')!; // Basic Accounting
const REAL_SHORT_ID = 'PLZrRnQlMJw08_the_real_long_id_x1';

interface World { subs: number; hidden?: boolean; videos: number; playlists: Record<string, { title: string; items: { id: string; privacy?: string }[] }>; down?: boolean; calls: string[] }

function fakeYouTube(w: World) {
  return async (url: string) => {
    const u = new URL(url);
    w.calls.push(u.pathname.split('/').pop()!);
    const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
    if (w.down) return { ok: false, status: 403, json: async () => ({ error: { errors: [{ reason: 'quotaExceeded' }] } }) };
    assert.equal(u.searchParams.get('key'), 'test-key');
    const path = u.pathname.split('/').pop();
    if (path === 'channels') {
      assert.equal(u.searchParams.get('forHandle'), 'loopNlogic');
      return ok({ items: [{ id: 'UC-loop', statistics: { subscriberCount: String(w.subs), hiddenSubscriberCount: Boolean(w.hidden), videoCount: String(w.videos) } }] });
    }
    if (path === 'playlists') {
      const all = Object.entries(w.playlists).map(([id, p]) => ({ id, snippet: { title: p.title } }));
      if (u.searchParams.get('maxResults') === '1') return ok({ pageInfo: { totalResults: all.length }, items: all.slice(0, 1) });
      return ok({ items: all });
    }
    if (path === 'playlistItems') {
      const p = w.playlists[u.searchParams.get('playlistId')!];
      if (!p) return { ok: false, status: 404, json: async () => ({ error: { errors: [{ reason: 'playlistNotFound' }] } }) };
      return ok({ items: p.items.map((v) => ({ contentDetails: { videoId: v.id }, status: { privacyStatus: v.privacy ?? 'public' } })) });
    }
    if (path === 'videos') {
      const ids = (u.searchParams.get('id') ?? '').split(',');
      return ok({ items: ids.filter((id) => !id.startsWith('gone')).map((id) => ({ id, snippet: { title: `Live title ${id}`, channelId: id.startsWith('guest') ? 'UC-other' : 'UC-loop', channelTitle: 'Guest Channel' }, contentDetails: { duration: 'PT12M30S' } })) });
    }
    throw new Error(`unexpected ${url}`);
  };
}

const world = (): World => ({
  subs: 7120, videos: 534, calls: [],
  playlists: {
    [REAL_SHORT_ID]: { title: SHORT.title, items: [...SHORT.videoIds.map((id) => ({ id })), { id: 'newvideo001' }, { id: 'guestvid001' }] },
    [FULL.id]: { title: FULL.title, items: [{ id: FULL.videoIds[0]! }, { id: 'privatevid1', privacy: 'private' }, { id: 'gonevideo01' }] },
    PLnotacourse000000000000000000001: { title: 'Shorts', items: [] },
  },
});

const reset = () => { setLiveChannel(null); setLiveVideos([], []); };

test('without a YouTube key the snapshot stays and nothing is called', async () => {
  reset();
  const w = world();
  const yt = new YoutubeSync(new MemoryStore(), { youtubeKey: null, fetchImpl: fakeYouTube(w), timers: false });
  await yt.init();
  await yt.syncNow();
  assert.equal(w.calls.length, 0);
  assert.deepEqual([channelInfo().subscribers, channelInfo().videos, channelInfo().playlists, channelInfo().live], [CHANNEL.subscribers, CHANNEL.videos, CHANNEL.playlists, false]);
  assert.equal(yt.status().enabled, false);
});

test('a sync makes subscribers, videos, playlists and course playlists live', async () => {
  reset();
  try {
    const w = world();
    const store = new MemoryStore();
    let now = new Date('2026-12-07T04:00:00Z');
    const yt = new YoutubeSync(store, { youtubeKey: 'test-key', fetchImpl: fakeYouTube(w), now: () => now, timers: false });
    const before = WatchService.totals().videos;
    await yt.init(); // loads nothing, then syncs in the background
    await yt.tick();
    const ch = channelInfo();
    assert.deepEqual([ch.subscribers, ch.videos, ch.playlists, ch.live], [7120, 534, 3, true]);
    assert.equal(ch.checkedOn, '2026-12-07T04:00:00.000Z');

    // The short id was matched by title; the new video joined the course, in playlist order.
    const ml = getPlaylist(SHORT.id)!;
    assert.deepEqual(ml.videoIds, [...SHORT.videoIds, 'newvideo001', 'guestvid001']);
    assert.ok(courseVideoOrder(ML).includes('newvideo001'));
    assert.equal(getVideo('newvideo001')!.title, 'Live title newvideo001');
    assert.equal(getVideo('newvideo001')!.duration, '12:30');
    assert.equal(getVideo('guestvid001')!.by, 'Guest Channel', 'a video from another channel keeps its credit');
    assert.equal(getVideo(SHORT.videoIds[0]!)!.title, `Live title ${SHORT.videoIds[0]}`, 'renamed videos show their new title');
    // Private and deleted videos drop out.
    assert.deepEqual(getPlaylist(FULL.id)!.videoIds, [FULL.videoIds[0]]);
    assert.equal(WatchService.totals().videos, before + 2 - (FULL.videoIds.length - 1), 'the site totals follow: two new videos, two gone');

    const s = yt.status();
    assert.equal(s.playlists.synced, 2);
    assert.ok(s.playlists.total >= 20);
    assert.equal(s.error, null);

    // A restart loads the stored sync without calling YouTube.
    reset();
    assert.equal(channelInfo().live, false);
    const calls = w.calls.length;
    const again = new YoutubeSync(store, { youtubeKey: 'test-key', fetchImpl: fakeYouTube(w), now: () => now, timers: false });
    await again.init();
    await again.tick(); // nothing due yet
    assert.equal(w.calls.length, calls, 'nothing is due an hour later');
    assert.equal(channelInfo().subscribers, 7120);
    assert.ok(getPlaylist(SHORT.id)!.videoIds.includes('newvideo001'));

    // Three hours later only the channel is read again; a day later the playlists too.
    now = new Date('2026-12-07T07:05:00Z');
    w.subs = 7200;
    await again.tick();
    assert.equal(channelInfo().subscribers, 7200);
    assert.ok(!w.calls.slice(calls).includes('playlistItems'), 'playlists wait for their daily turn');
    now = new Date('2026-12-08T04:00:00Z');
    w.playlists[REAL_SHORT_ID]!.items.push({ id: 'newvideo002' });
    await again.tick();
    assert.ok(getPlaylist(SHORT.id)!.videoIds.includes('newvideo002'));
  } finally { reset(); }
});

test('YouTube failures and empty answers never empty a course', async () => {
  reset();
  try {
    const w = world();
    const store = new MemoryStore();
    let now = new Date('2026-12-07T04:00:00Z');
    const yt = new YoutubeSync(store, { youtubeKey: 'test-key', fetchImpl: fakeYouTube(w), now: () => now, timers: false });
    await yt.syncNow();
    assert.equal(channelInfo().subscribers, 7120);
    // The whole API is down: the last good numbers stay, and the admin sees why.
    w.down = true;
    now = new Date('2026-12-08T05:00:00Z');
    await yt.tick();
    assert.equal(channelInfo().subscribers, 7120);
    assert.ok(getPlaylist(SHORT.id)!.videoIds.includes('newvideo001'));
    assert.match(yt.status().error!.message, /quotaExceeded/);
    // A playlist that comes back empty keeps its last good copy.
    w.down = false;
    w.playlists[REAL_SHORT_ID]!.items = [{ id: 'privatevid2', privacy: 'private' }];
    now = new Date('2026-12-09T06:00:00Z');
    await yt.tick();
    assert.ok(getPlaylist(SHORT.id)!.videoIds.includes('newvideo001'));
    assert.equal(yt.status().error, null);
    // A hidden subscriber count keeps the snapshot number.
    w.hidden = true;
    now = new Date('2026-12-09T10:00:00Z');
    await yt.tick();
    assert.equal(channelInfo().subscribers, CHANNEL.subscribers);
    assert.equal(channelInfo().videos, 534);
    // "Sync now" runs at most every 2 minutes.
    const n = w.calls.length;
    await yt.syncNow();
    const m = w.calls.length;
    await yt.syncNow();
    assert.ok(m > n && w.calls.length === m, 'the second click within 2 minutes does nothing');
  } finally { reset(); }
});

test('at least weekly: over a week without a good sync alerts the team once a day', async () => {
  reset();
  try {
    const w = world();
    const sent: string[] = [];
    let now = new Date('2026-12-07T04:00:00Z');
    const yt = new YoutubeSync(new MemoryStore(), { youtubeKey: 'test-key', fetchImpl: fakeYouTube(w), now: () => now, timers: false, notify: (t) => sent.push(t) });
    await yt.syncNow();
    assert.equal(yt.status().stale, false);
    w.down = true;
    for (let day = 1; day <= 6; day++) { now = new Date(Date.parse('2026-12-07T04:00:00Z') + day * 86_400_000); await yt.tick(); }
    assert.equal(sent.length, 0, 'six days of failures: no alert yet');
    now = new Date('2026-12-14T05:00:00Z');
    await yt.tick();
    assert.equal(yt.status().stale, true);
    assert.equal(sent.length, 1);
    assert.match(sent[0]!, /not updated since 2026-12-07 \(over a week\)[\s\S]*quotaExceeded[\s\S]*Sync now/);
    now = new Date('2026-12-14T09:00:00Z');
    await yt.tick();
    assert.equal(sent.length, 1, 'at most one alert a day');
    now = new Date('2026-12-15T06:00:00Z');
    await yt.tick();
    assert.equal(sent.length, 2, 'the next day, another reminder');
    w.down = false;
    now = new Date('2026-12-15T10:00:00Z');
    await yt.tick();
    assert.equal(yt.status().stale, false, 'working again: no longer stale');
    assert.equal(sent.length, 2);
  } finally { reset(); }
});

test('at least weekly: a key that never works also alerts after a week', async () => {
  reset();
  try {
    const w = { ...world(), down: true };
    const sent: string[] = [];
    let now = new Date('2026-12-07T04:00:00Z');
    const yt = new YoutubeSync(new MemoryStore(), { youtubeKey: 'test-key', fetchImpl: fakeYouTube(w), now: () => now, timers: false, notify: (t) => sent.push(t) });
    await yt.init();
    await yt.tick();
    now = new Date('2026-12-14T05:00:00Z');
    await yt.tick();
    assert.equal(sent.length, 1);
    assert.match(sent[0]!, /since the server started/);
    assert.equal(channelInfo().subscribers, CHANNEL.subscribers, 'meanwhile the snapshot is shown');
  } finally { reset(); }
});

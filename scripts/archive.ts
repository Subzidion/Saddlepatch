// Keeps a copy of every web source in RESEARCH.md, so a source survives if
// its original link dies. For each source line without a copy:
//   1. use the newest good Wayback Machine snapshot, if there is one;
//   2. otherwise ask the Wayback Machine to save the page;
//   3. for a tweet it can't save (it no longer captures X), save the tweet's
//      text, date and photos to research/sources/tweets/ instead.
// Safe to re-run: lines that already have a copy are skipped.
//
//   npm run archive
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const FILE = new URL('RESEARCH.md', ROOT);
const TWEETS = 'research/sources/tweets';
// A source line: "- <https://…>" with an optional note after it.
const SOURCE = /^(\s*- <(https:\/\/[^>]+)>.*)$/;
const HAS_COPY = /web\.archive\.org|\[saved copy\]/;
const TWEET = /^https:\/\/(?:www\.)?(?:twitter|x)\.com\/(\w+)\/status\/(\d+)/;
const SAVE_DELAY_MS = 8000; // The Save Page Now API rate-limits anonymous use.
const TWEET_DELAY_MS = 3000; // So does fxtwitter.

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const UA = { 'User-Agent': 'saddlepatch-research-archiver' };

// The newest snapshot that was a 200 response, from the CDX index (the
// "available" API misses many snapshots).
async function existingSnapshot(url: string): Promise<string | undefined> {
  const q = new URLSearchParams({ url, limit: '-1', fl: 'timestamp', filter: 'statuscode:200' });
  const res = await fetch(`https://web.archive.org/cdx/search/cdx?${q}`, { headers: UA });
  if (!res.ok) return undefined;
  const ts = (await res.text()).trim().split('\n').pop();
  return ts && /^\d{14}$/.test(ts) ? `https://web.archive.org/web/${ts}/${url}` : undefined;
}

async function save(url: string): Promise<string | undefined> {
  const res = await fetch(`https://web.archive.org/save/${url}`, { headers: UA, redirect: 'follow' });
  const m = /^https:\/\/web\.archive\.org\/web\/(\d{14})/.exec(res.url);
  return res.ok && m ? `https://web.archive.org/web/${m[1]}/${url}` : undefined;
}

interface FxTweet {
  url: string;
  text: string;
  created_at: string;
  author: { name: string; screen_name: string };
  media?: { photos?: { url: string }[] };
}

// Saves a tweet as markdown plus its photos, via the public fxtwitter API.
// Returns the markdown file's repo-relative path.
async function saveTweet(user: string, id: string): Promise<string | undefined> {
  const path = `${TWEETS}/${id}.md`;
  if (existsSync(new URL(path, ROOT))) return path; // Cited by more than one card.
  const res = await fetch(`https://api.fxtwitter.com/${user}/status/${id}`, { headers: UA });
  if (!res.ok) return undefined;
  const { tweet } = (await res.json()) as { tweet?: FxTweet };
  if (!tweet) return undefined;
  mkdirSync(new URL(`${TWEETS}/`, ROOT), { recursive: true });
  const photos: string[] = [];
  for (const [i, photo] of (tweet.media?.photos ?? []).entries()) {
    const img = await fetch(photo.url, { headers: UA });
    if (!img.ok) continue;
    // ".../abc.jpg", or ".../abc?format=jpg&name=orig" with no extension.
    const u = new URL(photo.url);
    const ext = /\.(\w+)$/.exec(u.pathname)?.[1] ?? u.searchParams.get('format') ?? 'jpg';
    const name = `${id}-${i + 1}.${ext}`;
    writeFileSync(new URL(`${TWEETS}/${name}`, ROOT), Buffer.from(await img.arrayBuffer()));
    photos.push(name);
  }
  const md = [
    `# Tweet by ${tweet.author.name} (@${tweet.author.screen_name})`,
    '',
    `- Original: <${tweet.url}>`,
    `- Posted: ${new Date(tweet.created_at).toISOString().slice(0, 10)}`,
    `- Saved: ${new Date().toISOString().slice(0, 10)}`,
    '',
    ...tweet.text.split('\n').map((l) => `> ${l}`),
    '',
    ...photos.map((p, i) => `![Photo ${i + 1}](${p})`),
  ];
  writeFileSync(new URL(path, ROOT), md.join('\n').trimEnd() + '\n');
  return path;
}

const lines = readFileSync(FILE, 'utf8').split('\n');
const failed: string[] = [];
let added = 0;

for (let i = 0; i < lines.length; i++) {
  const m = SOURCE.exec(lines[i]);
  if (!m || HAS_COPY.test(lines[i])) continue;
  const url = m[2];
  let copy = await existingSnapshot(url).catch(() => undefined);
  let label = 'archived';
  const tweet = TWEET.exec(url);
  if (!copy && tweet) {
    copy = await saveTweet(tweet[1], tweet[2]).catch(() => undefined);
    await sleep(TWEET_DELAY_MS);
    label = 'saved copy';
  }
  if (!copy) {
    copy = await save(url).catch(() => undefined);
    label = 'archived';
    await sleep(SAVE_DELAY_MS);
  }
  if (!copy) {
    failed.push(url);
    console.log(`no copy: ${url}`);
    continue;
  }
  lines[i] = `${m[1]} · [${label}](${copy})`;
  writeFileSync(FILE, lines.join('\n')); // Save progress as we go.
  added++;
  console.log(`${label}: ${url}`);
}

console.log(`\n${added} copied, ${failed.length} failed.`);
if (failed.length) {
  console.log('Archive these by hand (https://web.archive.org/save or https://archive.ph):');
  for (const url of failed) console.log(`  ${url}`);
}

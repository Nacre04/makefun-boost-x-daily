// main.ts — Boost make.fun's newest posts on X (boost-x-daily-20261207-2000)
// Node 22, standard library only, no network.
// Purpose: validate the entry's POSTS.json (1 to 4 X post URLs, all from
// one public X account) and write a deterministic summary of the entry to
// the output directory ($MAKEFUN_OUTPUT_DIR, /output in the grader).
// Run: node main.ts
// (The grader runs it as `node /bot/main.ts` on node22, no network,
//  with a read-only /bot and an empty writable /output; it must exit 0.)

import { readFileSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";

type PostsFile = { posts: string[] };

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const raw = (() => {
  try {
    return readFileSync(new URL("./POSTS.json", import.meta.url), "utf8");
  } catch {
    fail("POSTS.json not found next to main.ts");
  }
})();

let data: PostsFile;
try {
  data = JSON.parse(raw) as PostsFile;
} catch {
  fail("POSTS.json is not valid JSON");
}

if (!Array.isArray(data.posts) || data.posts.length === 0 || data.posts.length > 4) {
  fail("POSTS.json must list 1 to 4 post URLs");
}

const pattern = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const handles = new Set<string>();
const ids = new Set<string>();
for (const url of data.posts) {
  const m = pattern.exec(url);
  if (!m) fail(`not an X post URL: ${url}`);
  handles.add(m[2].toLowerCase());
  if (ids.has(m[3])) fail(`duplicate post id: ${m[3]}`);
  ids.add(m[3]);
}
if (handles.size !== 1) {
  fail("all posts must come from one X account");
}

const handle = [...handles][0];
const summary = {
  bounty: "boost-x-daily-20261207-2000",
  x_account: `@${handle}`,
  posts: data.posts,
  post_count: data.posts.length,
  status: "ok",
};

console.log("make.fun bounty: boost-x-daily-20261207-2000");
console.log(`X account: @${handle}`);
console.log(`Posts: ${data.posts.length}`);
for (const url of data.posts) console.log(` - ${url}`);
console.log("OK: POSTS.json is well-formed (1-4 posts, one account, no duplicates).");

// Write a deterministic summary (no timestamps, no randomness) to the
// output directory. Prefer $MAKEFUN_OUTPUT_DIR, then /output, then a local
// ./output next to this file (for local runs without the env var).
const outText = JSON.stringify(summary, null, 2) + "\n";
const candidates = [
  process.env.MAKEFUN_OUTPUT_DIR,
  "/output",
  new URL("./output", import.meta.url).pathname,
].filter((d): d is string => Boolean(d));
let written = false;
for (const dir of candidates) {
  try {
    mkdirSync(dir, { recursive: true });
    const file = `${dir}/output.json`;
    writeFileSync(file, outText, { mode: 0o644 });
    chmodSync(file, 0o644);
    console.log(`Wrote summary to ${file}`);
    written = true;
    break;
  } catch {
    // Try the next candidate.
  }
}
if (!written) fail("could not write summary to any output directory");

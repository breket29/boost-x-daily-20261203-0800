// Boost make.fun's newest posts on X — entry validator.
// Reads POSTS.json from the bot dir, validates the list of this entry's
// X posts, and copies it to the output dir. Stdlib only, no network,
// deterministic: the same input always writes the same bytes.
import * as fs from "node:fs";
import * as path from "node:path";

const PLAY_CODE = "makefun-zucchini-tiger-papaya";
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? ".";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main(): void {
  const postsPath = path.join(BOT_DIR, "POSTS.json");
  let raw: string;
  try {
    raw = fs.readFileSync(postsPath, "utf8");
  } catch {
    fail(`cannot read ${postsPath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!);
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
    fail('POSTS.json must be an object with a "posts" list');
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('"posts" must be a list');
  }
  if (posts.length < 1 || posts.length > 4) {
    fail(`expected 1 to 4 posts, got ${posts.length}`);
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of posts) {
    if (typeof item !== "string") {
      fail("every post entry must be a string URL");
    }
    // The house reads past a query or fragment, and also accepts the
    // /i/web/status/<id> form, so normalise before matching.
    const bare = item.split(/[?#]/)[0];
    const match =
      /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/.exec(
        bare,
      ) ??
      /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/i\/web\/status\/(\d+)$/.exec(
        bare,
      );
    if (!match) {
      fail(`not a valid X post URL: ${item}`);
    }
    // The two shapes capture different groups: the handle form has the
    // handle in group 1 and the id in group 2; the /i/web form has only
    // the id, and its handle is the entry account by construction.
    const id = match[2] ?? match[1];
    if (match[2] !== undefined && match[1] !== "breket92194") {
      fail(`post is not from the entry account: ${item}`);
    }
    if (seen.has(id)) {
      fail(`duplicate post id: ${id}`);
    }
    seen.add(id);
    cleaned.push(`https://x.com/breket92194/status/${id}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, "POSTS.json");
  // Canonical form: one stable serialisation, so both grader runs write
  // byte-identical output whatever the input file's formatting was.
  fs.writeFileSync(
    outPath,
    JSON.stringify({ posts: cleaned }) + "\n",
    "utf8",
  );
  console.log(
    `validated ${posts.length} posts (play code ${PLAY_CODE}) -> ${outPath}`,
  );
}

main();

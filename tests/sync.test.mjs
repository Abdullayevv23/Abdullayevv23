import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sync } from "../scripts/sync.mjs";

const username = "example";
const repo = {
  name: "example",
  owner: { login: username },
  private: false,
  visibility: "public",
  stargazers_count: 2,
  forks_count: 3,
  updated_at: "2026-01-29T01:00:00Z",
};
const user = { login: username, followers: 0, following: 1, public_repos: 1 };
const day = { date: "2026-01-29", contributionCount: 4 };
const graph = {
  data: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 4,
          weeks: [{ contributionDays: [day] }],
        },
      },
    },
  },
};

async function fixture(t, responses) {
  const dir = await mkdtemp(join(tmpdir(), "public-sync-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return {
    output: join(dir, "data.json"),
    token: "test-only",
    warn() {},
    wait: async () => {},
    async fetcher() {
      const value = responses.shift();
      if (value instanceof Error) throw value;
      if (value instanceof Response) return value;
      return Response.json(value);
    },
  };
}

test("private, internal, foreign and unlisted fields cannot reach assets", async (t) => {
  const options = await fixture(t, [
    user,
    [
      { ...repo, homepage: "javascript:alert(1)", secret: "hidden" },
      { ...repo, private: true, name: "hidden" },
      { ...repo, visibility: "internal", name: "hidden" },
      { ...repo, owner: { login: "hidden" }, name: "hidden" },
    ],
    graph,
  ]);
  const result = await sync(username, options);
  assert.equal(result.repos.length, 1);
  assert.equal(result.repos[0].homepage, "");
  assert.deepEqual(result.contributions, [{ date: day.date, count: 4 }]);
  assert.doesNotMatch(
    await readFile(options.output, "utf8"),
    /hidden|test-only|javascript:/,
  );
});

test("pagination deduplicates projects and clears deleted repositories", async (t) => {
  const entries = Array.from({ length: 100 }, (_, i) => ({
    ...repo,
    name: "r" + i,
  }));
  const options = await fixture(t, [
    { ...user, public_repos: 101 },
    entries,
    [entries[0], repo],
    graph,
    { ...user, public_repos: 0 },
    [],
    graph,
  ]);
  const result = await sync(username, options);
  assert.equal(result.stars, 202);
  assert.equal(result.forks, 303);
  assert.deepEqual((await sync(username, options)).repos, []);
});

test("network and quota failures never replace an existing public snapshot", async (t) => {
  const options = await fixture(t, [
    user,
    [repo],
    graph,
    new Error(),
    new Response(null, { status: 429 }),
    new Response(null, { status: 503 }),
    user,
    [],
    new Response(null, { status: 403 }),
  ]);
  const original = await sync(username, options);
  const serialized = await readFile(options.output, "utf8");
  assert.deepEqual(await sync(username, options), original);
  assert.deepEqual(await sync(username, options), original);
  assert.equal(await readFile(options.output, "utf8"), serialized);
  await assert.rejects(sync("another", options), /no matching snapshot/);
  await assert.rejects(sync("../invalid", options), /Invalid/);
});

test("authentication fallback sends no credentials to public calendar", async (t) => {
  const html =
    '<h2 id="js-contribution-activity-description">4 contributions</h2>' +
    '<td data-date="2026-01-29" id="contribution-day-component-0-0"></td>' +
    '<tool-tip for="contribution-day-component-0-0">4 contributions on January 29th.</tool-tip>';
  const options = await fixture(t, [
    new Response(null, { status: 401 }),
    user,
    [repo],
    { errors: [{}] },
    new Response(html),
  ]);
  const credentials = [];
  const result = await sync(username, {
    ...options,
    fetcher(url, init) {
      credentials.push(Boolean(init.headers.Authorization));
      return options.fetcher(url, init);
    },
  });
  assert.deepEqual(credentials, [true, false, true, true, false]);
  assert.deepEqual(result.contributions, [{ date: day.date, count: 4 }]);
});

test("unreconciled calendars are unavailable rather than invented", async (t) => {
  const mismatch = structuredClone(graph);
  mismatch.data.user.contributionsCollection.contributionCalendar
    .totalContributions++;
  const options = await fixture(t, [
    user,
    [repo],
    mismatch,
    new Response("unavailable"),
  ]);
  assert.deepEqual((await sync(username, options)).contributions, []);
});

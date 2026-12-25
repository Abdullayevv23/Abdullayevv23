import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { settings, eligible, siteCount, activity } from "./stats-data.mjs";
import { classify } from "./discovery.mjs";

const endpoint = "https://api.github.com";
const calendarQuery = `query PublicCalendar($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

function requireValid(ok) {
  if (!ok) throw new Error("Invalid or incomplete public GitHub data");
}

function count(value) {
  requireValid(Number.isSafeInteger(value) && value >= 0);
  return value;
}

function label(value) {
  return typeof value === "string"
    ? value.replace(/[\p{Cc}\p{Cf}]/gu, " ").trim()
    : "";
}

function safeUrl(value, avatar = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "";
    if (avatar && url.hostname !== "avatars.githubusercontent.com") return "";
    if (!avatar && (url.search || url.hash)) return "";
    return url.href;
  } catch {
    return "";
  }
}

function repository(item, username) {
  requireValid(
    /^[\w.-]{1,100}$/.test(item.name) && ![".", ".."].includes(item.name),
  );
  requireValid(
    typeof item.updated_at === "string" &&
      Number.isFinite(Date.parse(item.updated_at)),
  );
  return {
    name: item.name,
    description: label(item.description),
    language: label(item.language),
    stars: count(item.stargazers_count),
    forks: count(item.forks_count),
    updatedAt: item.updated_at,
    url: `https://github.com/${username}/${item.name}`,
    homepage: safeUrl(item.homepage),
  };
}

function calendar(result) {
  requireValid(!result.errors?.length);
  return validateCalendar(
    result.data.user.contributionsCollection.contributionCalendar,
  );
}

function validateCalendar(grid) {
  const days = grid.weeks.flatMap((week) => week.contributionDays);
  let previous = "";
  const contributions = days.map(({ date, contributionCount }) => {
    requireValid(/^\d{4}-\d{2}-\d{2}$/.test(date) && date > previous);
    requireValid(new Date(date).toISOString().slice(0, 10) === date);
    previous = date;
    return { date, count: count(contributionCount) };
  });
  requireValid(
    contributions.reduce((sum, day) => sum + day.count, 0) ===
      grid.totalContributions,
  );
  return contributions;
}

// Anonymous fallback. Use exact tooltip counts, never estimate from color levels.
async function publicCalendar(username, fetcher) {
  const response = await fetcher(
    `https://github.com/users/${username}/contributions`,
    {
      headers: { "Accept-Language": "en" },
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    },
  );
  requireValid(response.ok);
  const html = await response.text();
  const total = html.match(
    /id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\b/i,
  );
  requireValid(total);
  const dates = new Map();
  for (const [tag] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const id = tag.match(/\bid="(contribution-day-component-[\d-]+)"/)?.[1];
    if (id) dates.set(id, tag.match(/data-date="([^"]+)"/)[1]);
  }
  const contributionDays = [];
  for (const [, id, amount] of html.matchAll(
    /<tool-tip\b[^>]*for="(contribution-day-component-[\d-]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    contributionDays.push({
      date: dates.get(id),
      contributionCount:
        amount.toLowerCase() === "no" ? 0 : Number(amount.replaceAll(",", "")),
    });
  }
  requireValid(dates.size > 0 && dates.size === contributionDays.length);
  contributionDays.sort((a, b) => a.date.localeCompare(b.date));
  return validateCalendar({
    weeks: [{ contributionDays }],
    totalContributions: Number(total[1].replaceAll(",", "")),
  });
}

// Only call fixed GitHub endpoints. Never follow a redirect carrying authorization.
async function request(path, options, body, cache) {
  const { token, fetcher, wait } = options;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "profile-snapshot",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  if (cache?.etag) headers["If-None-Match"] = cache.etag;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetcher(endpoint + path, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      method: body ? "POST" : "GET",
      body: body && JSON.stringify(body),
    }).catch(() => null);
    if (response?.status === 304 && cache?.etag) return cache;
    if (response?.ok) {
      const result = await response.json();
      if (!cache) return result;
      const etag = response.headers.get("etag");
      if (Array.isArray(result)) {
        const link = response.headers.get("link");
        const last = link?.match(/[?&]page=(\d+)[^>]*>; rel="last"/);
        requireValid(!link || last);
        return { etag, value: count(last ? Number(last[1]) : result.length) };
      }
      const entries = Object.entries(result);
      for (const [name, bytes] of entries) {
        requireValid(name.length <= 100);
        count(bytes);
      }
      return { etag, value: Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b, "en"))) };
    }
    if (response?.status === 409 && path.includes("/commits?"))
      return { etag: null, value: 0 };
    if (response?.status === 401 && token && !body) {
      return request(path, { ...options, token: "" }, body, cache);
    }
    if (response && response.status < 500 && response.status !== 429 &&
        !(response.status === 403 && response.headers.get("retry-after"))) break;
    const retry = Number(response?.headers.get("retry-after") || 0);
    if (attempt === 2 || !Number.isFinite(retry) || retry > 5) break;
    await wait(Math.max(retry * 1000, 400 * 2 ** attempt));
  }
  throw new Error("GitHub API unavailable");
}

export async function sync(
  username,
  {
    output = "assets/generated/data.json",
    token = process.env.GITHUB_TOKEN,
    fetcher = fetch,
    wait = sleep,
    warn = console.warn,
    analytics = false,
    privateToken,
  } = {},
) {
  requireValid(
    typeof username === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(username),
  );
  const options = { token, fetcher, wait };
  const previous = await readFile(output, "utf8").catch(() => "");
  let cached;
  try {
    const parsed = JSON.parse(previous);
    if (
      parsed.username === username &&
      Array.isArray(parsed.repos) &&
      Array.isArray(parsed.contributions)
    )
      cached = parsed;
  } catch {
    /* No usable snapshot on the first run. */
  }

  let data;
  const selected = new Map();
  try {
    const path = "/users/" + username;
    const user = await request(path, options);
    requireValid(user.login === username);
    const seen = new Map();
    for (let page = 1; ; page++) {
      const list = await request(
        `${path}/repos?type=owner&sort=full_name&direction=asc&per_page=100&page=${page}`,
        options,
      );
      requireValid(Array.isArray(list) && list.length <= 100);
      for (const item of list) {
        if (
          item.private !== false ||
          item.visibility !== "public" ||
          item.owner?.login !== username
        )
          continue;
        const repo = repository(item, username);
        repo.isFork = item.fork === true;
        if (eligible(item)) selected.set(repo.name.toLowerCase(), { ...repo, topics:item.topics, fork:repo.isFork });
        seen.set(repo.name.toLowerCase(), repo);
      }
      if (list.length < 100) break;
      requireValid(page <= Math.ceil(count(user.public_repos) / 100) + 1);
    }
    requireValid(seen.size === count(user.public_repos));
    const repos = [...seen.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "en"),
    );
    data = {
      username,
      avatarUrl: safeUrl(user.avatar_url, true),
      followers: count(user.followers),
      following: count(user.following),
      stars: repos.reduce((sum, item) => sum + item.stars, 0),
      forks: repos.reduce((sum, item) => sum + item.forks, 0),
      repos,
      contributions: cached?.contributions ?? [],
    };
  } catch {
    if (!cached)
      throw new Error("GitHub sync failed and no matching snapshot exists");
    warn("GitHub sync failed. Retaining the last snapshot.");
    return cached;
  }
  let calendarAvailable = false;
  if (token) {
    try {
      data.contributions = calendar(
        await request("/graphql", options, {
          query: calendarQuery,
          variables: { login: username },
        }),
      );
      calendarAvailable = true;
    } catch {
      warn("GraphQL unavailable. Checking the public calendar.");
    }
  }
  if (!calendarAvailable) {
    try {
      data.contributions = await publicCalendar(username, fetcher);
      calendarAvailable = true;
    } catch {
      warn("Calendar unavailable. Retaining previous activity if present.");
    }
  }
  if (analytics) {
    try {
      requireValid(calendarAvailable && data.contributions.length >= 365);
      activity(data.contributions);
      const repositories = [];
      for (const item of selected.values()) {
        const base = "/repos/" + username + "/" + item.name;
        const old = cached?.analytics?.repositories.find(r => r.name === item.name);
        const langs = await request(base + "/languages", options, null,
          { etag: old?.languagesTag, value: old?.languages });
        const history = item.fork ? { value: null, etag: null } :
          await request(base + "/commits?per_page=1", options, null,
            { etag: old?.commitsTag, value: old?.commits });
        const previousRepo = cached?.repos.find(r=>r.name===item.name);
        let category=old?.category;
        if(!category || previousRepo?.updatedAt!==item.updatedAt || old.commits!==history.value){
          let readme="";
          try {
            const file=await request(base+"/readme",options);
            if(file.encoding==="base64" && typeof file.content==="string")
              readme=Buffer.from(file.content.slice(0,12000),"base64").toString("utf8");
          } catch { /* README is optional. Classify from other public metadata. */ }
          category=classify(item,readme,langs.value);
        }
        repositories.push({ name: item.name, category, commits: history.value, commitsTag: history.etag,
          languages: langs.value, languagesTag: langs.etag });
      }
      data.analytics = { repositories, sites: await siteCount(settings.publicSites, fetcher) };
      if (settings.includePrivate && settings.publishPrivateAggregates && privateToken) {
        const account = await request("/user", { ...options, token: privateToken });
        requireValid(account.login === username);
        data.analytics.privateOwned = count(account.owned_private_repos);
      }
      const self = data.repos.find(r => r.name === username);
      const updatedAt = self?.updatedAt;
      const prior = cached?.repos.find(r => r.name === username);
      // A bot publishing this snapshot also updates the profile repository timestamp.
      if (self && prior) self.updatedAt = prior.updatedAt;
      if (cached?.analytics?.refreshedAt) {
        data.analytics.refreshedAt = cached.analytics.refreshedAt;
        if (JSON.stringify(data) === JSON.stringify(cached)) return cached;
      }
      if (self && prior) self.updatedAt = updatedAt;
      data.analytics.refreshedAt = new Date().toISOString();
    } catch {
      if (!cached) throw new Error("Analytics unavailable and no snapshot exists");
      warn("Incomplete analytics. Retaining the previous snapshot.");
      return cached;
    }
  }
  const json = JSON.stringify(data, null, 2) + "\n";
  if (previous !== json) {
    await mkdir(dirname(output), { recursive: true });
    const tmp = output + "." + process.pid + ".tmp";
    await writeFile(tmp, json);
    await rename(tmp, output);
  }
  return data;
}

if (import.meta.main) {
  const { username } = JSON.parse(
    await readFile("config/profile.json", "utf8"),
  );
  const result = await sync(username, {
    analytics: true, privateToken: process.env.PROFILE_PRIVATE_TOKEN,
    token: process.env.GITHUB_ACTIONS === "true" ? process.env.GITHUB_TOKEN : "",
  });
  console.log(
    `Snapshot: ${result.repos.length} public repositories, ${result.contributions.length} calendar days`,
  );
}

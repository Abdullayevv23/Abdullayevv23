import { readFileSync } from "node:fs";
import Ajv from "ajv";

const string = { type: "string", minLength: 1, maxLength: 100 };
const strings = { type: "array", uniqueItems: true, items: string };
const bool = { type: "boolean" };

function config(name, properties) {
  const data = JSON.parse(readFileSync("config/" + name + ".json", "utf8"));
  const schema = { type: "object", additionalProperties: false, properties, required: Object.keys(properties) };
  const validate = new Ajv().compile(schema);
  if (!validate(data)) throw new Error("Check config/" + name + ".json");
  return data;
}

export const settings = config("analytics", {
  refreshMinutes: { const: 15 }, includePrivate: bool, publishPrivateAggregates: bool,
  excludeForks: bool, excludeArchived: bool, activityDays: { enum: [30, 90, 180, 365] },
  showLanguageChart: bool, showFocusAreas: bool, showContributionSnake: bool,
  show3DCalendar: bool, weeklyTotals: bool, excludeRepositories: strings,
  publicSites: { ...strings, maxItems: 20, items: { ...string, pattern: "^https://[a-z0-9-]+\\.github\\.io/[a-zA-Z0-9./_-]*$" } },
  languageMinimumPercent: { type: "number", minimum: 0, maximum: 100 }
});

export const rules = config("project-groups", {
  aliases: { type: "object", additionalProperties: string },
  focus: { type: "object", additionalProperties: strings }
});

export function activity(days) {
  let total = 0, active = 0, current = 0, longest = 0, peak = null, last = null;
  for (const day of days) {
    const date = Date.parse(day.date + "T00:00:00Z");
    if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== day.date ||
        (last !== null && date - last !== 86400000) || !Number.isSafeInteger(day.count) || day.count < 0)
      throw new Error("Invalid daily contribution sequence");
    total += day.count;
    if (day.count) {
      active++;
      current++;
      if (!peak || day.count > peak.count) peak = day;
    } else current = 0;
    longest = Math.max(current, longest);
    last = date;
  }
  return { total, active, current, longest, peak };
}

export function distribution(repositories, minimum = 1) {
  const bytes = new Map();
  let total = 0;
  for (const repo of repositories) {
    for (const [name, size] of Object.entries(repo.languages)) {
      if (!Number.isSafeInteger(size) || size < 0) throw new Error("Invalid byte count");
      total += size;
      bytes.set(name, (bytes.get(name) ?? 0) + size);
    }
  }
  if (!total) return [];
  const sorted = [...bytes].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "en"));
  let other = 0;
  const rows = [];
  for (const [name, size] of sorted) {
    const percent = size / total * 100;
    if (rows.length && percent < minimum) other += percent;
    else rows.push({ name, percent });
  }
  if (other) rows.push({ name: "Other", percent: other });
  return rows;
}

export function groups(projects, repos, mapping = rules) {
  const unique = new Map();
  for (const item of [...projects.filter(p => p.visible !== false), ...repos]) {
    const name = Object.hasOwn(mapping.aliases, item.name) ? mapping.aliases[item.name] : item.name;
    const key = (item.source||item.repository?.split("/").pop()||name).toLowerCase().replace(/[-_. ’‘']/g,"");
    const labels = unique.get(key) ?? new Set();
    const configured = Object.hasOwn(mapping.focus, name) ? mapping.focus[name] : [];
    for (const label of configured) labels.add(label);
    if(!labels.size && item.category && item.category!=="cube")
      labels.add(item.category==="ai"?"AI":item.category[0].toUpperCase()+item.category.slice(1));
    unique.set(key, labels);
  }
  const focus = new Map();
  for (const labels of unique.values()) {
    if (!labels.size) labels.add("Unclassified");
    for (const label of labels) focus.set(label, (focus.get(label) ?? 0) + 1);
  }
  return { size: unique.size, rows: [...focus].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], "en")) };
}

export function eligible(repo, options = settings) {
  return !(options.excludeForks && repo.fork || options.excludeArchived && repo.archived ||
    options.excludeRepositories.some(name => name.toLowerCase() === repo.name.toLowerCase()));
}

export async function siteCount(sites, fetcher) {
  const responses = await Promise.all(sites.map(async url => {
    try {
      const response = await fetcher(url, { method: "HEAD", redirect: "error", signal: AbortSignal.timeout(8000) });
      return response.ok;
    } catch { return false; }
  }));
  return { up: responses.filter(Boolean).length, checked: responses.length };
}

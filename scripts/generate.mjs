import { readFileSync, writeFileSync } from "node:fs";

const read = (file) =>
  JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const p = read("config/profile.json");
const theme = read("config/theme.json");
const folder = "assets/generated";
const d = read(folder + "/data.json");
if (!/^[a-zA-Z0-9-]{1,39}$/.test(p.username) || d.username !== p.username)
  throw Error("Profile mismatch");
const colors = {
  bg: "#030B07",
  surface: "#07140D",
  border: "#1B3928",
  accent: "#39FF88",
  muted: "#8BB69A",
  text: "#E6F7EB",
};
for (const key of Object.keys(colors)) {
  const value = theme.colors?.[key];
  if (/^#[0-9a-f]{6}$/i.test(value)) colors[key] = value;
}
const { bg, surface, border, accent, muted, text } = colors;
const clean = (value) =>
  String(value ?? "")
    .replace(/[\s\p{Cc}\p{Cf}]+/gu, " ")
    .trim();
const xml = (value) =>
  clean(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const md = (value) =>
  xml(value).replace(
    /[\\`*_{}[\]()#+!|~@]/gu,
    (c) => "&#" + c.charCodeAt(0) + ";",
  );
function safeUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) {
      return url.href.replaceAll("(", "%28").replaceAll(")", "%29");
    }
  } catch {
    /* Omit invalid optional links. */
  }
  return "";
}
const n = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);
const fmt = (value) => n(value)?.toLocaleString("en-US") ?? "—";
const days = d.contributions.filter(
  (day) => /^\d{4}-\d\d-\d\d$/.test(day.date) && n(day.count) !== null,
);
const repos = d.repos.filter(
  (repo) => !repo.private && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(repo.name),
);
const base = "https://github.com/" + p.username;
const pages = safeUrl(p.pagesUrl);
const name = clean(p.name) || p.username;
const title = clean(p.professionalTitle) || "Engineering portfolio";

function svg(filename, height, label, content, motion = "") {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="${height}" viewBox="0 0 1040 ${height}" role="img">
<title>${xml(label)}</title>
<style>
text{font-family:'JetBrains Mono',Consolas,'Liberation Mono',monospace}
@media (prefers-reduced-motion:no-preference){${motion}}
</style>
<rect x="1" y="1" width="1038" height="${height - 2}" fill="${bg}" stroke="${border}" stroke-width="2" rx="18"/>
${content}
</svg>\n`;
  writeFileSync(folder + "/" + filename + ".svg", source);
}
const label = (x, y, str, size = 16, color = muted, attrs = "") =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" ${attrs}>${xml(str)}</text>`;
const repeat = (size, fn) =>
  Array.from({ length: size }, (_, i) => fn(i)).join("\n");
const fit = (str, width, size) =>
  Math.min(size, Math.floor(width / (0.64 * Math.max(1, str.length))));

// An original, procedural contour map. Each ring samples the same ridge at a different elevation.
const rings = repeat(36, (i) => {
  const r = 21 + i * 6;
  const pts = Array.from({ length: 84 }, (_, j) => {
    const a = (2 * Math.PI * j) / 84;
    const radius =
      r *
      (1 +
        0.15 * Math.cos(3 * a + i * 0.045) +
        0.08 * Math.sin(5 * a - 0.5) +
        0.035 * Math.cos(8 * a));
    return [
      Math.round(815 + radius * Math.cos(a) * 1.21),
      Math.round(
        145 + radius * Math.sin(a) * 0.8 - radius * Math.cos(a) * 0.36,
      ),
    ].join(",");
  });
  return `<path d="M${pts.join(" ")}Z" stroke-opacity="${(0.94 - i * 0.024).toFixed(2)}" ${i % 6 === 0 ? 'stroke-width="2"' : ""}/>`;
});
const intro = "whoami";
svg(
  "banner",
  300,
  name + " · " + title,
  `
<defs>
  <clipPath id="frame"><rect x="2" y="2" width="1036" height="296" rx="17"/></clipPath>
  <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="${border}"/></pattern>
  <clipPath id="type"><rect class="type" x="75" y="57" width="100" height="34"/></clipPath>
</defs>
<g clip-path="url(#frame)">
  <rect x="522" width="518" height="300" fill="url(#grid)" opacity=".52"/>
  <g fill="none" stroke="${accent}" class="relief">${rings}</g>
  <path d="M522 0V300M0 242H1040" stroke="${border}"/>
  <circle class="ping" cx="815" cy="145" r="10" fill="none" stroke="${accent}"/>
  <circle cx="815" cy="145" r="4" fill="${text}"/>
  <path d="M829 134L907 56H994" stroke="${text}" fill="none"/>
  <rect x="907" y="27" width="87" height="28" rx="3" fill="${accent}"/>
  ${label(917, 47, "~/dev", 18, bg, 'font-weight="700"')}
  <rect y="243" width="1040" height="58" fill="${surface}"/>
</g>
<g fill="${muted}"><circle cx="43" cy="31" r="5" fill="${accent}"/><circle cx="61" cy="31" r="5" opacity=".7"/><circle cx="79" cy="31" r="5" opacity=".4"/></g>
${label(39, 83, "❯", 21, accent)}
${label(75, 83, intro, 21, accent, 'clip-path="url(#type)"')}
${label(36, 153, name, fit(name, 478, 60), text, 'font-weight="bold" letter-spacing="-1.5"')}
${label(40, 198, title, fit(title, 467, 24), accent)}
${label(40, 279, "@" + p.username, 19, text)}
${label(997, 279, "GITHUB  /  PROFILE", 16, muted, 'text-anchor="end" letter-spacing="2"')}
`,
  `
.type{animation:write 1s steps(6)}
@keyframes write{from{width:0}to{width:80px}}
.ping{animation:pulse 3.6s ease-out infinite}
@keyframes pulse{to{r:53px;opacity:0}}
.relief{transform-origin:815px 145px;animation:breathe 16s ease-in-out alternate infinite}
@keyframes breathe{to{transform:rotate(6deg) scale(1.04)}}`,
);

const stats = [
  ["Public repos", repos.length],
  ["Stars", d.stars],
  ["Forks", d.forks],
  ["Followers", d.followers],
  ["Following", d.following],
];
const languages = new Map();
for (const r of repos) {
  const key = clean(r.language);
  if (key) languages.set(key, (languages.get(key) ?? 0) + 1);
}
const ranked = [...languages].sort((a, b) => b[1] - a[1]);
const sum = ranked.reduce((v, r) => v + r[1], 0);
let left = 40;
const bars = ranked.map(([lang, count], i) => {
  const width = (960 * count) / sum;
  const str = `<rect x="${left}" y="162" width="${width}" height="9" fill="${[accent, muted, "#20B686", text][i % 4]}"><title>${xml(lang)} · ${count}</title></rect>`;
  left += width;
  return str;
});
const langText =
  ranked.map(([lang, count]) => lang + " " + count).join("   /   ") ||
  "No language data yet";
svg(
  "stats",
  208,
  "Public repository statistics and primary languages",
  stats
    .map(
      ([key, value], i) =>
        label(40 + i * 198, 47, key, 19) +
        label(
          40 + i * 198,
          94,
          fmt(value),
          34,
          i === 0 ? accent : text,
          'font-weight="bold"',
        ),
    )
    .join("") +
    `
<path d="M40 110H1000" stroke="${border}"/>
${label(40, 145, "PRIMARY LANGUAGE", 16, muted, 'letter-spacing="1.5"')}
${label(1000, 145, langText.slice(0, 74), fit(langText.slice(0, 74), 718, 18), text, 'text-anchor="end"')}
<rect x="40" y="162" width="960" height="9" rx="4" fill="${border}"/>
${bars.join("")}`,
);

const cells = days.slice(-371);
const offset = cells.length
  ? new Date(cells[0].date + "T00:00:00Z").getUTCDay()
  : 0;
const total = cells.reduce((acc, day) => acc + day.count, 0);
const max = Math.max(1, ...cells.map((day) => day.count));
const coords = cells.map((day, i) => [
  39 + Math.floor((i + offset) / 7) * 18,
  79 + ((i + offset) % 7) * 18,
  day,
]);
const route = [...coords].sort(
  ([x, y], [a, b]) => x - a || (((x - 39) / 18) % 2 ? b - y : y - b),
);
svg(
  "snake",
  228,
  "GitHub contribution calendar",
  cells.length
    ? `
${label(39, 46, "CONTRIBUTIONS", 18, muted, 'letter-spacing="2"')}
${label(1001, 46, fmt(total) + "  /  " + cells.length + " days", 19, text, 'text-anchor="end"')}
${coords.map(([x, y, day]) => `<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="${day.count ? accent : border}" opacity="${day.count ? (0.4 + (0.6 * day.count) / max).toFixed(2) : 1}"><title>${day.date} · ${day.count}</title></rect>`).join("")}
${route.length > 1 ? `<polyline class="snake" points="${route.map(([x, y]) => [x + 7, y + 7].join(",")).join(" ")}" fill="none" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" pathLength="100" stroke-dasharray="1.8 100"/>` : ""}`
    : label(40, 122, "Contribution data unavailable", 23),
  `
.snake{animation:trace 48s linear infinite}
@keyframes trace{to{stroke-dashoffset:-101.8}}`,
);

const links = [
  ["GitHub", base],
  ["Website", p.website],
  ["LinkedIn", p.linkedin],
  ["Telegram", p.telegram],
  ["CV", p.resumeUrl],
  ...(p.socialLinks ?? []).map((s) => [s.label, s.url]),
]
  .filter(([key, url]) => key && safeUrl(url))
  .map(([key, url]) => "[" + md(key) + "](" + safeUrl(url) + ")");
if (/^[\w+.-]+@[\w.-]+\.[a-z]+$/i.test(p.email))
  links.push("[Email](mailto:" + p.email + ")");
const featured = (p.featuredRepositories ?? [])
  .map((key) => repos.find((r) => r.name === key))
  .filter(Boolean);
const projects = (featured.length ? featured : repos).slice(0, 4);
const listing = projects
  .map(
    (r) =>
      "- **[" +
      md(r.name) +
      "](" +
      base +
      "/" +
      r.name +
      ")**" +
      (r.description ? " — " + md(r.description) : ""),
  )
  .join("\n");
const asList = (values) =>
  (values ?? [])
    .map((v) => md(v.name ?? v))
    .filter(Boolean)
    .join(" · ");
const tech = (p.technologies ?? [])
  .map((item) => clean(item.name ?? item))
  .filter(Boolean);
const rows = Math.ceil((tech.length + 1) / 4);
const marks = ["T", "✳", "ϟ", "{}", "△", "≡", "✓"];
const glyphs = {
  typescript: "TS",
  react: "✳",
  vite: "V",
  "node.js": "JS",
  prisma: "△",
  sqlite: "≡",
  playwright: "✓",
};
const cellsText = ["~/stack", ...tech].map((item, i) => {
  const x = 40 + (i % 4) * 249;
  const y = 54 + Math.floor(i / 4) * 64;
  if (!i) return label(x, y, item, 26, accent, 'font-weight="bold"');
  const icon = Object.hasOwn(glyphs, item.toLowerCase())
    ? glyphs[item.toLowerCase()]
    : marks[(i - 1) % marks.length];
  return `<g>
    <rect x="${x}" y="${y - 28}" width="40" height="40" rx="9" stroke="${border}" fill="${surface}"/>
    ${label(x + 20, y - 1, icon, 19, accent, 'text-anchor="middle" font-weight="bold"')}
    ${label(x + 54, y, item, fit(item, 161, 23), text)}
  </g>`;
});
svg("stack", rows * 64 + 24, "Technology stack", cellsText.join(""));
const focus = (p.specializations ?? []).map(clean).filter(Boolean);
const lines = clean(p.bio).match(/.{1,72}(?:\s|$)|\S{72}/gu) ?? [];
const focusRows = Math.ceil(focus.length / 3);
const y0 = 83 + lines.length * 33;
svg("overview", y0 + focusRows * 54 + 14, "About and technical focus",
  label(40, 43, "$ cat about.txt", 20, accent) +
  lines.map((line, i) => label(40, 83 + i * 33, line, 21, text)).join("") +
  focus.map((item, i) => {
    const x = 40 + i % 3 * 326;
    const y = y0 + Math.floor(i / 3) * 54;
    return `<rect x="${x}" y="${y-14}" width="308" height="44" rx="8" fill="${surface}" stroke="${border}"/>` +
      label(x + 13, y + 14, ">", 20, accent) +
      label(x + 39, y + 14, item, fit(item, 256, 19), text);
  }).join(""));
const readme =
  [
    pages ? "[![Profile of " + md(name) + "](" + folder + "/banner.svg)](" + pages + ")" : "![Profile of " + md(name) + "](" + folder + "/banner.svg)",
    [
      pages && "**[Open portfolio ↗](" + pages + ")**",
      "[Repositories](" + base + "?tab=repositories)",
      "[Contact](#contact)",
    ]
      .filter(Boolean)
      .join("  ·  "),
    (lines.length || focus.length) && "![" + md(p.bio) + " · " + asList(focus) + "](" + folder + "/overview.svg)",
    theme.sections?.stack !== false &&
      tech.length &&
      "![Stack · " + asList(p.technologies) + "](" + folder + "/stack.svg)",
    listing && "## Featured work",
    listing,
    "## GitHub activity",
    "![" +
      stats.map(([k, v]) => k + " " + fmt(v)).join(", ") +
      " · " +
      md(langText) +
      "](" +
      folder +
      "/stats.svg)",
    days.length
      ? "![" +
        fmt(total) +
        " contributions over " +
        cells.length +
        " days](" +
        folder +
        "/snake.svg)"
      : "Contribution history is currently unavailable.",
    "## Contact",
    links.join("  ·  "),
    "---",
    "`~/" + p.username + " $`  ·  [Back to top](" + base + "#readme)",
  ]
    .filter(Boolean)
    .join("\n\n") + "\n";
writeFileSync("README.md", readme);

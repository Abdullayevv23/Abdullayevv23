import { readFileSync, writeFileSync } from "node:fs";

const load = file => JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const validLabel = value => typeof value === "string" && /^[\w .+#/-]{1,32}$/.test(value);

function activeGroups(config, brands) {
  const groups = [];
  for (const [title, items] of Object.entries(config)) {
    if (!validLabel(title) || !Array.isArray(items)) throw Error("Invalid technology category");
    const visible = items.filter(({ name, icon, enabled }) => {
      const mark = Object.hasOwn(brands, icon) && brands[icon];
      if (!validLabel(name) || typeof enabled !== "boolean" ||
          !/^[a-fA-F0-9]{6}$/.test(mark?.color) ||
          !/^M[\dMmZzLlHhVvCcSsQqTtAaEe+., -]+$/.test(mark?.path)) {
        throw Error("Invalid technology or icon");
      }
      return enabled;
    });
    if (visible.length) groups.push({ title, items: visible });
  }
  return groups;
}

function render(groups, brands, compact, theme) {
  const width = compact ? 368 : 920;
  const columns = compact ? 2 : 4;
  const step = compact ? 38 : 44;
  const size = compact ? 14 : 16;
  const start = compact ? 15 : 200;
  const cell = (width - start - 8) / columns;
  const rows = [];
  let top = 0;

  for (const { title, items } of groups) {
    const height = Math.ceil(items.length / columns) * step + (compact ? 49 : 24);
    const labels = !compact && title.length > 17
      ? title.replace(" and ", " and\n").replace(/^Mobile /, "Mobile\n").split("\n")
      : [title];
    const labelY = compact ? 26 : (height / 2 + 5 - 10 * (labels.length - 1));
    const header = labels.map((line, i) =>
      `<text x="21" y="${labelY + i * 20}" fill="#A8CCFF" font-weight="600">${line}</text>`
    ).join("");
    const entries = items.map(({ name, icon }, i) => {
      const x = start + cell * (i % columns);
      const y = (compact ? 38 : 12) + step * (Math.floor(i / columns) + 0.5);
      const fit = name.length * size * 0.52 > cell - 42
        ? ` textLength="${cell - 42}" lengthAdjust="spacingAndGlyphs"` : "";
      const { color, path } = brands[icon];
      return `<g transform="translate(${x} ${y})">
<path transform="translate(0 -12)" fill="#${color}" fill-rule="evenodd" d="${path}"/>
<text x="33" y="5"${fit}>${name}</text></g>`;
    }).join("\n");
    rows.push(`<g transform="translate(0 ${top})">
<rect x=".5" y=".5" width="${width-1}" height="${height-1}" rx="14" fill="url(#navy)" stroke="#283D5C"/>
<rect x="8" y="${compact ? 15 : height/2-9}" width="3" height="${compact ? 12 : 18}" rx="1.5" fill="${theme.accent}"/>
${header}
${entries}</g>`);
    top += height + 8;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${top-8}" fill="${theme.primary}" font-family="Inter,Arial,sans-serif" font-size="${size}">
<title>Technology stack</title>
<defs><linearGradient id="navy" x2="1" y2=".3"><stop stop-color="#152642"/><stop offset=".55" stop-color="#101B2D"/><stop offset="1" stop-color="#101828"/></linearGradient></defs>
${rows.join("\n")}
</svg>\n`;
}

export function stack() {
  const { glass } = load("config/theme.json");
  if (![glass.primary, glass.accent].every(value => /^#[\da-f]{6}$/i.test(value))) {
    throw Error("Invalid stack colors");
  }
  const brands = load("assets/icons/brands.json");
  const groups = activeGroups(load("config/technologies.json"), brands);
  if (!groups.length) return "";
  const alt = groups.map(({ title, items }) =>
    title + " — " + items.map(item => item.name).join(", ")
  ).join(". ");
  writeFileSync("assets/icons/stack.svg", render(groups, brands, false, glass));
  writeFileSync("assets/icons/stack-mobile.svg", render(groups, brands, true, glass));
  return `<picture>
  <source media="(max-width: 999px)" srcset="assets/icons/stack-mobile.svg">
  <img width="100%" src="assets/icons/stack.svg" alt="${alt}">
</picture>`;
}

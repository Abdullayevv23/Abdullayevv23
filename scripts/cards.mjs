import { readFileSync, statSync } from "node:fs";

const config = new URL("../config/projects.json", import.meta.url);
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escape(value) {
  if (typeof value !== "string" || !value.trim() || /[\p{Cc}\p{Cf}]/u.test(value))
    throw Error("Invalid project text");
  return value.replace(/[&<>"']/g, char => entities[char]);
}

function link(url, label, publicRepos) {
  if (!url) return "";
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      parsed.port || parsed.search || parsed.hash ||
      !["github.com", "abdullayevv23.github.io"].includes(parsed.hostname))
    throw Error("Project URL is not approved");
  if (parsed.hostname === "github.com" &&
      !publicRepos.includes(parsed.pathname.slice(1)))
    throw Error("Repository is not in the public snapshot");
  return '<a href="' + escape(parsed.href) + '">' + label + '</a>';
}

function card(project, wide, repos) {
  const { name, category, description, artwork, alt, technologies = [], status, repository, demo } = project;
  const lines = [];
  if (artwork) {
    if (!/^[a-z0-9-]+\.(?:jpg|webp|png)$/.test(artwork))
      throw Error("Invalid project artwork filename");
    const path = "assets/projects/" + artwork;
    if (!statSync(new URL("../" + path, import.meta.url)).isFile())
      throw Error("Missing project artwork");
    lines.push('<img width="100%" src="' + path + '" alt="' + escape(alt) + '">');
  }
  lines.push("<strong>" + escape(name) + "</strong>", "<em>" + escape(category) + "</em>");
  if (description) lines.push(escape(description));
  if (technologies.length) lines.push(technologies.map(escape).join(" · "));
  if (status) lines.push(escape(status));
  const links = [link(repository, "Repository", repos), link(demo, "Demo", repos)].filter(Boolean);
  if (links.length) lines.push(links.join(" · "));
  return '<td valign="top" ' + (wide ? 'colspan="2"' : 'width="50%"') + '>' + lines.join("<br>") + "</td>";
}

export function cards(entries = JSON.parse(readFileSync(config, "utf8")), publicRepos = []) {
  const visible = entries.filter(p => p.visible === true);
  if (!visible.length) return "";
  const rows = [];
  for (let i = 0; i < visible.length; i++) {
    const current = visible[i];
    const next = visible[i + 1];
    const wide = current.wide || !next || next.wide;
    let row = card(current, wide, publicRepos);
    if (!wide) row += "\n" + card(visible[++i], false, publicRepos);
    rows.push("<tr>\n" + row + "\n</tr>");
  }
  return ["## Selected projects", "", "<table>", ...rows, "</table>", "",
    "<sub>Product illustrations are conceptual mockups.</sub>"].join("\n");
}

import "./style.css";
import {
  createIcons,
  Terminal,
  ArrowUpRight,
  CodeXml,
  Github,
  BookOpen,
  Copy,
  Check,
  Star,
  Users,
  GitFork,
  FolderGit2,
  Search,
  Menu,
  Layers,
  Activity,
  Radio,
  Share2,
  CornerDownRight,
  Download,
  MapPin,
  ExternalLink,
  Cpu,
  CircleDot,
  ChartNoAxesColumn,
  Command,
} from "lucide";
import profile from "../config/profile.json";
import t from "../config/theme.json";
import data from "../assets/generated/data.json";
import snake from "../assets/generated/snake.svg?url";
import { terrain } from "./terrain";

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const esc = (value: unknown) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
function url(s: string) {
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password
      ? esc(u.href)
      : "";
  } catch {
    return "";
  }
}
const icon = (i: string) =>
  '<i aria-hidden="true" data-lucide="' + i + '"></i>';
const icons = () =>
  createIcons({
    icons: {
      Terminal,
      ArrowUpRight,
      CodeXml,
      Github,
      BookOpen,
      Copy,
      Check,
      Star,
      Users,
      GitFork,
      FolderGit2,
      Search,
      Menu,
      Layers,
      Activity,
      Radio,
      Share2,
      CornerDownRight,
      Download,
      MapPin,
      ExternalLink,
      Cpu,
      CircleDot,
      ChartNoAxesColumn,
      Command,
    },
  });
const p = profile,
  user = esc(p.username),
  name = esc(p.name || p.username),
  gh = "https://github.com/" + encodeURIComponent(p.username);
const ext = (href: string, content: string) =>
  url(href)
    ? '<a target="_blank" rel="noopener noreferrer" href="' +
      url(href) +
      '">' +
      content +
      icon("arrow-up-right") +
      "</a>"
    : "";
const css = document.documentElement.style;
for (const [key, c] of Object.entries(t.colors))
  if (/^#[a-f0-9]{6}$/i.test(c)) css.setProperty("--" + key, c);
css.setProperty("--radius", Math.max(0, Math.min(t.radius, 28)) + "px");
css.setProperty(
  "--mono",
  '"' + t.font + ' Variable", "' + t.font + '", monospace',
);
css.setProperty(
  "--body",
  '"' + t.bodyFont + ' Variable", "' + t.bodyFont + '", sans-serif',
);
css.setProperty("--intensity", String(t.animationIntensity));
type Repository = {
  name: string;
  description: string;
  url: string;
  stars: number;
  forks: number;
  updatedAt: string;
  language: string;
  homepage: string;
};
const repos: Repository[] = data.repos;
const days: { date: string; count: number }[] = data.contributions;
const total = days.length ? days.reduce((sum, d) => sum + d.count, 0) : null;
const avatar = url(p.avatarUrl) || url(data.avatarUrl + "&s=288");
const metric = (label: string, n: number | null, i: string) =>
  '<div class="metric"><span>' +
  icon(i) +
  label +
  '</span><strong data-n="' +
  (n ?? "") +
  '">' +
  (n ?? "—") +
  "</strong></div>";
const title = (i: string, label: string) => "<h2>" + icon(i) + label + "</h2>";
const langs = [...new Set(repos.map((r) => r.language).filter(Boolean))];
const colors: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  HTML: "#e34c26",
  CSS: "#663399",
  Rust: "#dea584",
  Go: "#00add8",
};
const dot = (l: string) =>
  '<i class="dot" style="background:' +
  (colors[l] || "var(--accent)") +
  '"></i>';
const tags = p.technologies.map((a) => "<span>" + esc(a) + "</span>");
const links = [
  { label: "GitHub", url: gh },
  { label: "Website", url: p.website },
  { label: "Telegram", url: p.telegram },
  { label: "LinkedIn", url: p.linkedin },
  ...p.socialLinks,
] as { label: string; url: string }[];
const nav =
  '<a href="#overview">Overview</a>' +
  (t.sections.repositories ? '<a href="#repositories">Repositories</a>' : "") +
  ext(gh + "?tab=stars", "Stars") +
  '<a href="#contact">Contact</a>';
const summary = days
  .slice(-84)
  .map(
    (d) =>
      '<i title="' +
      esc(d.date) +
      ": " +
      d.count +
      '" class="cell ' +
      (d.count ? "lit" : "") +
      '"></i>',
  )
  .join("");
const most = [...repos].sort((a, b) => b.stars - a.stars)[0];
const activity = [...repos]
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  .slice(0, 4);
const date = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
document.body.innerHTML = `
<a href="#content" class="skip">Skip to portfolio</a>
<header><div class="wrap bar"><a class="brand" href="#overview"><b>${icon("terminal")}</b>${user}<em>_</em></a>
<nav id="nav" aria-label="Main">${nav}</nav><div class="end">${ext(gh, icon("github") + "GitHub")}<button class="menu" aria-label="Toggle navigation" aria-controls="nav" aria-expanded="false">${icon("menu")}</button></div></div></header>
<main class="wrap" id="content">
<div class="path" id="overview"><span>~/</span> portfolio <span>/</span> overview <small>${icon("radio")} GitHub snapshot</small></div>
<div class="layout">
<aside aria-label="Account overview" class="panel identity"><div class="portrait"><img src="${avatar}" alt="${user} GitHub avatar" width="130" height="130"></div>
<h2>${name}</h2><a class="handle" href="${gh}">@${user}</a>
<strong>${esc(p.professionalTitle)}</strong><p>${esc(p.bio)}</p>
${p.location ? icon("map-pin") + esc(p.location) : ""} ${esc(p.company)}
<div class="stats">${metric("Stars", data.stars, "star") + metric("Public repos", repos.length, "folder-git-2") + metric("Followers", data.followers, "users") + metric("Contributions", total, "activity")}</div>
<div class="quick"><h3>Quick links</h3>${ext(gh + "/" + user + "#readme", icon("book-open") + "Profile README")}
${t.sections.repositories ? '<a href="#repositories">' + icon("folder-git-2") + "Featured projects</a>" : ""}
${t.sections.stack ? '<a href="#stack">' + icon("layers") + "Tech stack</a>" : ""}
${ext(p.resumeUrl, icon("download") + "Download CV")}<a href="#contact">${icon("corner-down-right")}Contact</a></div></aside>
<div class="center">
<section class="hero panel"><div class="shell"><div class="lights"><i></i><i></i><i></i></div><span>profile.sh</span>${icon("terminal")}</div>
<div class="scene">${terrain()}<div class="rain" aria-hidden="true"></div><div class="persona">
<div class="cmd"><span>$</span> <span class="type">whoami</span><b></b></div>
<h1>${name}</h1><strong>${esc(p.professionalTitle)}</strong>
<p>${esc(p.bio)}</p><div class="tags">${tags.slice(0, 3).join("")}</div></div></div>
<div class="herofoot"><img src="${avatar}" alt="" width="30" height="30"><span>${repos.length} public repo${repos.length === 1 ? "" : "s"} · ${data.stars} stars</span><div class="mini" aria-label="Last twelve weeks">${summary}</div></div></section>
${t.sections.activity ? `<section class="panel block activity">${title("activity", "Contribution activity")}<p>${total === null ? "Contribution data unavailable" : "<b>" + total + "</b> contributions in the last year"}</p>${days.length ? '<img class="snake" width="1040" height="228" src="' + snake + '" alt="GitHub contribution calendar for the past year">' : ""}</section>` : ""}
${
  t.sections.repositories
    ? `<section id="repositories">${title("folder-git-2", "Public repositories")}<div class="filters"><label>${icon("search")}<input type="search" placeholder="Search repositories" aria-label="Search repositories"></label>
<select aria-label="Language"><option value="">All languages</option>${langs.map((l) => "<option>" + esc(l) + "</option>").join("")}</select>
<select id="sort" aria-label="Sort repositories"><option value="updated">Recently updated</option><option value="stars">Most stars</option><option value="name">Name</option><option value="featured">Featured</option></select></div>
<div class="cards" aria-live="polite"></div></section>`
    : ""
}
</div>
<aside aria-label="Engineering details" class="right">
<section class="panel block">${title("cpu", "Cyber profile")}<h3>Current focus</h3><strong>${esc(p.professionalTitle)}</strong>
${p.availability ? "<p>" + esc(p.availability) + "</p>" : ""}<h3>Specializations</h3>${p.specializations.map((x) => '<div class="focus">' + icon("corner-down-right") + esc(x) + "</div>").join("")}
<div class="share"><button id="share">${icon("share-2")}Share profile</button><button id="copy" title="Copy link" aria-label="Copy link">${icon("copy")}</button></div>
<output role="status"></output></section>
${t.sections.stack ? `<section class="panel block" id="stack">${title("layers", "Tech stack")}<div class="tags">${tags.join("")}</div></section>` : ""}
${
  t.sections.languages
    ? `<section class="panel block">${title("chart-no-axes-column", "Languages")}<p>By public repository</p>${
        langs
          .map((l) => {
            const num = repos.filter((r) => r.language === l).length;
            return (
              '<div class="language">' +
              dot(l) +
              esc(l) +
              " <span>" +
              num +
              '</span></div><progress value="' +
              num +
              '" max="' +
              repos.length +
              '"></progress>'
            );
          })
          .join("") || "<p>No language data yet.</p>"
      }</section>`
    : ""
}
<section class="panel block">${title("git-fork", "GitHub activity")}<p>${data.forks} forks · ${data.following} following</p>
${most?.stars ? "<h3>Most starred</h3>" + ext(most.url, esc(most.name) + " · " + most.stars) : ""}
<h3>Recently updated</h3>${activity.map((r) => '<div class="recent">' + ext(r.url, esc(r.name)) + "<small>" + date(r.updatedAt) + "</small></div>").join("")}</section></aside></div>
<footer id="contact"><h2>${icon("terminal")}Contact</h2>${links.map((l) => ext(l.url, esc(l.label))).join("")}${/^[\w.+-]+@[\w.-]+$/.test(p.email) ? '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + "</a>" : ""}<a href="#overview">Back to top ↑</a></footer></main>`;
if (t.sections.repositories) {
  const input = $<HTMLInputElement>("input"),
    [lang, sort] = document.querySelectorAll("select");
  sort.value = t.repositories.sort;
  const featured = (s: string) => p.featuredRepositories.some((r) => r === s);
  function render() {
    const list = repos.filter(
      (r) =>
        (!lang.value || lang.value === r.language) &&
        (r.name + " " + r.description)
          .toLowerCase()
          .includes(input.value.toLowerCase().trim()),
    );
    list.sort((a, b) =>
      sort.value === "name"
        ? a.name.localeCompare(b.name)
        : sort.value === "stars"
          ? b.stars - a.stars
          : b.updatedAt.localeCompare(a.updatedAt),
    );
    if (t.repositories.featuredFirst && sort.value === "featured")
      list.sort((a, b) => Number(featured(b.name)) - Number(featured(a.name)));
    $(".cards").innerHTML =
      list
        .map(
          (
            r,
          ) => `<article class="panel block"><div class="row">${ext(r.url, icon("book-open") + esc(r.name))}<small>Public</small></div><p>${esc(r.description)}</p>
 <div class="row meta">${r.language ? dot(r.language) + esc(r.language) : ""}${icon("star")}${r.stars} ${icon("git-fork")}${r.forks}<span>${date(r.updatedAt)}</span></div>${ext(r.homepage, "Demo")}</article>`,
        )
        .join("") || "<p>No matching repositories.</p>";
    icons();
  }
  input.oninput = lang.onchange = sort.onchange = render;
  render();
}
icons();
const menu = $("button.menu");
function toggle(open: boolean) {
  menu.setAttribute("aria-expanded", String(open));
  $("nav").classList.toggle("open", open);
}
menu.onclick = () => toggle(menu.getAttribute("aria-expanded") !== "true");
$("nav").onclick = () => toggle(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggle(false);
    menu.focus();
  }
});
async function copy() {
  try {
    await navigator.clipboard.writeText(location.href.split("#")[0]);
    $("output").textContent = "Link copied";
  } catch {
    $("output").textContent = location.href.split("#")[0];
  }
}
$('.quick a[href="#repositories"]')?.addEventListener("click", () => {
  if (t.repositories.featuredFirst) {
    const sort = $<HTMLSelectElement>("#sort");
    sort.value = "featured";
    sort.dispatchEvent(new Event("change"));
  }
});
$("#copy").onclick = copy;
$("#share").onclick = async () => {
  if (!navigator.share) return copy();
  try {
    await navigator.share({
      title: document.title,
      url: location.href.split("#")[0],
    });
  } catch (e) {
    if ((e as Error).name !== "AbortError") await copy();
  }
};
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
if (!reduce.matches && t.animationIntensity > 0) {
  if (t.backgroundEffects)
    $(".rain").innerHTML = Array.from(
      { length: 19 },
      (_, i) =>
        '<i style="left:' +
        ((i * 37) % 100) +
        "%;animation-delay:-" +
        i * 1.31 +
        's">01<br>10<br>01</i>',
    ).join("");
  const observer = new IntersectionObserver((entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      target.classList.toggle("paused", !isIntersecting);
      if (isIntersecting && !target.hasAttribute("data-seen")) {
        target.setAttribute("data-seen", "");
        target.animate(
          [
            { opacity: 0.5, transform: "translateY(7px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 400 },
        );
      }
    }),
  );
  document.querySelectorAll(".panel").forEach((x) => observer.observe(x));
  document.querySelectorAll<HTMLElement>("[data-n]").forEach((el) => {
    const n = Number(el.dataset.n);
    if (n > 0) {
      const start = performance.now();
      function step(now: number) {
        const f = Math.min(1, (now - start) / 550);
        el.textContent = String(Math.round(f * n));
        if (f < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  });
  if (matchMedia("(pointer:fine)").matches && t.backgroundEffects) {
    const hero = $(".hero");
    hero.onpointermove = (e) => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty("--x", e.clientX - box.left + "px");
      hero.style.setProperty("--y", e.clientY - box.top + "px");
      hero.style.setProperty(
        "--shift",
        ((e.clientX - box.left) / box.width - 0.5) * 10 + "px",
      );
    };
  }
}

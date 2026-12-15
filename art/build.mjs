// Renders the README's static tech and experience artwork
// from the HTML below, so the images can be edited and re-rendered instead of
// hand-made. Run from this folder:
//
//   npm install && node build.mjs
//
// Uses the system Chrome (CHROME env var overrides the path) and the Poppins
// and Inter fonts installed locally. Icons come from devicon (full colour) and
// simple-icons (single colour, tinted with the brand hex).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const require = createRequire(import.meta.url);
const deviconDir = join(dirname(require.resolve("devicon/package.json")), "icons");
const simpleIcons = require("simple-icons");

// ---------- icon helpers ----------

// Devicon SVGs share class names and gradient ids across files; prefix them so
// many inline SVGs on one page don't restyle each other.
let uid = 0;
function scopeSvg(svg) {
  const p = `i${uid++}_`;
  return svg
    .replace(/<\?xml[^>]*>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\bid="([^"]+)"/g, `id="${p}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`)
    .replace(/(xlink:)?href="#([^"]+)"/g, `href="#${p}$2"`)
    .replace(/class="([^"]+)"/g, (_, c) => `class="${c.split(/\s+/).map((x) => p + x).join(" ")}"`)
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, b) =>
      a + css.replace(/\.([A-Za-z_][\w-]*)(?=[^{}]*\{)/g, `.${p}$1`) + b,
    );
}

function dev(name, variant = "original", recolor = {}) {
  let svg = readFileSync(join(deviconDir, name, `${name}-${variant}.svg`), "utf8");
  for (const [from, to] of Object.entries(recolor)) svg = svg.replaceAll(from, to);
  return scopeSvg(svg);
}

function si(slug, color) {
  const icon = Object.values(simpleIcons).find((v) => v && v.slug === slug);
  if (!icon) throw new Error(`simple-icons has no ${slug}`);
  return `<svg viewBox="0 0 24 24"><path fill="${color ?? "#" + icon.hex}" d="${icon.path}"/></svg>`;
}

function img(file) {
  const data = readFileSync(join(root, file)).toString("base64");
  const type = file.endsWith(".svg") ? "image/svg+xml" : "image/png";
  return `<img src="data:${type};base64,${data}"/>`;
}

const WHITE = "#F3F5F9";

// ---------- tech stack ----------

const TECH = [
  {
    label: "Languages",
    accent: "#8EEBE2",
    items: [
      ["Python", dev("python")],
      ["TypeScript", dev("typescript")],
      ["JavaScript", dev("javascript")],
      ["C++", dev("cplusplus")],
      ["C", dev("c")],
      ["Swift", dev("swift")],
      ["Rust", si("rust", WHITE)],
      ["Go", dev("go", "original")],
      ["Java", dev("java")],
      ["Bash", si("gnubash", WHITE)],
    ],
  },
  {
    label: "AI / ML",
    accent: "#F0BE72",
    items: [
      ["PyTorch", dev("pytorch")],
      ["vLLM", si("vllm")],
      ["CUDA", si("nvidia")],
      ["Hugging Face", si("huggingface")],
      ["MLX", si("apple", WHITE)],
      ["ONNX", si("onnx", WHITE)],
      ["NumPy", dev("numpy")],
      ["OpenCV", dev("opencv")],
      ["Claude", dev("claude")],
    ],
  },
  {
    label: "Browsers",
    accent: "#8E86FF",
    items: [
      ["Firefox", dev("firefox")],
      ["Chromium", img("assets/logos/chromium.png")],
      ["Playwright", dev("playwright")],
      ["Puppeteer", dev("puppeteer")],
      ["Selenium", dev("selenium")],
      ["Camoucat", img("assets/logos/camoucat-mark.svg")],
    ],
  },
  {
    label: "Web & Data",
    accent: "#7CC4FF",
    items: [
      ["React", dev("react")],
      ["Svelte", dev("svelte")],
      ["Node.js", dev("nodejs")],
      ["Vite", dev("vitejs")],
      ["FastAPI", dev("fastapi")],
      ["Hono", si("hono")],
      ["Stripe", si("stripe")],
      ["Postgres", dev("postgresql")],
      ["Redis", dev("redis")],
    ],
  },
  {
    label: "Infrastructure",
    accent: "#FF8FA3",
    items: [
      ["AWS", dev("amazonwebservices", "original", { "#252f3e": WHITE, "#252F3E": WHITE })],
      ["Cloudflare", si("cloudflare")],
      ["Docker", si("docker")],
      ["Kubernetes", dev("kubernetes")],
      ["GitHub Actions", si("githubactions")],
      ["Linux", dev("linux")],
      ["Nginx", si("nginx")],
      ["Caddy", si("caddy")],
    ],
  },
];

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: transparent; }
  body { font-family: Inter, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }
  .card {
    position: relative; overflow: hidden; width: 1200px; border-radius: 24px;
    background:
      radial-gradient(900px 300px at 0% 0%, rgba(142,235,226,.07), transparent 60%),
      radial-gradient(700px 300px at 100% 100%, rgba(142,134,255,.08), transparent 60%),
      linear-gradient(160deg, #141925 0%, #0E121C 55%, #0B0F1A 100%);
    border: 1px solid #222A38;
  }
  .card::before {
    content: ""; position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px);
    background-size: 32px 32px;
    mask-image: linear-gradient(180deg, #000, transparent 85%);
  }
  .kicker {
    font: 700 12px/1 Inter, sans-serif; letter-spacing: .22em; text-transform: uppercase;
    color: #7D879C; display: flex; align-items: center; gap: 10px;
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 12px currentColor; }
  .title { font: 700 30px/1.1 Poppins, sans-serif; color: #fff; letter-spacing: -.01em; }
  .title span {
    background: linear-gradient(90deg, #fff, #8EEBE2); -webkit-background-clip: text; color: transparent;
  }
`;

function techHtml() {
  const rows = TECH.map(
    (g) => `
    <div class="row" style="--accent:${g.accent}">
      <div class="label">${g.label}</div>
      <div class="icons">
        ${g.items
          .map(
            ([name, svg]) => `
          <div class="t">
            <div class="tile">${svg}</div>
            <div class="cap">${name}</div>
          </div>`,
          )
          .join("")}
      </div>
    </div>`,
  ).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
    .tech {
      width: 100%;
      padding: 8px 24px;
      background: #151f18;
      border: 1px solid #334433;
    }
    .tech::before { content: none; }
    .row {
      display: grid;
      grid-template-columns: 140px minmax(0, 1fr);
      align-items: center;
      gap: 14px;
      padding: 14px 0;
    }
    .row + .row { border-top: 1px solid #354438; }
    .label {
      color: var(--accent);
      font: 600 17px/1.2 "IBM Plex Mono", monospace;
    }
    .icons { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 6px; }
    .t { display: grid; justify-items: center; align-content: start; gap: 5px; text-align: center; }
    .tile {
      width: 38px; height: 38px; border-radius: 9px;
      display: grid; place-items: center;
      background: #202c23;
    }
    .tile svg, .tile img { width: 27px; height: 27px; display: block; }
    .cap { font: 500 15px/1.15 Inter, sans-serif; color: #e9f1e7; }
    @media (max-width: 560px) {
      .tech { padding: 4px 14px; border-radius: 16px; }
      .row { grid-template-columns: 1fr; gap: 10px; padding: 12px 0; }
      .icons { grid-template-columns: repeat(5, minmax(0, 1fr)); row-gap: 9px; }
      .cap { font-size: 14px; }
    }
  </style></head><body>
  <div class="card tech">
    ${rows}
  </div></body></html>`;
}

// ---------- experience ----------

const NU = `<div class="mono" style="background:#C8102E">NU</div>`;
const COLUMNS = [
  {
    label: "Now",
    accent: "#8EEBE2",
    items: [
      { logo: img("assets/logos/jobharvest.png"), name: "JobHarvest", sub: "Founder" },
      { logo: img("assets/logos/captchakraken-tile.png"), name: "CaptchaKraken", sub: "Creator" },
      { logo: img("assets/logos/camouwolf-tile.png"), name: "CamouBrowser", sub: "Creator · Camouwolf" },
    ],
  },
  {
    label: "Open source",
    accent: "#8E86FF",
    items: [
      { logo: img("assets/logos/camoucat-tile.png"), name: "Camoufox", sub: "Maintainer", pill: "125 PRs merged" },
      { logo: `<div class="glyph" style="background:#0F1730">${si("vllm")}</div>`, name: "vLLM Metal", sub: "Contributor", pill: "4 PRs merged" },
      { logo: `<div class="glyph" style="background:#1B1F2B">${dev("typescript", "plain", { "#007acc": "#3178C6" })}</div>`, name: "camoufox-js", sub: "Contributor", pill: "6 PRs merged" },
    ],
  },
  {
    label: "Before",
    accent: "#F0BE72",
    items: [
      { logo: `<div class="glyph" style="background:#262B38">${si("apple", WHITE)}</div>`, name: "Apple", sub: "SWE Intern · 2023" },
      { logo: `<div class="glyph" style="background:#1BA0D7">${si("cisco", "#fff")}</div>`, name: "Cisco", sub: "SWE Intern · 2022" },
      { logo: NU, name: "Northeastern", sub: "CS & Math · 2024" },
    ],
  },
];

function experienceHtml() {
  const cols = COLUMNS.map(
    (c) => `
    <div class="col">
      <div class="kicker"><i class="dot" style="background:${c.accent};color:${c.accent}"></i>${c.label}</div>
      ${c.items
        .map(
          (it) => `
        <div class="item">
          <div class="logo">${it.logo}</div>
          <div>
            <div class="name">${it.name}</div>
            <div class="sub">${it.sub}${it.pill ? `<span class="pill">${it.pill}</span>` : ""}</div>
          </div>
        </div>`,
        )
        .join("")}
    </div>`,
  ).join('<div class="sep"></div>');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
    .card { padding: 40px 48px 40px; }
    .head { margin-bottom: 30px; position: relative; }
    .grid { display: flex; gap: 0; position: relative; }
    .col { flex: 1; display: flex; flex-direction: column; gap: 22px; padding: 0 28px; }
    .col:first-child { padding-left: 0; }
    .col:last-child { padding-right: 0; }
    .sep { width: 1px; background: linear-gradient(180deg, transparent, rgba(255,255,255,.09), transparent); }
    .item { display: flex; align-items: center; gap: 16px; }
    .logo { width: 56px; height: 56px; flex: none; }
    .logo > img, .logo > .glyph, .logo > .mono {
      width: 56px; height: 56px; border-radius: 15px; display: grid; place-items: center;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 6px 18px rgba(0,0,0,.35);
    }
    .glyph svg { width: 30px; height: 30px; }
    .sub { display: flex; align-items: center; gap: 10px; white-space: nowrap; }
    .pill { flex: none; }
    .pill { font: 600 12.5px/1 Inter, sans-serif; letter-spacing: 0; text-transform: none; color: #B9B4FF; background: rgba(142,134,255,.12); border: 1px solid rgba(142,134,255,.3); padding: 4px 8px; border-radius: 999px; }
    .mono { font: 800 20px/1 Poppins, sans-serif; color: #fff; letter-spacing: .02em; }
    .name { font: 600 21px/1.2 Poppins, sans-serif; color: #fff; }
    .sub { margin-top: 6px; font: 700 12.5px/1 Inter, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #7D879C; }
  </style></head><body>
  <div class="card">
    <div class="head">
      <div class="kicker" style="margin-bottom:12px"><i class="dot" style="background:#8EEBE2;color:#8EEBE2"></i>Experience</div>
      <div class="title"><span>Where I've shipped</span></div>
    </div>
    <div class="grid">${cols}</div>
  </div></body></html>`;
}

// ---------- render ----------

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
});
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  for (const [out, html, width] of [
    ["assets/tech.png", techHtml(), 1120],
    ["assets/tech-mobile.png", techHtml(), 440],
    ["assets/experience.png", experienceHtml(), 1200],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".card").screenshot({ path: join(root, out), omitBackground: true });
    console.log("wrote", out);
  }
} finally {
  await browser.close();
}

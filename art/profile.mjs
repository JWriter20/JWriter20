import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");

function imageUrl(file) {
  const type = file.endsWith(".svg") ? "svg+xml" : file.endsWith(".jpg") ? "jpeg" : "png";
  const data = readFileSync(join(assets, file)).toString("base64");
  return `data:image/${type};base64,${data}`;
}

const banner = `
<style>
  .banner {
    width: 1120px;
    height: 382px;
    position: relative;
    overflow: hidden;
    border-radius: 28px;
    background: #151f18;
    color: #f8faef;
  }
  .contours {
    position: absolute;
    inset: 0;
    background:
      repeating-radial-gradient(ellipse at 62% 114%,
        transparent 0 22px, #a8ca8430 23px, transparent 24px 37px),
      radial-gradient(ellipse at 54% 86%, #3b552e, transparent 67%);
    mask-image: linear-gradient(90deg, transparent 3%, #000 59%);
  }
  .portrait {
    position: absolute;
    inset: 0 0 0 auto;
    width: 53%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 47%;
    clip-path: polygon(14% 0, 100% 0, 100% 100%, 0 100%);
  }
  .identity {
    position: relative;
    padding: 42px 0 0 58px;
  }
  .identity h1 {
    margin: 0;
    font: 800 119px/.86 "Manrope", "Arial Black", sans-serif;
    letter-spacing: -.085em;
  }
  .identity h1 span { color: #dbfa9e; }
  .identity p {
    margin: 29px 0 0;
    display: flex;
    align-items: center;
    gap: 14px;
    font: 500 22px/1.1 "IBM Plex Mono", monospace;
  }
  .identity p::before {
    content: "";
    background: #dbfa9e;
    width: 26px;
    height: 2px;
  }
</style>
<div class="art banner">
  <div class="contours"></div>
  <img class="portrait" src="${imageUrl("jake-elephant.jpg")}" alt="" />
  <div class="identity">
    <h1>Jake<br /><span>Writer</span></h1>
    <p>Software engineer</p>
  </div>
</div>`;

const projects = [
  { name: "JobHarvest", file: "jobharvest", mark: "jobharvest.png", background: "#e5f7bc", accent: "#45713b", badge: "#174538" },
  { name: "CaptchaKraken", file: "captchakraken", mark: "captchakraken-mark.svg", background: "#e6e0fb", accent: "#604698", badge: "#24183f" },
  { name: "Camouwolf", file: "camouwolf", mark: "camouwolf-mark.svg", background: "#dceafe", accent: "#3f5697", badge: "#202d5b" },
  { name: "Camoucat", file: "camoucat", mark: "camoucat-mark.svg", background: "#f8dfca", accent: "#a43e42", badge: "#562633" },
];

function projectTile({ name, mark, background, accent, badge }) {
  return `
<style>
  .tile {
    width: 544px;
    height: 178px;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: flex;
    align-items: center;
    padding: 28px;
    border-radius: 22px;
    background: ${background};
    color: #191c21;
  }
  .tile::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 0;
    background: repeating-radial-gradient(circle at 82% 63%,
      transparent 0 72px, ${accent}44 73px 74px, transparent 75px 88px);
    mask-image: linear-gradient(90deg, transparent 48%, #000 78%);
  }
  .tile h2 {
    margin: 0;
    font: 800 49px/1 "Manrope", Arial, sans-serif;
    letter-spacing: -.065em;
  }
  .mark {
    position: absolute;
    top: 54px;
    right: 45px;
    width: 106px;
    height: 106px;
    padding: 11px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: ${badge};
  }
  .mark img { width: 100%; height: 100%; object-fit: contain; }
  .arrow {
    position: absolute;
    right: 18px;
    top: 10px;
    color: ${accent};
    font: 500 32px/1 "DM Sans", Arial, sans-serif;
  }
</style>
<div class="art tile">
  <h2>${name}</h2>
  <div class="mark"><img src="${imageUrl(`logos/${mark}`)}" alt="" /></div>
  <span class="arrow" aria-hidden="true">↗</span>
</div>`;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
});
try {
  const page = await browser.newPage({ deviceScaleFactor: 1.5 });
  const art = [
    ["profile-banner.png", banner],
    ...projects.map((project) => [`profile-${project.file}.png`, projectTile(project)]),
  ];
  for (const [file, markup] of art) {
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>* { box-sizing: border-box; } body { margin: 0; }</style>${markup}`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".art").screenshot({ path: join(assets, file), omitBackground: true });
  }
} finally {
  await browser.close();
}

#!/usr/bin/env node
// 한국어 광고 소재: JSON 한 파일 → 단일 이미지, 캐러셀, 접촉 시트(1080x1350 PNG). 의존성 없이 크롬만 있으면 됨.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve, join, dirname, isAbsolute } from "node:path";
import { checkPolicy } from "./policy.mjs";

export const W = 1080, H = 1350, PAD = 80, FOOT = 70;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const markup = (s) => esc(s).replace(/\{([^{}]+)\}/g, '<span class="a">$1</span>');
export const accentCount = (s) => (String(s).match(/\{[^{}]+\}/g) || []).length;
export const plain = (s) => String(s).replace(/[{}]/g, "");

const CHROMES = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"].filter(Boolean);
export const findChrome = () => CHROMES.find((p) => existsSync(p));

// 슬라이드 목록으로 펼치기. 단일은 슬라이드 1장짜리 묶음으로 본다.
export function expand(spec) {
  const out = [];
  for (const s of spec.singles || []) out.push({ id: s.id, kind: "single", n: 1, total: 1, slide: s });
  for (const c of spec.carousels || []) c.slides.forEach((s, i) => out.push({ id: `${c.id}_${i + 1}`, kind: "carousel", n: i + 1, total: c.slides.length, slide: s }));
  return out;
}

// 글자 검사(브라우저 없이): 제목 줄 수, 강조색 개수, 정책 문구
export function lint(spec) {
  const issues = [];
  const add = (id, level, msg) => issues.push({ id, level, msg });
  const ids = new Set();
  for (const it of expand(spec)) {
    const { id, slide: s } = it;
    if (ids.has(id)) add(id, "error", "id가 겹칩니다"); ids.add(id);
    const title = Array.isArray(s.title) ? s.title : [s.title ?? ""];
    if (!title.join("").trim()) add(id, "error", "제목이 비었습니다");
    if (title.length > 3) add(id, "error", `제목이 ${title.length}줄입니다(3줄 이내)`);
    const all = [s.kicker, ...title, s.sub].filter(Boolean);
    const n = all.reduce((a, t) => a + accentCount(t), 0);
    if (n > 1) add(id, "error", `강조색이 ${n}군데입니다(한 군데만)`);
    const text = [...all, s.price ? JSON.stringify(spec.price || {}) : ""].map(plain).join("\n");
    for (const h of checkPolicy(text)) add(id, h.level, `정책 점검 「${h.id}」: ${h.why}, 걸린 말 「${h.match}」`);
  }
  return issues;
}

export function slideHtml(spec, item, baseDir) {
  const b = spec.brand || {}, s = item.slide;
  const accent = b.accent || "#39ff14", bg = b.bg || "#0b1020", fg = b.text || "#ffffff", sub = b.muted || "#c8ccd6";
  const font = b.font || "'Pretendard','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  const bgDef = (spec.backgrounds || {})[s.bg] ?? s.bg ?? "";
  const bgCss = !bgDef ? bg : /^(#|rgb|hsl|linear-|radial-)/.test(bgDef) ? bgDef : `url("${(isAbsolute(bgDef) ? bgDef : resolve(baseDir, bgDef)).replace(/\\/g, "/").replace(/"/g, "%22")}") center/cover ${bg}`;
  const title = Array.isArray(s.title) ? s.title : [s.title];
  const p = spec.price;
  const priceHtml = s.price && p ? `<div class="price">${p.label ? `<span class="pl">${esc(p.label)}</span>` : ""}${p.old ? `<s>${esc(p.old)}</s>` : ""}<b>${esc(p.now || "")}</b>${p.note ? `<span class="pn">${esc(p.note)}</span>` : ""}</div>` : "";
  const counter = item.total > 1 ? `<div class="cnt">${item.n}/${item.total}</div>` : "";
  const swipe = item.total > 1 && item.n < item.total ? `<div class="sw">넘겨 보기 ▶</div>` : "";
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">${b.fontUrl ? `<link rel="stylesheet" href="${esc(b.fontUrl)}">` : ""}<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;font-family:${font};color:${fg};background:${bgCss};word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
.wrap{position:absolute;left:${PAD}px;right:${PAD}px;top:${PAD + 20}px;bottom:${FOOT + PAD / 2}px;display:flex;flex-direction:column}
.kicker{font-size:38px;font-weight:700;color:${b.muted || "#9aa3b5"};margin-bottom:26px;line-height:1.3}
.title{font-size:${s.titleSize || 92}px;font-weight:900;line-height:1.18;letter-spacing:-2px}
.title div{display:block}
.sub{font-size:46px;font-weight:500;line-height:1.45;margin-top:40px;color:${sub}}
.a{color:${accent}}
.price{margin-top:auto;font-size:36px;color:${sub};display:flex;align-items:baseline;gap:18px;flex-wrap:wrap}
.price s{color:#7d8496}.price b{font-size:56px;color:${fg};font-weight:900}.price .pn{font-size:30px}
.cnt{position:absolute;right:60px;top:56px;font-size:30px;font-weight:700;color:#9aa3b5}
.sw{position:absolute;right:60px;bottom:44px;font-size:30px;font-weight:700;color:#9aa3b5}
</style></head><body><div class="wrap">${s.kicker ? `<div class="kicker" data-m="kicker">${markup(s.kicker)}</div>` : ""}<div class="title" data-m="title">${title.map((t) => `<div>${markup(t)}</div>`).join("")}</div>${s.sub ? `<div class="sub" data-m="sub">${markup(s.sub).replace(/\n/g, "<br>")}</div>` : ""}${priceHtml ? priceHtml.replace('class="price"', 'class="price" data-m="price"') : ""}</div>${counter}${swipe}
<script>(function(){function run(){var r={issues:[]},w=document.querySelector(".wrap"),wr=w.getBoundingClientRect(),prev=null;
var els=[].slice.call(document.querySelectorAll("[data-m]"));
els.forEach(function(e){var b=e.getBoundingClientRect();
 if(e.scrollWidth>e.clientWidth+1)r.issues.push(e.dataset.m+" 가로로 넘침");
 if(b.bottom>wr.bottom+1)r.issues.push(e.dataset.m+" 아래 여백을 넘음("+Math.round(b.bottom-wr.bottom)+"px)");
 if(prev&&b.top<prev.bottom-1)r.issues.push(e.dataset.m+"이(가) 위 요소와 겹침");
 prev=b});
var t=document.querySelector(".title");if(t){var lh=parseFloat(getComputedStyle(t).lineHeight);r.titleLines=Math.round(t.getBoundingClientRect().height/lh);r.titleDivs=t.children.length;if(r.titleLines>3)r.issues.push("제목이 화면에서 "+r.titleLines+"줄로 꺾임(3줄 이내)")}
r.contentBottom=Math.round(Math.max.apply(null,els.map(function(e){return e.getBoundingClientRect().bottom})));
document.documentElement.setAttribute("data-report",JSON.stringify(r))}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(run)})();</script></body></html>`;
}

function chromeRun(chrome, args) {
  const r = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--no-first-run", "--virtual-time-budget=4000", ...args], { encoding: "utf8", maxBuffer: 1 << 26, timeout: 60000 });
  return r;
}
export function measure(chrome, htmlPath) {
  const r = chromeRun(chrome, [`--window-size=${W},${H}`, "--dump-dom", "file://" + htmlPath]);
  const m = (r.stdout || "").match(/data-report="([^"]*)"/);
  if (!m) return null;
  return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"));
}
export function shot(chrome, htmlPath, png) {
  chromeRun(chrome, [`--window-size=${W},${H}`, `--screenshot=${png}`, "file://" + htmlPath]);
  return existsSync(png);
}

function sheetHtml(items, cols = 5) {
  const w = 216, h = 270;
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1d2127;font:14px system-ui,'Apple SD Gothic Neo',sans-serif;color:#fff}.g{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:14px;padding:16px;width:max-content}img{width:${w}px;height:${h}px;display:block;border:1px solid #3a414c}div>span{display:block;margin-top:4px}</style><div class="g">${items.map((i) => `<div><img src="${i.file}"><span>${i.id}</span></div>`).join("")}</div>`;
}

export function build(specPath, outDir, { force = false } = {}) {
  const spec = JSON.parse(readFileSync(specPath, "utf8"));
  const baseDir = dirname(resolve(specPath));
  const issues = lint(spec);
  const errs = issues.filter((i) => i.level === "error");
  const report = { lint: issues, overflow: [], files: [] };
  if (errs.length && !force) return { ...report, stopped: "글자 검사 오류가 있어 그리지 않았습니다(--force로 강제)" };
  const chrome = findChrome();
  if (!chrome) throw new Error("크롬을 찾지 못했습니다. CHROME 환경변수에 실행 파일 경로를 주세요.");
  mkdirSync(outDir, { recursive: true });
  const tmp = join(outDir, ".html"); mkdirSync(tmp, { recursive: true });
  for (const it of expand(spec)) {
    const html = join(resolve(tmp), it.id + ".html"), png = join(resolve(outDir), it.id + ".png");
    writeFileSync(html, slideHtml(spec, it, baseDir));
    const m = measure(chrome, html);
    if (!m) report.overflow.push({ id: it.id, msg: "측정 실패(크롬이 결과를 못 냄)" });
    else for (const msg of m.issues) report.overflow.push({ id: it.id, msg });
    if (shot(chrome, html, png)) report.files.push({ id: it.id, file: it.id + ".png" });
  }
  const sh = join(resolve(tmp), "sheet.html");
  writeFileSync(sh, sheetHtml(report.files.map((f) => ({ ...f, file: "../" + f.file }))));
  const rows = Math.ceil(report.files.length / 5);
  chromeRun(chrome, [`--window-size=${16 + 5 * 230},${32 + rows * 310}`, `--screenshot=${join(resolve(outDir), "sheet.png")}`, "file://" + sh]);
  rmSync(tmp, { recursive: true, force: true });
  return report;
}

function main(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) { const k = argv[i]; if (k === "--out" || k === "-o") a.out = argv[++i]; else if (k === "--force") a.force = true; else if (k === "--lint") a.lint = true; else if (k === "-h" || k === "--help") a.help = true; else a._.push(k); }
  if (a.help || !a._[0]) { console.log("사용법: node kr-ad.mjs 소재.json [-o 결과폴더] [--lint] [--force]\n  --lint  그리지 않고 글자 검사와 정책 점검만\n  종료 코드: 0 통과, 1 오류(글자 검사 오류 또는 넘침), 2 사용법"); process.exit(a._[0] ? 0 : 2); }
  const spec = a._[0];
  if (a.lint) {
    const iss = lint(JSON.parse(readFileSync(spec, "utf8")));
    iss.forEach((i) => console.log(`[${i.level === "error" ? "오류" : "주의"}] ${i.id}: ${i.msg}`));
    console.log(iss.length ? "" : "글자 검사 통과");
    process.exit(iss.some((i) => i.level === "error") ? 1 : 0);
  }
  const out = a.out || "out";
  const r = build(spec, out, { force: a.force });
  r.lint.forEach((i) => console.log(`[${i.level === "error" ? "오류" : "주의"}] ${i.id}: ${i.msg}`));
  if (r.stopped) { console.log(r.stopped); process.exit(1); }
  r.overflow.forEach((o) => console.log(`[넘침] ${o.id}: ${o.msg}`));
  console.log(`저장: ${out} (그림 ${r.files.length}장 + sheet.png)`);
  process.exit(r.overflow.length || r.lint.some((i) => i.level === "error") ? 1 : 0);
}
if (process.argv[1] && process.argv[1].endsWith("kr-ad.mjs")) main(process.argv.slice(2));

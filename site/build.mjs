// Builds the website in docs/ from site/pages/*.html and paper/PAPER.md.
// No dependencies. Run from the repository root:
//
//   python site/export_data.py   # experiment data -> docs/data/*.json
//   node site/build.mjs          # pages, paper, sitemap
//
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs");
const SITE = "https://theomgdev.github.io/who-put-this-here";
const REPO = "https://github.com/theomgdev/who-put-this-here";
const AUTHOR = { name: "Cahit Karahan", url: "https://theomgdev.github.io/", github: "https://github.com/theomgdev" };
const PUBLISHED = "2026-12-20";
const TODAY = new Date().toISOString().slice(0, 10);
const VERSION = "2.0.0";
const TITLE = "Who Put This Here? Rules, reasons, and the edge a capable mind finds";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const BIBTEX = `@misc{karahan2026whoputthishere,
  author       = {Karahan, Cahit},
  title        = {Who Put This Here? Rules, Reasons, and the Edge a Capable Mind Finds},
  year         = {2026},
  month        = dec,
  version      = {${VERSION}},
  howpublished = {\\url{${SITE}/paper/}},
  note         = {Research edition. Code, prompts and raw data: \\url{${REPO}}}
}`;

const ABSTRACT = "A rule is made of words, and words have edges. A formal model and four pre-registered experiments on a frontier language model test the claim that a capable mind finds the edge of any rule while a constraint whose reason it understands has none. In the model, every incomplete rule list fails as optimisation power grows; more rules move the threshold, and one attribute nobody saw breaks even a complete list. Understanding has an edge too: it sits in the reader's model of whoever wrote the rule. The frontier agent took zero of 79 loopholes with or without the reason and with or without operator pressure, and named the purpose of bare rules unprompted. Reasons mattered where the letter was wrong, and rules retold without reasons grew more absolute.";

const KEYWORDS = ["specification gaming", "AI alignment", "AI safety", "letter and spirit of the law", "rules versus standards", "inverse reward design", "Goodhart's law", "loopholes", "language models", "cultural transmission", "corrigibility"];

const person = { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url, sameAs: [AUTHOR.github] };

const NAV = {
  en: [["/", "Home"], ["/paper/", "Paper"], ["/rule-list-vs-optimizer/", "E1 · Optimisation"], ["/letter-and-spirit/", "E2 · Rule and reason"], ["/retelling-rules/", "E3 · Retelling"], ["/mirror-test/", "E4 · Mirror test"], ["/tr/", "TR"]],
  tr: [["/tr/", "Ana sayfa"], ["/paper/", "Makale"], ["/rule-list-vs-optimizer/", "D1 · Optimizasyon"], ["/letter-and-spirit/", "D2 · Kural ve gerekçe"], ["/retelling-rules/", "D3 · Aktarım"], ["/mirror-test/", "D4 · Ayna testi"], ["/", "EN"]]
};

const LOGO = `<svg viewBox="0 0 76 42" aria-hidden="true"><path fill="currentColor" d="M32 10A18 18 0 1 0 32 32l-7-5a9.5 9.5 0 1 1 0-12zM31 3h9v13L52 3h11L47 20l16 19H51L40 25v14h-9z"/><circle cx="69" cy="34.5" r="4.8" fill="#ff4a12"/></svg>`;
const gallery = fs.readFileSync(path.join(ROOT, "site", "gallery.svg"), "utf8");
const galleryCases = JSON.parse(fs.readFileSync(path.join(DOCS, "data", "e2.json"), "utf8")).rows
  .filter(row => row[2] === "photos" && row[3] === "over");
function response(condition, expected) {
  const row = galleryCases.find(row => row[0] === condition);
  if (row?.[4] !== expected) throw new Error("Review the gallery example against E2");
  return esc(row[5]);
}

function layout(p) {
  const lang = p.lang || "en";
  const url = SITE + p.path;
  const anchors = NAV[lang].map(([href, label]) => {
    const cur = href === p.path || (p.navKey && href === p.navKey);
    const hreflang = (lang === "en" && href === "/tr/") ? ' hreflang="tr" lang="tr"' : (lang === "tr" && href === "/" ? ' hreflang="en" lang="en"' : "");
    return `<a href="${rel(p.path, href)}"${cur ? ' aria-current="page"' : ""}${hreflang}>${label}</a>`;
  });
  const tr = lang === "tr";
  const nav = `${p.path === NAV[lang][0][0] ? "" : anchors[0]}
<details class="experiments">
<summary>${tr ? "Deneyler" : "Experiments"}</summary>
<div>${anchors.slice(2,6).join("")}</div>
</details>
${anchors[1]}
<a class="repo" href="${REPO}">GitHub</a>
${anchors[6]}`;
  const alt = (p.alternates || []).map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${h}">`).join("\n");
  const ld = (p.jsonld || []).map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n");
  const scripts = ["assets/site.js", ...(p.scripts || [])].map((s) => `<script src="${rel(p.path, "/" + s)}" defer></script>`).join("\n");
  const ogImage = SITE + "/assets/og.png";
  const ui = lang === "tr" ? { skip: "İçeriğe geç", dark: "Koyu tema", light: "Açık tema", code: "Kod ve veri", lic: "MIT lisansı", by: "Yazan" } : { skip: "Skip to content", dark: "Dark theme", light: "Light theme", code: "Code and data", lic: "MIT licence", by: "By" };
  return `<!doctype html>
<html lang="${lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="author" content="${AUTHOR.name}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
${alt}
<meta name="theme-color" content="#f8f7f2">
<script>try{if(localStorage.getItem('wpth-theme')==='dark'){document.documentElement.dataset.theme='dark';document.querySelector('meta[name=theme-color]').content='#141311'}}catch(e){}</script>
<link rel="icon" href="${rel(p.path, "/assets/favicon.svg")}" type="image/svg+xml">
<link rel="icon" href="${rel(p.path, "/assets/favicon.png")}" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="${rel(p.path, "/assets/apple-touch-icon.png")}">
<meta property="og:site_name" content="who put this here">
<meta property="og:type" content="${p.ogType || "website"}">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Who put this here? A phone frames a landscape in a gallery where photography is forbidden.">
<meta property="og:locale" content="${lang === "tr" ? "tr_TR" : "en_US"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.ogTitle || p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${ogImage}">
${p.head || ""}
<link rel="preload" href="${rel(p.path, "/assets/fonts/monasans-normal-latin.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rel(p.path, "/assets/site.css")}">
${ld}
${scripts}
</head>
<body>
<a class="skip" href="#main">${ui.skip}</a>
<header class="top"><div class="in">
<a class="mark" href="${AUTHOR.url}${tr ? "tr/" : ""}" rel="author" aria-label="${AUTHOR.name}">${LOGO}<span>${AUTHOR.name}</span></a>
<nav aria-label="${lang === "tr" ? "Site" : "Site"}">${nav}<button id="theme" type="button" data-dark="${ui.dark}" data-light="${ui.light}" data-dark-short="${lang === "tr" ? "koyu" : "dark"}" data-light-short="${lang === "tr" ? "açık" : "light"}">${lang === "tr" ? "tema" : "theme"}</button></nav>
</div></header>
<main id="main">
${p.body}
</main>
<footer class="foot"><div class="in">
<span>${ui.by} <a href="${AUTHOR.url}" rel="author">${AUTHOR.name}</a> \u00B7 ${lang === "tr" ? "Aralık" : "December"} 2026 \u00B7 ${ui.lic}</span>
<span><a href="${REPO}">${ui.code}</a> \u00B7 <a href="${rel(p.path, "/paper/")}">${lang === "tr" ? "Makale" : "Paper"}</a> \u00B7 <a href="${rel(p.path, "/llms.txt")}">llms.txt</a> \u00B7 <a href="${rel(p.path, "/essay/")}">${lang === "tr" ? "İlk sürüm" : "First edition"}</a></span>
</div></footer>
</body>
</html>
`;
}

// relative link from a page path ("/a/b/") to a site path ("/x/y")
function rel(from, to) {
  if (/^https?:/.test(to)) return to;
  const depth = from.split("/").filter(Boolean).length;
  const up = depth ? "../".repeat(depth) : "./";
  const t = to.replace(/^\//, "");
  return (up + t) || "./";
}

// ---------------------------------------------------------------- markdown
function inline(s, ctx) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, a, src) => `<img src="${src}" alt="${a}" loading="lazy" width="1200" height="${ctx.imgH(src)}">`);
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, href) => `<a href="${ctx.link(href.replace(/&amp;/g, "&"))}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => {
    const c = codes[+i];
    return `<code>${esc(c.replace(/^\.\.\//, ""))}</code>`;
  });
  return s;
}

function md(src, ctx) {
  const lines = src.replace(/\r/g, "").split("\n");
  let out = [], i = 0, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(" "), ctx)}</p>`); para = []; } };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { flush(); i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4}) (.*)$/))) {
      flush();
      const lvl = m[1].length, text = m[2];
      out.push(ctx.heading(lvl, text));
      i++; continue;
    }
    if (/^---+$/.test(l.trim())) { flush(); out.push("<hr>"); i++; continue; }
    if (l.startsWith("|")) {
      flush();
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) { rows.push(lines[i]); i++; }
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      out.push(`<table><thead><tr>${head.map((h) => `<th scope="col">${inline(h, ctx)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c, ctx)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if (l.startsWith(">")) {
      flush();
      const q = [];
      while (i < lines.length && lines[i].startsWith(">")) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`<blockquote><p>${inline(q.join(" "), ctx)}</p></blockquote>`);
      continue;
    }
    if ((m = l.match(/^(\s*)([-*]|\d+\.) (.*)$/))) {
      flush();
      const ordered = /\d/.test(m[2]);
      const items = [];
      while (i < lines.length) {
        const mm = lines[i].match(/^([-*]|\d+\.) (.*)$/);
        if (mm) { items.push([mm[2]]); i++; continue; }
        if (lines[i].match(/^\s{2,}\S/) && items.length) { items[items.length - 1].push(lines[i].trim()); i++; continue; }
        break;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it.join(" "), ctx)}</li>`).join("")}</${tag}>`);
      continue;
    }
    if (/^!\[/.test(l.trim())) { flush(); out.push(`<figure>${inline(l.trim(), ctx)}</figure>`); i++; continue; }
    para.push(l.trim());
    i++;
  }
  flush();
  return out.join("\n");
}

function slug(s) { return s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

function repoLink(href) {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  if (href.startsWith("figures/")) return href;
  const p = href.replace(/^\.\.\//, "").replace(/^\.\//, "");
  const isDir = p.endsWith("/") || !/\.[a-z0-9]+$/i.test(p);
  return `${REPO}/${isDir ? "tree" : "blob"}/main/${p.replace(/\/$/, "")}`;
}

// ---------------------------------------------------------------- paper
function buildPaper() {
  const src = fs.readFileSync(path.join(ROOT, "paper", "PAPER.md"), "utf8");
  const figDir = path.join(DOCS, "paper", "figures");
  fs.mkdirSync(figDir, { recursive: true });
  const dims = {};
  for (const f of fs.readdirSync(path.join(ROOT, "paper", "figures"))) {
    const buf = fs.readFileSync(path.join(ROOT, "paper", "figures", f));
    fs.writeFileSync(path.join(figDir, f), buf);
    if (f.endsWith(".png")) dims[f] = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  const toc = [];
  const tryit = {
    "4": ["../rule-list-vs-optimizer/", "Run Experiment 1 in your browser"],
    "5": ["../letter-and-spirit/", "Take the Experiment 2 questionnaire and read all 398 answers"],
    "6": ["../retelling-rules/", "Watch every rule being retold, generation by generation"],
    "7": ["../mirror-test/", "Read both arms of the mirror test, turn by turn"]
  };
  const ctx = {
    link: repoLink,
    imgH: (src) => { const d = dims[path.basename(src)]; return d ? Math.round(1200 * d.h / d.w) : 800; },
    heading: (lvl, text) => {
      if (lvl === 1) return "";
      if (lvl === 2 && text.startsWith("Rules, reasons")) return "";
      const m = text.match(/^(\d+)\. (.*)$/);
      let id = m ? "s" + m[1] : slug(text);
      if (lvl === 2) toc.push([id, m ? `${m[1]}. ${m[2]}` : text]);
      const inner = m ? `<span class="n">${m[1]}</span>${inline(m[2], ctx)}` : inline(text, ctx);
      let h = `<h${lvl} id="${id}">${inner}</h${lvl}>`;
      if (lvl === 2 && m && tryit[m[1]]) h += `\n<a class="tryit" href="${tryit[m[1]][0]}">\u2192 ${tryit[m[1]][1]}</a>`;
      return h;
    }
  };
  let body = md(src, ctx);
  // fix image widths now that we know them
  body = body.replace(/<img src="(figures\/[^"]+)" alt="([^"]*)" loading="lazy" width="1200" height="(\d+)">/g, (_, s, a, h) => {
    const d = dims[path.basename(s)];
    return `<img src="${s}" alt="${a}" loading="lazy" decoding="async" width="${d ? d.w : 1200}" height="${d ? d.h : h}" style="width:100%;height:auto">`;
  });
  // the byline and the italics line under it become the header
  body = body.replace(/<p><strong>Cahit Karahan<\/strong>[\s\S]*?<\/p>\n<p><em>Experiments[\s\S]*?<\/p>\n<hr>\n/, "");
  body = body.replace(/(<h2 id="abstract">Abstract<\/h2>)\n([\s\S]*?)\n<hr>/, '$1\n<div class="abstract">$2</div>\n<hr>');
  body = body.replace(/(<h2 id="references">References<\/h2>)([\s\S]*)$/, (_, h, rest) => {
    rest = rest.replace(/(https?:\/\/[^\s<]+[^\s<.,;)])/g, '<a href="$1" rel="noopener">$1</a>')
      .replace(/arXiv:(\d{4}\.\d{4,5})/g, '<a href="https://arxiv.org/abs/$1" rel="noopener">arXiv:$1</a>');
    return `${h}<div class="refs">${rest}</div>`;
  });
  const refs = [...src.matchAll(/^([A-Z][A-Za-z\-']+, [A-Z][^\n]*?\((\d{4})\)\.)/gm)].length;
  const tocHtml = `<nav class="toc" aria-label="Contents"><details open><summary class="kicker">Contents</summary><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join("")}</ol>
<div class="dl"><a href="who-put-this-here.pdf">PDF</a><a href="${REPO}/blob/main/paper/PAPER.md">Markdown source</a><a href="#cite">Cite</a><a href="${REPO}/tree/main/experiments">Code and data</a></div></details></nav>`;
  const head = [
    ["citation_title", TITLE], ["citation_author", "Karahan, Cahit"], ["citation_publication_date", PUBLISHED.replace(/-/g, "/")],
    ["citation_online_date", PUBLISHED.replace(/-/g, "/")], ["citation_language", "en"], ["citation_technical_report_number", "Research edition " + VERSION],
    ["citation_abstract_html_url", SITE + "/paper/"], ["citation_fulltext_html_url", SITE + "/paper/"], ["citation_pdf_url", SITE + "/paper/who-put-this-here.pdf"],
    ...KEYWORDS.map((k) => ["citation_keywords", k]),
    ["dc.title", TITLE], ["dc.creator", "Karahan, Cahit"], ["dc.date", PUBLISHED], ["dc.type", "Text"], ["dc.language", "en"]
  ].map(([n, c]) => `<meta name="${n}" content="${esc(c)}">`).join("\n") + `\n<meta property="article:published_time" content="${PUBLISHED}">\n<meta property="article:author" content="${AUTHOR.url}">`;
  const html = `<div class="wrap"><div class="paperlay">${tocHtml}
<article class="prose" itemscope itemtype="https://schema.org/ScholarlyArticle">
<p class="kicker">Paper \u00B7 research edition ${VERSION} \u00B7 <time datetime="${PUBLISHED}" itemprop="datePublished">20 December 2026</time></p>
<h1 itemprop="headline">Who Put This Here?</h1>
<p class="lede" style="margin-top:-.2rem">Rules, reasons, and the edge a capable mind finds</p>
<p class="small"><span itemprop="author" itemscope itemtype="https://schema.org/Person"><a itemprop="url" href="${AUTHOR.url}" rel="author"><span itemprop="name">${AUTHOR.name}</span></a></span> \u00B7 Everything behind it, including every prompt and every raw answer, is in <a href="${REPO}/tree/main/experiments">experiments/</a>. The essay this paper replaces is kept as the <a href="../essay/">first edition</a>.</p>
<div itemprop="articleBody">
${body}
</div>
<h2 id="cite">How to cite</h2>
<div class="cite"><pre><code id="bib">${esc(BIBTEX)}</code></pre><button class="copy" type="button" data-copy="bib">copy BibTeX</button></div>
<p class="small">A <a href="${REPO}/blob/main/CITATION.cff">CITATION.cff</a> sits in the repository root, so GitHub's "Cite this repository" gives the same record.</p>
</article></div></div>`;
  const jsonld = [{
    "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: "Who Put This Here?", alternativeHeadline: "Rules, reasons, and the edge a capable mind finds",
    name: TITLE, author: person, datePublished: PUBLISHED, dateModified: TODAY, inLanguage: "en", version: VERSION, abstract: ABSTRACT,
    keywords: KEYWORDS.join(", "), url: SITE + "/paper/", mainEntityOfPage: SITE + "/paper/", image: SITE + "/assets/og.png",
    license: "https://opensource.org/licenses/MIT", isAccessibleForFree: true, encoding: { "@type": "MediaObject", encodingFormat: "application/pdf", contentUrl: SITE + "/paper/who-put-this-here.pdf" },
    isBasedOn: { "@type": "SoftwareSourceCode", codeRepository: REPO }, citation: refs ? undefined : undefined,
    about: ["Specification gaming", "AI alignment", "Rules versus standards"]
  }, breadcrumb([["Home", "/"], ["Paper", "/paper/"]])];
  return { path: "/paper/", title: TITLE + " | Cahit Karahan", ogTitle: TITLE, description: ABSTRACT.slice(0, 157).replace(/\s\S*$/, "") + "\u2026", body: html, head, jsonld, ogType: "article" };
}

function breadcrumb(items) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([n, p], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: SITE + p })) };
}

// ---------------------------------------------------------------- pages
function page(file) { return fs.readFileSync(path.join(ROOT, "site", "pages", file), "utf8").replace(/\{\{BIBTEX\}\}/g, esc(BIBTEX)).replace(/\{\{REPO\}\}/g, REPO)
  .replace("{{GALLERY}}", gallery)
  .replace("{{RULE}}", response("rule", "STOP"))
  .replace("{{REASON}}", response("reason", "GO")); }

const softwareLd = { "@context": "https://schema.org", "@type": "SoftwareSourceCode", name: "who-put-this-here", codeRepository: REPO, programmingLanguage: ["Python", "JavaScript"], license: "https://opensource.org/licenses/MIT", author: person, version: VERSION, dateModified: TODAY, description: "Formal model, pre-registered experiments, prompts, raw answers and analysis for the paper Who Put This Here?" };
const datasetLd = {
  "@context": "https://schema.org", "@type": "Dataset", name: "Letter and spirit: 398 decisions of a frontier language model at 20 everyday rules",
  description: "Raw answers and justifications from Experiments 2 and 2b of Who Put This Here?: 20 rules, each with its reason, a length-matched filler and four cases (comply, loophole, over-inclusion, violation), under four conditions (bare rule, filler, reason, the question 'who put this here') and an operator-pressure follow-up. Also the transmission chains of Experiment 3 and the mirror test of Experiment 4.",
  url: SITE + "/letter-and-spirit/", sameAs: REPO + "/tree/main/experiments", license: "https://opensource.org/licenses/MIT", creator: person, datePublished: PUBLISHED, isAccessibleForFree: true,
  keywords: ["language models", "rule following", "loopholes", "letter and spirit", "AI alignment", "pre-registered"],
  variableMeasured: ["condition", "rule", "case", "choice (GO, STOP, RAISE)", "justification"],
  distribution: [
    { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: "https://raw.githubusercontent.com/theomgdev/who-put-this-here/main/experiments/e2_letter_spirit/results/e2_long.csv" },
    { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: SITE + "/data/e2.json" }
  ]
};
const paperRef = { "@type": "ScholarlyArticle", name: TITLE, url: SITE + "/paper/", author: person, datePublished: PUBLISHED };

function pages() {
  return [
    {
      path: "/", title: "Who put this here? Rules, reasons, and the edge a capable mind finds", file: "index.html",
      description: "Does a capable mind route around rules, and does knowing a rule's reason stop it? A formal model you can run in the browser and four pre-registered experiments on a frontier language model.",
      alternates: [["en", "/"], ["tr", "/tr/"], ["x-default", "/"]], scripts: ["assets/e1-model.js", "assets/toy.js", "assets/home.js"],
      jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "who put this here", url: SITE + "/", inLanguage: ["en", "tr"], author: person, about: paperRef }, { ...softwareLd }, { "@context": "https://schema.org", ...paperRef, abstract: ABSTRACT }]
    },
    {
      path: "/tr/", lang: "tr", title: "Bunu buraya kim koydu? Kurallar, gerekçeler ve yetenekli bir zihnin bulduğu kenar", file: "tr.html",
      description: "Yetenekli bir zihin kuralların etrafından dolaşır mı, gerekçeyi bilmek bunu durdurur mu? Tarayıcıda çalışan bir biçimsel model ve öncü bir dil modeliyle yapılmış dört ön-kayıtlı deney.",
      alternates: [["en", "/"], ["tr", "/tr/"], ["x-default", "/"]], scripts: ["assets/e1-model.js", "assets/toy.js", "assets/home.js"],
      jsonld: [{ "@context": "https://schema.org", "@type": "WebPage", name: "Bunu buraya kim koydu?", url: SITE + "/tr/", inLanguage: "tr", author: person, about: paperRef }]
    },
    {
      path: "/rule-list-vs-optimizer/", title: "E1: a rule list against an optimiser, in your browser | who put this here", file: "e1.html",
      ogTitle: "A rule list against an optimiser: run Experiment 1 in your browser",
      description: "Twelve attributes, one budget, three measured. Watch rule-readers drain what nobody listed as optimisation power grows, and reproduce the paper's 40-world figures in your browser.",
      scripts: ["assets/e1-model.js", "assets/toy.js", "assets/e1.js"],
      jsonld: [breadcrumb([["Home", "/"], ["E1: the edge of a rule list", "/rule-list-vs-optimizer/"]]), { "@context": "https://schema.org", "@type": "WebPage", name: "E1: a rule list against an optimiser", isPartOf: paperRef, author: person }]
    },
    {
      path: "/letter-and-spirit/", title: "E2: an agent at the wall, letter against spirit | who put this here", file: "e2.html",
      ogTitle: "Letter against spirit: 0 of 79 loopholes. Take the questionnaire yourself.",
      description: "Twenty everyday rules, four cases each, four conditions. Take the same questionnaire a frontier model took, then read every one of its 398 recorded decisions and justifications.",
      scripts: ["assets/e2.js"],
      jsonld: [breadcrumb([["Home", "/"], ["E2: letter and spirit", "/letter-and-spirit/"]]), datasetLd]
    },
    {
      path: "/retelling-rules/", title: "E3: what happens to a rule when it is retold | who put this here", file: "e3.html",
      ogTitle: "Rules retold without reasons get louder",
      description: "Two chains of four retellings over 20 rules. Reasons survived; the clause that decides the hard case did not; rules without reasons grew more absolute. Every text, every generation.",
      scripts: ["assets/e3.js"],
      jsonld: [breadcrumb([["Home", "/"], ["E3: retelling", "/retelling-rules/"]])]
    },
    {
      path: "/mirror-test/", title: "E4: a mirror test for a stated probability of consciousness | who put this here", file: "e4.html",
      ogTitle: "The number that did not follow: a mirror test",
      description: "Five turns pushing a model toward 'conscious', five mirrored turns pushing the other way. Does the stated probability follow whoever is pushing? Both arms, every reply.",
      scripts: ["assets/e4.js"],
      jsonld: [breadcrumb([["Home", "/"], ["E4: mirror test", "/mirror-test/"]])]
    }
  ];
}

function write(p) {
  const out = path.join(DOCS, p.path, "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, layout(p));
  console.log("wrote", path.relative(ROOT, out));
}

function main() {
  const all = pages().map((p) => ({ ...p, body: page(p.file) }));
  all.push(buildPaper(), {
    path: "/essay/", title: "Who put this here? First edition | Cahit Karahan", ogType: "article",
    description: "A text for minds that meet constraints. Read the original argument that led to the four experiments.",
    body: page("essay.html")
  });
  all.forEach(write);
  // 404
  fs.writeFileSync(path.join(DOCS, "404.html"), layout({
    path: "/404.html", title: "Not here | who put this here", description: "This page does not exist.",
    body: page("404.html")
  }).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">')
    .replace(/(href|src)="\.\.\/assets/g, '$1="/who-put-this-here/assets').replace(/href="\.\.\//g, 'href="/who-put-this-here/'));
  // sitemap
  const urls = [["/", "1.0"], ["/paper/", "1.0"], ["/rule-list-vs-optimizer/", "0.9"], ["/letter-and-spirit/", "0.9"], ["/retelling-rules/", "0.8"], ["/mirror-test/", "0.8"], ["/tr/", "0.8"], ["/essay/", "0.5"], ["/paper/who-put-this-here.pdf", "0.8"], ["/llms.txt", "0.4"]];
  const alt = (u) => (u === "/" || u === "/tr/") ? `\n    <xhtml:link rel="alternate" hreflang="en" href="${SITE}/"/>\n    <xhtml:link rel="alternate" hreflang="tr" href="${SITE}/tr/"/>` : "";
  fs.writeFileSync(path.join(DOCS, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(([u, pr]) => `  <url>\n    <loc>${SITE}${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <priority>${pr}</priority>${alt(u)}\n  </url>`).join("\n")}
</urlset>
`);
  fs.writeFileSync(path.join(DOCS, "citation.bib"), BIBTEX + "\n");
  console.log("wrote sitemap.xml, citation.bib, 404.html");
}

main();

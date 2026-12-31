const app = document.getElementById("app");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}


function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function round1(n) {
  return (Math.round((n + Number.EPSILON) * 10) / 10).toFixed(1);
}

function componentPoints(value, max, weight) {
  if (!(max > 0)) return "0.0";
  return round1((value / max) * weight);
}

function fillRatio(value, max) {
  if (!(max > 0)) return 0;
  return Math.max(0, Math.min(1, value / max));
}

function metricMaxes(entries) {
  const max = { views: 0, engage: 0, comments: 0, likes: 0 };
  for (const item of entries) {
    max.views = Math.max(max.views, num(item.views));
    max.engage = Math.max(max.engage, num(item.shares) + num(item.saves));
    max.comments = Math.max(max.comments, num(item.comments));
    max.likes = Math.max(max.likes, num(item.likes));
  }
  return max;
}

function metricRow(label, value, max, weight, countText, unscored) {
  const row = el("div", "metric");
  row.appendChild(el("span", "metric-label", label));
  const bar = el("span", "metric-bar");
  bar.setAttribute("aria-hidden", "true");
  const fill = el("span", "metric-fill");
  fill.style.width = unscored ? "0%" : (fillRatio(value, max) * 100).toFixed(2) + "%";
  bar.appendChild(fill);
  row.appendChild(bar);
  row.appendChild(el("span", "metric-count", countText));
  row.appendChild(el("span", "metric-pts", unscored ? "未開始" : "+" + componentPoints(value, max, weight)));
  return row;
}

function splitTitle(title) {
  const m = String(title || "").match(/^(.*)〈(.*)〉$/);
  if (!m) return { artist: String(title || ""), song: "" };
  return { artist: m[1], song: "〈" + m[2] + "〉" };
}

function heroLinesFor(item) {
  const parts = String(item.meta || "").split(" · ");
  const md = parts[0] || "";
  const date = item.date || (md ? "2026-" + md : "");
  const views = num(item.views);
  const viewsText = views >= 1000 ? views.toLocaleString("en-US") : String(views);
  const engage = num(item.shares) + num(item.saves);
  return [
    date + " 推薦 · " + viewsText,
    "Views · " + num(item.likes) + " Likes · " + num(item.comments) + " 留言 · " + engage,
    "分享/收藏"
  ];
}

function buildDetail(item, max) {
  const detail = el("div", "detail");
  detail.id = "detail-" + item.rank;
  detail.hidden = true;

  const views = num(item.views);
  const shares = num(item.shares);
  const saves = num(item.saves);
  const engage = shares + saves;
  const comments = num(item.comments);
  const likes = num(item.likes);

  const unscored = !!(item.unscored || item.score == null);
  detail.appendChild(metricRow("Views", views, max.views, 20, String(views), unscored));
  detail.appendChild(metricRow("分享/收藏", engage, max.engage, 25, shares + " 分享 · " + saves + " 收藏", unscored));
  detail.appendChild(metricRow("留言", comments, max.comments, 25, String(comments), unscored));
  detail.appendChild(metricRow("Likes", likes, max.likes, 30, String(likes), unscored));

  if (item.url) {
    const btn = el("a", "detail-ig", "去 IG 聽吓");
    btn.href = item.url;
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.addEventListener("click", (ev) => ev.stopPropagation());
    detail.appendChild(btn);
  }
  return detail;
}

function setOpen(card, open) {
  const toggle = card.querySelector(".row-toggle");
  const detail = card.querySelector(".detail");
  card.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  detail.hidden = !open;
}

function closeOthers(list, except) {
  for (const card of list.querySelectorAll(".row.open")) {
    if (card !== except) setOpen(card, false);
  }
}

function periodOf(item) {
  return Number(item.period) || 1;
}


function cutoffText(period) {
  const m = String(period.caption || "").match(/(\d{4})年(\d{1,2})月/);
  if (!m) return "";
  const year = Number(m[1]);
  const month = Number(m[2]);
  const last = new Date(year, month, 0).getDate();
  return "截止時間：" + year + "年" + month + "月" + last + "日 23:59（澳門時間）";
}

function entriesForPeriod(data, periodId) {
  return data.entries
    .filter((item) => periodOf(item) === periodId)
    .slice()
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || a.rank - b.rank)
    .map((item, index) => Object.assign({}, item, { rank: index + 1 }));
}

function render(data) {
  app.replaceChildren();
  const defined = Array.isArray(data.periods) && data.periods.length
    ? data.periods
    : [{ id: 1, label: "第1期", caption: data.month, heroLabel: data.hero.label }];
  const periods = defined.filter((p) => p.combined
    ? Array.isArray(data.combinedEntries) && data.combinedEntries.length
    : data.entries.some((item) => periodOf(item) === p.id));
  if (!periods.length) periods.push(defined[0]);
  let current = periods[0].id;
  const shell = el("div", "ranking-shell");
  app.appendChild(shell);

  function paint() {
    shell.replaceChildren();
    const period = periods.find((p) => p.id === current) || periods[0];
    const entries = period.combined
      ? data.combinedEntries.slice().sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || a.rank - b.rank).map((item, index) => Object.assign({}, item, { rank: index + 1 }))
      : entriesForPeriod(data, period.id);
    renderPeriod(data, period, periods, entries, shell, (id) => {
      current = id;
      paint();
    });
  }
  paint();
}

function renderPeriod(data, period, periods, entries, app, onSelect) {

  const sealWrap = el("div", "seal-wrap");
  const seal = document.createElement("img");
  seal.className = "seal";
  seal.src = "avatar.png";
  seal.alt = "853澳門音樂電台 Instagram 頭像";
  sealWrap.appendChild(seal);
  app.appendChild(sealWrap);

  app.appendChild(el("p", "station", data.station));
  app.appendChild(el("div", "badge", data.badge));

  const h1 = el("h1", "title", data.title);
  app.appendChild(h1);
  app.appendChild(el("p", "tagline", data.tagline));
  if (periods.length > 1) {
    const tabs = el("div", "period-tabs");
    tabs.setAttribute("role", "tablist");
    for (const p of periods) {
      const tab = el("button", "period-tab" + (p.id === period.id ? " active" : ""), p.label);
      tab.type = "button";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", p.id === period.id ? "true" : "false");
      tab.addEventListener("click", () => onSelect(p.id));
      tabs.appendChild(tab);
    }
    app.appendChild(tabs);
  }
  app.appendChild(el("div", "month", period.label + " · " + (period.caption || data.month)));
  if (data.periodRule) app.appendChild(el("p", "period-rule", data.periodRule));
  app.appendChild(el("p", "updated", period.updated || data.updated));

  const rulesLinkWrap = el("p", "rules-entry");
  const rulesLink = el("a", "rules-link", "查看完整規則");
  rulesLink.href = "rules.html";
  rulesLinkWrap.appendChild(rulesLink);
  app.appendChild(rulesLinkWrap);

  const lead = entries[0] || null;
  const leadUnscored = !!(lead && (lead.unscored || lead.score == null));
  // Current published boxes only. The after-cutoff final top-three layout is kept aside
  // and is not switched on here.
  const hero = el("section", "hero");
  if (period.combined) {
    hero.appendChild(el("div", "hero-label", "綜合排行"));
    hero.appendChild(el("p", "hero-cutoff", "第1期已結束，之後的數據計入綜合排行"));
    hero.appendChild(el("p", "hero-artist", "數據仍在統計"));
  } else if (period.final) {
    hero.classList.add("hero-top10");
    const top10 = document.createElement("img");
    top10.className = "hero-top10-image";
    top10.src = "period1-top10.png";
    top10.width = 1400;
    top10.height = 2688;
    top10.alt = "第1期最終排行 top 10：1 施文程〈彼岸海〉 100.0；2 蔡國柱〈森林系酒店〉 55.1；3 林靜翬〈Alone not Lonely〉 44.3；4 祖絲〈口紅〉 39.5；5 B記〈凪〉 39.4；6 麥子俊〈Moonlight〉 37.6；7 Daze in White〈說為我好〉 35.5；8 英美超市〈應早放假〉 34.3；9 陳宜〈高傲的躲於盔甲中〉 33.9；10 蔡國柱〈Per se〉 30.3";
    hero.appendChild(top10);
  } else if (leadUnscored) {
    hero.appendChild(el("div", "hero-label", period.label));
    hero.appendChild(el("p", "hero-artist", "未開始"));
  } else {
    hero.appendChild(el("div", "hero-label", "暫時排行"));
    const cutoff = cutoffText(period);
    if (cutoff) hero.appendChild(el("p", "hero-cutoff", cutoff));
    hero.appendChild(el("p", "hero-artist", "數據仍在統計"));
  }
  app.appendChild(hero);

  const list = el("section", "list");
  const maxes = metricMaxes(entries);
  for (const item of entries) {
    const row = el("article", "row");
    const toggle = el("div", "row-toggle");
    toggle.setAttribute("role", "button");
    toggle.tabIndex = 0;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "detail-" + item.rank);
    toggle.appendChild(el("div", "rank", item.unscored || item.score == null ? "–" : String(item.rank)));

    const main = el("div", "row-main");
    const title = el("h2", "row-title");
    title.textContent = item.title;
    main.appendChild(title);
    if (item.metaUnknown || item.meta == null) {
      main.appendChild(el("p", "row-meta unknown", "未知"));
    } else {
      const meta = el("p", "row-meta");
      String(item.meta).split(" · ").forEach((part, i) => {
        if (i) meta.appendChild(document.createTextNode(" · "));
        const bit = el("span", "meta-bit", i === 0 ? (period.label + " · " + part) : part);
        meta.appendChild(bit);
      });
      main.appendChild(meta);
    }
    toggle.appendChild(main);

    toggle.appendChild(el("div", "trend", item.trend == null ? "" : item.trend));
    const scoreEl = el("div", "score" + (item.unscored || item.score == null ? " pending" : ""), item.unscored || item.score == null ? "未開始" : item.score);
    toggle.appendChild(scoreEl);
    row.appendChild(toggle);
    row.appendChild(buildDetail(item, maxes));
    const toggleRow = () => {
      const willOpen = toggle.getAttribute("aria-expanded") !== "true";
      closeOthers(list, row);
      setOpen(row, willOpen);
    };
    toggle.addEventListener("click", toggleRow);
    toggle.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggleRow();
      }
    });
    list.appendChild(row);
  }
  app.appendChild(list);

  const scoring = el("section", "scoring");
  scoring.appendChild(el("h2", "", data.scoring.title));
  const scoringBody = el("p", "");
  if (Array.isArray(data.scoring.lines)) {
    data.scoring.lines.forEach((line, i) => {
      if (i) scoringBody.appendChild(document.createElement("br"));
      scoringBody.appendChild(document.createTextNode(line));
    });
  } else {
    scoringBody.textContent = data.scoring.body;
  }
  scoring.appendChild(scoringBody);
  const scoringRules = el("a", "rules-link rules-link-scoring", "查看完整規則");
  scoringRules.href = "rules.html";
  scoring.appendChild(scoringRules);
  app.appendChild(scoring);

  const footer = el("footer", "footer");
  footer.appendChild(el("p", "slogan", data.footer.slogan));
  footer.appendChild(el("p", "sub", data.footer.station));
  const handle = el("a", "handle", data.footer.handle);
  handle.href = data.footer.handleUrl;
  handle.target = "_blank";
  handle.rel = "noopener noreferrer";
  footer.appendChild(handle);
  app.appendChild(footer);
}

fetch("ranking.json", { cache: "no-store" })
  .then((res) => {
    if (!res.ok) throw new Error("ranking.json " + res.status);
    return res.json();
  })
  .then(render)
  .catch((err) => {
    app.replaceChildren(el("p", "error", "未能讀取排名資料。"));
    console.error(err);
  });

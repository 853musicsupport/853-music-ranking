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

function metricRow(label, value, max, weight, countText) {
  const row = el("div", "metric");
  row.appendChild(el("span", "metric-label", label));
  const bar = el("span", "metric-bar");
  bar.setAttribute("aria-hidden", "true");
  const fill = el("span", "metric-fill");
  fill.style.width = (fillRatio(value, max) * 100).toFixed(2) + "%";
  bar.appendChild(fill);
  row.appendChild(bar);
  row.appendChild(el("span", "metric-count", countText));
  row.appendChild(el("span", "metric-pts", "+" + componentPoints(value, max, weight)));
  return row;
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

  detail.appendChild(metricRow("Views", views, max.views, 20, String(views)));
  detail.appendChild(metricRow("分享/收藏", engage, max.engage, 25, shares + " 分享 · " + saves + " 收藏"));
  detail.appendChild(metricRow("留言", comments, max.comments, 25, String(comments)));
  detail.appendChild(metricRow("Likes", likes, max.likes, 30, String(likes)));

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

function render(data) {
  app.replaceChildren();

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
  app.appendChild(el("div", "month", data.month));
  app.appendChild(el("p", "updated", data.updated));

  const hero = el("section", "hero");
  hero.appendChild(el("div", "hero-label", data.hero.label));
  hero.appendChild(el("p", "hero-artist", data.hero.artist));
  hero.appendChild(el("p", "hero-song", data.hero.song));

  const stats = el("div", "hero-stats-row");
  const meta = el("p", "hero-meta");
  if (Array.isArray(data.hero.metaLines)) {
    data.hero.metaLines.forEach((line, i) => {
      if (i) meta.appendChild(document.createElement("br"));
      meta.appendChild(document.createTextNode(line));
    });
  } else {
    meta.textContent = data.hero.meta;
  }
  stats.appendChild(meta);
  const scoreBox = el("div", "hero-score");
  scoreBox.appendChild(el("span", "num", data.hero.score));
  scoreBox.appendChild(el("span", "lbl", data.hero.scoreLabel));
  stats.appendChild(scoreBox);
  hero.appendChild(stats);

  if (data.hero.button && data.hero.url) {
    const btn = el("a", "ig-btn", data.hero.button);
    btn.href = data.hero.url;
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    hero.appendChild(btn);
  }
  app.appendChild(hero);

  const list = el("section", "list");
  const maxes = metricMaxes(data.entries);
  for (const item of data.entries) {
    const row = el("article", "row");
    const toggle = el("div", "row-toggle");
    toggle.setAttribute("role", "button");
    toggle.tabIndex = 0;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "detail-" + item.rank);
    toggle.appendChild(el("div", "rank", String(item.rank)));

    const main = el("div", "row-main");
    const title = el("h2", "row-title");
    if (Array.isArray(item.titleLines)) {
      item.titleLines.forEach((line, i) => {
        if (i) title.appendChild(document.createElement("br"));
        title.appendChild(document.createTextNode(line));
      });
    } else {
      title.textContent = item.title;
    }
    main.appendChild(title);
    if (item.metaUnknown || item.meta == null) {
      main.appendChild(el("p", "row-meta unknown", "未知"));
    } else {
      main.appendChild(el("p", "row-meta", item.meta));
    }
    toggle.appendChild(main);

    toggle.appendChild(el("div", "trend", item.trend == null ? "" : item.trend));
    toggle.appendChild(el("div", "score", item.score == null ? "未知" : item.score));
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

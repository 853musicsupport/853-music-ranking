const app = document.getElementById("app");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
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
  for (const item of data.entries) {
    const row = el("article", "row");
    row.appendChild(el("div", "rank", String(item.rank)));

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
    row.appendChild(main);

    row.appendChild(el("div", "trend", item.trend == null ? "" : item.trend));
    row.appendChild(el("div", "score", item.score == null ? "未知" : item.score));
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

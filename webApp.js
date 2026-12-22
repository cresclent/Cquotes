let allQuotes = [];
let allClips = [];

const profile = window.location.pathname.split("/").filter(Boolean)[0] || null;

// ---------- helpers ----------

function getSecret() {
  if (!profile) return null;
  const key = `mod_secret_${profile}`;
  let s = sessionStorage.getItem(key);
  if (!s) {
    s = prompt(`enter mod secret for ${profile}:`) || "";
    if (s) sessionStorage.setItem(key, s);
  }
  return s;
}

function setStatus(targetId, msg, kind = "info") {
  const el = document.getElementById(targetId);
  if (!el) return;
  const colors = {
    info: "var(--text-muted)",
    success: "var(--amethyst-soft)",
    error: "var(--danger-soft)",
  };
  el.textContent = msg;
  el.style.color = colors[kind];
}

function applySortLabel(sort, ids) {
  if (!sort) return;
  const label = sort === "asc" ? "↓ Oldest First" : "↑ Newest First";
  ids.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.textContent = label;
  });
}

// ---------- random quote ----------

async function showRandomQuote() {
  const el = document.getElementById("random-quote");
  if (!el || !profile) return;

  el.textContent = "loading…";

  try {
    const res = await fetch(`/get-random-quote?profile=${profile}`);
    if (!res.ok) throw new Error(`fetch failed (${res.status})`);
    const { row, position } = await res.json();

    if (!row) {
      el.textContent = "no quotes yet.";
      return;
    }

    const speaker = row.speaker ? ` - ${row.speaker}` : "";
    el.textContent = position
      ? `${position}. ${row.text}${speaker}`
      : `${row.text}${speaker}`;
  } catch (err) {
    el.textContent = `couldn't load random: ${err.message}`;
  }
}

// ---------- clip embed ----------

function clipEmbed(url) {
  const medalMatch = url.match(/medal\.tv\/(?:games\/[^/]+\/clips|clips)\/([\w-]+)/);
  if (medalMatch) {
    const clipId = medalMatch[1];
    return `<iframe src="https://medal.tv/clip/${clipId}/embed" width="100%" height="360" allowfullscreen frameborder="0"></iframe>`;
  }

  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (yt) {
    const t = url.match(/[?&]t=(\d+)h?(\d+)?m?(\d+)?s?/);
    let start = "";
    if (t) {
      const h = parseInt(t[1] || 0, 10);
      const m = parseInt(t[2] || 0, 10);
      const s = parseInt(t[3] || 0, 10);
      const total = h * 3600 + m * 60 + s;
      if (total > 0) start = `?start=${total}`;
    }
    return `<iframe src="https://www.youtube.com/embed/${yt[1]}${start}" width="100%" height="360" allowfullscreen frameborder="0"></iframe>`;
  }

  const twitchClip = url.match(
    /twitch\.tv\/\w+\/clip\/([\w-]+)|clips\.twitch\.tv\/([\w-]+)/
  );
  if (twitchClip) {
    const slug = twitchClip[1] || twitchClip[2];
    return `<iframe src="https://clips.twitch.tv/embed?clip=${slug}&parent=localhost&parent=cquotes.pages.dev" width="100%" height="360" allowfullscreen frameborder="0"></iframe>`;
  }

  const twitchVod = url.match(/twitch\.tv\/videos\/(\d+)/);
  if (twitchVod) {
    return `<iframe src="https://player.twitch.tv/?video=${twitchVod[1]}&parent=localhost&parent=cquotes.pages.dev" width="100%" height="360" allowfullscreen frameborder="0"></iframe>`;
  }

  return `<p style="color:var(--danger-soft)">unsupported link — youtube, twitch, or medal.tv only</p>`;
}

// ---------- pager ----------

function renderPager(targetId, page, pages, onNav) {
  const el = document.getElementById(targetId);
  if (!el) return;

  if (pages <= 1) {
    el.innerHTML = "";
    return;
  }

  el.innerHTML = `
    <button class="pg pg-prev" ${page <= 1 ? "disabled" : ""}>← prev</button>
    <span class="pg-info mono">page ${page} of ${pages}</span>
    <button class="pg pg-next" ${page >= pages ? "disabled" : ""}>next →</button>
  `;

  el.querySelector(".pg-prev")?.addEventListener("click", () => {
    if (page > 1) onNav(page - 1);
  });
  el.querySelector(".pg-next")?.addEventListener("click", () => {
    if (page < pages) onNav(page + 1);
  });
}

// ---------- jump (redirect to individual) ----------

function wireJump(inputId, buttonId, kind) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(buttonId);
  if (!input || !btn || !profile) return;

  const go = () => {
    const n = parseInt(input.value, 10);
    if (!Number.isFinite(n) || n < 1) return;
    const page = kind === "clips" ? "individual-clip.html" : "individual.html";
    window.location.href = `/${profile}/${page}#${n}`;
  };

  btn.addEventListener("click", go);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); go(); }
  });
}

// ---------- quotes list ----------

async function loadQuotes(targetId, page = 1) {
  const wrap = document.getElementById(targetId);
  if (!wrap || !profile) return;

  const isMod = wrap.dataset.mod === "1";
  const pagerId = isMod ? "quotes-pager-mod" : "quotes-pager";
  wrap.innerHTML = `<p>loading…</p>`;

  try {
    const userSort = localStorage.getItem("sort_quotes");
    const sortParam = userSort ? `&sort=${userSort}` : "";

    const res = await fetch(`/get-quotes?profile=${profile}&page=${page}${sortParam}`);
    if (!res.ok) throw new Error(`fetch failed (${res.status})`);
    const data = await res.json();
    const quotes = data.rows;

    allQuotes = quotes;

    if (!userSort) {
      applySortLabel(data.sort, ["quotes-sort", "mod-quotes-sort"]);
    }

    if (!quotes.length) {
      wrap.innerHTML = `<p>no quotes yet.</p>`;
      renderPager(pagerId, 1, 1, () => { });
      return;
    }

    wrap.innerHTML = "";
    quotes.forEach((q) => {
      const card = quoteCard(q, { isMod, displayIndex: q.row_num });
      card.id = `quote-${q.id}`;
      wrap.appendChild(card);
    });

    renderPager(pagerId, data.page, data.pages, (newPage) => {
      window.history.replaceState(null, null, window.location.pathname);
      loadQuotes(targetId, newPage);
    });
  } catch (err) {
    wrap.innerHTML = `<p style="color:var(--danger-soft)">couldn't load quotes: ${err.message}</p>`;
  }
}

function quoteCard(q, { isMod = false, displayIndex = null } = {}) {
  const card = document.createElement("div");
  card.className = "quote-row";

  const when = new Date(q.created_at).toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const line = document.createElement("p");
  line.style.marginBottom = "0.3rem";
  const speakerSuffix = q.speaker ? ` - ${q.speaker}` : "";

  if (displayIndex && !isMod) {
    line.innerHTML = `<a href="/${profile}/individual.html#${displayIndex}" style="color: var(--amethyst-soft); text-decoration: none; font-weight: bold; margin-right: 0.3rem;">${displayIndex}.</a>${q.text}${speakerSuffix}`;
  } else {
    line.textContent = displayIndex ? `${displayIndex}. ${q.text}${speakerSuffix}` : `${q.text}${speakerSuffix}`;
  }

  card.appendChild(line);

  const meta = document.createElement("div");
  meta.className = "mono";
  meta.style.fontSize = "0.8rem";
  meta.style.color = "var(--text-muted)";
  const added = q.author ? `added by ${q.author} · ` : "";
  meta.textContent = `${added}created: ${when}`;
  card.appendChild(meta);

  if (isMod) {
    const actions = document.createElement("div");
    actions.className = "row";
    actions.style.gap = "0.3rem";
    actions.style.flexShrink = "0";

    const edit = document.createElement("button");
    edit.className = "edit";
    edit.dataset.id = q.id;
    edit.dataset.text = q.text;
    edit.dataset.speaker = q.speaker || "";
    edit.dataset.author = q.author || "";
    edit.textContent = "edit";
    actions.appendChild(edit);

    const del = document.createElement("button");
    del.className = "del";
    del.dataset.id = q.id;
    del.textContent = "×";
    actions.appendChild(del);

    card.appendChild(actions);
  }

  return card;
}

// ---------- clips list ----------

async function loadClips(targetId, page = 1) {
  const wrap = document.getElementById(targetId);
  if (!wrap || !profile) return;

  const isMod = wrap.dataset.mod === "1";
  const pagerId = isMod ? "clips-pager-mod" : "clips-pager";
  wrap.innerHTML = `<p>loading…</p>`;

  try {
    const userSort = localStorage.getItem("sort_clips");
    const sortParam = userSort ? `&sort=${userSort}` : "";

    const res = await fetch(`/get-clips?profile=${profile}&page=${page}${sortParam}`);
    if (!res.ok) throw new Error(`fetch failed (${res.status})`);
    const data = await res.json();
    const clips = data.rows;

    allClips = clips;

    if (!userSort) {
      applySortLabel(data.sort, ["clips-sort", "mod-clips-sort"]);
    }

    if (!clips.length) {
      wrap.innerHTML = `<p>no clips yet.</p>`;
      renderPager(pagerId, 1, 1, () => { });
      return;
    }

    wrap.innerHTML = "";
    clips.forEach((c) => {
      const card = clipCard(c, { isMod, displayIndex: c.row_num });
      card.id = `clip-${c.id}`;
      wrap.appendChild(card);
    });

    renderPager(pagerId, data.page, data.pages, (newPage) => {
      window.history.replaceState(null, null, window.location.pathname);
      loadClips(targetId, newPage);
    });
  } catch (err) {
    wrap.innerHTML = `<p style="color:var(--danger-soft)">couldn't load clips: ${err.message}</p>`;
  }
}

function clipCard(c, { isMod = false, displayIndex = null } = {}) {
  const card = document.createElement("div");
  card.className = "clip-row";

  const when = new Date(c.created_at).toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const header = document.createElement("div");
  header.className = "between";
  header.style.marginBottom = "0.5rem";

  const label = document.createElement("span");
  label.className = "mono";
  label.style.fontSize = "0.8rem";
  label.style.color = "var(--text-muted)";

  if (displayIndex && !isMod) {
    label.innerHTML = `<a href="/${profile}/individual-clip.html#${displayIndex}" style="color: var(--amethyst-soft); text-decoration: none; font-weight: bold;">#${displayIndex}</a>`;
  } else {
    label.textContent = displayIndex ? `#${displayIndex}` : "";
  }
  header.appendChild(label);

  if (isMod) {
    const actions = document.createElement("div");
    actions.className = "row";
    actions.style.gap = "0.3rem";
    actions.style.flexShrink = "0";

    const edit = document.createElement("button");
    edit.className = "edit";
    edit.dataset.id = c.id;
    edit.dataset.url = c.url;
    edit.dataset.speaker = c.speaker || "";
    edit.dataset.author = c.author || "";
    edit.textContent = "edit";
    actions.appendChild(edit);

    const del = document.createElement("button");
    del.className = "del";
    del.dataset.id = c.id;
    del.textContent = "×";
    actions.appendChild(del);

    header.appendChild(actions);
  }

  card.appendChild(header);

  const embed = document.createElement("div");
  embed.className = "clip-embed";
  embed.innerHTML = clipEmbed(c.url);
  card.appendChild(embed);

  const meta = document.createElement("div");
  meta.className = "mono";
  meta.style.fontSize = "0.8rem";
  meta.style.color = "var(--text-muted)";
  meta.style.marginTop = "0.5rem";

  const who = c.speaker || "unknown";
  const added = c.author ? ` · added by ${c.author}` : "";
  meta.textContent = `${who}${added} · created: ${when}`;
  card.appendChild(meta);

  return card;
}

// ---------- edit / delete ----------

function startEditQuote(id, text, speaker, author) {
  const form = document.getElementById("quote-form");
  if (!form) return;

  document.getElementById("quote-text").value = text;
  document.getElementById("quote-speaker").value = speaker || "";
  document.getElementById("quote-author").value = author || "";

  form.dataset.editingId = id;
  form.querySelector("button[type=submit]").textContent = "update";

  const card = form.closest(".card");
  const heading = card?.querySelector("h2");
  if (heading) heading.textContent = "edit quote";

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function startEditClip(id, url, speaker, author) {
  const form = document.getElementById("clip-form");
  if (!form) return;

  document.getElementById("clip-url").value = url;
  document.getElementById("clip-speaker").value = speaker || "";
  document.getElementById("clip-author").value = author || "";

  form.dataset.editingId = id;
  form.querySelector("button[type=submit]").textContent = "update";

  const card = form.closest(".card");
  const heading = card?.querySelector("h2");
  if (heading) heading.textContent = "edit clip";

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteQuote(id) {
  const secret = getSecret();
  if (!secret) return;

  const res = await fetch(
    `/delete-quote?id=${id}&profile=${profile}`,
    { method: "DELETE", headers: { "x-mod-secret": secret } }
  );

  if (res.status === 401) {
    sessionStorage.removeItem(`mod_secret_${profile}`);
    alert("unauthorized — wrong secret");
    return;
  }
  if (!res.ok) {
    alert("delete failed");
    return;
  }

  loadQuotes("quotes");
}

async function deleteClip(id) {
  const secret = getSecret();
  if (!secret) return;

  const res = await fetch(
    `/delete-clip?id=${id}&profile=${profile}`,
    { method: "DELETE", headers: { "x-mod-secret": secret } }
  );

  if (res.status === 401) {
    sessionStorage.removeItem(`mod_secret_${profile}`);
    alert("unauthorized — wrong secret");
    return;
  }
  if (!res.ok) {
    alert("delete failed");
    return;
  }

  loadClips("clips");
}

// ---------- forms ----------

function wireQuoteForm(formId = "quote-form") {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = document.getElementById("quote-text")?.value.trim();
    const speaker = document.getElementById("quote-speaker")?.value.trim();
    const author = document.getElementById("quote-author")?.value.trim();

    if (!text) return;

    const editingId = form.dataset.editingId;

    const secret = getSecret();
    if (!secret) return setStatus("status", "no secret — cancelled.", "error");

    setStatus("status", editingId ? "updating…" : "saving…");

    try {
      const endpoint = editingId ? "/update-quote" : "/add-quote";
      const body = editingId
        ? { profile, id: parseInt(editingId, 10), text, speaker, author }
        : { profile, text, speaker, author };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-mod-secret": secret,
        },
        body: JSON.stringify(body),
      });

      if (res.status === 401) {
        sessionStorage.removeItem(`mod_secret_${profile}`);
        return setStatus("status", "unauthorized — wrong secret.", "error");
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `failed (${res.status})`);
      }

      form.reset();
      delete form.dataset.editingId;
      form.querySelector("button[type=submit]").textContent = "save";

      const card = form.closest(".card");
      const heading = card?.querySelector("h2");
      if (heading) heading.textContent = "add a quote";

      setStatus("status", editingId ? "updated ✨" : "saved ✨", "success");
      loadQuotes("quotes");
    } catch (err) {
      setStatus("status", `error: ${err.message}`, "error");
    }
  });
}

function wireClipForm(formId = "clip-form") {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const url = document.getElementById("clip-url")?.value.trim();
    const speaker = document.getElementById("clip-speaker")?.value.trim();
    const author = document.getElementById("clip-author")?.value.trim();

    if (!url) return;

    const editingId = form.dataset.editingId;

    const secret = getSecret();
    if (!secret) return setStatus("status-clip", "no secret — cancelled.", "error");

    setStatus("status-clip", editingId ? "updating…" : "saving…");

    try {
      const endpoint = editingId ? "/update-clip" : "/add-clip";
      const body = editingId
        ? { profile, id: parseInt(editingId, 10), url, speaker, author }
        : { profile, url, speaker, author };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-mod-secret": secret,
        },
        body: JSON.stringify(body),
      });

      if (res.status === 401) {
        sessionStorage.removeItem(`mod_secret_${profile}`);
        return setStatus("status-clip", "unauthorized — wrong secret.", "error");
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `failed (${res.status})`);
      }

      form.reset();
      delete form.dataset.editingId;
      form.querySelector("button[type=submit]").textContent = "save";

      const card = form.closest(".card");
      const heading = card?.querySelector("h2");
      if (heading) heading.textContent = "add a clip";

      setStatus("status-clip", editingId ? "updated ✨" : "saved ✨", "success");
      loadClips("clips");
    } catch (err) {
      setStatus("status-clip", `error: ${err.message}`, "error");
    }
  });
}

// ---------- sort presets (mod) ----------

async function loadSortPresets() {
  if (!profile) return;
  try {
    const [qRes, cRes] = await Promise.all([
      fetch(`/get-quotes?profile=${profile}&page=1&limit=1`),
      fetch(`/get-clips?profile=${profile}&page=1&limit=1`),
    ]);
    const qData = qRes.ok ? await qRes.json() : null;
    const cData = cRes.ok ? await cRes.json() : null;

    const qBtn = document.getElementById("preset-quotes-sort");
    const cBtn = document.getElementById("preset-clips-sort");
    if (qBtn && qData?.sort) {
      qBtn.textContent = qData.sort === "asc" ? "↓ Oldest First" : "↑ Newest First";
    }
    if (cBtn && cData?.sort) {
      cBtn.textContent = cData.sort === "asc" ? "↓ Oldest First" : "↑ Newest First";
    }
  } catch {
    /* non-fatal — leave default labels */
  }
}

function wirePresetSort(buttonId, type) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const isAsc = btn.textContent.includes("↓");
    const newSort = isAsc ? "desc" : "asc";

    const secret = getSecret();
    if (!secret) return setStatus("status-preset", "no secret — cancelled.", "error");

    setStatus("status-preset", "saving…");

    try {
      const res = await fetch("/update-sort", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-mod-secret": secret },
        body: JSON.stringify({ profile, type, sort: newSort }),
      });

      if (res.status === 401) {
        sessionStorage.removeItem(`mod_secret_${profile}`);
        return setStatus("status-preset", "unauthorized — wrong secret.", "error");
      }
      if (!res.ok) throw new Error(`failed (${res.status})`);

      btn.textContent = newSort === "asc" ? "↓ Oldest First" : "↑ Newest First";
      setStatus("status-preset", `default ${type} sort → ${newSort}`, "success");

      if (type === "quotes") loadQuotes("quotes");
      else loadClips("clips");
    } catch (err) {
      setStatus("status-preset", `error: ${err.message}`, "error");
    }
  });
}

// ---------- local (per-viewer) sort ----------

function wireLocalSort(buttonId, storageKey, reloadFn, targetId) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;

  const userSort = localStorage.getItem(storageKey);
  if (userSort) {
    btn.textContent = userSort === "asc" ? "↓ Oldest First" : "↑ Newest First";
  }

  btn.addEventListener("click", () => {
    const isAsc = btn.textContent.includes("↓");
    const next = isAsc ? "desc" : "asc";
    localStorage.setItem(storageKey, next);
    btn.textContent = next === "asc" ? "↓ Oldest First" : "↑ Newest First";
    reloadFn(targetId);
  });
}

// ---------- delegated click for edit/del ----------

document.addEventListener("click", (e) => {
  const target = e.target;

  // suggestion deletes handled separately
  if (target.closest("#sug-list")) return;

  const isDel = target.classList.contains("del");
  const isEdit = target.classList.contains("edit");

  if (!isDel && !isEdit) return;

  const id = target.dataset.id;
  const row = target.closest(".quote-row, .clip-row");
  const isClip = row?.classList.contains("clip-row");

  if (isDel) {
    if (isClip) deleteClip(id);
    else deleteQuote(id);
    return;
  }

  if (isEdit) {
    if (isClip) {
      startEditClip(id, target.dataset.url, target.dataset.speaker, target.dataset.author);
    } else {
      startEditQuote(id, target.dataset.text, target.dataset.speaker, target.dataset.author);
    }
  }
});

// ---------- boot ----------

document.addEventListener("DOMContentLoaded", () => {
  const quotesEl = document.getElementById("quotes");
  const clipsEl = document.getElementById("clips");

  // --- MOD PAGES ---
  if (document.getElementById("quote-form") && quotesEl) {
    quotesEl.dataset.mod = "1";
    wireQuoteForm();
    loadQuotes("quotes");

    const refresh = document.getElementById("refresh");
    if (refresh) refresh.addEventListener("click", () => loadQuotes("quotes"));

    wireLocalSort("mod-quotes-sort", "sort_quotes", loadQuotes, "quotes");
  }

  if (document.getElementById("clip-form") && clipsEl) {
    clipsEl.dataset.mod = "1";
    wireClipForm();
    loadClips("clips");

    const refresh = document.getElementById("refresh-clips");
    if (refresh) refresh.addEventListener("click", () => loadClips("clips"));

    wireLocalSort("mod-clips-sort", "sort_clips", loadClips, "clips");
  }

  if (document.getElementById("preset-quotes-sort")) {
    wirePresetSort("preset-quotes-sort", "quotes");
    wirePresetSort("preset-clips-sort", "clips");
    loadSortPresets();
  }

  // --- PUBLIC QUOTES PAGE ---
  if (quotesEl && profile && !document.getElementById("quote-form")) {
    loadQuotes("quotes");
    if (document.getElementById("random-quote")) showRandomQuote();
    const btn = document.getElementById("random-btn");
    if (btn) btn.addEventListener("click", showRandomQuote);
    wireJump("quotes-jump", "quotes-jump-btn", "quotes");

    wireLocalSort("quotes-sort", "sort_quotes", loadQuotes, "quotes");
  }

  // --- PUBLIC CLIPS PAGE ---
  if (clipsEl && profile && !document.getElementById("clip-form")) {
    loadClips("clips");
    wireJump("clips-jump", "clips-jump-btn", "clips");

    wireLocalSort("clips-sort", "sort_clips", loadClips, "clips");
  }

  // --- SUGGESTIONS PAGE ---
  const sugList = document.getElementById("sug-list");
  const sugForm = document.getElementById("suggestion-form");

  if (sugList && sugForm) {
    const pagerWrap = document.getElementById("sug-pager");
    const statusEl = document.getElementById("sug-status");

    function setSugStatus(msg, color) {
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.style.color = color || "var(--text-muted)";
      }
    }

    function getSuggestSecret() {
      let s = sessionStorage.getItem("mod_secret_suggest");
      if (!s) {
        s = prompt("enter secret to delete suggestions:") || "";
        if (s) sessionStorage.setItem("mod_secret_suggest", s);
      }
      return s;
    }

    async function loadSuggestions(page = 1) {
      sugList.innerHTML = `<p>loading…</p>`;
      pagerWrap.innerHTML = "";

      try {
        const res = await fetch(`/suggestions?page=${page}`);

        let data;
        try {
          data = await res.json();
        } catch {
          sugList.innerHTML = `<p style="color:var(--danger-soft)">couldn't parse suggestions response</p>`;
          return;
        }

        if (!data.rows || !data.rows.length) {
          sugList.innerHTML = `<p>no suggestions yet.</p>`;
          return;
        }

        sugList.innerHTML = "";
        data.rows.forEach((s, i) => {
          const card = document.createElement("div");
          card.className = "quote-row";

          const globalIndex = (data.page - 1) * data.limit + i + 1;
          const date = new Date(s.created_at).toLocaleDateString("en-GB");

          card.innerHTML = `
            <div style="flex: 1;">
              <p style="margin-bottom: 0.3rem;">${globalIndex}. ${s.text}</p>
              <div class="mono" style="font-size: 0.8rem; color: var(--text-muted);">
                suggested by ${s.name} · ${date}
              </div>
            </div>
            <button class="sug-del" data-id="${s.id}">×</button>
          `;
          sugList.appendChild(card);
        });

        if (data.pages > 1) {
          pagerWrap.innerHTML = `
            <button class="pg pg-prev" ${page <= 1 ? "disabled" : ""}>← prev</button>
            <span class="pg-info mono">page ${page} of ${data.pages}</span>
            <button class="pg pg-next" ${page >= data.pages ? "disabled" : ""}>next →</button>
          `;

          pagerWrap.querySelector(".pg-prev").onclick = () => {
            if (page > 1) loadSuggestions(page - 1);
          };
          pagerWrap.querySelector(".pg-next").onclick = () => {
            if (page < data.pages) loadSuggestions(page + 1);
          };
        }
      } catch (err) {
        sugList.innerHTML = `<p style="color:var(--danger-soft)">couldn't load: ${err.message}</p>`;
      }
    }

    sugList.addEventListener("click", async (e) => {
      const btn = e.target.closest(".sug-del");
      if (!btn) return;

      const id = btn.dataset.id;
      const secret = getSuggestSecret();
      if (!secret) return;

      let deleteOk = false;
      try {
        const res = await fetch(`/suggestions?id=${id}`, {
          method: "DELETE",
          headers: { "x-mod-secret": secret },
        });
        if (res.status === 401) {
          sessionStorage.removeItem("mod_secret_suggest");
          alert("unauthorized — wrong secret");
          return;
        }
        deleteOk = true;
      } catch (err) {
        alert(`delete failed: ${err.message}`);
        return;
      }
      if (deleteOk) loadSuggestions(1);
    });

    sugForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("sug-name").value.trim();
      const text = document.getElementById("sug-text").value.trim();

      if (!name || !text) return;

      setSugStatus("submitting…");

      try {
        const res = await fetch("/suggestions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, text }),
        });

        if (!res.ok) throw new Error("Failed to submit");

        sugForm.reset();
        setSugStatus("submitted ✨", "var(--amethyst-soft)");
        loadSuggestions(1);
      } catch (err) {
        setSugStatus(`error: ${err.message}`, "var(--danger-soft)");
      }
    });

    document.getElementById("sug-jump-btn").onclick = () => {
      const n = parseInt(document.getElementById("sug-jump").value, 10);
      if (!Number.isFinite(n) || n < 1) return;
      const page = Math.ceil(n / 20);
      loadSuggestions(page);
      document.getElementById("sug-jump").value = "";
    };

    loadSuggestions();
  }
});
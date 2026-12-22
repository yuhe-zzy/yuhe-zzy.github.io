const menu = document.querySelector("#menu");
const theme = document.querySelector("#theme");
const finder = document.querySelector("#finder");
const query = finder.querySelector("input");
const results = document.querySelector("#results");
const root = document.documentElement;

function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("i").textContent = open ? "\ueb55" : "\uec42";
}

menu.addEventListener("click", () => toggleMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (!finder.open) showSearch();
  }
});
theme.setAttribute("aria-pressed", String(root.classList.contains("dark")));
theme.addEventListener("click", () => {
  const dark = root.classList.toggle("dark");
  theme.setAttribute("aria-pressed", String(dark));
  try {
    localStorage.setItem("appearance", dark ? "dark" : "light");
  } catch {}
});
document.querySelector("#print")?.addEventListener("click", () => window.print());

// Build the index on first use from the same rendered pages visitors read.
const pages = [
  ["", "Bio and research"],
  ["papers/", "Publications"],
  ["news/", "News"],
  ["cv/", "Curriculum vitae"],
  ["ask/", "Research assistant"],
  ["explore/", "Reading route"],
].map(([path, title]) => ({ url: finder.dataset.home + path, title }));

async function indexPage({ url, title }) {
  let page = document;
  if (location.pathname !== url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.statusText);
    page = new DOMParser().parseFromString(await response.text(), "text/html");
  }
  return [...page.querySelectorAll("[data-search]")]
    .filter((el) => url !== finder.dataset.home || !el.closest("#publications, #news"))
    .map((el) => ({
      url: url + "#" + el.id,
      title: el.dataset.search,
      category: title,
      text: (el.querySelector(".fy-news-text") || el).textContent.replace(/\s+/g, " ").trim(),
    }));
}

let index;
let loading = false;
async function showSearch() {
  toggleMenu(false);
  query.value = "";
  finder.showModal();
  query.focus();
  if (!index && !loading) {
    loading = true;
    const sources = await Promise.allSettled(pages.slice(0, 4).map(indexPage));
    index = sources.flatMap((source) => (source.status === "fulfilled" ? source.value : []));
    loading = false;
  }
  renderResults();
}

function renderResults() {
  const term = query.value.trim().toLowerCase();
  const matches = term ? (index || []).filter((item) => (item.title + " " + item.text).toLowerCase().includes(term)) : pages;
  results.replaceChildren();
  if (!matches.length) {
    const message = document.createElement("p");
    message.textContent = loading ? "Searching…" : "No matches found.";
    results.append(message);
  }
  for (const item of matches) {
    const link = document.createElement("a");
    link.href = item.url;
    link.textContent = item.title;
    if (item.category) {
      const detail = document.createElement("small");
      detail.textContent = item.category === "News" ? item.text : item.category;
      link.append(detail);
    }
    results.append(link);
  }
}

document.querySelector("#search").addEventListener("click", showSearch);
query.addEventListener("input", renderResults);
finder.querySelector("form").addEventListener("submit", (event) => {
  if (document.activeElement === query) {
    event.preventDefault();
    results.querySelector("a")?.click();
  }
});
finder.addEventListener("click", (event) => {
  if (event.target === finder || event.target.closest("a")) finder.close();
});

document.querySelectorAll(".ask-box").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = new URL(form.action);
    if (form.dataset.scope) url.searchParams.set("paper", form.dataset.scope);
    const question = form.querySelector("input").value.trim();
    if (question) url.hash = "question=" + encodeURIComponent(question);
    location.assign(url);
  });
});
document.querySelector("#share-paper")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const link = document.querySelector("link[rel=canonical]").href;
  try {
    await navigator.clipboard.writeText(link);
    button.textContent = "Link copied";
  } catch {
    window.prompt("Paper link", link);
  }
});
document.querySelectorAll("[data-citation]").forEach((button) => {
  button.addEventListener("click", async () => {
    const citation = button.dataset.citation.replace(/\s+/g, " ").trim();
    try {
      await navigator.clipboard.writeText(citation);
      button.querySelector("span")?.remove();
      const feedback = document.createElement("span");
      feedback.setAttribute("role", "status");
      button.append(feedback);
      feedback.textContent = "Copied";
      setTimeout(() => feedback.remove(), 1800);
    } catch {
      window.prompt("Copy citation", citation);
    }
  });
});
function revealQuestion() {
  const detail = document.querySelector(".key-questions details:target");
  if (detail) detail.open = true;
}
window.addEventListener("hashchange", revealQuestion);
revealQuestion();

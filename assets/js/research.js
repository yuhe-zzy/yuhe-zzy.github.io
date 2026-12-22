(() => {
  const byId = (id) => document.getElementById(id);
  const library = JSON.parse(byId("library").textContent);
  const papers = Object.values(library);
  const params = new URLSearchParams(location.search);
  const selected = papers.find((p) => p.slug === params.get("paper"));
  const home = document.querySelector("#finder").dataset.home;
  const url = (path) => home + path.replace(/^\//, "");
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function link(text, path) {
    const a = el("a", text);
    a.href = url(path);
    return a;
  }
  function action(label, fn) {
    const b = el("button", label, "text-action");
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function download(text) {
    const a = el("a", "");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    a.download = "yu-he-research-notes.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function readingRoute() {
    const interest = byId("interest");
    const start = byId("start");
    const plan = byId("plan");
    const practice = byId("practice");
    for (const p of papers) start.add(new Option(p.label, p.key));
    if (selected) {
      start.value = selected.key;
      interest.value = [...interest.options].find((o) => o.value.split(",").includes(selected.key))?.value || "";
    }
    function render() {
      const topic = interest.value ? interest.value.split(",") : Object.keys(library);
      const first = start.value || topic[0];
      const keys = [...new Set([first, ...topic, library[first].related, ...Object.keys(library)])];
      const long = byId("route").elements.pace.value === "60";
      const route = keys.slice(0, long ? 3 : 2).map((key) => library[key]);
      plan.replaceChildren();
      practice.replaceChildren();
      for (const p of route) {
        const item = el("li", "");
        item.append(link(p.title, p.path), el("p", p.summary), link("Visual intro", p.intro));
        if (long) item.append(" · ", link("Read the results", p.path + "#result-2"));
        item.append(" · ", link("Ask", "ask/?paper=" + p.slug), el("small", long ? "20 min" : "10 min"));
        plan.append(item);
        const practiceLink = link(p.quiz, p.intro + "#5");
        practiceLink.append(el("small", p.label + " ↗"));
        practice.append(practiceLink);
      }
      byId("download").onclick = () =>
        download(
          route.map((p) => "# " + p.title + "\n\n" + p.summary + "\n\n" + p.question + "\n\n" + new URL(url(p.path), location.href)).join("\n\n")
        );
      const box = document.querySelector(".ask-box");
      box.dataset.scope = route[0].slug;
      box.querySelector("input").placeholder = "Ask about " + route[0].label.toLowerCase();
    }
    interest.onchange = () => {
      start.value = "";
    };
    byId("route").addEventListener("change", render);
    render();
  }

  // Model2Vec: greedy WordPiece tokenization, sum the scaled embedding rows, L2 normalize.
  async function loadEncoder() {
    const response = await fetch(url("assets/model/potion-8m.bin"));
    if (!response.ok) throw new Error("Model unavailable");
    const buffer = await response.arrayBuffer();
    const size = new DataView(buffer).getUint32(0, true);
    const tokens = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
    const ids = new Map(tokens.map((t, i) => [t, i]));
    const scales = new Float32Array(buffer, 4 + size, tokens.length);
    const vectors = new Int8Array(buffer, 4 + size + 4 * tokens.length);
    return (text) => {
      const v = new Float32Array(256);
      for (const word of words(text)) {
        if (word.length > 100) continue;
        let start = 0;
        while (start < word.length) {
          let end = word.length,
            id;
          while (end > start) {
            id = ids.get((start ? "##" : "") + word.slice(start, end));
            if (id !== undefined) break;
            end--;
          }
          if (id === undefined) break;
          for (let j = 0; j < v.length; j++) v[j] += scales[id] * vectors[id * v.length + j];
          start = end;
        }
      }
      const length = Math.hypot(...v) || 1;
      return v.map((x) => x / length);
    };
  }
  const words = (text) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .match(/[a-z0-9]+/g) || [];
  const ignore = new Set(
    words(
      "a an the of by with as in of on about at for from is do does how can who what that to and when why paper papers this explain tell me i yu he his my your you are did it if or there which we these work result results please main findings contribution contributions more their they its into research study"
    )
  );
  function terms(text) {
    return [
      ...new Set(
        words(text)
          .filter((t) => !ignore.has(t))
          .map((t) => t.replace(/(ing|s)$/, ""))
      ),
    ];
  }
  const corpus = [];
  for (const p of papers) {
    const add = (title, text, anchor = "") => corpus.push({ p, title, text, anchor, terms: terms(title + " " + text) });
    add(p.label + " " + p.keywords + " " + p.question, p.summary);
    p.results.forEach(([q, a], i) => add(q, a, "#result-" + (i + 1)));
    add("Explain the example: " + p.demo, p.example + " " + p.note + " " + p.takeaway, "#3");
    const authors = p.author_array.map((a) => a.first + " " + a.last).join(", ");
    const venue = p.howpublished === "conference" ? p.additional_info : "Working paper, " + p.year;
    add(
      "authors coauthors wrote published year conference venue presentations",
      p.title +
        " by " +
        authors +
        ". " +
        venue +
        "." +
        (p.howpublished === "preprint" && p.additional_info ? " " + p.additional_info.replace(/<br>/g, ". ") : "")
    );
  }
  let encoder;
  async function retrieve(question, scope, previous) {
    encoder ||= loadEncoder().catch(() => null);
    const encode = await encoder;
    if (!encode) byId("mode").textContent = "Keyword search · semantic model unavailable";
    const tokens = terms(question),
      q = encode?.(question);
    const similarity = (v) => (q ? q.reduce((sum, n, i) => sum + n * v[i], 0) : 0);
    const general = /summar|overview|main (contribution|finding|result)|what (is|does) (this|the) paper|tell me about|what problem/i.test(question);
    const metadata = /who (wrote|authored|are)|co.?author|venue|publish|conference|presented|which year/i.test(question);
    const exact = question.trim().toLowerCase();
    const rankings = corpus
      .filter((c) => !scope || scope === c.p.slug)
      .map((c) => {
        if (encode && !c.vector) c.vector = encode(c.title + " " + c.text);
        const matched = tokens.filter((t) => c.terms.includes(t)).length;
        const paperWords = terms(c.p.title + " " + c.p.keywords);
        const named = tokens.filter((t) => paperWords.includes(t)).length;
        const context = previous?.p === c.p && (tokens.length < 3 || /\b(that|it|they|this|their|its)\b/i.test(question)) ? 0.14 : 0;
        const exactMatch = c.title.toLowerCase().includes(exact) && exact.length >= 10;
        const specific = /^(how|why|when)\b|algorithm|mechanism/i.test(question);
        const boost =
          (general && c.text === c.p.summary ? 0.4 : 0) +
          (metadata && c.title.startsWith("authors") ? 0.7 : 0) +
          (exactMatch ? 0.95 : 0) +
          (specific && c.anchor.startsWith("#result") ? 0.22 : 0) +
          (/^why/i.test(question) && /^why/i.test(c.title) ? 0.16 : 0) -
          (c.anchor === "#3" && !/example|illustrat|demo/i.test(question) ? 0.55 : 0);
        const score = similarity(c.vector) + (0.65 * matched + 0.32 * named) / Math.max(1, tokens.length) + boost + context;
        return { ...c, score, matched, named, exactMatch };
      })
      .sort((a, b) => b.score - a.score);
    const best = rankings[0];
    if (!best || (!best.matched && !best.named && !best.exactMatch && !(scope && (metadata || general)) && best.score < 0.78)) return [];
    return rankings.slice(0, 3);
  }
  const options = { expectedOutputs: [{ type: "text", languages: ["en"] }] };
  async function generate(question, matches, previous) {
    if (!window.LanguageModel || (await LanguageModel.availability(options)) !== "available") return;
    const session = await LanguageModel.create(options);
    try {
      const sources = matches.map((c) => c.p.title + ": " + c.text).join("\n");
      const answer = await session.prompt(
        "Answer the question in plain English, in at most three sentences. Use only these notes as evidence. Say when they do not answer the question. Do not add links or citations.\n" +
          sources +
          "\nPrevious question: " +
          (previous?.question || "") +
          "\nQuestion: " +
          question,
        { signal: AbortSignal.timeout(15000) }
      );
      return answer.trim();
    } finally {
      session.destroy();
    }
  }
  async function askCloud(endpoint, question, paper, previous, signal) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(24000)]),
      body: JSON.stringify({ question, paper, previous: previous?.cloud ? previous.question : "" }),
    });
    if (response.status === 429) return { limited: true };
    if (!response.ok) return null;
    const { answer, sources } = await response.json();
    if (typeof answer !== "string" || !answer.trim() || !Array.isArray(sources)) return null;
    const cited = sources.map((slug) => papers.find((p) => p.slug === slug));
    if (cited.some((p) => !p || (paper && p.slug !== paper))) return null;
    return { answer, cited };
  }
  function assistant() {
    const form = byId("assistant"),
      scope = byId("scope"),
      input = byId("question"),
      status = byId("status");
    const thread = byId("thread"),
      prompts = byId("prompts");
    const storage = "yu-he-notebook";
    const cloud = byId("cloud");
    const mode = byId("mode");
    let activeRequest, limitedDay;
    let notes = [],
      history = [],
      pending = 0;
    try {
      notes = JSON.parse(localStorage.getItem(storage) || "[]");
    } catch {}
    for (const p of papers) scope.add(new Option(p.title, p.slug));
    scope.value = selected?.slug || "";
    function drawNotes() {
      const box = byId("notes");
      box.replaceChildren();
      for (const note of notes) {
        const item = el("article", "");
        item.append(
          el("strong", note.question),
          el("p", note.answer),
          action("Remove", () => {
            notes = notes.filter((n) => n !== note);
            saveNotes();
          })
        );
        box.append(item);
      }
      byId("download").disabled = !notes.length;
    }
    function saveNotes() {
      try {
        localStorage.setItem(storage, JSON.stringify(notes));
      } catch {
        status.textContent = "Storage unavailable. Download your notes before leaving.";
      }
      drawNotes();
    }
    byId("download").onclick = () => download(notes.map((n) => "## " + n.question + "\n\n" + n.answer + "\n\n" + n.sources.join("\n")).join("\n\n"));
    drawNotes();
    function suggest(p) {
      prompts.replaceChildren();
      const list = p
        ? [p.question, ...p.results.map((r) => r[0])]
        : [
            "What does Yu He study?",
            "How does sampling affect LLM alignment?",
            "How hard is it to audit fair clustering?",
            "What is a Tullock contest?",
          ];
      for (const q of list.filter((q) => !history.some((h) => h.question === q)).slice(0, 3)) {
        prompts.append(
          action(q, () => {
            input.value = q;
            form.requestSubmit();
          })
        );
      }
    }
    function reset() {
      activeRequest?.abort();
      pending++;
      mode.textContent = cloud?.checked ? "Cloud AI" : "On-device semantic search";
      thread.replaceChildren();
      status.textContent = "";
      input.value = "";
      form.querySelector("[type=submit]").disabled = false;
      history = [];
      suggest(papers.find((p) => p.slug === scope.value));
    }
    if (cloud) {
      try {
        cloud.checked = localStorage.getItem("yu-he-cloud") !== "off";
      } catch {
        cloud.checked = false;
      }
      cloud.onchange = () => {
        const draft = input.value;
        reset();
        input.value = draft;
        try {
          localStorage.setItem("yu-he-cloud", cloud.checked ? "on" : "off");
        } catch {}
      };
    }
    scope.onchange = () => {
      reset();
      const path = location.pathname + (scope.value ? "?paper=" + scope.value : "");
      window.history.replaceState(null, "", path);
      input.focus();
    };
    byId("forget").onclick = reset;
    reset();
    const prefill = new URLSearchParams(location.hash.slice(1)).get("question");
    if (prefill) {
      input.value = prefill.slice(0, 600);
      window.history.replaceState(null, "", location.pathname + location.search);
      input.focus();
    }
    form.onsubmit = async (event) => {
      event.preventDefault();
      const question = input.value.trim();
      const submit = form.querySelector("[type=submit]");
      if (!question || submit.disabled) return;
      submit.disabled = true;
      const turn = ++pending;
      const previous = history[0];
      try {
        const today = new Date().toISOString().slice(0, 10);
        let reply;
        if (cloud?.checked && limitedDay !== today) {
          status.textContent = "Checking the research notes with cloud AI…";
          activeRequest = new AbortController();
          reply = await askCloud(cloud.dataset.endpoint, question, scope.value, previous, activeRequest.signal).catch(() => null);
          if (turn !== pending) return;
          if (reply?.limited) {
            limitedDay = today;
            reply = null;
          }
        }
        if (!reply) status.textContent = "Finding relevant passages on this device…";
        const matches = reply ? [] : await retrieve(question, scope.value, previous);
        if (turn !== pending) return;
        let answer,
          sources = [];
        if (reply) {
          answer = reply.answer;
          sources = reply.cited.map((p) => link(p.label + " ↗", p.path));
          if (reply.cited.length) sources.push(link("Visual intro", reply.cited[0].intro));
          else sources.push(link("Research", "/#research"));
        } else if (
          !scope.value &&
          /what (does yu he study|do you study|are (yu he.s|your|his) research interests)|research (areas|overview)|who is yu he/i.test(question)
        ) {
          answer =
            "Yu He studies language model alignment through social choice theory at Northwestern University. He asks how models represent conflicting preferences, how groups receive fair representation, and how effort shapes equilibria in contests.";
          sources = [link("Research", "/#research"), link("Curriculum vitae", "/cv/")];
        } else if (matches.length) {
          const best = matches[0];
          const generated = await generate(question, matches, previous).catch(() => null);
          if (turn !== pending) return;
          const compare = !scope.value && /compare|difference between|relate|connection between/i.test(question);
          const second = compare ? matches.find((c) => c.p !== best.p) : null;
          const chosen = generated ? matches : second ? [best, second] : [best];
          answer = generated || chosen.map((c) => c.text).join("\n\n");
          mode.textContent = generated
            ? "On-device generated answer"
            : (await encoder)
              ? "On-device semantic search · research notes"
              : "Keyword search · research notes";
          for (const c of chosen) {
            const path = c.anchor === "#3" ? c.p.intro + c.anchor : c.p.path + c.anchor;
            if (!sources.some((a) => a.pathname === url(c.p.path) || a.pathname === url(c.p.intro))) sources.push(link(c.p.label + " ↗", path));
          }
          sources.push(link("Visual intro", best.p.intro));
        } else {
          answer =
            "I couldn’t find support for that in these research notes. Try a paper title or a more specific question about its methods or findings.";
          sources = [link("Browse papers", "/papers/")];
        }
        if (turn !== pending) return;
        if (reply) mode.textContent = "Cloud AI";
        else if (cloud?.checked) {
          mode.textContent = limitedDay === today ? "Daily limit reached · On-device answers" : "Cloud unavailable · On-device answer";
        }
        const record = { question, answer, sources: sources.map((a) => a.href) };
        const card = el("article", "", "reply");
        const save = action("Save to notebook", () => {
          notes.unshift(record);
          saveNotes();
          save.disabled = true;
          save.textContent = "Saved";
        });
        const links = el("div", "", "actions");
        links.append(...sources, save);
        card.append(el("strong", question), el("p", answer), links);
        thread.prepend(card);
        history.unshift({ question, p: reply?.cited[0] || matches[0]?.p, cloud: Boolean(reply) });
        suggest(papers.find((p) => p.slug === scope.value) || matches[0]?.p);
        input.value = "";
        status.textContent = "";
        card.scrollIntoView({ block: "nearest" });
      } catch {
        status.textContent = "Could not read the paper notes. Please try again.";
      } finally {
        if (turn === pending) submit.disabled = false;
      }
    };
  }
  if (byId("route")) readingRoute();
  else assistant();
})();

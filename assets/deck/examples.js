const examples = {
  "majority-dominance": {
    parameter: "Share of C",
    range: [0, 100, 10],
    labels: ["A", "B"],
    min: -0.8,
    max: 0.8,
    values: (x) => {
      const c = x / 100,
        a = (1 - c) / 2;
      return [0.1 * (a + c), 0.8 * c - 0.1 * a];
    },
    read: ([a, b]) => (a > b ? "A" : "B") + " earns the higher expected margin, although A beats B.",
    suffix: "%",
  },
  "llm-dynamics": {
    parameter: "Share of A",
    range: [0, 100, 60],
    labels: ["A", "B", "C"],
    min: -1,
    max: 1,
    values: (x) => {
      const a = x / 100,
        b = (1 - a) / 2;
      return [0, b - a, a - b];
    },
    read: ([a, b, c]) => (b > c ? "B" : "C") + " scores highest against this pool.",
    suffix: "%",
  },
  "fair-clustering": {
    parameter: "Second center",
    range: [0, 10, 3],
    labels: ["Mean", "Small group"],
    min: 0,
    max: 10,
    values: (x) => [(10 - x) / 5, 10 - x],
    read: ([mean, d]) => (d ? "The smaller group travels five times the average distance." : "Both groups now have a center."),
  },
  "tullock-contests": {
    parameter: "Elasticity r",
    range: [0.5, 3, 1.5, 0.1],
    labels: ["A wins", "B wins"],
    min: 0,
    max: 100,
    values: (r) => [(100 * 2 ** r) / (1 + 2 ** r), 100 / (1 + 2 ** r)],
    read: (_, r) =>
      "Output ratio " +
      (2 ** r).toFixed(2) +
      " : 1. " +
      (r > 1 && r <= 2 ? "A is in the intermediate range." : "A is outside the intermediate range."),
    unit: "%",
  },
  "facility-location": {
    parameter: "Multiplier at A",
    range: [1, 5, 3, 0.1],
    labels: ["Cost at A", "Cost at B"],
    min: 0,
    max: 10,
    values: (x) => [2 * x, 5],
    read: ([a, b]) => (a === b ? "The sites cost the same." : a < b ? "The closer site A costs less." : "B is farther away but cheaper."),
  },
};
const example = examples[document.body.dataset.study];
const slider = document.querySelector("#slider");
const bars = document.querySelector("#bars");
const [min, max, start, step = 1] = example.range;
Object.assign(slider, { min, max, step, value: start });
document.querySelector("#parameter").textContent = example.parameter;
bars.classList.toggle("signed", example.min < 0);
const rows = example.labels.map((label) => {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = "<span></span><div class='track'><div></div></div><b></b>";
  row.firstChild.textContent = label;
  bars.append(row);
  return row;
});
function update() {
  const x = Number(slider.value);
  const values = example.values(x);
  document.querySelector("output").textContent = x + (example.suffix || "");
  document.querySelector("figcaption").textContent = example.read(values, x);
  const factor = 100 / (example.max - example.min);
  rows.forEach((row, i) => {
    const bar = row.querySelector(".track div");
    const value = values[i];
    bar.style.left = (Math.min(0, value) - example.min) * factor + "%";
    bar.style.width = Math.abs(value) * factor + "%";
    row.lastChild.textContent = value.toFixed(example.min < 0 ? 2 : 1) + (example.unit || "");
  });
}
slider.addEventListener("input", update);
update();
const answers = document.querySelectorAll("[data-correct]");
answers.forEach((button) =>
  button.addEventListener("click", () => {
    answers.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    document.querySelector("#feedback").textContent =
      button.dataset.correct === "yes" ? "Correct. " + document.querySelector("#takeaway").textContent : "Not quite. Try again.";
  })
);

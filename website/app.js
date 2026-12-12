import { sum, rank, sketch, randomMatrix } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  percent = (x) =>
    `${(100 * x).toLocaleString(undefined, { maximumFractionDigits: 3 })}%`;
let data, current;
let A = [
    [1, 0],
    [0, 0],
  ],
  B = [
    [0, 0],
    [0, 1],
  ],
  X,
  Y,
  step = 0,
  timer = null;
function matrix(m, label) {
  return `<div><p class="matrix-label">${label}</p><div class="small-matrix" role="img" aria-label="${label}: ${m.map((r) => r.join(", ")).join("; ")}" style="grid-template-columns:repeat(${m[0].length},1fr)">${m
    .flat()
    .map((v) => `<span>${v}</span>`)
    .join("")}</div></div>`;
}
function renderBudget() {
  if (!data) return;
  const q = +$("q").value,
    n = +$("n").value,
    R = +$("cap").value,
    d = +$("epsilon").value;
  current = data.plans.find(
    (r) =>
      r.q === q && r.n === n && r.R === R && r.target.denominator === String(d),
  );
  const r = current;
  const plans = [
    ["Best single sketch", r.single],
    ["Independent-repeat plan", r.independent],
    ["Paper’s sufficient padding", { ...r.paper, trials: 1 }],
    [
      "Full transfer",
      { bits: r.full_bits, width: n, trials: 1, error: { decimal: 0 } },
    ],
  ];
  $("plans").innerHTML = plans
    .map(
      ([label, p]) =>
        `<article class="plan"><h3>${label}</h3><strong>${p.bits} <small>bits</small></strong><p>${p.trials} trial${p.trials === 1 ? "" : "s"} · ${p.width} × ${p.width} messages</p><p>Exact worst-case error<br><b>${percent(p.error.decimal)}</b></p></article>`,
    )
    .join("");
  const widths = data.widths.filter((v) => v.q === q && v.n === n && v.R === R),
    color = getComputedStyle(document.body).getPropertyValue("--ink").trim(),
    accent = getComputedStyle(document.body)
      .getPropertyValue("--accent")
      .trim(),
    muted = getComputedStyle(document.body).getPropertyValue("--muted").trim();
  const chartWidth = matchMedia("(max-width:580px)").matches ? 440 : 820;
  $("frontier").setAttribute("viewBox", `0 0 ${chartWidth} 290`);
  const x = (k) => 55 + ((k - R) * (chartWidth - 80)) / 12,
    y = (e) => 235 - 200 * e;
  $("frontier").innerHTML =
    `<title>Single-sketch error for GF(${q}), size ${n}, cap ${R}</title>${[0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="55" x2="${chartWidth - 20}" y1="${y(v)}" y2="${y(v)}" stroke="${muted}" stroke-opacity=".3"/><text x="43" y="${y(v) + 5}" text-anchor="end" fill="${color}" font-size="16">${v * 100}%</text>`).join("")}<polyline points="${widths.map((v) => `${x(v.k)},${y(v.worst_error.decimal)}`).join(" ")}" stroke="${accent}" stroke-width="3" fill="none"/>${widths.map((v) => `<circle cx="${x(v.k)}" cy="${y(v.worst_error.decimal)}" r="4" fill="${accent}"/><text x="${x(v.k)}" y="260" text-anchor="middle" fill="${color}" font-size="16">${v.k}</text>`).join("")}<text x="${chartWidth / 2}" y="287" fill="${color}" text-anchor="middle" font-size="16">Sketch width k</text>`;
  $("chart-table").innerHTML =
    `<details><summary>Read exact chart values</summary><table><caption>Single-sketch worst-case errors</caption><thead><tr><th scope="col">Width</th><th scope="col">Error</th><th scope="col">Exact fraction</th></tr></thead><tbody>${widths.map((v) => `<tr><th scope="row">${v.k}</th><td>${percent(v.worst_error.decimal)}</td><td>${v.worst_error.numerator}/${v.worst_error.denominator}</td></tr>`).join("")}</tbody></table></details>`;
  $("reuse-bars").innerHTML = [
    ["Independent trials", r.independent.error.decimal],
    ["Same sketch reused", r.independent.reused_error.decimal],
  ]
    .map(
      ([name, e]) =>
        `<div class="bar-row"><span>${name}</span><div class="bar-track" aria-hidden="true"><div class="bar" style="width:${100 * e}%"></div></div><strong>${percent(e)}</strong></div>`,
    )
    .join("");
  $("export-status").textContent = "";
}
async function load() {
  data = undefined;
  $("loading").hidden = false;
  $("failure").hidden = true;
  $("budget").hidden = true;
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw Error(response.status);
    const value = await response.json();
    if (value.plans?.length !== 180 || value.widths?.length !== 780)
      throw Error("Incomplete result data");
    data = value;
    renderBudget();
    $("budget").hidden = false;
  } catch {
    $("failure").hidden = false;
  } finally {
    $("loading").hidden = true;
  }
}
$("retry").onclick = load;
$("controls").onsubmit = (e) => e.preventDefault();
["q", "n", "cap", "epsilon"].forEach((id) => ($(id).onchange = renderBudget));
$("theme").onclick = () => {
  document.body.classList.toggle("dark");
  $("theme").textContent = document.body.classList.contains("dark")
    ? "Light"
    : "Dark";
  renderBudget();
};
$("export").onclick = () => {
  if (!current) return;
  const record = {
    study: "Sketch Budget",
    source: "https://arxiv.org/abs/2410.20094v1",
    scope: "Registered exact finite-grid planning case; two-party payload only",
    plan: current,
    desk: {
      separate_illustration: true,
      q: +$("demo-q").value,
      A,
      B,
      X,
      Y,
      rank_of_sum: rank(sum(A, B, +$("demo-q").value), +$("demo-q").value),
    },
    note: "Independent trials require fresh X,Y. Reusing identical sketches does not amplify.",
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(record, null, 2) + "\n"], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `sketch-budget-gf${current.q}-n${current.n}-r${current.R}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("export-status").textContent = "Plan downloaded.";
};
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Play 4 steps";
}
function editors() {
  const q = +$("demo-q").value;
  for (const [id, m] of [
    ["alice", A],
    ["bob", B],
  ]) {
    $(id).innerHTML = "";
    m.forEach((row, i) =>
      row.forEach((v, j) => {
        const input = document.createElement("input");
        input.type = "number";
        input.min = 0;
        input.max = q - 1;
        input.step = 1;
        input.value = v;
        input.setAttribute(
          "aria-label",
          `${id === "alice" ? "Alice" : "Bob"} row ${i + 1} column ${j + 1}`,
        );
        input.onchange = () => {
          if (!input.checkValidity() || input.value === "") {
            input.reportValidity();
            input.value = m[i][j];
            return;
          }
          stop();
          m[i][j] = +input.value;
          renderDesk();
        };
        $(id).append(input);
      }),
    );
  }
}
function fresh() {
  stop();
  const q = +$("demo-q").value,
    k = +$("width").value;
  X = randomMatrix(q, k, 2);
  Y = randomMatrix(q, 2, k);
  step = 0;
  renderDesk();
}
function renderDesk() {
  const q = +$("demo-q").value,
    C = sum(A, B, q),
    a = sketch(A, X, Y, q),
    b = sketch(B, X, Y, q),
    combined = sum(a, b, q),
    direct = sketch(C, X, Y, q);
  if (JSON.stringify(combined) !== JSON.stringify(direct))
    throw Error("Linearity check failed");
  $("matrix-sum").innerHTML = matrix(C, "A₁ + A₂");
  $("field-note").textContent =
    q === 4
      ? "GF(4): labels 0, 1, 2=x, 3=x+1; multiplication uses x²+x+1. This is not modulo four."
      : "Entries are field elements. Change a cell to recompute the sketch.";
  const stages = [
    [
      "Share the projections",
      "Both parties use this same X and Y. Only the sketch matrices are counted as messages.",
      matrix(X, "X") + matrix(Y, "Y"),
    ],
    [
      "Alice sends her sketch",
      "Alice multiplies X A₁ Y using field arithmetic.",
      matrix(a, "X A₁ Y"),
    ],
    [
      "Bob sends his sketch",
      "Bob uses the same projections on his own matrix.",
      matrix(b, "X A₂ Y"),
    ],
    [
      "Add the messages",
      "The sum equals X(A₁+A₂)Y. This identity holds exactly; rank preservation is probabilistic.",
      matrix(combined, "X A₁ Y + X A₂ Y"),
    ],
  ];
  const [title, description, html] = stages[step];
  $("step-title").textContent = `${step + 1}. ${title}`;
  $("step-description").textContent = description;
  $("matrix-stage").innerHTML = html;
  $("matrix-stage").classList.remove("pop");
  requestAnimationFrame(() => $("matrix-stage").classList.add("pop"));
  $("previous").disabled = step === 0;
  $("next").disabled = step === 3;
  $("step-status").textContent = `Step ${step + 1} of 4`;
  $("demo-result").textContent =
    `Input rank ${rank(C, q)} → sketch rank ${rank(combined, q)}. ${rank(C, q) === rank(combined, q) ? "This draw preserves the rank." : "This draw loses rank."} Linearity checked exactly.`;
}
$("previous").onclick = () => {
  stop();
  step = Math.max(0, step - 1);
  renderDesk();
};
$("next").onclick = () => {
  stop();
  step = Math.min(3, step + 1);
  renderDesk();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  step = 0;
  renderDesk();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("step-status").textContent =
      "Reduced motion: use Next step to inspect each stage.";
    return;
  }
  $("play").textContent = "Stop";
  timer = setInterval(() => {
    step++;
    renderDesk();
    if (step === 3) stop();
  }, 1300);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
$("draw").onclick = fresh;
$("width").onchange = fresh;
$("demo-q").onchange = () => {
  A = [
    [1, 0],
    [0, 0],
  ];
  B = [
    [0, 0],
    [0, 1],
  ];
  editors();
  fresh();
};
$("reset").onclick = () => {
  A = [
    [1, 0],
    [0, 0],
  ];
  B = [
    [0, 0],
    [0, 1],
  ];
  editors();
  fresh();
};
editors();
fresh();
load();

window.addEventListener("resize", renderBudget);

import { sum, rank, sketch, randomMatrix } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  percent = (x) =>
    `${(100 * x).toLocaleString(undefined, { maximumFractionDigits: 3 })}%`;
let data,
  current,
  loadRequest = 0;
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
  if (!r) throw Error("Unavailable planning case");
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
        `<article class="plan"><h3>${label}</h3><strong>${p.bits} <small>bits</small></strong><p>${p.trials} trial${p.trials === 1 ? "" : "s"} · ${p.width} × ${p.width} messages</p><p>Worst-case error<br><b>${percent(p.error.decimal)}</b></p></article>`,
    )
    .join("");
  const widths = data.widths.filter((v) => v.q === q && v.n === n && v.R === R),
    color = getComputedStyle(document.body).getPropertyValue("--ink").trim(),
    accent = getComputedStyle(document.body)
      .getPropertyValue("--accent")
      .trim(),
    muted = getComputedStyle(document.body).getPropertyValue("--muted").trim();
  const chartWidth = Math.max(
    120,
    $("frontier").getBoundingClientRect().width || 820,
  );
  const left = 50,
    right = chartWidth - 18;
  const x = (k) => left + ((k - R) * (right - left)) / 12,
    y = (e) => 225 - 195 * e;
  const stride =
    (right - left) / 12 < 15 ? 4 : (right - left) / 12 < 30 ? 2 : 1;
  $("frontier").setAttribute("viewBox", `0 0 ${chartWidth} 300`);
  $("frontier").innerHTML =
    `<title>Single-sketch error for GF(${q}), size ${n}, cap ${R}</title>${[0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}" stroke="${muted}" stroke-opacity=".3"/><text x="40" y="${y(v) + 5}" text-anchor="end" fill="${color}" font-size="14">${v * 100}%</text>`).join("")}<polyline points="${widths.map((v) => `${x(v.k)},${y(v.worst_error.decimal)}`).join(" ")}" stroke="${accent}" stroke-width="3" fill="none"/>${widths.map((v, i) => `<circle cx="${x(v.k)}" cy="${y(v.worst_error.decimal)}" r="4" fill="${accent}" data-width="${v.k}" data-error="${v.worst_error.decimal}"/>${i % stride === 0 || i === widths.length - 1 ? `<text x="${x(v.k)}" y="258" text-anchor="middle" fill="${color}" font-size="14">${v.k}</text>` : ""}`).join("")}<text x="${chartWidth / 2}" y="290" fill="${color}" text-anchor="middle" font-size="14">Sketch width k</text>`;
  const wasOpen = $("chart-table").querySelector("details")?.open || false;
  $("chart-table").innerHTML =
    `<details><summary>Read exact chart values</summary><div class="exact-table" role="region" aria-label="Exact single-sketch errors" tabindex="0"><table><caption>Single-sketch worst-case errors</caption><thead><tr><th scope="col">Width</th><th scope="col">Error</th><th scope="col">Exact fraction</th></tr></thead><tbody>${widths.map((v) => `<tr><th scope="row">${v.k}</th><td>${percent(v.worst_error.decimal)}</td><td>${v.worst_error.numerator}/${v.worst_error.denominator}</td></tr>`).join("")}</tbody></table></div></details>`;
  $("chart-table").querySelector("details").open = wasOpen;
  $("reuse-bars").innerHTML = [
    ["Independent trials", r.independent.error.decimal],
    ["Same sketch reused", r.independent.reused_error.decimal],
  ]
    .map(
      ([name, e]) =>
        `<div class="bar-row"><span>${name}</span><div class="bar-track" aria-hidden="true"><div class="bar" style="width:${100 * e}%"></div></div><strong>${percent(e)}</strong></div>`,
    )
    .join("");
}
function validData(value) {
  const field = (r) =>
    r &&
    [2, 3, 4, 5, 7].includes(r.q) &&
    [8, 16, 32].includes(r.n) &&
    [1, 2, 4, 6].includes(r.R);
  const integer = (n) => Number.isSafeInteger(n) && n >= 0;
  const fraction = (f) =>
    f &&
    typeof f.numerator === "string" &&
    /^\d+$/.test(f.numerator) &&
    typeof f.denominator === "string" &&
    /^[1-9]\d*$/.test(f.denominator) &&
    Number.isFinite(f.decimal) &&
    f.decimal >= 0 &&
    f.decimal <= 1;
  const plan = (p) =>
    p &&
    integer(p.bits) &&
    Number.isInteger(p.width) &&
    p.width > 0 &&
    fraction(p.error);
  if (
    !Array.isArray(value?.plans) ||
    value.plans.length !== 180 ||
    !Array.isArray(value.widths) ||
    value.widths.length !== 780
  )
    return false;
  if (
    !value.plans.every(
      (r) =>
        field(r) &&
        fraction(r.target) &&
        r.target.numerator === "1" &&
        ["10", "100", "1000"].includes(r.target.denominator) &&
        integer(r.full_bits) &&
        [r.single, r.independent].every(
          (p) =>
            plan(p) &&
            [1, 2, 4, 8].includes(p.trials) &&
            fraction(p.reused_error),
        ) &&
        plan(r.paper),
    )
  )
    return false;
  if (
    !value.widths.every(
      (r) =>
        field(r) &&
        Number.isInteger(r.k) &&
        r.k >= r.R &&
        r.k <= r.R + 12 &&
        fraction(r.worst_error) &&
        Array.isArray(r.worst_input_ranks) &&
        r.worst_input_ranks.length > 0 &&
        r.worst_input_ranks.every((n) => integer(n) && n <= r.n),
    )
  )
    return false;
  return (
    new Set(
      value.plans.map((r) => `${r.q}:${r.n}:${r.R}:${r.target.denominator}`),
    ).size === 180 &&
    new Set(value.widths.map((r) => `${r.q}:${r.n}:${r.R}:${r.k}`)).size === 780
  );
}
function clearBudget() {
  data = undefined;
  current = undefined;
  $("budget").hidden = true;
  $("export").disabled = true;
  for (const id of ["plans", "frontier", "chart-table", "reuse-bars"])
    $(id).replaceChildren();
}
async function load(retrying = false) {
  const retry = $("retry");
  if (retrying && retry.getAttribute("aria-disabled") === "true") return;
  if (retrying) retry.setAttribute("aria-disabled", "true");
  const request = ++loadRequest;
  clearBudget();
  $("export-status").textContent = "";
  $("loading").hidden = false;
  if (!retrying) $("failure").hidden = true;
  $("budget").hidden = true;
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw Error(response.status);
    const value = await response.json();
    if (!validData(value)) throw Error("Incomplete result data");
    if (request !== loadRequest) return;
    data = value;
    $("budget").hidden = false;
    renderBudget();
    $("export").disabled = false;
    if (document.activeElement === retry) $("q").focus({ preventScroll: true });
    $("failure").hidden = true;
  } catch {
    if (request === loadRequest) {
      clearBudget();
      $("failure").hidden = false;
    }
  } finally {
    if (retrying) retry.removeAttribute("aria-disabled");
    if (request === loadRequest) $("loading").hidden = true;
  }
}
$("retry").onclick = () => load(true);
$("controls").onsubmit = (e) => e.preventDefault();
["q", "n", "cap", "epsilon"].forEach(
  (id) =>
    ($(id).onchange = () => {
      $("export-status").textContent = "";
      renderBudget();
    }),
);
$("theme").onclick = () => {
  document.body.classList.toggle("dark");
  $("theme").textContent = document.body.classList.contains("dark")
    ? "Light"
    : "Dark";
  $("theme").setAttribute("aria-label", $("theme").textContent + " color theme");
  $("theme").setAttribute(
    "aria-pressed",
    document.body.classList.contains("dark"),
  );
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
        input.setAttribute("aria-describedby", "field-note cell-feedback");
        input.value = v;
        input.setAttribute(
          "aria-label",
          `${id === "alice" ? "Alice" : "Bob"} row ${i + 1} column ${j + 1}`,
        );
        input.onchange = () => {
          stop();
          if (!input.checkValidity() || input.value === "") {
            $("cell-feedback").textContent =
              `Use a whole number from 0 to ${q - 1}. The previous value was kept.`;
            input.value = m[i][j];
            return;
          }
          m[i][j] = +input.value;
          $("cell-feedback").textContent =
            "Entry updated. The current projections were kept.";
          renderDesk();
        };
        $(id).append(input);
      }),
    );
  }
}
function fresh() {
  stop();
  $("cell-feedback").textContent = "";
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
  document
    .querySelector(".walk")
    .scrollIntoView({ block: "nearest", behavior: "instant" });
  $("play").textContent = "Stop";
  requestAnimationFrame(() => {
    if (!walkVisible()) stop();
  });
  timer = setInterval(() => {
    if (!walkVisible()) {
      stop();
      return;
    }
    step++;
    renderDesk();
    if (step === 3) stop();
  }, 1300);
};
function walkVisible() {
  const rect = document.querySelector(".walk").getBoundingClientRect();
  return !document.hidden && rect.bottom > 0 && rect.top < innerHeight;
}
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    if (event.matches) stop();
  },
);
addEventListener(
  "scroll",
  () => {
    if (timer && !walkVisible()) stop();
  },
  { passive: true },
);
new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting) stop();
}).observe(document.querySelector(".walk"));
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

let resizeFrame;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(renderBudget);
});

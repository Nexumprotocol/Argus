const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const state = {
  preset: "cupertino",
  mode: "light",
  page: "performance",
  resource: "cpu",
};
const resources = {
  cpu: {
    title: "CPU utilization",
    kicker: "PROCESSOR",
    value: "24",
    unit: "%",
    max: "100%",
    mid: "50%",
    points: [
      18, 19, 17, 22, 24, 20, 19, 32, 43, 38, 20, 19, 23, 21, 18, 17, 21, 26,
      46, 61, 41, 29, 20, 19, 18, 23, 22, 24, 30, 28, 37, 29, 23, 23, 25, 22,
      20, 26, 47, 35, 24, 27, 21, 24, 28, 23, 24, 24,
    ],
  },
  mem: {
    title: "Memory usage",
    kicker: "MEMORY",
    value: "10.4",
    unit: "GB",
    max: "32 GB",
    mid: "16 GB",
    points: [
      24, 24, 24, 25, 25, 25, 26, 26, 26, 26, 27, 26, 26, 27, 28, 28, 28, 29,
      29, 29, 30, 30, 30, 29, 30, 30, 30, 31, 31, 31, 32, 32, 32, 32, 32, 33,
      33, 33, 32, 32, 32, 32, 32, 33, 33, 33, 33, 33,
    ],
  },
  net: {
    title: "Network throughput",
    kicker: "NETWORK",
    value: "2.8",
    unit: "MB/s",
    max: "10 MB/s",
    mid: "5 MB/s",
    points: [
      5, 4, 5, 7, 11, 21, 15, 7, 6, 6, 8, 10, 12, 40, 62, 43, 29, 9, 7, 4, 5, 5,
      7, 12, 20, 34, 49, 37, 11, 6, 8, 9, 10, 34, 25, 16, 12, 10, 8, 10, 16, 24,
      36, 22, 26, 27, 29, 28,
    ],
  },
  gpu: {
    title: "GPU utilization",
    kicker: "GRAPHICS",
    value: "12",
    unit: "%",
    max: "100%",
    mid: "50%",
    points: [
      7, 8, 6, 6, 9, 8, 7, 10, 16, 23, 12, 10, 8, 7, 10, 10, 16, 23, 32, 27, 11,
      10, 11, 11, 15, 17, 16, 11, 10, 9, 12, 16, 17, 14, 12, 13, 18, 22, 31, 20,
      15, 12, 10, 12, 13, 10, 12, 12,
    ],
  },
};
const processes = [
  {
    name: "Web browser",
    icon: "◎",
    cpu: "8.2%",
    memory: "1.24 GB",
    role: "cpu",
  },
  {
    name: "Code editor",
    icon: "⌘",
    cpu: "3.6%",
    memory: "864 MB",
    role: "mem",
  },
  { name: "Argus", icon: "a", cpu: "0.7%", memory: "96 MB", role: "accent" },
  {
    name: "File manager",
    icon: "▱",
    cpu: "0.3%",
    memory: "142 MB",
    role: "io",
  },
  {
    name: "Music player",
    icon: "♫",
    cpu: "0.2%",
    memory: "218 MB",
    role: "gpu",
  },
  {
    name: "Desktop compositor",
    icon: "◇",
    cpu: "0.1%",
    memory: "78 MB",
    role: "net",
  },
];
let presets;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function processRow(process) {
  const row = element("div", "process-row");
  const name = element("div", "process-name");
  const icon = element("span", "process-icon", process.icon);
  icon.setAttribute("aria-hidden", "true");
  icon.style.color = `var(--${process.role})`;
  name.append(icon, element("strong", "", process.name));
  row.append(
    name,
    element("span", "process-value", process.cpu),
    element("span", "process-value", process.memory),
  );
  return row;
}

function filterProcesses() {
  const query = $("#process-search").value.trim().toLowerCase();
  const filtered = processes.filter((process) =>
    process.name.toLowerCase().includes(query),
  );
  $("#process-list").replaceChildren(...filtered.map(processRow));
  $("#empty-state").hidden = filtered.length > 0;
}

function showPage(page) {
  state.page = page;
  all(".page").forEach((node) => {
    node.hidden = node.id !== `page-${page}`;
  });
  all("[data-page]").forEach((button) => {
    if (button.dataset.page === page)
      button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("#titlebar-page").textContent = page[0].toUpperCase() + page.slice(1);
}

function pathFor(points, width, height) {
  return points
    .map(
      (value, index) =>
        `${index === 0 ? "M" : "L"}${((index * width) / (points.length - 1)).toFixed(2)} ${(height * (1 - value / 100)).toFixed(2)}`,
    )
    .join(" ");
}

function showResource(resource) {
  state.resource = resource;
  const reading = resources[resource];
  $("#chart-title").textContent = reading.title;
  $("#chart-kicker").textContent = reading.kicker;
  $("#chart-value").replaceChildren(
    document.createTextNode(reading.value),
    element("span", "", reading.unit),
  );
  $("#chart-max").textContent = reading.max;
  $("#chart-mid").textContent = reading.mid;
  const path = pathFor(reading.points, 780, 150);
  $("#chart-line").setAttribute("d", path);
  $("#chart-area").setAttribute("d", `${path} L780 150 L0 150Z`);
  $("#main-chart").style.color = `var(--${resource})`;
  $("#main-chart").setAttribute(
    "aria-label",
    `Illustrative ${reading.title.toLowerCase()} history; sample data`,
  );
  const percent = reading.points.at(-1);
  $("#signal-ring").setAttribute("stroke-dasharray", `${percent} 100`);
  $("#gauge-value").replaceChildren(
    document.createTextNode(String(percent)),
    element("span", "", "%"),
  );
  $("#gauge-label").textContent = reading.kicker;
  $(".signal-gauge").style.color = `var(--${resource})`;
  $(".signal-gauge").setAttribute(
    "aria-label",
    `Sample ${reading.title.toLowerCase()}: ${percent} percent of the displayed chart scale`,
  );
  all("[data-resource]").forEach((button) => {
    const selected = button.dataset.resource === resource;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function applyTheme() {
  const preset = presets.find((item) => item.id === state.preset);
  const theme = preset.theme;
  const colors = { ...theme.light, ...theme[state.mode] };
  for (const [key, value] of Object.entries(colors))
    root.style.setProperty(`--${key}`, value);
  const families = theme.fonts.sans
    .map((font) => JSON.stringify(font))
    .join(",");
  root.style.setProperty("--body-font", `${families},system-ui,sans-serif`);
  root.dataset.preset = state.preset;
  root.dataset.mode = state.mode;
  all("button[data-preset]").forEach((button) =>
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.preset === state.preset),
    ),
  );
  all("button[data-mode]").forEach((button) =>
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.mode === state.mode),
    ),
  );
  $("#theme-description").textContent = preset.description;
  $("#appearance-name").textContent = preset.name;
  $("#appearance-description").textContent = preset.description;
  $("#palette-name").textContent =
    `${preset.name} / ${state.mode === "dark" ? "Dark" : "Light"}`;
  $("#preset-status").textContent =
    `${state.preset} / ${state.mode}`.toUpperCase();
  $("#build-command").textContent =
    `$env:ARGUS_THEME_PRESET = "${state.preset}"`;
  $("#copy-command").textContent = "Copy";
  $("#swatches").replaceChildren(
    ...[
      ["accent", "Accent"],
      ["cpu", "CPU"],
      ["mem", "Memory"],
      ["net", "Network"],
      ["danger", "Danger"],
    ].map(([key, name]) => {
      const swatch = element("div", "swatch");
      const dot = element("span", "swatch-dot");
      dot.style.background = colors[key];
      dot.setAttribute("aria-hidden", "true");
      const label = element("div");
      label.append(
        element("strong", "", name),
        element("code", "", colors[key]),
      );
      swatch.append(dot, label);
      return swatch;
    }),
  );
  const url = new URL(location.href);
  url.searchParams.set("theme", state.preset);
  url.searchParams.set("mode", state.mode);
  history.replaceState(null, "", url);
  $("#announcement").textContent =
    `${preset.name}, ${state.mode} mode. Sample-data preview.`;
}

async function initialize() {
  const embedded = $("#embedded-themes");
  if (embedded) presets = JSON.parse(embedded.textContent);
  else {
    const response = await fetch("/themes.json");
    if (!response.ok) throw new Error("Theme resource request failed");
    presets = await response.json();
  }
  const params = new URLSearchParams(location.search);
  const requested = presets.find((preset) => preset.id === params.get("theme"));
  if (requested) {
    state.preset = requested.id;
    state.mode = requested.preferredMode;
  }
  if (["light", "dark"].includes(params.get("mode")))
    state.mode = params.get("mode");
  const effects = $("#glass-effects");
  effects.checked = !matchMedia(
    "(prefers-reduced-transparency: reduce), (prefers-contrast: more)",
  ).matches;
  const applyEffects = () => {
    root.dataset.effects = effects.checked ? "full" : "reduced";
    $("#announcement").textContent = effects.checked
      ? "Preview glass and glow enabled."
      : "Preview glass and glow reduced.";
  };
  effects.addEventListener("change", applyEffects);
  applyEffects();
  all("button[data-preset]").forEach((button) =>
    button.addEventListener("click", () => {
      state.preset = button.dataset.preset;
      state.mode = presets.find(
        (preset) => preset.id === state.preset,
      ).preferredMode;
      applyTheme();
    }),
  );
  all("button[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      state.mode = button.dataset.mode;
      applyTheme();
    }),
  );
  all("[data-page]").forEach((button) =>
    button.addEventListener("click", () => showPage(button.dataset.page)),
  );
  all("[data-resource]").forEach((button) =>
    button.addEventListener("click", () =>
      showResource(button.dataset.resource),
    ),
  );
  $("#view-processes").addEventListener("click", () => showPage("processes"));
  $("#process-search").addEventListener("input", filterProcesses);
  $("#show-dialog").addEventListener("click", () =>
    $("#warning-dialog").showModal(),
  );
  for (const selector of ["#cancel-dialog", "#close-dialog"])
    $(selector).addEventListener("click", () => $("#warning-dialog").close());
  $("#copy-command").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#build-command").textContent);
      $("#copy-command").textContent = "Copied";
    } catch {
      $("#copy-command").textContent = "Select text";
    }
  });
  $("#top-process-list").replaceChildren(
    ...processes.slice(0, 3).map(processRow),
  );
  filterProcesses();
  all("[data-spark]").forEach((svg) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      pathFor(resources[svg.dataset.spark].points, 180, 32),
    );
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    svg.replaceChildren(path);
  });
  showResource(state.resource);
  applyTheme();
  document.body.dataset.ready = "true";
}

initialize().catch(() => {
  $("#load-error").hidden = false;
});

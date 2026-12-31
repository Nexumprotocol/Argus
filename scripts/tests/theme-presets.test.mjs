import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { request } from "node:http";
import test from "node:test";
import {
  PRESETS,
  contrast,
  over,
  previewThemes,
  readPreset,
  rgba,
} from "../lib/theme-presets.mjs";
import {
  assets,
  main,
  previewServer,
  standalonePreview,
} from "../theme-preview.mjs";

const original = readPreset("default");
const custom = PRESETS.filter((preset) => preset.id !== "default");
const special = new Set(["heat-rgb", "ease-out", "t-med", "t-slow"]);

test("only the three built-in presets can be selected", () => {
  assert.deepEqual(
    PRESETS.map((preset) => preset.id),
    ["default", "cupertino", "cypherpunk"],
  );
  assert.deepEqual(
    original,
    JSON.parse(
      readFileSync(new URL("../../resources/theme.json", import.meta.url)),
    ),
  );
  for (const id of [
    "",
    "../app",
    "../../.git/config",
    "file:///tmp/theme.json",
    "CUPERTINO",
    "constructor",
  ]) {
    assert.throws(() => readPreset(id), /Unknown built-in/);
  }
});

test("both custom resources preserve every native token and use explicit surface/accent policy", () => {
  for (const preset of custom) {
    const theme = readPreset(preset.id);
    assert.deepEqual(
      Object.keys(theme).sort(),
      [...Object.keys(original), "followSystemAccent", "opaqueWindow"].sort(),
    );
    assert.equal(theme.followSystemAccent, false);
    assert.equal(theme.opaqueWindow, true);
    for (const mode of ["light", "dark"]) {
      assert.deepEqual(
        Object.keys(theme[mode]).sort(),
        Object.keys(original[mode]).sort(),
        `${preset.id}/${mode}`,
      );
    }
  }
});

test("theme changes do not alter measurement thresholds, sizing, or motion", () => {
  for (const preset of custom) {
    const theme = readPreset(preset.id);
    for (const key of ["heat", "layout", "fontSize", "lineHeight"])
      assert.deepEqual(theme[key], original[key], key);
    for (const key of ["ease-out", "t-med", "t-slow"])
      assert.equal(theme.light[key], original.light[key]);
  }
});

test("all palette colors use syntax the native parser understands", () => {
  for (const preset of custom)
    for (const mode of ["light", "dark"]) {
      const colors = readPreset(preset.id)[mode];
      for (const [key, value] of Object.entries(colors)) {
        if (special.has(key)) continue;
        assert.equal(typeof value, "string");
        const channels = rgba(value);
        assert.equal(channels.length, 4);
        assert.ok(
          channels.every(Number.isFinite),
          `${preset.id}/${mode}/${key}`,
        );
      }
      assert.match(colors["heat-rgb"], /^\d{1,3} \d{1,3} \d{1,3}$/);
    }
  for (const invalid of [
    "red",
    "#fff",
    "#12345678",
    "url(example)",
    "rgb(999 0 0)",
    "rgb(0 0 0 / 2)",
  ]) {
    assert.throws(() => rgba(invalid));
  }
});

test("essential foregrounds meet 4.5:1 on opaque preview/native palette surfaces", () => {
  for (const preset of custom)
    for (const mode of ["light", "dark"]) {
      const colors = readPreset(preset.id)[mode];
      const background = rgba(colors["window-bg"]);
      const card = over(rgba(colors.layer), background);
      const surfaces = [
        background,
        card,
        over(rgba(colors["layer-strong"]), background),
        over(rgba(colors.control), card),
        over(rgba(colors.flyout), background),
      ];
      for (const role of ["ink", "ink-2"])
        for (const surface of surfaces) {
          assert.ok(
            contrast(rgba(colors[role]), surface) >= 4.5,
            `${preset.id}/${mode}/${role}`,
          );
        }
      for (const [foreground, surface] of [
        ["on-accent", "accent"],
        ["on-danger", "danger"],
      ]) {
        assert.ok(
          contrast(rgba(colors[foreground]), rgba(colors[surface])) >= 4.5,
          `${preset.id}/${mode}/${foreground}`,
        );
      }
    }
});

test("danger stays a distinct red role and critical controls retain visible contrast", () => {
  for (const preset of custom)
    for (const mode of ["light", "dark"]) {
      const colors = readPreset(preset.id)[mode];
      const [red, green, blue] = rgba(colors.danger);
      assert.ok(red > green * 1.4 && red > blue * 1.4);
      assert.notEqual(colors.danger, colors.accent);
      assert.notEqual(colors.danger, colors.ok);
      assert.ok(contrast(rgba(colors.danger), rgba(colors["window-bg"])) >= 3);
      assert.ok(contrast(rgba(colors.accent), rgba(colors["window-bg"])) >= 3);
    }
});

test("font roles keep installed-font fallbacks and do not introduce downloadable assets", () => {
  for (const preset of custom) {
    const theme = readPreset(preset.id);
    assert.deepEqual(
      Object.keys(theme.fonts).sort(),
      Object.keys(original.fonts).sort(),
    );
    for (const [role, fonts] of Object.entries(theme.fonts)) {
      assert.ok(Array.isArray(fonts) && fonts.length > 0, role);
      for (const font of fonts)
        assert.ok(
          typeof font === "string" &&
            font.length < 80 &&
            !/[\\/:\x00-\x1f]/.test(font),
        );
    }
    for (const [role, fonts] of Object.entries(original.fonts)) {
      if (!["sans", "display", "tooltip"].includes(role))
        assert.deepEqual(theme.fonts[role], fonts);
    }
  }
});

test("native build uses an allowlisted compile-time resource and keeps original defaults", () => {
  const build = readFileSync(
    new URL("../../src-gpui/build.rs", import.meta.url),
    "utf8",
  );
  const renderer = readFileSync(
    new URL("../../src-gpui/src/frontend/theme.rs", import.meta.url),
    "utf8",
  );
  for (const preset of PRESETS)
    assert.ok(
      build.includes(`"${preset.id}" => "../resources/${preset.file}"`),
    );
  assert.ok(build.includes("cargo:rerun-if-env-changed=ARGUS_THEME_PRESET"));
  assert.match(build, /NotPresent => "default"\.into\(\)/);
  assert.match(build, /_ => panic!\("ARGUS_THEME_PRESET/);
  assert.ok(renderer.includes('include_str!(env!("ARGUS_THEME_FILE"))'));
  assert.ok(
    renderer.includes('design["followSystemAccent"].as_bool().unwrap_or(true)'),
  );
  assert.ok(
    renderer.includes('!design()["opaqueWindow"].as_bool().unwrap_or(false)'),
  );
});

test("preview exports the same resources and labels all telemetry as sample data", () => {
  const files = assets();
  assert.equal(files.size, 4);
  assert.deepEqual(JSON.parse(files.get("/themes.json").body), previewThemes());
  const html = files.get("/index.html").body.toString();
  assert.match(html, /SAMPLE DATA/);
  assert.match(html, /not a native screenshot/);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:/);
});

test("standalone preview embeds its resources without external asset references", () => {
  const files = assets();
  const html = standalonePreview(files);
  assert.doesNotMatch(html, /(?:src|href)=["']\/(?:preview|themes)/);
  assert.match(html, /<style>/);
  const embedded = html.match(
    /<script id="embedded-themes" type="application\/json">([\s\S]*?)<\/script>/,
  );
  assert.deepEqual(JSON.parse(embedded[1]), previewThemes());
  const data = [{ description: "</script><script>unexpected()</script>" }];
  files.set("/themes.json", { body: JSON.stringify(data) });
  const escaped = standalonePreview(files).match(
    /<script id="embedded-themes" type="application\/json">([\s\S]*?)<\/script>/,
  )[1];
  assert.ok(!escaped.includes("<"));
  assert.deepEqual(JSON.parse(escaped), data);
});

test("preview CLI rejects unknown arguments and invalid ports before exporting", () => {
  for (const args of [
    ["--unknown"],
    ["--port"],
    ["--port", "0"],
    ["--port", "65536"],
    ["--port", "not-a-port"],
  ]) {
    assert.throws(() => main(args));
  }
});

test("preview server serves only its allowlisted assets and read-only methods", async () => {
  const server = previewServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const home = await fetch(base);
    assert.equal(home.status, 200);
    assert.match(
      home.headers.get("content-security-policy"),
      /default-src 'none'/,
    );
    assert.equal(home.headers.get("x-content-type-options"), "nosniff");
    const themes = await fetch(`${base}/themes.json`);
    assert.deepEqual(await themes.json(), previewThemes());
    assert.equal((await fetch(`${base}/.git/config`)).status, 404);
    assert.equal((await fetch(`${base}/../../resources/app.json`)).status, 404);
    assert.equal((await fetch(base, { method: "POST" })).status, 405);
    const head = await fetch(base, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
    const malformedStatus = await new Promise((resolve, reject) => {
      const malformed = request(
        {
          hostname: "127.0.0.1",
          port: server.address().port,
          path: "http://[",
        },
        (reply) => {
          reply.resume();
          resolve(reply.statusCode);
        },
      );
      malformed.on("error", reject);
      malformed.end();
    });
    assert.equal(malformedStatus, 400);
    assert.equal((await fetch(base)).status, 200);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

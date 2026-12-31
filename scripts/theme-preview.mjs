// Export or serve a sample-data palette preview; this does not start Argus.
//   node scripts/theme-preview.mjs [--serve] [--port 4173]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { t } from "./lib/console-language.mjs";
import { previewThemes } from "./lib/theme-presets.mjs";

export function assets() {
  const files = new Map();
  for (const [name, type] of [
    ["index.html", "text/html"],
    ["preview.css", "text/css"],
    ["preview.mjs", "text/javascript"],
  ]) {
    files.set(`/${name}`, {
      type,
      body: readFileSync(
        new URL(`../tools/theme-preview/${name}`, import.meta.url),
      ),
    });
  }
  files.set("/themes.json", {
    type: "application/json",
    body: JSON.stringify(previewThemes()),
  });
  return files;
}

// Embed only the fixed preview assets; escape closing tags in text payloads.
export function standalonePreview(files = assets()) {
  const text = (name) => files.get(`/${name}`).body.toString();
  return text("index.html")
    .replace(
      '<link rel="stylesheet" href="/preview.css" />',
      () =>
        `<style>${text("preview.css").replace(/<\/style/gi, "<\\/style")}</style>`,
    )
    .replace(
      '<script type="module" src="/preview.mjs"></script>',
      () =>
        `<script id="embedded-themes" type="application/json">${text("themes.json").replace(/</g, "\\u003c")}</script>`,
    )
    .replace(
      "</body>",
      () =>
        `<script>${text("preview.mjs").replace(/<\/script/gi, "<\\/script")}</script></body>`,
    );
}

export function previewServer(files = assets()) {
  return createServer((request, response) => {
    let path;
    try {
      path = new URL(request.url, "http://preview.invalid").pathname;
    } catch {
      response.writeHead(400, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      });
      response.end("Bad request");
      return;
    }
    const file = files.get(path === "/" ? "/index.html" : path);
    const allowed = ["GET", "HEAD"].includes(request.method);
    response.writeHead(!allowed ? 405 : file ? 200 : 404, {
      "Content-Type": `${file?.type ?? "text/plain"}; charset=utf-8`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'",
      ...(!allowed ? { Allow: "GET, HEAD" } : {}),
    });
    response.end(
      request.method === "HEAD"
        ? undefined
        : !allowed
          ? "Method not allowed"
          : (file?.body ?? "Not found"),
    );
  });
}

export function main(args) {
  let serve = false;
  let port = 4173;
  for (let index = 0; index < args.length; index++) {
    if (args[index] === "--serve") serve = true;
    else if (args[index] === "--port" && /^\d+$/.test(args[index + 1] ?? ""))
      port = Number(args[++index]);
    else
      throw new Error(
        t(
          "参数无效：使用 --serve 与 --port <端口>",
          "Invalid arguments: use --serve and --port <port>",
        ),
      );
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error(t("端口须为 1–65535", "Port must be between 1 and 65535"));
  const files = assets();
  const output = fileURLToPath(
    new URL("../target/theme-preview/", import.meta.url),
  );
  mkdirSync(output, { recursive: true });
  for (const [name, file] of files)
    writeFileSync(resolve(output, name.slice(1)), file.body);
  writeFileSync(resolve(output, "standalone.html"), standalonePreview(files));
  console.log(
    t(
      "主题预览已生成：target/theme-preview/（示例数据）",
      "Theme preview exported: target/theme-preview/ (sample data)",
    ),
  );
  if (serve) {
    const server = previewServer(files);
    server.on("error", (error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
    server.listen(port, "0.0.0.0", () =>
      console.log(
        t(
          `主题预览：http://0.0.0.0:${port}`,
          `Theme preview: http://0.0.0.0:${port}`,
        ),
      ),
    );
    return server;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

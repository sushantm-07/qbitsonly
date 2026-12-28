import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "node_modules"]);
const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
]);

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignoredDirectories.has(entry.name)) continue;
    const candidate = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(candidate)));
    else files.push(candidate);
  }
  return files;
}

async function findChrome() {
  const candidates = [
    process.env.QBITSONLY_CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try the next well-known executable location.
    }
  }
  throw new Error(
    "Chrome or Chromium was not found. Set QBITSONLY_CHROME_PATH to run this optional browser test.",
  );
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function startStaticServer() {
  const server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(
        new URL(request.url || "/", "http://127.0.0.1").pathname,
      );
      let candidate = path.resolve(root, `.${pathname}`);
      if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      const details = await stat(candidate);
      if (details.isDirectory()) candidate = path.join(candidate, "index.html");
      const body = await readFile(candidate);
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type":
          mimeTypes.get(path.extname(candidate)) || "application/octet-stream",
      });
      response.end(body);
    } catch {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
    }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      assert.ok(typeof address === "object" && address);
      resolve({ server, port: address.port });
    });
  });
}

async function stopProcess(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  let exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill("SIGTERM");
  await Promise.race([exited, delay(2000)]);
  if (child.exitCode !== null || child.signalCode !== null) return;
  exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill("SIGKILL");
  await Promise.race([exited, delay(2000)]);
}

class DevToolsClient {
  constructor(url) {
    this.url = url;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    this.socket = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result || {});
        return;
      }
      for (const listener of this.listeners.get(message.method) || []) {
        listener(message.params || {});
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    const listeners = this.listeners.get(method) || new Set();
    listeners.add(listener);
    this.listeners.set(method, listeners);
    return () => listeners.delete(listener);
  }

  waitFor(method, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        remove();
        reject(new Error(`Timed out waiting for ${method}`));
      }, timeout);
      const remove = this.on(method, (params) => {
        clearTimeout(timer);
        remove();
        resolve(params);
      });
    });
  }

  close() {
    this.socket?.close();
  }
}

async function waitForDevTools(port) {
  const endpoint = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${endpoint}/json/list`);
      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((target) => target.type === "page");
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Chrome may still be starting.
    }
    await delay(100);
  }
  throw new Error("Chrome DevTools did not become available.");
}

async function run() {
  const chromePath = await findChrome();
  const { server, port: sitePort } = await startStaticServer();
  const debugPort = await freePort();
  const profile = await mkdtemp(
    path.join(os.tmpdir(), "qbitsonly-browser-test-"),
  );
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-default-apps",
      "--disable-extensions",
      "--disable-gpu",
      "--no-first-run",
      `--remote-debugging-port=${debugPort}`,
      "--remote-debugging-address=127.0.0.1",
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const baseUrl = `http://127.0.0.1:${sitePort}`;
  let client;
  let currentRoute = "about:blank";
  let navigationSequence = 0;
  const problems = [];

  try {
    client = new DevToolsClient(await waitForDevTools(debugPort));
    await client.connect();
    await Promise.all([
      client.send("Page.enable"),
      client.send("Runtime.enable"),
      client.send("Log.enable"),
      client.send("Network.enable"),
    ]);

    client.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
      problems.push(
        `${currentRoute}: uncaught exception: ${
          exceptionDetails?.exception?.description ||
          exceptionDetails?.text ||
          "unknown exception"
        }`,
      );
    });
    client.on("Runtime.consoleAPICalled", ({ type, args }) => {
      if (type !== "error" && type !== "assert") return;
      const message = args
        .map((argument) => argument.value ?? argument.description ?? "")
        .join(" ");
      problems.push(`${currentRoute}: console ${type}: ${message}`);
    });
    client.on("Log.entryAdded", ({ entry }) => {
      if (entry?.level === "error") {
        problems.push(`${currentRoute}: browser log error: ${entry.text}`);
      }
    });
    client.on("Network.responseReceived", ({ response }) => {
      if (
        response?.status >= 400 &&
        response.url.startsWith(baseUrl) &&
        !response.url.endsWith("/favicon.ico")
      ) {
        problems.push(
          `${currentRoute}: HTTP ${response.status} for ${response.url}`,
        );
      }
    });

    async function navigate(route) {
      currentRoute = route;
      const hashIndex = route.indexOf("#");
      const pathAndQuery = hashIndex === -1 ? route : route.slice(0, hashIndex);
      const fragment = hashIndex === -1 ? "" : route.slice(hashIndex);
      const separator = pathAndQuery.includes("?") ? "&" : "?";
      const navigationUrl = `${baseUrl}/${pathAndQuery}${separator}browserTest=${(navigationSequence += 1)}${fragment}`;
      const loaded = client.waitFor("Page.loadEventFired");
      const result = await client.send("Page.navigate", {
        url: navigationUrl,
      });
      assert.equal(
        result.errorText,
        undefined,
        `Could not navigate to ${route}`,
      );
      await loaded;
      await delay(80);
    }

    async function evaluate(expression) {
      const response = await client.send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (response.exceptionDetails) {
        throw new Error(
          response.exceptionDetails.exception?.description ||
            response.exceptionDetails.text ||
            "Browser evaluation failed",
        );
      }
      return response.result?.value;
    }

    async function setViewport(width, height, mobile = false) {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile,
      });
    }

    const htmlRoutes = (await walk(root))
      .filter((file) => file.endsWith(".html"))
      .map((file) => path.relative(root, file).split(path.sep).join("/"))
      .sort();
    assert.equal(htmlRoutes.length, 32, "expected the complete 32-page site");
    assert.ok(
      htmlRoutes.includes("research.html"),
      "browser journey should include the current-research page",
    );

    await setViewport(390, 844, true);
    for (const route of htmlRoutes) {
      await navigate(route);
      const layout = await evaluate(`(() => ({
        main: Boolean(document.querySelector("main")),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      }))()`);
      assert.equal(
        layout.main,
        true,
        `${route} should contain a main landmark`,
      );
      assert.ok(
        layout.overflow <= 1,
        `${route} overflows the 390px mobile viewport by ${layout.overflow}px`,
      );
    }

    for (const [width, height] of [
      [768, 1024],
      [1440, 1000],
    ]) {
      await setViewport(width, height, false);
      for (const route of [
        "index.html",
        "simulator-guide.html",
        "projects.html",
        "phase3/capstone.html",
      ]) {
        await navigate(route);
        const overflow = await evaluate(
          "document.documentElement.scrollWidth - document.documentElement.clientWidth",
        );
        assert.ok(
          overflow <= 1,
          `${route} overflows the ${width}px viewport by ${overflow}px`,
        );
      }
    }

    await setViewport(390, 844, true);
    await navigate("index.html");
    await evaluate(
      'document.querySelector(".mobile-menu-toggle").focus(); true',
    );
    await client.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: " ",
      code: "Space",
      text: " ",
      windowsVirtualKeyCode: 32,
      nativeVirtualKeyCode: 32,
    });
    await client.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: " ",
      code: "Space",
      windowsVirtualKeyCode: 32,
      nativeVirtualKeyCode: 32,
    });
    assert.equal(
      await evaluate(
        'document.querySelector(".mobile-menu-toggle").getAttribute("aria-expanded")',
      ),
      "true",
      "mobile navigation should open from the keyboard",
    );

    await setViewport(1280, 900, false);
    await navigate("index.html");
    await evaluate("localStorage.clear(); true");
    await navigate("index.html");
    assert.match(
      await evaluate(
        'document.querySelector("[data-learning-progress-count]").textContent.trim()',
      ),
      /^0 of 30 /,
    );

    await navigate("lessons/phase0-0.html");
    const doubleSlitInteraction = await evaluate(`(() => {
      const model = document.querySelector('[data-lab="double-slit"]');
      const pathRecord = model.querySelector('[data-control="which-path"]');
      pathRecord.checked = true;
      pathRecord.dispatchEvent(new Event('input', { bubbles: true }));
      return {
        panels: document.querySelectorAll('.experiment-triptych .diagram-card').length,
        readout: model.querySelector('[data-readout]').textContent,
        canvasLabel: model.querySelector('canvas').getAttribute('aria-label')
      };
    })()`);
    assert.equal(
      doubleSlitInteraction.panels,
      3,
      "the double-slit comparison should contain three visual panels",
    );
    assert.match(
      doubleSlitInteraction.readout,
      /paths distinguishable[\s\S]*probabilities add[\s\S]*one localized screen dot/i,
    );
    assert.match(
      doubleSlitInteraction.canvasLabel,
      /reliable left or right path record[\s\S]*no interference fringes/i,
    );
    assert.equal(
      await evaluate(
        'Boolean(document.querySelector("[data-lesson-completion] [data-progress-toggle=\\"lesson:phase0-0\\"]"))',
      ),
      true,
      "foundation lessons should receive a completion checkpoint",
    );
    await evaluate(
      'document.querySelector("[data-progress-toggle=\\"lesson:phase0-0\\"]").click(); true',
    );
    assert.equal(
      await evaluate(
        `JSON.parse(localStorage.getItem("qbitsonly-learning-progress-v1")).completed.includes("lesson:phase0-0")`,
      ),
      true,
      "lesson completion should persist",
    );

    await navigate("lessons/phase1-1.html");
    const blochInteraction = await evaluate(`(() => {
      const model = document.querySelector('[data-lab="bloch"]');
      model.querySelector('[data-gate="H"]').click();
      return {
        angles: model.querySelector('[data-output="bloch-angles"]').textContent,
        p0: model.querySelector('[data-output="p0"]').textContent,
        p1: model.querySelector('[data-output="p1"]').textContent,
        canvasLabel: model.querySelector('canvas').getAttribute('aria-label')
      };
    })()`);
    assert.match(blochInteraction.angles, /θ = 90°; φ = 0°/i);
    assert.equal(blochInteraction.p0, "50.0%");
    assert.equal(blochInteraction.p1, "50.0%");
    assert.match(
      blochInteraction.canvasLabel,
      /θ = 90°[\s\S]*φ = 0°[\s\S]*probability of zero 50\.0%/i,
    );

    await navigate("index.html");
    assert.match(
      await evaluate(
        'document.querySelector("[data-learning-progress-count]").textContent.trim()',
      ),
      /^1 of 30 /,
    );
    assert.equal(
      await evaluate(
        'new URL(document.querySelector("[data-resume-learning]").href).pathname.endsWith("/lessons/phase1-1.html")',
      ),
      true,
      "resume learning should use the most recently visited allowlisted lesson destination",
    );

    await navigate("simulator-guide.html#experiment-first-qubit");
    const quizFeedback = await evaluate(`(() => {
      const experiment = document.querySelector('[data-learning-item="experiment:first-qubit"]');
      const quiz = experiment.querySelector('[data-quiz]');
      quiz.querySelector('input[value="zero"]').checked = true;
      quiz.querySelector('[data-action="check"]').click();
      const incorrect = quiz.querySelector('[data-feedback]').textContent;
      quiz.querySelector('input[value="balanced"]').checked = true;
      quiz.querySelector('[data-action="check"]').click();
      return { incorrect, correct: quiz.querySelector('[data-feedback]').textContent };
    })()`);
    assert.match(quizFeedback.incorrect, /^Not quite\./);
    assert.match(quizFeedback.correct, /^Correct\./);

    await evaluate(`(() => {
      const experiment = document.querySelector('[data-learning-item="experiment:first-qubit"]');
      experiment.querySelectorAll('[data-progress-step]').forEach((checkbox) => {
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      });
      return true;
    })()`);
    assert.equal(
      await evaluate(
        'document.querySelector("[data-learning-item=\\"experiment:first-qubit\\"]").dataset.complete',
      ),
      "true",
      "three checklist steps should complete an experiment",
    );
    await navigate("simulator-guide.html#experiment-first-qubit");
    assert.equal(
      await evaluate(
        '[...document.querySelectorAll("[data-learning-item=\\"experiment:first-qubit\\"] [data-progress-step]")].every((checkbox) => checkbox.checked)',
      ),
      true,
      "experiment checklist state should survive a reload",
    );
    assert.equal(
      await evaluate(`(() => {
        const checkbox = document.querySelector('[data-learning-item="experiment:first-qubit"] [data-progress-step]');
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        return document.querySelector('[data-learning-item="experiment:first-qubit"]').dataset.complete;
      })()`),
      "false",
      "unchecking required evidence should revoke experiment completion",
    );
    await evaluate(
      'document.querySelector("[data-progress-toggle=\\"experiment:first-qubit\\"]").click(); true',
    );
    assert.equal(
      await evaluate(
        '[...document.querySelectorAll("[data-learning-item=\\"experiment:first-qubit\\"] [data-progress-step]")].every((checkbox) => checkbox.checked)',
      ),
      true,
      "self-declaring completion should mark all required evidence steps",
    );

    await navigate("projects.html#project-bell");
    await evaluate(`(() => {
      const project = document.querySelector('[data-learning-item="project:bell"]');
      project.querySelectorAll('[data-progress-step]').forEach((checkbox) => {
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      });
      return true;
    })()`);
    assert.equal(
      await evaluate(
        'document.querySelector("[data-learning-item=\\"project:bell\\"]").dataset.complete',
      ),
      "true",
      "three checklist steps should complete a project",
    );

    await navigate("phase3/capstone.html");
    const report = await evaluate(`(() => {
      document.querySelector('[data-action="run"]').click();
      const generate = document.querySelector('[data-action="generate-report"]');
      const runReady = !generate.disabled;
      generate.click();
      const preview = document.querySelector('[data-role="report-preview"]');
      return {
        runReady,
        visible: !preview.hidden,
        text: preview.textContent,
        downloadReady: !document.querySelector('[data-action="download-report"]').disabled
      };
    })()`);
    assert.equal(report.runReady, true, "capstone run should enable reporting");
    assert.equal(
      report.visible,
      true,
      "capstone report preview should be visible",
    );
    assert.match(report.text, /^# QbitsOnly Phase 3 Capstone Report/m);
    assert.equal(report.downloadReady, true);

    await navigate("index.html");
    const reset = await evaluate(`(() => {
      window.__qbitsOnlyConfirmCalls = 0;
      window.confirm = () => {
        window.__qbitsOnlyConfirmCalls += 1;
        return true;
      };
      document.querySelector('[data-reset-learning]').click();
      return {
        confirms: window.__qbitsOnlyConfirmCalls,
        count: document.querySelector('[data-learning-progress-count]').textContent.trim(),
        state: localStorage.getItem('qbitsonly-learning-progress-v1'),
        phase3: localStorage.getItem('qbitsonly-phase3-progress-v1'),
        capstone: localStorage.getItem('qbitsonly-phase3-capstone-v1')
      };
    })()`);
    assert.equal(reset.confirms, 1, "reset should require confirmation");
    assert.match(reset.count, /^0 of 30 /);
    assert.equal(reset.state, null);
    assert.equal(reset.phase3, null);
    assert.equal(reset.capstone, null);

    const storageOverride = await client.send(
      "Page.addScriptToEvaluateOnNewDocument",
      {
        source: `Object.defineProperty(Storage.prototype, "setItem", {
          configurable: true,
          value() { throw new DOMException("Storage disabled", "SecurityError"); }
        });`,
      },
    );
    await navigate("index.html");
    assert.match(
      await evaluate(
        'document.querySelector("[data-storage-note]").textContent.trim()',
      ),
      /storage is unavailable/i,
      "the site should disclose its in-memory fallback when storage is blocked",
    );
    await navigate("phase3/module-3-0.html");
    const phase3Fallback = await evaluate(`(() => {
      const button = document.querySelector('[data-complete-module="3.0"]');
      button.click();
      return {
        pressed: button.getAttribute('aria-pressed'),
        label: button.textContent.trim()
      };
    })()`);
    assert.equal(
      phase3Fallback.pressed,
      "true",
      "Phase 3 completion should remain usable in page memory",
    );
    assert.match(phase3Fallback.label, /^Completed/);
    await client.send("Page.removeScriptToEvaluateOnNewDocument", {
      identifier: storageOverride.identifier,
    });

    assert.deepEqual(
      problems,
      [],
      `browser console and network should remain clean:\n${problems.join(
        "\n",
      )}`,
    );
    console.log(
      `Browser journey passed: ${htmlRoutes.length} pages, mobile/tablet/desktop layout, keyboard navigation, double-slit/Bloch interactions, quizzes, persistent progress, reset, storage fallback, and capstone reporting.`,
    );
  } finally {
    client?.close();
    await stopProcess(chrome);
    await new Promise((resolve) => server.close(resolve));
    if (profile.startsWith(path.join(os.tmpdir(), "qbitsonly-browser-test-"))) {
      await rm(profile, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    }
  }
}

await run();

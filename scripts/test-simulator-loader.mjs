import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const mainScript = await readFile(
  new URL("../js/main.js", import.meta.url),
  "utf8",
);

class FakeElement {
  constructor() {
    this.attributes = new Map();
    this.dataset = {};
    this.disabled = false;
    this.hidden = false;
    this.listeners = new Map();
    this.textContent = "";
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type) {
    [...(this.listeners.get(type) || [])].forEach((listener) => listener());
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  cloneNode() {
    const clone = new this.constructor();
    clone.attributes = new Map(this.attributes);
    clone.dataset = { ...this.dataset };
    clone.hidden = this.hidden;
    clone.loading = this.loading;
    return clone;
  }

  replaceWith(replacement) {
    this.onReplace?.(replacement);
  }
}

class FakeFrame extends FakeElement {
  set src(value) {
    this.source = String(value);
    this.setAttribute("src", value);
  }

  get src() {
    return this.source || "";
  }

  removeAttribute(name) {
    super.removeAttribute(name);
    if (name === "src") this.source = "";
  }
}

function createHarness() {
  const button = new FakeElement();
  button.textContent = "Load Quirk simulator";
  const container = new FakeElement();
  container.dataset.state = "idle";
  const placeholder = new FakeElement();
  const status = new FakeElement();
  status.textContent = "Not connected.";
  const initialFrame = new FakeFrame();
  initialFrame.hidden = true;
  initialFrame.loading = "eager";
  initialFrame.setAttribute("aria-hidden", "true");
  initialFrame.setAttribute("aria-describedby", "simulator-status");
  initialFrame.setAttribute("tabindex", "-1");

  const elements = new Map([
    ["[data-load-simulator]", button],
    ["[data-simulator-container]", container],
    ["[data-simulator-placeholder]", placeholder],
    ["[data-simulator-status]", status],
    ["[data-simulator-frame]", initialFrame],
  ]);

  const trackReplacement = (replacement) => {
    elements.set("[data-simulator-frame]", replacement);
    replacement.onReplace = trackReplacement;
  };
  initialFrame.onReplace = trackReplacement;

  let nextTimerId = 1;
  const timers = new Map();
  const window = {
    setTimeout(callback) {
      const id = nextTimerId;
      nextTimerId += 1;
      timers.set(id, callback);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };

  const document = {
    baseURI: "https://qbitsonly.com/quirk.html",
    currentScript: { src: "https://qbitsonly.com/js/main.js" },
    documentElement: { classList: { add() {} } },
    addEventListener() {},
    querySelector(selector) {
      return elements.get(selector) || null;
    },
  };

  const context = vm.createContext({
    document,
    HTMLIFrameElement: FakeFrame,
    URL,
    window,
  });
  vm.runInContext(mainScript, context);
  vm.runInContext("setupSimulatorLoader()", context);

  return {
    button,
    container,
    currentFrame: () => elements.get("[data-simulator-frame]"),
    initialFrame,
    placeholder,
    runTimeout() {
      assert.equal(timers.size, 1, "one navigation timeout should be active");
      [...timers.values()][0]();
    },
    status,
    timers,
  };
}

const success = createHarness();
success.button.dispatch("click");
assert.equal(success.container.dataset.state, "loading");
assert.equal(success.container.hasAttribute("aria-busy"), true);
assert.equal(success.initialFrame.hidden, false);
assert.equal(success.initialFrame.loading, "eager");
assert.equal(success.initialFrame.getAttribute("aria-hidden"), "true");
assert.equal(success.initialFrame.getAttribute("tabindex"), "-1");
assert.equal(success.initialFrame.src, "https://algassert.com/quirk.html");
assert.match(success.status.textContent, /Connecting directly/);

success.initialFrame.dispatch("load");
assert.equal(success.container.dataset.state, "ready");
assert.equal(success.container.hasAttribute("aria-busy"), false);
assert.equal(success.placeholder.hidden, false);
assert.equal(success.button.getAttribute("aria-disabled"), "true");
assert.equal(success.button.textContent, "Simulator frame opened");
assert.equal(success.initialFrame.hasAttribute("aria-hidden"), false);
assert.equal(success.initialFrame.getAttribute("tabindex"), "0");
assert.match(success.status.textContent, /simulator frame opened/);
assert.equal(success.timers.size, 0);

const retry = createHarness();
retry.button.dispatch("click");
retry.runTimeout();
const replacementFrame = retry.currentFrame();
assert.notEqual(replacementFrame, retry.initialFrame);
assert.equal(replacementFrame.hidden, true);
assert.equal(replacementFrame.hasAttribute("src"), false);
assert.equal(retry.container.dataset.state, "failed");
assert.equal(retry.container.hasAttribute("aria-busy"), false);
assert.equal(retry.button.hasAttribute("aria-disabled"), false);
assert.equal(retry.button.textContent, "Try loading again");
assert.match(retry.status.textContent, /did not load/);

retry.button.dispatch("click");
const retriedFrame = retry.currentFrame();
assert.equal(retriedFrame.hidden, false);
assert.equal(retriedFrame.src, "https://algassert.com/quirk.html");
retry.initialFrame.dispatch("load");
assert.equal(retry.container.dataset.state, "loading");
retriedFrame.dispatch("load");
assert.equal(retry.container.dataset.state, "ready");

console.log(
  "Simulator loader tests passed: success, timeout, and clean retry.",
);

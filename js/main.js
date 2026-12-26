"use strict";

document.documentElement.classList.add("js");

const sharedScript =
  document.currentScript || document.querySelector('script[src$="js/main.js"]');
const siteRoot = sharedScript?.src
  ? new URL("../", sharedScript.src)
  : new URL("./", document.baseURI);

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupHeaderState();
  setupCodeCopyButtons();
  setupSimulatorLoader();
  setupBellDemo();
  setupAnalyticsChoices();
});

function setupNavigation() {
  const toggles = document.querySelectorAll(
    ".mobile-menu-toggle[aria-controls]",
  );

  toggles.forEach((toggle) => {
    const navId = toggle.getAttribute("aria-controls");
    const nav = navId ? document.getElementById(navId) : null;

    if (!nav) {
      return;
    }

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu",
      );
      nav.dataset.open = String(open);
      document.body.classList.toggle(
        "menu-open",
        open && window.innerWidth <= 760,
      );
    };

    setOpen(false);

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        toggle.getAttribute("aria-expanded") === "true"
      ) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) {
        setOpen(false);
      }
    });
  });
}

function setupHeaderState() {
  const header = document.querySelector("header");

  if (!header) {
    return;
  }

  const update = () =>
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function setupCodeCopyButtons() {
  document.querySelectorAll("pre > code").forEach((codeBlock) => {
    const pre = codeBlock.parentElement;

    if (!pre || pre.querySelector(".copy-code-btn")) {
      return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-code-btn";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code to clipboard");

    button.addEventListener("click", async () => {
      if (!navigator.clipboard || !window.isSecureContext) {
        button.textContent = "Select and copy";
        codeBlock.focus?.();
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 2200);
        return;
      }

      try {
        await navigator.clipboard.writeText(codeBlock.textContent || "");
        button.textContent = "Copied";
      } catch {
        button.textContent = "Copy failed";
      }

      window.setTimeout(() => {
        button.textContent = "Copy";
      }, 1800);
    });

    pre.insertBefore(button, codeBlock);
  });
}

function setupSimulatorLoader() {
  const button = document.querySelector("[data-load-simulator]");
  const initialFrame = document.querySelector("[data-simulator-frame]");
  const container = document.querySelector("[data-simulator-container]");
  const placeholder = document.querySelector("[data-simulator-placeholder]");
  const status = document.querySelector("[data-simulator-status]");
  const trustedSimulatorUrl = "https://algassert.com/quirk.html";
  const loadTimeoutMs = 15000;
  let attempt = 0;
  let timeoutId = null;
  let frame = initialFrame;

  if (
    !button ||
    !(frame instanceof HTMLIFrameElement) ||
    !container ||
    !placeholder
  ) {
    return;
  }

  const setStatus = (message) => {
    if (status) {
      status.textContent = message;
    }
  };

  button.addEventListener("click", () => {
    if (
      container.dataset.state === "loading" ||
      container.dataset.state === "ready"
    ) {
      return;
    }

    attempt += 1;
    const currentAttempt = attempt;
    const attemptFrame = frame;

    button.setAttribute("aria-disabled", "true");
    button.textContent = "Loading simulator…";
    // The iframe has no URL until the learner opts in. Once consent is given,
    // it must be renderable before navigation to avoid a hidden/lazy deadlock.
    container.dataset.state = "loading";
    container.setAttribute("aria-busy", "true");
    attemptFrame.loading = "eager";
    attemptFrame.hidden = false;
    attemptFrame.setAttribute("aria-hidden", "true");
    attemptFrame.setAttribute("tabindex", "-1");

    const cleanup = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      attemptFrame.removeEventListener("load", handleLoad);
    };

    const showFailure = () => {
      if (currentAttempt !== attempt || attemptFrame !== frame) {
        return;
      }
      cleanup();
      const replacement = attemptFrame.cloneNode(false);
      replacement.removeAttribute("src");
      replacement.hidden = true;
      attemptFrame.replaceWith(replacement);
      frame = replacement;
      container.dataset.state = "failed";
      container.removeAttribute("aria-busy");
      button.removeAttribute("aria-disabled");
      button.textContent = "Try loading again";
      setStatus(
        "The embedded simulator did not load. Try again or open Quirk in a new tab.",
      );
    };

    function handleLoad() {
      if (currentAttempt !== attempt || attemptFrame !== frame) {
        return;
      }
      cleanup();
      container.dataset.state = "ready";
      container.removeAttribute("aria-busy");
      attemptFrame.removeAttribute("aria-hidden");
      attemptFrame.setAttribute("tabindex", "0");
      button.textContent = "Simulator frame opened";
      setStatus(
        "The simulator frame opened. If Quirk stays on its loading screen or is blank, use Open Quirk in a new tab.",
      );
    }

    attemptFrame.addEventListener("load", handleLoad);
    timeoutId = window.setTimeout(showFailure, loadTimeoutMs);

    setStatus(
      "Connecting directly to algassert.com… You can use the new-tab option if the embed is blocked.",
    );

    attemptFrame.src = trustedSimulatorUrl;
  });
}

function setupBellDemo() {
  document.querySelectorAll("[data-bell-demo]").forEach((button) => {
    const outputId = button.getAttribute("aria-controls");
    const output = outputId ? document.getElementById(outputId) : null;

    if (!output) {
      return;
    }

    button.addEventListener("click", () => {
      const randomValue = new Uint32Array(1);
      const bit = window.crypto?.getRandomValues
        ? window.crypto.getRandomValues(randomValue)[0] % 2
        : Math.floor(Math.random() * 2);
      output.textContent = `Ideal Z-basis trial: Alice measured ${bit}; Bob measured ${bit}. No message was sent.`;
    });
  });
}

function setupAnalyticsChoices() {
  const measurementId = document.body.dataset.analyticsId || "";

  if (!/^G-[A-Z0-9]+$/.test(measurementId)) {
    return;
  }

  const storageKey = "qbitsonly-analytics-choice";
  let banner = null;

  const readChoice = () => {
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  };

  const saveChoice = (choice) => {
    try {
      window.localStorage.setItem(storageKey, choice);
    } catch {
      // A blocked storage API should not prevent the site from working.
    }
  };

  const loadAnalytics = () => {
    if (document.querySelector("script[data-qbitsonly-analytics]")) {
      return;
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag("consent", "default", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", measurementId, { anonymize_ip: true });

    const script = document.createElement("script");
    script.async = true;
    script.dataset.qbitsonlyAnalytics = "true";
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
      measurementId,
    )}`;
    document.head.appendChild(script);
  };

  const hideBanner = () => {
    if (banner) {
      banner.hidden = true;
    }
  };

  const createBanner = () => {
    if (banner) {
      return banner;
    }

    banner = document.createElement("aside");
    banner.className = "consent-banner";
    banner.setAttribute("aria-labelledby", "analytics-choice-title");

    const title = document.createElement("h2");
    title.id = "analytics-choice-title";
    title.textContent = "Optional analytics";

    const description = document.createElement("p");
    description.append(
      "QbitsOnly can use Google Analytics to understand aggregate visits. It stays off unless you allow it. Read the ",
    );

    const privacyLink = document.createElement("a");
    privacyLink.href = new URL("privacy.html", siteRoot).href;
    privacyLink.textContent = "privacy notice";
    description.append(privacyLink, ".");

    const actions = document.createElement("div");
    actions.className = "consent-actions";

    const decline = document.createElement("button");
    decline.type = "button";
    decline.className = "btn btn-secondary";
    decline.textContent = "Keep analytics off";
    decline.addEventListener("click", () => {
      saveChoice("declined");
      if (typeof window.gtag === "function") {
        window.gtag("consent", "update", { analytics_storage: "denied" });
      }
      hideBanner();
    });

    const accept = document.createElement("button");
    accept.type = "button";
    accept.className = "btn btn-primary";
    accept.textContent = "Allow analytics";
    accept.addEventListener("click", () => {
      saveChoice("accepted");
      loadAnalytics();
      hideBanner();
    });

    actions.append(decline, accept);
    banner.append(title, description, actions);
    document.body.appendChild(banner);
    return banner;
  };

  document.querySelectorAll("[data-open-privacy-choices]").forEach((button) => {
    button.addEventListener("click", () => {
      const choiceBanner = createBanner();
      choiceBanner.hidden = false;
      choiceBanner.querySelector("button")?.focus();
    });
  });

  const choice = readChoice();
  if (choice === "accepted") {
    loadAnalytics();
  } else if (choice !== "declined") {
    createBanner();
  }
}

/* QbitsOnly local learning progress
 * Stores only allowlisted learning identifiers in this browser. No quiz answer,
 * free-form text, account identifier, or personal information is collected. */
(function () {
  "use strict";

  const STORAGE_KEY = "qbitsonly-learning-progress-v1";
  const LEGACY_PHASE3_KEY = "qbitsonly-phase3-progress-v1";
  const LEGACY_CAPSTONE_KEY = "qbitsonly-phase3-capstone-v1";
  const STORAGE_TEST_KEY = "qbitsonly-storage-test";

  const items = [
    ["lesson:phase0-0", "Wave–particle duality", "lessons/phase0-0.html"],
    ["lesson:phase0-1", "Superposition or mixture", "lessons/phase0-1.html"],
    ["lesson:phase0-2", "A qubit is not a faster bit", "lessons/phase0-2.html"],
    ["lesson:phase0-3", "Measurement and probability", "lessons/phase0-3.html"],
    ["lesson:phase1-1", "The Bloch sphere", "lessons/phase1-1.html"],
    ["lesson:phase1-2", "Quantum gates and phase", "lessons/phase1-2.html"],
    [
      "lesson:phase1-3",
      "Bell states and correlations",
      "lessons/phase1-3.html",
    ],
    ["lesson:phase1-lab", "Measurement timing lab", "lessons/phase1-lab.html"],
    ["lesson:phase2-1", "Deutsch–Jozsa", "lessons/phase2-1.html"],
    ["lesson:phase2-2", "Grover search", "lessons/phase2-2.html"],
    ["lesson:phase2-3", "Shor and period finding", "lessons/phase2-3.html"],
    [
      "experiment:first-qubit",
      "Your first qubit experiment",
      "simulator-guide.html#experiment-first-qubit",
    ],
    [
      "experiment:interference",
      "Interference experiment",
      "simulator-guide.html#experiment-interference",
    ],
    [
      "experiment:entanglement",
      "Entanglement experiment",
      "simulator-guide.html#experiment-entanglement",
    ],
    [
      "experiment:basis",
      "Measurement-basis experiment",
      "simulator-guide.html#experiment-basis",
    ],
    [
      "experiment:grover",
      "Two-qubit Grover experiment",
      "simulator-guide.html#experiment-grover",
    ],
    [
      "experiment:noise",
      "Noise experiment",
      "simulator-guide.html#experiment-noise",
    ],
    [
      "project:interference",
      "Interference Explorer project",
      "projects.html#project-interference",
    ],
    [
      "project:bell",
      "Bell-State Generator project",
      "projects.html#project-bell",
    ],
    [
      "project:grover",
      "Two-Qubit Grover Search project",
      "projects.html#project-grover",
    ],
    [
      "project:noise",
      "Noise-Aware Circuit project",
      "projects.html#project-noise",
    ],
    ["phase3:3.0", "From simulator to hardware", "phase3/module-3-0.html"],
    ["phase3:3.1", "Noise and decoherence", "phase3/module-3-1.html"],
    ["phase3:3.2", "Quantum error correction", "phase3/module-3-2.html"],
    ["phase3:3.3", "Fault-tolerant computing", "phase3/module-3-3.html"],
    ["phase3:3.4", "Variational eigensolver", "phase3/module-3-4.html"],
    ["phase3:3.5", "QAOA", "phase3/module-3-5.html"],
    ["phase3:3.6", "Quantum machine learning", "phase3/module-3-6.html"],
    ["phase3:3.7", "Quantum software engineering", "phase3/module-3-7.html"],
    ["phase3:capstone", "Noise-aware capstone", "phase3/capstone.html"],
  ];

  const CORE_ITEM_COUNT = 21;
  const coreItemIds = items.slice(0, CORE_ITEM_COUNT).map((item) => item[0]);
  const allItemIds = items.map((item) => item[0]);
  const validCoreItems = new Set(coreItemIds);
  const validItems = new Set(allItemIds);
  const itemTitles = new Map(items.map((item) => [item[0], item[1]]));
  const itemDestinations = new Map(items.map((item) => [item[0], item[2]]));

  const routeItems = new Map([
    ["lessons/phase0-0.html", "lesson:phase0-0"],
    ["lessons/phase0-1.html", "lesson:phase0-1"],
    ["lessons/phase0-2.html", "lesson:phase0-2"],
    ["lessons/phase0-3.html", "lesson:phase0-3"],
    ["lessons/phase1-1.html", "lesson:phase1-1"],
    ["lessons/phase1-2.html", "lesson:phase1-2"],
    ["lessons/phase1-3.html", "lesson:phase1-3"],
    ["lessons/phase1-lab.html", "lesson:phase1-lab"],
    ["lessons/phase2-1.html", "lesson:phase2-1"],
    ["lessons/phase2-2.html", "lesson:phase2-2"],
    ["lessons/phase2-3.html", "lesson:phase2-3"],
    ["phase3/module-3-0.html", "phase3:3.0"],
    ["phase3/module-3-1.html", "phase3:3.1"],
    ["phase3/module-3-2.html", "phase3:3.2"],
    ["phase3/module-3-3.html", "phase3:3.3"],
    ["phase3/module-3-4.html", "phase3:3.4"],
    ["phase3/module-3-5.html", "phase3:3.5"],
    ["phase3/module-3-6.html", "phase3:3.6"],
    ["phase3/module-3-7.html", "phase3:3.7"],
    ["phase3/capstone.html", "phase3:capstone"],
  ]);

  const hashItems = new Map([
    ["#experiment-first-qubit", "experiment:first-qubit"],
    ["#experiment-interference", "experiment:interference"],
    ["#experiment-entanglement", "experiment:entanglement"],
    ["#experiment-basis", "experiment:basis"],
    ["#experiment-grover", "experiment:grover"],
    ["#experiment-noise", "experiment:noise"],
    ["#project-interference", "project:interference"],
    ["#project-bell", "project:bell"],
    ["#project-grover", "project:grover"],
    ["#project-noise", "project:noise"],
  ]);

  const checklistIds = [];
  for (const itemId of coreItemIds) {
    if (itemId.startsWith("experiment:")) {
      checklistIds.push(
        `${itemId}:predict`,
        `${itemId}:run`,
        `${itemId}:explain`,
      );
    } else if (itemId.startsWith("project:")) {
      checklistIds.push(
        `${itemId}:plan`,
        `${itemId}:build`,
        `${itemId}:explain`,
      );
    }
  }
  const validChecklistIds = new Set(checklistIds);

  function emptyState() {
    return { completed: [], checklist: [], lastItem: "" };
  }

  function sanitizeState(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return emptyState();
    }

    const completed = Array.isArray(value.completed)
      ? coreItemIds.filter((itemId) => value.completed.includes(itemId))
      : [];
    const checklist = Array.isArray(value.checklist)
      ? checklistIds.filter((stepId) => value.checklist.includes(stepId))
      : [];
    const lastItem =
      typeof value.lastItem === "string" && validItems.has(value.lastItem)
        ? value.lastItem
        : "";

    return { completed, checklist, lastItem };
  }

  function parseState(raw) {
    if (typeof raw !== "string" || raw.length > 12000) {
      return emptyState();
    }
    try {
      return sanitizeState(JSON.parse(raw));
    } catch {
      return emptyState();
    }
  }

  function sanitizeLegacyPhase3(value) {
    const validModuleIds = items
      .slice(CORE_ITEM_COUNT)
      .map((item) => item[0].replace("phase3:", ""));
    if (!Array.isArray(value)) return [];
    return validModuleIds.filter((moduleId) => value.includes(moduleId));
  }

  function summaryFor(stateValue, legacyValue) {
    const state = sanitizeState(stateValue);
    const phase3 = sanitizeLegacyPhase3(legacyValue);
    return {
      completed: state.completed.length + phase3.length,
      total: items.length,
    };
  }

  globalThis.QbitsOnlyProgressModel = Object.freeze({
    storageKey: STORAGE_KEY,
    itemIds: Object.freeze([...allItemIds]),
    checklistIds: Object.freeze([...checklistIds]),
    parseState,
    sanitizeState,
    sanitizeLegacyPhase3,
    summaryFor,
  });

  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const progressScript =
    document.currentScript ||
    document.querySelector('script[src$="js/learning-progress.js"]');
  const siteRoot = progressScript?.src
    ? new URL("../", progressScript.src)
    : new URL("./", document.baseURI);
  let memoryState = emptyState();
  let storageAvailable = false;

  function detectStorage() {
    try {
      window.localStorage.setItem(STORAGE_TEST_KEY, "1");
      window.localStorage.removeItem(STORAGE_TEST_KEY);
      return true;
    } catch {
      return false;
    }
  }

  function storageRead(key) {
    if (!storageAvailable) return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      storageAvailable = false;
      return null;
    }
  }

  function readState() {
    const stored = storageRead(STORAGE_KEY);
    if (stored === null) return sanitizeState(memoryState);
    memoryState = parseState(stored);
    return sanitizeState(memoryState);
  }

  function writeState(value) {
    const state = sanitizeState(value);
    memoryState = state;
    if (!storageAvailable) return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function readLegacyPhase3() {
    const raw = storageRead(LEGACY_PHASE3_KEY);
    if (!raw) return [];
    try {
      return sanitizeLegacyPhase3(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  function routeFromLocation() {
    const currentPath = new URL(document.location.href).pathname;
    const rootPath = siteRoot.pathname.endsWith("/")
      ? siteRoot.pathname
      : `${siteRoot.pathname}/`;
    const relativePath = currentPath.startsWith(rootPath)
      ? currentPath.slice(rootPath.length)
      : currentPath.replace(/^\/+/, "");
    return relativePath || "index.html";
  }

  function itemFromCurrentLocation() {
    const hashItem = hashItems.get(window.location.hash);
    if (hashItem) return hashItem;

    const route = routeFromLocation();
    const routeItem = routeItems.get(route);
    if (routeItem) return routeItem;
    if (route === "simulator-guide.html") return "experiment:first-qubit";
    if (route === "projects.html") return "project:interference";
    return "";
  }

  function recordLastItem(itemId) {
    if (!validItems.has(itemId)) return;
    const state = readState();
    if (state.lastItem === itemId) return;
    state.lastItem = itemId;
    writeState(state);
  }

  function completedItems(state) {
    const completed = new Set(state.completed);
    for (const moduleId of readLegacyPhase3()) {
      completed.add(`phase3:${moduleId}`);
    }
    return completed;
  }

  function setItemCompletion(itemId, isComplete) {
    if (!validCoreItems.has(itemId)) return;
    const state = readState();
    const completed = new Set(state.completed);
    const checkedSteps = new Set(state.checklist);
    const requiredSteps = checklistIds.filter((candidate) =>
      candidate.startsWith(`${itemId}:`),
    );
    if (isComplete) completed.add(itemId);
    else completed.delete(itemId);
    requiredSteps.forEach((stepId) => {
      if (isComplete) checkedSteps.add(stepId);
      else checkedSteps.delete(stepId);
    });
    state.completed = coreItemIds.filter((candidate) =>
      completed.has(candidate),
    );
    state.checklist = checklistIds.filter((candidate) =>
      checkedSteps.has(candidate),
    );
    state.lastItem = itemId;
    writeState(state);
    refreshUi();
  }

  function updateChecklist(stepId, checked) {
    if (!validChecklistIds.has(stepId)) return;
    const state = readState();
    const steps = new Set(state.checklist);
    if (checked) steps.add(stepId);
    else steps.delete(stepId);
    state.checklist = checklistIds.filter((candidate) => steps.has(candidate));

    const itemId = stepId.split(":").slice(0, 2).join(":");
    state.lastItem = itemId;
    const required = checklistIds.filter((candidate) =>
      candidate.startsWith(`${itemId}:`),
    );
    if (required.length) {
      const completed = new Set(state.completed);
      if (required.every((candidate) => steps.has(candidate))) {
        completed.add(itemId);
      } else {
        completed.delete(itemId);
      }
      state.completed = coreItemIds.filter((candidate) =>
        completed.has(candidate),
      );
    }

    writeState(state);
    refreshUi();
  }

  function updateItemControls(state, completed) {
    document.querySelectorAll("[data-progress-toggle]").forEach((button) => {
      const itemId = button.dataset.progressToggle || "";
      if (!validCoreItems.has(itemId)) return;
      const isComplete = completed.has(itemId);
      button.setAttribute("aria-pressed", String(isComplete));
      button.textContent = isComplete
        ? "Completed ✓ (undo)"
        : itemId.startsWith("lesson:")
          ? "Mark lesson complete"
          : itemId.startsWith("project:")
            ? "Mark project complete"
            : "Mark experiment complete";
    });

    document
      .querySelectorAll("[data-progress-status-for]")
      .forEach((status) => {
        const itemId = status.dataset.progressStatusFor || "";
        if (!validCoreItems.has(itemId)) return;
        status.textContent = completed.has(itemId)
          ? "Completed"
          : "Not completed";
      });

    document.querySelectorAll("[data-learning-item]").forEach((section) => {
      const itemId = section.dataset.learningItem || "";
      if (!validCoreItems.has(itemId)) return;
      section.dataset.complete = String(completed.has(itemId));
    });

    const checkedSteps = new Set(state.checklist);
    document.querySelectorAll("[data-progress-step]").forEach((checkbox) => {
      if (!(checkbox instanceof HTMLInputElement)) return;
      const stepId = checkbox.dataset.progressStep || "";
      if (!validChecklistIds.has(stepId)) return;
      checkbox.checked = checkedSteps.has(stepId);
    });
  }

  function updateLessonCards(completed) {
    document.querySelectorAll("a.lesson-item[href]").forEach((link) => {
      let route = "";
      try {
        const pathname = new URL(link.href, document.baseURI).pathname;
        route = [...routeItems.keys()].find((candidate) =>
          pathname.endsWith(`/${candidate}`),
        );
      } catch {
        return;
      }
      const itemId = route ? routeItems.get(route) : "";
      if (!itemId) return;

      const isComplete = completed.has(itemId);
      link.dataset.complete = String(isComplete);
      const visibleStatus = link.querySelector(".lesson-status");
      if (visibleStatus) visibleStatus.textContent = isComplete ? "✓" : "→";

      let accessibleStatus = link.querySelector("[data-progress-card-status]");
      if (!accessibleStatus) {
        accessibleStatus = document.createElement("span");
        accessibleStatus.className = "sr-only";
        accessibleStatus.dataset.progressCardStatus = "true";
        link.appendChild(accessibleStatus);
      }
      accessibleStatus.textContent = isComplete
        ? " Completed."
        : " Not completed.";
    });
  }

  function updateDashboards(state, completed) {
    const summary = { completed: completed.size, total: items.length };
    document
      .querySelectorAll("[data-learning-progress-count]")
      .forEach((node) => {
        node.textContent = `${summary.completed} of ${summary.total} learning experiences complete`;
      });
    document
      .querySelectorAll("[data-learning-progress-fill]")
      .forEach((fill) => {
        fill.style.width = `${(
          (summary.completed / summary.total) *
          100
        ).toFixed(1)}%`;
      });
    document.querySelectorAll("[data-learning-progress-bar]").forEach((bar) => {
      bar.setAttribute("aria-valuemin", "0");
      bar.setAttribute("aria-valuemax", String(summary.total));
      bar.setAttribute("aria-valuenow", String(summary.completed));
      bar.setAttribute(
        "aria-valuetext",
        `${summary.completed} of ${summary.total} complete`,
      );
    });

    const resumeItem = validItems.has(state.lastItem)
      ? state.lastItem
      : "lesson:phase0-0";
    document.querySelectorAll("[data-resume-learning]").forEach((link) => {
      link.href = new URL(itemDestinations.get(resumeItem), siteRoot).href;
      link.textContent = state.lastItem
        ? `Continue: ${itemTitles.get(resumeItem)}`
        : "Start the first lesson";
    });

    document.querySelectorAll("[data-storage-note]").forEach((note) => {
      note.textContent = storageAvailable
        ? "Progress is stored only in this browser. No account or personal information is used."
        : "Browser storage is unavailable. Progress will last only on this open page.";
    });

    document
      .querySelectorAll("[data-learning-dashboard]")
      .forEach((dashboard) => {
        const scope = dashboard.dataset.learningDashboard || "";
        const prefix = scope === "experiments" ? "experiment:" : "project:";
        if (scope !== "experiments" && scope !== "projects") return;
        const scopedItems = coreItemIds.filter((itemId) =>
          itemId.startsWith(prefix),
        );
        const scopedCompleted = scopedItems.filter((itemId) =>
          completed.has(itemId),
        ).length;
        const count = dashboard.querySelector("[data-learning-scope-count]");
        if (count) {
          count.textContent = `${scopedCompleted} of ${scopedItems.length} complete`;
        }
      });
  }

  function refreshUi() {
    const state = readState();
    const completed = completedItems(state);
    updateItemControls(state, completed);
    updateLessonCards(completed);
    updateDashboards(state, completed);
  }

  function createLessonCompletionPanel(itemId) {
    if (!itemId.startsWith("lesson:")) return;
    const pagination = document.querySelector(".lesson-pagination");
    if (!pagination || document.querySelector("[data-lesson-completion]"))
      return;

    const panel = document.createElement("section");
    panel.className = "learning-completion-panel";
    panel.dataset.lessonCompletion = "true";
    panel.dataset.learningItem = itemId;
    panel.setAttribute("aria-labelledby", "learning-completion-title");

    const copy = document.createElement("div");
    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = "Lesson checkpoint";
    const title = document.createElement("h2");
    title.id = "learning-completion-title";
    title.textContent = "Save this lesson to your learning path";
    const description = document.createElement("p");
    description.textContent =
      "Mark it complete when you can explain the main result and answer the challenge in your own words.";
    copy.append(eyebrow, title, description);

    const controls = document.createElement("div");
    controls.className = "learning-completion-actions";
    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.className = "btn btn-primary";
    completeButton.dataset.progressToggle = itemId;
    completeButton.setAttribute("aria-pressed", "false");
    completeButton.textContent = "Mark lesson complete";
    const status = document.createElement("span");
    status.className = "learning-completion-status";
    status.dataset.progressStatusFor = itemId;
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "Not completed";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "privacy-choice-button";
    reset.dataset.resetLearning = "true";
    reset.textContent = "Reset all learning progress";
    controls.append(completeButton, status, reset);

    const storageNote = document.createElement("p");
    storageNote.className = "learning-storage-note";
    storageNote.dataset.storageNote = "true";
    panel.append(copy, controls, storageNote);
    pagination.before(panel);
  }

  function resetProgress() {
    const confirmed = window.confirm(
      "Reset all lesson, experiment, project, Phase 3, and capstone progress stored in this browser?",
    );
    if (!confirmed) return;

    memoryState = emptyState();
    if (storageAvailable) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(LEGACY_PHASE3_KEY);
        window.localStorage.removeItem(LEGACY_CAPSTONE_KEY);
      } catch {
        storageAvailable = false;
      }
    }
    refreshUi();
    document.dispatchEvent(new CustomEvent("qbitsonly:progress-reset"));
  }

  function bindControls() {
    document.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const toggle = target.closest("[data-progress-toggle]");
      if (toggle) {
        const itemId = toggle.dataset.progressToggle || "";
        if (!validCoreItems.has(itemId)) return;
        const state = readState();
        setItemCompletion(itemId, !state.completed.includes(itemId));
        return;
      }

      if (target.closest("[data-reset-learning]")) {
        resetProgress();
        return;
      }

      const learningLink = target.closest('a[href^="#"]');
      if (learningLink) {
        const itemId = hashItems.get(learningLink.hash);
        if (itemId) recordLastItem(itemId);
      }

      if (target.closest("[data-complete-module]")) {
        window.setTimeout(refreshUi, 0);
      }
    });

    document.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      const stepId = target.dataset.progressStep || "";
      if (validChecklistIds.has(stepId))
        updateChecklist(stepId, target.checked);
    });

    window.addEventListener("hashchange", () => {
      const itemId = hashItems.get(window.location.hash);
      if (itemId) recordLastItem(itemId);
      refreshUi();
    });

    window.addEventListener("storage", (event) => {
      if (
        event.key === STORAGE_KEY ||
        event.key === LEGACY_PHASE3_KEY ||
        event.key === LEGACY_CAPSTONE_KEY
      ) {
        refreshUi();
      }
    });
  }

  function initialize() {
    storageAvailable = detectStorage();
    const currentItem = itemFromCurrentLocation();
    createLessonCompletionPanel(currentItem);
    bindControls();
    if (currentItem) recordLastItem(currentItem);
    refreshUi();
    document.documentElement.classList.add("progress-enhanced");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();

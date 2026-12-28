(function () {
  "use strict";

  const MODULE_IDS = Object.freeze([
    "3.0",
    "3.1",
    "3.2",
    "3.3",
    "3.4",
    "3.5",
    "3.6",
    "3.7",
    "capstone",
  ]);
  const PROGRESS_KEY = "qbitsonly-phase3-progress-v1";
  const CAPSTONE_KEY = "qbitsonly-phase3-capstone-v1";
  const memoryStorage = Object.create(null);
  const memoryOnlyKeys = new Set();
  const CAPSTONE_STEP_LABELS = Object.freeze([
    "Selected, configured and described the preset circuit.",
    "Recorded the ideal distribution.",
    "Stated the noise model and rate.",
    "Compared the noisy distribution with ideal.",
    "Evaluated the mitigation or detection method.",
    "Used the exact classical calculation as a baseline.",
    "Wrote a limitations statement.",
  ]);

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function query(root, selector) {
    return root.querySelector(selector);
  }

  function queryAll(root, selector) {
    return Array.from(root.querySelectorAll(selector));
  }

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
      element.className = className;
    }
    if (text !== undefined) {
      element.textContent = String(text);
    }
    return element;
  }

  function setText(element, value) {
    if (element) {
      element.textContent = String(value);
    }
  }

  function numericValue(input, minimum, maximum, integer) {
    if (!input) {
      throw new Error("A required numeric control is missing.");
    }

    const raw = input.value.trim();
    const numericPattern = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;
    if (!numericPattern.test(raw)) {
      throw new Error(
        input.labels && input.labels[0]
          ? input.labels[0].textContent + " must be a number."
          : "Enter a valid number.",
      );
    }

    const value = Number(raw);
    if (!Number.isFinite(value) || value < minimum || value > maximum) {
      throw new Error(
        input.labels && input.labels[0]
          ? input.labels[0].textContent +
            " must be between " +
            minimum +
            " and " +
            maximum +
            "."
          : "A number is outside its allowed range.",
      );
    }
    if (integer && !Number.isInteger(value)) {
      throw new Error(
        input.labels && input.labels[0]
          ? input.labels[0].textContent + " must be a whole number."
          : "Enter a whole number.",
      );
    }
    return value;
  }

  function makeRng(seed) {
    let state = Number(seed) >>> 0 || 0x6d2b79f5;
    return function () {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function normalizeProbabilities(probabilities) {
    const safe = probabilities.map(function (value) {
      return Number.isFinite(value) && value > 0 ? value : 0;
    });
    const total = safe.reduce(function (sum, value) {
      return sum + value;
    }, 0);
    if (total <= 0) {
      throw new Error("The probability model produced no valid outcomes.");
    }
    return safe.map(function (value) {
      return value / total;
    });
  }

  function sampleDistribution(labels, probabilities, shots, rng) {
    const normalized = normalizeProbabilities(probabilities);
    const counts = new Map();
    labels.forEach(function (label) {
      counts.set(label, 0);
    });

    for (let shot = 0; shot < shots; shot += 1) {
      const draw = rng();
      let cumulative = 0;
      let selected = labels.length - 1;
      for (let index = 0; index < normalized.length; index += 1) {
        cumulative += normalized[index];
        if (draw < cumulative) {
          selected = index;
          break;
        }
      }
      const label = labels[selected];
      counts.set(label, counts.get(label) + 1);
    }
    return counts;
  }

  function totalVariation(left, right) {
    let total = 0;
    for (let index = 0; index < left.length; index += 1) {
      total += Math.abs(left[index] - right[index]);
    }
    return 0.5 * total;
  }

  function appendMetrics(parent, metrics) {
    const grid = createElement("div", "p3-output-grid");
    metrics.forEach(function (metric) {
      const card = createElement("div", "p3-metric");
      card.appendChild(createElement("span", "", metric.label));
      card.appendChild(createElement("strong", "", metric.value));
      grid.appendChild(card);
    });
    parent.appendChild(grid);
  }

  function appendHistogram(parent, title, labels, counts, shots, series) {
    const heading = createElement("h4", "", title);
    parent.appendChild(heading);
    const histogram = createElement("div", "p3-histogram");
    labels.forEach(function (label) {
      const count =
        counts instanceof Map ? counts.get(label) || 0 : counts[label] || 0;
      const fraction = shots > 0 ? count / shots : 0;
      const row = createElement("div", "p3-bar-row");
      row.appendChild(createElement("span", "p3-bar-label", label));
      const track = createElement("span", "p3-bar-track");
      const fill = createElement("span", "p3-bar-fill");
      fill.dataset.series = series || "ideal";
      fill.style.width = (fraction * 100).toFixed(2) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      const displayedCount = Number.isInteger(count)
        ? String(count)
        : count.toFixed(1);
      row.appendChild(
        createElement(
          "span",
          "p3-bar-value",
          displayedCount + " · " + (fraction * 100).toFixed(1) + "%",
        ),
      );
      histogram.appendChild(row);
    });
    parent.appendChild(histogram);
  }

  function showError(output, error) {
    output.replaceChildren();
    const message = createElement(
      "p",
      "p3-error",
      error instanceof Error ? error.message : String(error),
    );
    message.setAttribute("role", "alert");
    output.appendChild(message);
    output.focus();
  }

  function safeStorageRead(key) {
    try {
      const stored = localStorage.getItem(key);
      if (stored !== null) {
        memoryOnlyKeys.delete(key);
        delete memoryStorage[key];
        return stored;
      }
      if (!memoryOnlyKeys.has(key)) return null;
    } catch (error) {
      memoryOnlyKeys.add(key);
    }
    return Object.hasOwn(memoryStorage, key) ? memoryStorage[key] : null;
  }

  function safeStorageWrite(key, value) {
    try {
      localStorage.setItem(key, value);
      memoryOnlyKeys.delete(key);
      delete memoryStorage[key];
      return true;
    } catch (error) {
      memoryOnlyKeys.add(key);
      memoryStorage[key] = value;
      return false;
    }
  }

  function readCompletedModules() {
    const raw = safeStorageRead(PROGRESS_KEY);
    if (!raw) {
      return new Set();
    }
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return new Set();
      }
      return new Set(
        parsed.filter(function (value) {
          return typeof value === "string" && MODULE_IDS.includes(value);
        }),
      );
    } catch (error) {
      return new Set();
    }
  }

  function writeCompletedModules(completed) {
    const valid = MODULE_IDS.filter(function (moduleId) {
      return completed.has(moduleId);
    });
    safeStorageWrite(PROGRESS_KEY, JSON.stringify(valid));
  }

  function updateProgressUi() {
    const completed = readCompletedModules();
    queryAll(document, "[data-progress-module]").forEach(function (card) {
      const moduleId = card.dataset.progressModule;
      const isComplete = completed.has(moduleId);
      card.dataset.complete = String(isComplete);
      const status = query(card, '[data-role="status"]');
      setText(status, isComplete ? "Completed" : "Not completed");
    });

    queryAll(document, "[data-complete-module]").forEach(function (button) {
      const moduleId = button.dataset.completeModule;
      const isComplete = completed.has(moduleId);
      button.setAttribute("aria-pressed", String(isComplete));
      button.textContent = isComplete
        ? "Completed ✓ (undo)"
        : "Mark module complete";
    });

    const count = completed.size;
    queryAll(document, '[data-role="progress-count"]').forEach(
      function (element) {
        element.textContent = count + " of " + MODULE_IDS.length + " complete";
      },
    );
    queryAll(document, '[data-role="progress-fill"]').forEach(
      function (element) {
        element.style.width =
          ((count / MODULE_IDS.length) * 100).toFixed(1) + "%";
        const progressbar = element.parentElement;
        if (progressbar && progressbar.getAttribute("role") === "progressbar") {
          progressbar.setAttribute("aria-valuenow", String(count));
          progressbar.setAttribute(
            "aria-valuetext",
            count + " of " + MODULE_IDS.length + " modules complete",
          );
        }
      },
    );
  }

  function initCommonUi() {
    document.body.dataset.navEnhanced = "true";
    const navToggle = query(document, "[data-nav-toggle]");
    const nav = query(document, "[data-phase3-nav]");
    if (navToggle && nav) {
      function closeNavigation(returnFocus) {
        nav.dataset.open = "false";
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.textContent = "Menu";
        if (returnFocus) {
          navToggle.focus();
        }
      }

      navToggle.addEventListener("click", function () {
        const open = nav.dataset.open !== "true";
        nav.dataset.open = String(open);
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.textContent = open ? "Close" : "Menu";
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && nav.dataset.open === "true") {
          closeNavigation(true);
        }
      });
    }

    queryAll(document, "[data-complete-module]").forEach(function (button) {
      button.addEventListener("click", function () {
        const moduleId = button.dataset.completeModule;
        if (!MODULE_IDS.includes(moduleId)) {
          return;
        }
        const completed = readCompletedModules();
        if (completed.has(moduleId)) {
          completed.delete(moduleId);
        } else {
          completed.add(moduleId);
        }
        writeCompletedModules(completed);
        updateProgressUi();
      });
    });

    updateProgressUi();
  }

  function initIdealNoisyLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    function execute() {
      try {
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          10000,
          true,
        );
        const noise = numericValue(
          query(root, '[data-field="noise"]'),
          0,
          0.5,
          false,
        );
        const seed = numericValue(
          query(root, '[data-field="seed"]'),
          1,
          4294967295,
          true,
        );
        const labels = ["00", "01", "10", "11"];
        const ideal = [0.5, 0, 0, 0.5];
        const noisy = ideal.map(function (probability) {
          return probability * (1 - noise) + 0.25 * noise;
        });
        const idealCounts = sampleDistribution(
          labels,
          ideal,
          shots,
          makeRng(seed),
        );
        const noisyCounts = sampleDistribution(
          labels,
          noisy,
          shots,
          makeRng(seed + 101),
        );

        output.replaceChildren();
        appendMetrics(output, [
          { label: "Shots", value: String(shots) },
          { label: "Toy noise mix", value: (noise * 100).toFixed(1) + "%" },
          {
            label: "Exact distribution distance",
            value: totalVariation(ideal, noisy).toFixed(3),
          },
        ]);
        appendHistogram(
          output,
          "Ideal Bell-state samples",
          labels,
          idealCounts,
          shots,
          "ideal",
        );
        appendHistogram(
          output,
          "Noisy samples",
          labels,
          noisyCounts,
          shots,
          "noisy",
        );
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "This browser model mixes the ideal distribution with uniform outcomes. It illustrates finite shots and degradation, but it is not a hardware noise model.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", execute);
    execute();
  }

  function noiseExperimentProbabilities(
    prepared,
    basis,
    bitFlip,
    phaseFlip,
    depolarizing,
    gateError,
    readout,
  ) {
    let x = prepared === "plus" ? 1 : 0;
    let z = prepared === "zero" ? 1 : 0;

    // Independent Pauli flips shrink the affected Bloch component by (1 - 2p).
    // The toy depolarizing channel assigns p/3 to X, Y and Z, hence (1 - 4p/3).
    z *= 1 - 2 * bitFlip;
    x *= 1 - 2 * phaseFlip;
    const depolarizingShrink =
      (1 - (4 * depolarizing) / 3) * (1 - (4 * gateError) / 3);
    x *= depolarizingShrink;
    z *= depolarizingShrink;
    let expectation = basis === "x" ? x : z;
    expectation *= 1 - 2 * readout;
    expectation = clamp(expectation, -1, 1);

    const idealExpectation =
      basis === "x"
        ? prepared === "plus"
          ? 1
          : 0
        : prepared === "zero"
          ? 1
          : 0;
    return {
      ideal: [(1 + idealExpectation) / 2, (1 - idealExpectation) / 2],
      noisy: [(1 + expectation) / 2, (1 - expectation) / 2],
      expectation: expectation,
    };
  }

  function initNoiseLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    function execute() {
      try {
        const prepared = query(root, '[data-field="prepared"]').value;
        const basis = query(root, '[data-field="basis"]').value;
        if (
          !["zero", "plus"].includes(prepared) ||
          !["z", "x"].includes(basis)
        ) {
          throw new Error("Choose a supported state and measurement basis.");
        }
        const bitFlip = numericValue(
          query(root, '[data-field="bit"]'),
          0,
          0.5,
          false,
        );
        const phaseFlip = numericValue(
          query(root, '[data-field="phase"]'),
          0,
          0.5,
          false,
        );
        const depolarizing = numericValue(
          query(root, '[data-field="depolarizing"]'),
          0,
          0.5,
          false,
        );
        const gateError = numericValue(
          query(root, '[data-field="gate"]'),
          0,
          0.25,
          false,
        );
        const readout = numericValue(
          query(root, '[data-field="readout"]'),
          0,
          0.5,
          false,
        );
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          10000,
          true,
        );
        const result = noiseExperimentProbabilities(
          prepared,
          basis,
          bitFlip,
          phaseFlip,
          depolarizing,
          gateError,
          readout,
        );
        const labels = basis === "x" ? ["+", "−"] : ["0", "1"];
        const idealCounts = sampleDistribution(
          labels,
          result.ideal,
          shots,
          makeRng(3101 + shots),
        );
        const noisyCounts = sampleDistribution(
          labels,
          result.noisy,
          shots,
          makeRng(9109 + shots),
        );

        output.replaceChildren();
        appendMetrics(output, [
          {
            label: "Measured expectation",
            value: result.expectation.toFixed(3),
          },
          {
            label: "P(" + labels[0] + ")",
            value: (result.noisy[0] * 100).toFixed(1) + "%",
          },
          {
            label: "Exact distance from ideal",
            value: totalVariation(result.ideal, result.noisy).toFixed(3),
          },
        ]);
        appendHistogram(
          output,
          "Ideal reference",
          labels,
          idealCounts,
          shots,
          "ideal",
        );
        appendHistogram(
          output,
          "Noisy channel samples",
          labels,
          noisyCounts,
          shots,
          "noisy",
        );
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "Pauli channels are applied independently to a single-qubit Bloch vector. The gate-error control uses another toy depolarizing channel. Real errors can be coherent, correlated and time-dependent.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", execute);
    queryAll(root, "input, select").forEach(function (control) {
      control.addEventListener("change", execute);
    });
    execute();
  }

  function repetitionDecode(logicalBit, errorIndex) {
    const encoded = [logicalBit, logicalBit, logicalBit];
    const received = encoded.slice();
    if (errorIndex >= 0 && errorIndex <= 2) {
      received[errorIndex] = received[errorIndex] ^ 1;
    }
    const syndrome = [received[0] ^ received[1], received[1] ^ received[2]];
    const syndromeMap = new Map([
      ["0,0", -1],
      ["1,0", 0],
      ["1,1", 1],
      ["0,1", 2],
    ]);
    const identified = syndromeMap.get(syndrome.join(","));
    const corrected = received.slice();
    if (identified !== undefined && identified >= 0) {
      corrected[identified] = corrected[identified] ^ 1;
    }
    const decoded =
      corrected.reduce(function (sum, bit) {
        return sum + bit;
      }, 0) >= 2
        ? 1
        : 0;
    return {
      encoded: encoded,
      received: received,
      syndrome: syndrome,
      identified: identified,
      corrected: corrected,
      decoded: decoded,
    };
  }

  function appendBitRow(parent, title, bits, errorIndex) {
    parent.appendChild(createElement("h4", "", title));
    const row = createElement("div", "p3-bit-row");
    bits.forEach(function (bit, index) {
      const element = createElement("span", "p3-bit", bit);
      element.dataset.error = String(index === errorIndex);
      element.setAttribute("aria-label", "physical bit " + index + ": " + bit);
      row.appendChild(element);
    });
    parent.appendChild(row);
  }

  function initRepetitionLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    function execute() {
      try {
        const logical = numericValue(
          query(root, '[data-field="logical"]'),
          0,
          1,
          true,
        );
        const error = numericValue(
          query(root, '[data-field="error"]'),
          -1,
          2,
          true,
        );
        const result = repetitionDecode(logical, error);
        output.replaceChildren();
        appendBitRow(output, "Encoded block", result.encoded, -1);
        appendBitRow(output, "After the channel", result.received, error);
        appendMetrics(output, [
          { label: "Syndrome (q0⊕q1, q1⊕q2)", value: result.syndrome.join("") },
          {
            label: "Located error",
            value: result.identified >= 0 ? "q" + result.identified : "none",
          },
          { label: "Decoded logical value", value: String(result.decoded) },
        ]);
        appendBitRow(output, "Corrected block", result.corrected, -1);
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "The syndrome reveals parity without revealing the encoded logical value. This demonstration assumes at most one bit flip and perfect encoding, checks and correction.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", execute);
    queryAll(root, "select").forEach(function (control) {
      control.addEventListener("change", execute);
    });
    execute();
  }

  function faultToleranceEstimate(
    distance,
    logicalQubits,
    cycles,
    physicalError,
    assumedThreshold,
    prefactor,
  ) {
    if (distance < 3 || distance > 31 || distance % 2 === 0) {
      throw new Error(
        "Code distance must be an odd whole number from 3 to 31.",
      );
    }
    const patchData = distance * distance;
    const patchChecks = distance * distance - 1;
    const layoutQubits = logicalQubits * (patchData + patchChecks);
    if (
      !Number.isFinite(physicalError) ||
      !Number.isFinite(assumedThreshold) ||
      physicalError < 0 ||
      assumedThreshold <= 0
    ) {
      throw new Error(
        "Physical error and threshold must be finite, with a non-negative physical error and a positive threshold.",
      );
    }
    const ratio = physicalError / assumedThreshold;
    if (ratio >= 1) {
      throw new Error(
        "This teaching estimate is not applicable at or above the assumed threshold. Lower the physical error or choose a higher scenario threshold, then run it again.",
      );
    }
    const exponent = (distance + 1) / 2;
    const logicalPerCycle = clamp(prefactor * Math.pow(ratio, exponent), 0, 1);
    const opportunities = logicalQubits * cycles;
    // P(at least one failure) for independent, equal-rate opportunities, evaluated
    // with log1p/expm1 so very small logical rates do not disappear to rounding.
    const anyFailure =
      logicalPerCycle >= 1
        ? 1
        : clamp(
            -Math.expm1(opportunities * Math.log1p(-logicalPerCycle)),
            0,
            1,
          );
    return {
      patchData: patchData,
      patchChecks: patchChecks,
      layoutQubits: layoutQubits,
      logicalPerCycle: logicalPerCycle,
      anyFailure: anyFailure,
      belowAssumption: true,
    };
  }

  function scientific(value) {
    if (value === 0) {
      return "0";
    }
    if (value >= 0.001 && value < 1000) {
      return value.toPrecision(3);
    }
    return value.toExponential(2);
  }

  function initFaultToleranceLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    function execute() {
      try {
        const distance = numericValue(
          query(root, '[data-field="distance"]'),
          3,
          31,
          true,
        );
        const logical = numericValue(
          query(root, '[data-field="logical"]'),
          1,
          1000,
          true,
        );
        const cycles = numericValue(
          query(root, '[data-field="cycles"]'),
          1,
          1000000,
          true,
        );
        const physicalPercent = numericValue(
          query(root, '[data-field="physical"]'),
          0.001,
          10,
          false,
        );
        const thresholdPercent = numericValue(
          query(root, '[data-field="threshold"]'),
          0.001,
          10,
          false,
        );
        const prefactor = numericValue(
          query(root, '[data-field="prefactor"]'),
          0.000001,
          1,
          false,
        );
        const result = faultToleranceEstimate(
          distance,
          logical,
          cycles,
          physicalPercent / 100,
          thresholdPercent / 100,
          prefactor,
        );
        output.replaceChildren();
        appendMetrics(output, [
          {
            label: "Data sites / patch",
            value: result.patchData.toLocaleString(),
          },
          {
            label: "Check sites / patch",
            value: result.patchChecks.toLocaleString(),
          },
          {
            label: "Toy patch sites total",
            value: result.layoutQubits.toLocaleString(),
          },
          {
            label: "Toy logical error / cycle",
            value: scientific(result.logicalPerCycle),
          },
          {
            label: "Toy chance of ≥1 failure",
            value: (result.anyFailure * 100).toPrecision(3) + "%",
          },
          {
            label: "Below chosen threshold?",
            value: result.belowAssumption ? "yes" : "no",
          },
        ]);
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "Illustration only: 2d²−1 counts an idealized data-and-check layout per patch. It omits routing, boundaries, spare qubits, decoders, factories, logical operations and correlated noise. The cumulative failure calculation assumes independent, identical opportunities. The scaling law and threshold are assumptions you control—not a hardware forecast or universal ratio.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", execute);
    execute();
  }

  function vqeEnergy(thetaRadians) {
    // For H = -Z - 0.5X and Ry(theta)|0>, <Z> = cos(theta), <X> = sin(theta).
    return -Math.cos(thetaRadians) - 0.5 * Math.sin(thetaRadians);
  }

  function drawEnergyPlot(root, theta) {
    const svg = query(root, '[data-role="energy-plot"]');
    if (!svg) {
      return;
    }
    const path = query(svg, "path");
    const marker = query(svg, "circle");
    const width = 600;
    const height = 260;
    const padding = 28;
    const minimum = -1.2;
    const maximum = 1.2;
    const points = [];
    for (let index = 0; index <= 180; index += 1) {
      const angle = (index / 180) * Math.PI * 2;
      const x = padding + (index / 180) * (width - 2 * padding);
      const y =
        padding +
        ((maximum - vqeEnergy(angle)) / (maximum - minimum)) *
          (height - 2 * padding);
      points.push(
        (index === 0 ? "M " : "L ") + x.toFixed(2) + " " + y.toFixed(2),
      );
    }
    path.setAttribute("d", points.join(" "));
    const normalizedTheta =
      ((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const markerX =
      padding + (normalizedTheta / (2 * Math.PI)) * (width - 2 * padding);
    const markerY =
      padding +
      ((maximum - vqeEnergy(normalizedTheta)) / (maximum - minimum)) *
        (height - 2 * padding);
    marker.setAttribute("cx", markerX.toFixed(2));
    marker.setAttribute("cy", markerY.toFixed(2));
  }

  function samplePauli(expectation, shots, rng) {
    let plus = 0;
    const probabilityPlus = (1 + expectation) / 2;
    for (let shot = 0; shot < shots; shot += 1) {
      if (rng() < probabilityPlus) {
        plus += 1;
      }
    }
    return (2 * plus - shots) / shots;
  }

  function initVqeLab(root) {
    const output = query(root, '[data-role="output"]');
    const thetaInput = query(root, '[data-field="theta"]');
    const run = query(root, '[data-action="measure"]');
    const optimize = query(root, '[data-action="optimize"]');
    if (!output || !thetaInput || !run || !optimize) {
      return;
    }

    function execute(useSamples) {
      try {
        const thetaDegrees = numericValue(thetaInput, 0, 360, false);
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          20000,
          true,
        );
        const theta = (thetaDegrees * Math.PI) / 180;
        const z = Math.cos(theta);
        const x = Math.sin(theta);
        const exact = vqeEnergy(theta);
        const rng = makeRng(7001 + Math.round(thetaDegrees * 10) + shots);
        const sampledZ = useSamples ? samplePauli(z, shots, rng) : z;
        const sampledX = useSamples ? samplePauli(x, shots, rng) : x;
        const measured = -sampledZ - 0.5 * sampledX;
        const ground = -Math.sqrt(1.25);

        output.replaceChildren();
        appendMetrics(output, [
          { label: "θ", value: thetaDegrees.toFixed(1) + "°" },
          { label: "Exact ⟨Z⟩", value: z.toFixed(4) },
          { label: "Exact ⟨X⟩", value: x.toFixed(4) },
          { label: "Exact energy", value: exact.toFixed(5) },
          {
            label: useSamples ? "Shot estimate" : "Exact preview energy",
            value: measured.toFixed(5),
          },
          { label: "True ground energy", value: ground.toFixed(5) },
        ]);
        drawEnergyPlot(root, theta);
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "Toy model: H = −Z − 0.5X and |ψ(θ)⟩ = Ry(θ)|0⟩. Separate finite-shot estimates of X and Z create sampling error; this is not a molecular chemistry calculation.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", function () {
      execute(true);
    });
    optimize.addEventListener("click", function () {
      let bestDegrees = 0;
      let bestEnergy = Infinity;
      for (let degrees = 0; degrees <= 360; degrees += 1) {
        const energy = vqeEnergy((degrees * Math.PI) / 180);
        if (energy < bestEnergy) {
          bestEnergy = energy;
          bestDegrees = degrees;
        }
      }
      thetaInput.value = String(bestDegrees);
      execute(false);
    });
    thetaInput.addEventListener("input", function () {
      execute(false);
    });
    execute(false);
  }

  const MAXCUT_EDGES = Object.freeze([
    Object.freeze([0, 1]),
    Object.freeze([1, 2]),
    Object.freeze([2, 3]),
    Object.freeze([3, 0]),
    Object.freeze([0, 2]),
  ]);

  function cutValue(index, edges) {
    return edges.reduce(function (total, edge) {
      const left = (index >> edge[0]) & 1;
      const right = (index >> edge[1]) & 1;
      return total + (left !== right ? 1 : 0);
    }, 0);
  }

  function bitString(index, qubits) {
    return index.toString(2).padStart(qubits, "0");
  }

  function qaoaDistribution(gamma, beta) {
    const states = 16;
    const real = new Float64Array(states);
    const imaginary = new Float64Array(states);
    const uniform = 1 / Math.sqrt(states);

    // Apply the diagonal cost phase e^(-i gamma C(z)) to the uniform superposition.
    for (let state = 0; state < states; state += 1) {
      const phase = -gamma * cutValue(state, MAXCUT_EDGES);
      real[state] = uniform * Math.cos(phase);
      imaginary[state] = uniform * Math.sin(phase);
    }

    const cosine = Math.cos(beta);
    const sine = Math.sin(beta);
    // Each e^(-i beta X) mixes amplitude pairs that differ in one bit. Integer bit
    // q indexes 2^q; displayed strings therefore read q3 q2 q1 q0 from left to right.
    for (let qubit = 0; qubit < 4; qubit += 1) {
      const mask = 1 << qubit;
      for (let state = 0; state < states; state += 1) {
        if ((state & mask) !== 0) {
          continue;
        }
        const paired = state | mask;
        const aReal = real[state];
        const aImag = imaginary[state];
        const bReal = real[paired];
        const bImag = imaginary[paired];
        real[state] = cosine * aReal + sine * bImag;
        imaginary[state] = cosine * aImag - sine * bReal;
        real[paired] = cosine * bReal + sine * aImag;
        imaginary[paired] = cosine * bImag - sine * aReal;
      }
    }

    const probabilities = [];
    for (let state = 0; state < states; state += 1) {
      probabilities.push(
        real[state] * real[state] + imaginary[state] * imaginary[state],
      );
    }
    return normalizeProbabilities(probabilities);
  }

  function qaoaExpectedCut(probabilities) {
    if (!probabilities || probabilities.length !== 16) {
      throw new Error("QAOA probabilities must contain all 16 basis states.");
    }
    return probabilities.reduce(function (sum, probability, index) {
      return sum + probability * cutValue(index, MAXCUT_EDGES);
    }, 0);
  }

  function updateGraph(root, partitionIndex) {
    queryAll(root, "[data-node]").forEach(function (node) {
      const index = Number(node.dataset.node);
      node.dataset.partition = String((partitionIndex >> index) & 1);
    });
    queryAll(root, "[data-edge]").forEach(function (line) {
      const parts = line.dataset.edge.split("-").map(Number);
      const isCut =
        ((partitionIndex >> parts[0]) & 1) !==
        ((partitionIndex >> parts[1]) & 1);
      line.dataset.cut = String(isCut);
    });
    queryAll(root, "[data-node-button]").forEach(function (button) {
      const index = Number(button.dataset.nodeButton);
      button.setAttribute(
        "aria-pressed",
        String(Boolean((partitionIndex >> index) & 1)),
      );
    });
  }

  function initQaoaLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }
    let candidate = 0;

    function execute() {
      try {
        const gamma = numericValue(
          query(root, '[data-field="gamma"]'),
          0,
          6.2832,
          false,
        );
        const beta = numericValue(
          query(root, '[data-field="beta"]'),
          0,
          3.1416,
          false,
        );
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          10000,
          true,
        );
        const probabilities = qaoaDistribution(gamma, beta);
        const labels = probabilities.map(function (_, index) {
          return bitString(index, 4);
        });
        const counts = sampleDistribution(
          labels,
          probabilities,
          shots,
          makeRng(5107 + shots),
        );
        const expected = qaoaExpectedCut(probabilities);
        const classicalValues = probabilities.map(function (_, index) {
          return cutValue(index, MAXCUT_EDGES);
        });
        const optimum = Math.max.apply(null, classicalValues);
        const bestSampled = labels.slice().sort(function (left, right) {
          return (counts.get(right) || 0) - (counts.get(left) || 0);
        })[0];
        const topLabels = labels
          .slice()
          .sort(function (left, right) {
            return (counts.get(right) || 0) - (counts.get(left) || 0);
          })
          .slice(0, 6);

        output.replaceChildren();
        appendMetrics(output, [
          {
            label: "Your candidate cut",
            value:
              cutValue(candidate, MAXCUT_EDGES) + " / " + MAXCUT_EDGES.length,
          },
          {
            label: "Brute-force optimum",
            value: optimum + " / " + MAXCUT_EDGES.length,
          },
          { label: "QAOA expected cut", value: expected.toFixed(3) },
          { label: "Most sampled string", value: bestSampled },
          {
            label: "Its cut value",
            value: String(cutValue(parseInt(bestSampled, 2), MAXCUT_EDGES)),
          },
          {
            label: "Approximation ratio (expectation)",
            value: (expected / optimum).toFixed(3),
          },
        ]);
        appendHistogram(
          output,
          "Six most frequent p = 1 outcomes",
          topLabels,
          counts,
          shots,
          "noisy",
        );
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "This is an exact four-qubit statevector calculation of one QAOA layer, then finite-shot sampling. Bitstrings are displayed as q3q2q1q0, with q0 on the right. The angles are not optimized automatically. Brute force checks all 16 strings and is the appropriate baseline at this size.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    queryAll(root, "[data-node-button]").forEach(function (button) {
      button.addEventListener("click", function () {
        const node = Number(button.dataset.nodeButton);
        if (!Number.isInteger(node) || node < 0 || node > 3) {
          return;
        }
        candidate ^= 1 << node;
        updateGraph(root, candidate);
        execute();
      });
    });
    run.addEventListener("click", execute);
    queryAll(root, "input").forEach(function (control) {
      control.addEventListener("change", execute);
    });
    updateGraph(root, candidate);
    execute();
  }

  const QML_DATA = Object.freeze([
    Object.freeze({ x: -0.85, y: -0.2, label: 0 }),
    Object.freeze({ x: -0.65, y: 0.15, label: 0 }),
    Object.freeze({ x: -0.35, y: -0.65, label: 0 }),
    Object.freeze({ x: -0.1, y: -0.75, label: 0 }),
    Object.freeze({ x: 0.85, y: 0.2, label: 1 }),
    Object.freeze({ x: 0.65, y: -0.15, label: 1 }),
    Object.freeze({ x: 0.35, y: 0.65, label: 1 }),
    Object.freeze({ x: 0.1, y: 0.75, label: 1 }),
  ]);

  function multiplyComplex(leftReal, leftImag, rightReal, rightImag) {
    return [
      leftReal * rightReal - leftImag * rightImag,
      leftReal * rightImag + leftImag * rightReal,
    ];
  }

  function featureState(x, y) {
    const thetaX = ((x + 1) * Math.PI) / 2;
    const thetaY = ((y + 1) * Math.PI) / 2;
    const xAmplitudes = [Math.cos(thetaX / 2), Math.sin(thetaX / 2)];
    const yAmplitudes = [Math.cos(thetaY / 2), Math.sin(thetaY / 2)];
    const phase = (Math.PI * x * y) / 2;
    const real = [];
    const imaginary = [];
    for (let state = 0; state < 4; state += 1) {
      const q0 = state & 1;
      const q1 = (state >> 1) & 1;
      const base = xAmplitudes[q0] * yAmplitudes[q1];
      const paritySign = q0 === q1 ? -1 : 1;
      const angle = paritySign * phase;
      real.push(base * Math.cos(angle));
      imaginary.push(base * Math.sin(angle));
    }
    return { real: real, imaginary: imaginary };
  }

  function stateKernel(left, right) {
    let real = 0;
    let imaginary = 0;
    for (let index = 0; index < left.real.length; index += 1) {
      const product = multiplyComplex(
        left.real[index],
        -left.imaginary[index],
        right.real[index],
        right.imaginary[index],
      );
      real += product[0];
      imaginary += product[1];
    }
    // Fidelity kernel K(x,y) = |<phi(x)|phi(y)>|^2 for normalized feature states.
    return clamp(real * real + imaginary * imaginary, 0, 1);
  }

  function qmlPredict(x, y, omitIndex) {
    const queryState = featureState(x, y);
    const scores = [0, 0];
    const counts = [0, 0];
    QML_DATA.forEach(function (point, index) {
      if (index === omitIndex) {
        return;
      }
      scores[point.label] += stateKernel(
        queryState,
        featureState(point.x, point.y),
      );
      counts[point.label] += 1;
    });
    scores[0] /= counts[0] || 1;
    scores[1] /= counts[1] || 1;
    return { label: scores[1] > scores[0] ? 1 : 0, scores: scores };
  }

  function classicalPredict(x, y, omitIndex) {
    const centroids = [
      [0, 0, 0],
      [0, 0, 0],
    ];
    QML_DATA.forEach(function (point, index) {
      if (index === omitIndex) {
        return;
      }
      centroids[point.label][0] += point.x;
      centroids[point.label][1] += point.y;
      centroids[point.label][2] += 1;
    });
    const distances = centroids.map(function (centroid) {
      const divisor = centroid[2] || 1;
      const dx = x - centroid[0] / divisor;
      const dy = y - centroid[1] / divisor;
      return Math.sqrt(dx * dx + dy * dy);
    });
    return { label: distances[1] < distances[0] ? 1 : 0, distances: distances };
  }

  function leaveOneOutAccuracy(predictor) {
    let correct = 0;
    QML_DATA.forEach(function (point, index) {
      if (predictor(point.x, point.y, index).label === point.label) {
        correct += 1;
      }
    });
    return correct / QML_DATA.length;
  }

  function initQmlLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    function execute() {
      try {
        const x = numericValue(query(root, '[data-field="x"]'), -1, 1, false);
        const y = numericValue(query(root, '[data-field="y"]'), -1, 1, false);
        const quantum = qmlPredict(x, y, -1);
        const classical = classicalPredict(x, y, -1);
        const quantumAccuracy = leaveOneOutAccuracy(qmlPredict);
        const classicalAccuracy = leaveOneOutAccuracy(classicalPredict);

        output.replaceChildren();
        appendMetrics(output, [
          {
            label: "Query point",
            value: "(" + x.toFixed(2) + ", " + y.toFixed(2) + ")",
          },
          { label: "Quantum-kernel vote", value: "class " + quantum.label },
          {
            label: "Kernel class-0 score",
            value: quantum.scores[0].toFixed(3),
          },
          {
            label: "Kernel class-1 score",
            value: quantum.scores[1].toFixed(3),
          },
          { label: "Classical centroid", value: "class " + classical.label },
          {
            label: "Kernel leave-one-out",
            value: (quantumAccuracy * 100).toFixed(0) + "%",
          },
          {
            label: "Classical leave-one-out",
            value: (classicalAccuracy * 100).toFixed(0) + "%",
          },
        ]);
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "The “quantum” score exactly simulates overlaps of a two-qubit feature map; no quantum hardware is used. The centroid model is a deliberately simple but honest baseline. This tiny hand-built dataset cannot establish a practical advantage.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    }

    run.addEventListener("click", execute);
    queryAll(root, "input").forEach(function (control) {
      control.addEventListener("input", execute);
    });
    execute();
  }

  function parseCircuit(program, qubits) {
    if (typeof program !== "string" || program.length > 2000) {
      throw new Error("Circuit text must contain at most 2,000 characters.");
    }
    const lines = program
      .split(/\r?\n/)
      .map(function (line) {
        return line.trim();
      })
      .filter(Boolean);
    if (lines.length === 0 || lines.length > 50) {
      throw new Error("Enter between 1 and 50 circuit instructions.");
    }
    const operations = [];
    let measured = false;
    lines.forEach(function (line, lineIndex) {
      const tokens = line.toUpperCase().split(/\s+/);
      const gate = tokens[0];
      if (measured) {
        throw new Error(
          "Line " + (lineIndex + 1) + ": gates cannot follow M ALL.",
        );
      }
      if (gate === "M" && tokens.length === 2 && tokens[1] === "ALL") {
        measured = true;
        operations.push({ gate: "M", qubits: [] });
        return;
      }
      if (
        (gate === "H" || gate === "X") &&
        tokens.length === 2 &&
        /^\d+$/.test(tokens[1])
      ) {
        const target = Number(tokens[1]);
        if (target >= qubits) {
          throw new Error(
            "Line " +
              (lineIndex + 1) +
              ": qubit index is outside 0…" +
              (qubits - 1) +
              ".",
          );
        }
        operations.push({ gate: gate, qubits: [target] });
        return;
      }
      if (
        gate === "CX" &&
        tokens.length === 3 &&
        /^\d+$/.test(tokens[1]) &&
        /^\d+$/.test(tokens[2])
      ) {
        const control = Number(tokens[1]);
        const target = Number(tokens[2]);
        if (control >= qubits || target >= qubits || control === target) {
          throw new Error(
            "Line " +
              (lineIndex + 1) +
              ": CX needs two distinct qubits in range.",
          );
        }
        operations.push({ gate: gate, qubits: [control, target] });
        return;
      }
      throw new Error(
        "Line " +
          (lineIndex + 1) +
          ": use only H q, X q, CX control target, or M ALL.",
      );
    });
    return { operations: operations, measured: measured };
  }

  function applyH(real, imaginary, qubit) {
    const mask = 1 << qubit;
    const inverseRootTwo = 1 / Math.sqrt(2);
    for (let state = 0; state < real.length; state += 1) {
      if ((state & mask) !== 0) {
        continue;
      }
      const paired = state | mask;
      const aReal = real[state];
      const aImag = imaginary[state];
      const bReal = real[paired];
      const bImag = imaginary[paired];
      real[state] = (aReal + bReal) * inverseRootTwo;
      imaginary[state] = (aImag + bImag) * inverseRootTwo;
      real[paired] = (aReal - bReal) * inverseRootTwo;
      imaginary[paired] = (aImag - bImag) * inverseRootTwo;
    }
  }

  function applyX(real, imaginary, qubit) {
    const mask = 1 << qubit;
    for (let state = 0; state < real.length; state += 1) {
      if ((state & mask) !== 0) {
        continue;
      }
      const paired = state | mask;
      const realValue = real[state];
      const imaginaryValue = imaginary[state];
      real[state] = real[paired];
      imaginary[state] = imaginary[paired];
      real[paired] = realValue;
      imaginary[paired] = imaginaryValue;
    }
  }

  function applyCx(real, imaginary, control, target) {
    const controlMask = 1 << control;
    const targetMask = 1 << target;
    for (let state = 0; state < real.length; state += 1) {
      if ((state & controlMask) === 0 || (state & targetMask) !== 0) {
        continue;
      }
      const paired = state | targetMask;
      const realValue = real[state];
      const imaginaryValue = imaginary[state];
      real[state] = real[paired];
      imaginary[state] = imaginary[paired];
      real[paired] = realValue;
      imaginary[paired] = imaginaryValue;
    }
  }

  function calculateCircuitDepth(operations, qubits) {
    const levels = new Array(qubits).fill(0);
    operations.forEach(function (operation) {
      if (operation.gate === "M") {
        const measurementLevel = Math.max.apply(null, levels) + 1;
        for (let index = 0; index < levels.length; index += 1) {
          levels[index] = measurementLevel;
        }
        return;
      }
      const level =
        Math.max.apply(
          null,
          operation.qubits.map(function (qubit) {
            return levels[qubit];
          }),
        ) + 1;
      operation.qubits.forEach(function (qubit) {
        levels[qubit] = level;
      });
    });
    return Math.max.apply(null, levels);
  }

  function simulateCircuit(operations, qubits) {
    const stateCount = 1 << qubits;
    const real = new Float64Array(stateCount);
    const imaginary = new Float64Array(stateCount);
    real[0] = 1;
    operations.forEach(function (operation) {
      if (operation.gate === "H") {
        applyH(real, imaginary, operation.qubits[0]);
      } else if (operation.gate === "X") {
        applyX(real, imaginary, operation.qubits[0]);
      } else if (operation.gate === "CX") {
        applyCx(real, imaginary, operation.qubits[0], operation.qubits[1]);
      }
    });
    const probabilities = Array.from(real, function (value, index) {
      return value * value + imaginary[index] * imaginary[index];
    });
    return { real: real, imaginary: imaginary, probabilities: probabilities };
  }

  function sampleCircuit(probabilities, qubits, shots, seed, readoutError) {
    const labels = probabilities.map(function (_, index) {
      return bitString(index, qubits);
    });
    const idealSamples = sampleDistribution(
      labels,
      probabilities,
      shots,
      makeRng(seed),
    );
    if (readoutError === 0) {
      return idealSamples;
    }
    const rng = makeRng(seed + 1709);
    const noisy = new Map();
    labels.forEach(function (label) {
      noisy.set(label, 0);
    });
    idealSamples.forEach(function (count, label) {
      for (let sample = 0; sample < count; sample += 1) {
        const bits = label.split("");
        for (let bit = 0; bit < bits.length; bit += 1) {
          if (rng() < readoutError) {
            bits[bit] = bits[bit] === "0" ? "1" : "0";
          }
        }
        const noisyLabel = bits.join("");
        noisy.set(noisyLabel, noisy.get(noisyLabel) + 1);
      }
    });
    return noisy;
  }

  function parseExpected(raw, qubits) {
    if (typeof raw !== "string" || raw.length > 200) {
      throw new Error("Expected outputs must contain at most 200 characters.");
    }
    const values = raw
      .split(",")
      .map(function (value) {
        return value.trim();
      })
      .filter(Boolean);
    if (values.length === 0 || values.length > 16) {
      throw new Error("List 1 to 16 comma-separated expected bitstrings.");
    }
    const pattern = new RegExp("^[01]{" + qubits + "}$");
    values.forEach(function (value) {
      if (!pattern.test(value)) {
        throw new Error(
          "Each expected output must be a " + qubits + "-bit string.",
        );
      }
    });
    return new Set(values);
  }

  function appendAssertions(parent, assertions) {
    const list = createElement("ul", "p3-assertions");
    assertions.forEach(function (assertion) {
      const item = createElement(
        "li",
        "",
        (assertion.pass ? "Pass — " : "Check — ") + assertion.message,
      );
      item.dataset.pass = String(assertion.pass);
      list.appendChild(item);
    });
    parent.appendChild(list);
  }

  function initTestingLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    run.addEventListener("click", function () {
      try {
        const qubits = numericValue(
          query(root, '[data-field="qubits"]'),
          1,
          5,
          true,
        );
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          10000,
          true,
        );
        const seed = numericValue(
          query(root, '[data-field="seed"]'),
          1,
          4294967295,
          true,
        );
        const readout = numericValue(
          query(root, '[data-field="readout"]'),
          0,
          0.5,
          false,
        );
        const depthLimit = numericValue(
          query(root, '[data-field="depth-limit"]'),
          1,
          100,
          true,
        );
        const cxLimit = numericValue(
          query(root, '[data-field="cx-limit"]'),
          0,
          100,
          true,
        );
        const program = query(root, '[data-field="program"]').value;
        const expected = parseExpected(
          query(root, '[data-field="expected"]').value,
          qubits,
        );
        const parsed = parseCircuit(program, qubits);
        const simulation = simulateCircuit(parsed.operations, qubits);
        const depth = calculateCircuitDepth(parsed.operations, qubits);
        const cxCount = parsed.operations.filter(function (operation) {
          return operation.gate === "CX";
        }).length;
        const norm = simulation.probabilities.reduce(function (sum, value) {
          return sum + value;
        }, 0);
        const counts = sampleCircuit(
          simulation.probabilities,
          qubits,
          shots,
          seed,
          readout,
        );
        const unexpected = Array.from(counts.entries()).reduce(function (
          sum,
          entry,
        ) {
          return sum + (expected.has(entry[0]) ? 0 : entry[1]);
        }, 0);
        const labels = Array.from(counts.keys()).sort();

        output.replaceChildren();
        appendMetrics(output, [
          { label: "Qubits", value: String(qubits) },
          { label: "Operations", value: String(parsed.operations.length) },
          { label: "Estimated depth", value: String(depth) },
          { label: "CX count", value: String(cxCount) },
          { label: "State norm", value: norm.toFixed(12) },
          { label: "Unexpected samples", value: unexpected + " / " + shots },
        ]);
        appendAssertions(output, [
          {
            pass: Math.abs(norm - 1) < 1e-10,
            message: "statevector remains normalized",
          },
          { pass: parsed.measured, message: "circuit ends with M ALL" },
          {
            pass: depth <= depthLimit,
            message: "depth " + depth + " ≤ budget " + depthLimit,
          },
          {
            pass: cxCount <= cxLimit,
            message: "CX count " + cxCount + " ≤ budget " + cxLimit,
          },
          {
            pass: unexpected === 0,
            message:
              "all sampled outputs match the expected set under this seeded run",
          },
        ]);
        appendHistogram(
          output,
          "Seeded measurement samples",
          labels,
          counts,
          shots,
          readout > 0 ? "noisy" : "ideal",
        );
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            "The parser accepts only H, X, CX and M ALL; it never evaluates code. Simulation is exact up to five qubits. The optional readout channel can make a strict output assertion fail, illustrating why noise-aware tests need statistical tolerances.",
          ),
        );
      } catch (error) {
        showError(output, error);
      }
    });
    run.click();
  }

  function capstoneDistribution(circuit, errorRate) {
    if (circuit === "x") {
      return {
        labels: ["0", "1"],
        ideal: [0, 1],
        noisy: [errorRate, 1 - errorRate],
      };
    }
    if (circuit === "bell") {
      // Independent symmetric flips of the recorded Z-basis bits leave a Bell
      // sample even after zero or two flips; one flip creates an odd string.
      const evenStay =
        (1 - errorRate) * (1 - errorRate) + errorRate * errorRate;
      const odd = errorRate * (1 - errorRate);
      return {
        labels: ["00", "01", "10", "11"],
        ideal: [0.5, 0, 0, 0.5],
        noisy: [0.5 * evenStay, odd, odd, 0.5 * evenStay],
      };
    }
    throw new Error("Choose a supported capstone circuit.");
  }

  function mitigateCapstone(circuit, labels, rawCounts, shots, errorRate) {
    if (circuit === "x") {
      const observedOne = (rawCounts.get("1") || 0) / shots;
      const denominator = 1 - 2 * errorRate;
      // Invert q_observed = p + (1 - 2p) q_ideal for a known symmetric
      // classical readout-bit flip rate.
      const correctedOne =
        denominator > 0
          ? clamp((observedOne - errorRate) / denominator, 0, 1)
          : observedOne;
      return {
        probabilities: [1 - correctedOne, correctedOne],
        retained: shots,
      };
    }
    if (circuit !== "bell") {
      throw new Error("Choose a supported capstone circuit.");
    }
    // Bell mitigation is detection/postselection only: discard odd parity, renormalize
    // the surviving histogram, and report the sample cost explicitly.
    let retained = 0;
    labels.forEach(function (label) {
      if (label === "00" || label === "11") {
        retained += rawCounts.get(label) || 0;
      }
    });
    const divisor = retained || 1;
    return {
      probabilities: labels.map(function (label) {
        return label === "00" || label === "11"
          ? (rawCounts.get(label) || 0) / divisor
          : 0;
      }),
      retained: retained,
    };
  }

  function escapeMarkdownHtml(text) {
    return (typeof text === "string" ? text : "")
      .slice(0, 800)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function validateCapstoneReportStudy(study) {
    if (!study || typeof study !== "object") {
      throw new Error(
        "Run the capstone comparison before generating a report.",
      );
    }
    if (study.circuit !== "bell" && study.circuit !== "x") {
      throw new Error("The report contains an unsupported circuit.");
    }

    const expectedLabels =
      study.circuit === "bell" ? ["00", "01", "10", "11"] : ["0", "1"];
    if (
      !Array.isArray(study.labels) ||
      study.labels.length !== expectedLabels.length ||
      study.labels.some(function (label, index) {
        return label !== expectedLabels[index];
      })
    ) {
      throw new Error("The report outcome labels are invalid.");
    }

    ["ideal", "rawProbabilities", "mitigatedProbabilities"].forEach(
      function (field) {
        const values = study[field];
        if (
          !Array.isArray(values) ||
          values.length !== expectedLabels.length ||
          values.some(function (value) {
            return !Number.isFinite(value) || value < 0 || value > 1;
          })
        ) {
          throw new Error("The report contains invalid probability data.");
        }
      },
    );
    if (
      !Array.isArray(study.rawCounts) ||
      study.rawCounts.length !== expectedLabels.length ||
      study.rawCounts.some(function (count) {
        return !Number.isInteger(count) || count < 0;
      })
    ) {
      throw new Error("The report contains invalid sampled counts.");
    }

    const validRunSettings =
      Number.isFinite(study.errorRate) &&
      study.errorRate >= 0 &&
      study.errorRate <= 0.45 &&
      Number.isInteger(study.shots) &&
      study.shots >= 100 &&
      study.shots <= 10000 &&
      Number.isInteger(study.seed) &&
      study.seed >= 1 &&
      study.seed <= 4294967295 &&
      Number.isInteger(study.retained) &&
      study.retained >= 0 &&
      study.retained <= study.shots &&
      Number.isFinite(study.rawTvd) &&
      study.rawTvd >= 0 &&
      study.rawTvd <= 1 &&
      Number.isFinite(study.mitigatedTvd) &&
      study.mitigatedTvd >= 0 &&
      study.mitigatedTvd <= 1;
    if (!validRunSettings) {
      throw new Error("The report contains invalid run settings or metrics.");
    }
    if (
      study.rawCounts.reduce(function (total, count) {
        return total + count;
      }, 0) !== study.shots
    ) {
      throw new Error("The sampled counts do not match the shot total.");
    }
  }

  function formatReportDistribution(labels, values, counts) {
    return labels
      .map(function (label, index) {
        const count = counts ? " (" + counts[index] + ")" : "";
        return label + ": " + (values[index] * 100).toFixed(1) + "%" + count;
      })
      .join(", ");
  }

  function buildCapstoneReport(study, completedSteps, limitations) {
    validateCapstoneReportStudy(study);
    const suppliedSteps =
      Array.isArray(completedSteps) || completedSteps instanceof Set
        ? Array.from(completedSteps)
        : [];
    const completed = new Set(
      suppliedSteps.filter(function (step) {
        return typeof step === "string" && /^step-[1-7]$/.test(step);
      }),
    );
    const limitationText = escapeMarkdownHtml(limitations).trim();
    const isBell = study.circuit === "bell";
    const circuitLabel = isBell
      ? "Bell state: H(0), CX(0,1), then Z-basis measurement"
      : "X state: X(0), then Z-basis measurement";
    const mitigation = isBell
      ? "Even-parity postselection; odd outcomes 01 and 10 are discarded."
      : "Symmetric readout-matrix inversion using the stated flip rate.";
    const expectation = isBell
      ? "The ideal model produces 00 and 11 equally; one recorded-bit flip creates an odd outcome."
      : "The ideal model produces outcome 1; a symmetric readout flip can produce 0.";
    const checklist = CAPSTONE_STEP_LABELS.map(function (label, index) {
      const step = "step-" + (index + 1);
      return "- [" + (completed.has(step) ? "x" : " ") + "] " + label;
    });

    return [
      "# QbitsOnly Phase 3 Capstone Report",
      "",
      "> Educational browser simulation; this is not a quantum hardware run.",
      "",
      "## Question",
      "How does the stated symmetric readout model change this circuit's output, and what does the selected mitigation recover or discard?",
      "",
      "## Method",
      "- Circuit: " + circuitLabel,
      "- Shots: " + study.shots,
      "- Sampling seed: " + study.seed,
      "- Noise model: independent symmetric readout-bit flips at " +
        (study.errorRate * 100).toFixed(1) +
        "%.",
      "- Mitigation: " + mitigation,
      "",
      "## Prediction and exact baseline",
      "- Model expectation: " + expectation,
      "- Ideal exact distribution: " +
        formatReportDistribution(study.labels, study.ideal),
      "- Exact classical baseline TVD from ideal: 0.000",
      "",
      "## Results",
      "- Noisy sampled distribution (counts): " +
        formatReportDistribution(
          study.labels,
          study.rawProbabilities,
          study.rawCounts,
        ),
      "- Mitigated distribution: " +
        formatReportDistribution(study.labels, study.mitigatedProbabilities),
      "- Raw TVD from ideal: " + study.rawTvd.toFixed(3),
      "- Mitigated TVD from ideal: " + study.mitigatedTvd.toFixed(3),
      "- Mitigation samples retained: " + study.retained + " / " + study.shots,
      "",
      "## Self-assessment (" + completed.size + " of 7 complete)",
      ...checklist,
      "",
      "## Limitations",
      limitationText ||
        "_No learner-authored limitations statement was supplied._",
      "",
      "## Reproducibility note",
      "Generated locally from the latest in-page run. Re-run with the same circuit, rate, shots and seed to reproduce the sampled counts.",
      "",
    ].join("\n");
  }

  function readCapstoneProgress() {
    const raw = safeStorageRead(CAPSTONE_KEY);
    if (!raw) {
      return new Set();
    }
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return new Set();
      }
      return new Set(
        parsed.filter(function (value) {
          return typeof value === "string" && /^step-[1-7]$/.test(value);
        }),
      );
    } catch (error) {
      return new Set();
    }
  }

  function writeCapstoneProgress(completed) {
    const values = [];
    for (let index = 1; index <= 7; index += 1) {
      const id = "step-" + index;
      if (completed.has(id)) {
        values.push(id);
      }
    }
    safeStorageWrite(CAPSTONE_KEY, JSON.stringify(values));
  }

  function initCapstoneLab(root) {
    const output = query(root, '[data-role="output"]');
    const run = query(root, '[data-action="run"]');
    if (!output || !run) {
      return;
    }

    const generateReport = query(root, '[data-action="generate-report"]');
    const copyReport = query(root, '[data-action="copy-report"]');
    const downloadReport = query(root, '[data-action="download-report"]');
    const reportPreview = query(root, '[data-role="report-preview"]');
    const reportStatus = query(root, '[data-role="report-status"]');
    let latestStudy = null;
    let reportText = "";

    function clearGeneratedReport(message) {
      reportText = "";
      if (reportPreview) {
        reportPreview.textContent = "";
        reportPreview.hidden = true;
      }
      if (copyReport) {
        copyReport.disabled = true;
      }
      if (downloadReport) {
        downloadReport.disabled = true;
      }
      if (message) {
        setText(reportStatus, message);
      }
    }

    function invalidateGeneratedReport(message) {
      if (reportText) {
        clearGeneratedReport(message);
      }
    }

    queryAll(
      root,
      '[data-field="circuit"], [data-field="noise"], [data-field="shots"], [data-field="seed"]',
    ).forEach(function (control) {
      const eventName = control.tagName === "SELECT" ? "change" : "input";
      control.addEventListener(eventName, function () {
        if (latestStudy) {
          latestStudy = null;
          if (generateReport) {
            generateReport.disabled = true;
          }
          clearGeneratedReport(
            "Settings changed. Run the comparison again before generating a report.",
          );
        }
      });
    });

    const stored = readCapstoneProgress();
    queryAll(root, "[data-capstone-step]").forEach(function (checkbox) {
      checkbox.checked = stored.has(checkbox.dataset.capstoneStep);
      checkbox.addEventListener("change", function () {
        const current = readCapstoneProgress();
        const isLimitationsStep = checkbox.dataset.capstoneStep === "step-7";
        const statement = isLimitationsStep
          ? query(root, '[data-field="limitations"]')
          : null;
        const canComplete =
          !isLimitationsStep ||
          Boolean(statement && statement.value.trim().length >= 20);
        checkbox.checked = checkbox.checked && canComplete;
        if (checkbox.checked) {
          current.add(checkbox.dataset.capstoneStep);
        } else {
          current.delete(checkbox.dataset.capstoneStep);
        }
        writeCapstoneProgress(current);
        setText(
          query(root, '[data-role="capstone-count"]'),
          current.size + " of 7 steps complete",
        );
        invalidateGeneratedReport(
          "Checklist changed. Generate the report again to update its draft.",
        );
      });
    });
    setText(
      query(root, '[data-role="capstone-count"]'),
      stored.size + " of 7 steps complete",
    );

    run.addEventListener("click", function () {
      try {
        const circuit = query(root, '[data-field="circuit"]').value;
        const errorRate = numericValue(
          query(root, '[data-field="noise"]'),
          0,
          0.45,
          false,
        );
        const shots = numericValue(
          query(root, '[data-field="shots"]'),
          100,
          10000,
          true,
        );
        const seed = numericValue(
          query(root, '[data-field="seed"]'),
          1,
          4294967295,
          true,
        );
        const model = capstoneDistribution(circuit, errorRate);
        const rawCounts = sampleDistribution(
          model.labels,
          model.noisy,
          shots,
          makeRng(seed),
        );
        const rawProbabilities = model.labels.map(function (label) {
          return (rawCounts.get(label) || 0) / shots;
        });
        const mitigated = mitigateCapstone(
          circuit,
          model.labels,
          rawCounts,
          shots,
          errorRate,
        );
        const rawTvd = totalVariation(model.ideal, rawProbabilities);
        const mitigatedTvd = totalVariation(
          model.ideal,
          mitigated.probabilities,
        );
        const mitigatedCounts = Object.create(null);
        model.labels.forEach(function (label, index) {
          mitigatedCounts[label] =
            mitigated.probabilities[index] * mitigated.retained;
        });
        const idealCounts = Object.create(null);
        model.labels.forEach(function (label, index) {
          idealCounts[label] = model.ideal[index] * shots;
        });

        output.replaceChildren();
        appendMetrics(output, [
          { label: "Sampling seed", value: String(seed) },
          { label: "Classical exact baseline TVD", value: "0.000" },
          {
            label: "Raw TVD from ideal",
            value: rawTvd.toFixed(3),
          },
          {
            label: "Mitigated TVD from ideal",
            value: mitigatedTvd.toFixed(3),
          },
          {
            label: "Mitigation samples retained",
            value: mitigated.retained + " / " + shots,
          },
        ]);
        appendHistogram(
          output,
          "Ideal exact distribution",
          model.labels,
          idealCounts,
          shots,
          "ideal",
        );
        appendHistogram(
          output,
          "Noisy sampled result",
          model.labels,
          rawCounts,
          shots,
          "noisy",
        );
        appendHistogram(
          output,
          circuit === "bell"
            ? "After even-parity postselection"
            : "After symmetric readout inversion",
          model.labels,
          mitigatedCounts,
          mitigated.retained,
          "mitigated",
        );
        output.appendChild(
          createElement(
            "p",
            "p3-lab-note",
            circuit === "bell"
              ? "Parity postselection detects and discards odd-parity outcomes, so it spends samples. For this |Φ+⟩ Z-basis histogram, flipping both recorded bits swaps 00 and 11 and is benign. More generally, an even-parity check can miss changes to an encoded state and is not full correction."
              : "Readout inversion assumes an exactly known, symmetric and stable readout-bit flip rate. Real calibration is imperfect and can amplify sampling noise.",
          ),
        );
        latestStudy = {
          circuit: circuit,
          errorRate: errorRate,
          shots: shots,
          seed: seed,
          labels: model.labels.slice(),
          ideal: model.ideal.slice(),
          rawCounts: model.labels.map(function (label) {
            return rawCounts.get(label) || 0;
          }),
          rawProbabilities: rawProbabilities.slice(),
          mitigatedProbabilities: mitigated.probabilities.slice(),
          rawTvd: rawTvd,
          mitigatedTvd: mitigatedTvd,
          retained: mitigated.retained,
        };
        if (generateReport) {
          generateReport.disabled = false;
        }
        clearGeneratedReport(
          "Latest run is ready. Add or review your limitations, then generate the report preview.",
        );
      } catch (error) {
        latestStudy = null;
        if (generateReport) {
          generateReport.disabled = true;
        }
        clearGeneratedReport(
          "The run did not complete, so no report can be generated yet.",
        );
        showError(output, error);
      }
    });

    if (generateReport && reportPreview) {
      generateReport.addEventListener("click", function () {
        try {
          const completedSteps = queryAll(root, "[data-capstone-step]")
            .filter(function (checkbox) {
              return checkbox.checked;
            })
            .map(function (checkbox) {
              return checkbox.dataset.capstoneStep;
            });
          const statement = query(root, '[data-field="limitations"]');
          reportText = buildCapstoneReport(
            latestStudy,
            completedSteps,
            statement ? statement.value : "",
          );
          reportPreview.textContent = reportText;
          reportPreview.hidden = false;
          if (copyReport) {
            copyReport.disabled = false;
          }
          if (downloadReport) {
            downloadReport.disabled = false;
          }
          setText(
            reportStatus,
            "Report preview generated from the latest run. Review it before sharing.",
          );
          reportPreview.focus();
        } catch (error) {
          clearGeneratedReport(
            error instanceof Error
              ? error.message
              : "The report could not be generated.",
          );
        }
      });
    }

    if (copyReport) {
      copyReport.addEventListener("click", async function () {
        if (!reportText) {
          setText(reportStatus, "Generate a report preview before copying it.");
          return;
        }
        if (
          typeof navigator === "undefined" ||
          !navigator.clipboard ||
          typeof navigator.clipboard.writeText !== "function"
        ) {
          setText(
            reportStatus,
            "Clipboard access is unavailable here. Select the preview text and copy it manually.",
          );
          reportPreview.focus();
          return;
        }
        try {
          await navigator.clipboard.writeText(reportText);
          setText(reportStatus, "Markdown copied to the clipboard.");
        } catch (error) {
          setText(
            reportStatus,
            "The browser blocked clipboard access. Select the preview text and copy it manually.",
          );
          reportPreview.focus();
        }
      });
    }

    if (downloadReport) {
      downloadReport.addEventListener("click", function () {
        if (!reportText) {
          setText(
            reportStatus,
            "Generate a report preview before downloading it.",
          );
          return;
        }
        try {
          const blob = new Blob([reportText], {
            type: "text/markdown;charset=utf-8",
          });
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = "qbitsonly-phase3-capstone-report.md";
          link.hidden = true;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(function () {
            URL.revokeObjectURL(objectUrl);
          }, 0);
          setText(reportStatus, "Markdown report downloaded.");
        } catch (error) {
          setText(
            reportStatus,
            "The browser could not create the download. Copy the preview instead.",
          );
        }
      });
    }

    const limitation = query(root, '[data-field="limitations"]');
    if (limitation) {
      function syncLimitationsProgress() {
        const counter = query(root, '[data-role="limitations-count"]');
        setText(counter, limitation.value.length + " / 800 characters");
        const progress = readCapstoneProgress();
        const hasStatement = limitation.value.trim().length >= 20;
        if (hasStatement) {
          progress.add("step-7");
        } else {
          progress.delete("step-7");
        }
        writeCapstoneProgress(progress);
        const checkbox = query(root, '[data-capstone-step="step-7"]');
        if (checkbox) {
          checkbox.checked = hasStatement;
        }
        setText(
          query(root, '[data-role="capstone-count"]'),
          progress.size + " of 7 steps complete",
        );
      }

      limitation.addEventListener("input", function () {
        syncLimitationsProgress();
        invalidateGeneratedReport(
          "Limitations changed. Generate the report again to update its draft.",
        );
      });
      // The statement itself is intentionally not persisted, so its derived checkbox
      // must be reconciled with the text currently present after every page load.
      syncLimitationsProgress();
    }
  }

  function initializeLabs() {
    queryAll(document, '[data-lab="ideal-noisy"]').forEach(initIdealNoisyLab);
    queryAll(document, '[data-lab="noise"]').forEach(initNoiseLab);
    queryAll(document, '[data-lab="repetition"]').forEach(initRepetitionLab);
    queryAll(document, '[data-lab="fault-tolerance"]').forEach(
      initFaultToleranceLab,
    );
    queryAll(document, '[data-lab="vqe"]').forEach(initVqeLab);
    queryAll(document, '[data-lab="qaoa"]').forEach(initQaoaLab);
    queryAll(document, '[data-lab="qml"]').forEach(initQmlLab);
    queryAll(document, '[data-lab="testing"]').forEach(initTestingLab);
    queryAll(document, '[data-lab="capstone"]').forEach(initCapstoneLab);
  }

  globalThis.QbitsOnlyPhase3 = Object.freeze({
    buildCapstoneReport: buildCapstoneReport,
    capstoneDistribution: capstoneDistribution,
    classicalPredict: classicalPredict,
    cutValue: cutValue,
    faultToleranceEstimate: faultToleranceEstimate,
    featureState: featureState,
    leaveOneOutAccuracy: leaveOneOutAccuracy,
    mitigateCapstone: mitigateCapstone,
    noiseExperimentProbabilities: noiseExperimentProbabilities,
    parseCircuit: parseCircuit,
    qaoaDistribution: qaoaDistribution,
    qaoaExpectedCut: qaoaExpectedCut,
    qmlPredict: qmlPredict,
    repetitionDecode: repetitionDecode,
    simulateCircuit: simulateCircuit,
    stateKernel: stateKernel,
    vqeEnergy: vqeEnergy,
  });

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      initCommonUi();
      initializeLabs();
    });
  }
})();

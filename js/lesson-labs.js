/* QbitsOnly educational labs
 * These visualizations are deterministic mathematical teaching models. They do
 * not connect to, calibrate, or reproduce the noise of quantum hardware. */
(function () {
  "use strict";

  const TWO_PI = Math.PI * 2;

  function bellCorrelation(aliceDegrees, bobDegrees) {
    const alice = Number(aliceDegrees);
    const bob = Number(bobDegrees);
    if (!Number.isFinite(alice) || !Number.isFinite(bob)) {
      throw new TypeError("Bell measurement angles must be finite numbers.");
    }
    return Math.cos(((alice - bob) * Math.PI) / 180);
  }

  function chshValue(alice, alicePrime, bob, bobPrime) {
    return (
      bellCorrelation(alice, bob) +
      bellCorrelation(alice, bobPrime) +
      bellCorrelation(alicePrime, bob) -
      bellCorrelation(alicePrime, bobPrime)
    );
  }

  function doubleSlitIntensity(
    normalizedPosition,
    slitSeparation,
    hasWhichPathRecord,
  ) {
    const position = Number(normalizedPosition);
    const separation = Number(slitSeparation);
    if (!Number.isFinite(position) || !Number.isFinite(separation)) {
      throw new TypeError(
        "Double-slit position and separation must be finite numbers.",
      );
    }

    const envelope = Math.exp(-2.2 * position * position);
    if (hasWhichPathRecord) {
      const leftPathProbability = envelope * 0.5;
      const rightPathProbability = envelope * 0.5;
      return leftPathProbability + rightPathProbability;
    }

    const interference = Math.pow(
      Math.cos(Math.PI * separation * position * 0.75),
      2,
    );
    return envelope * interference;
  }

  function query(root, selector) {
    return root.querySelector(selector);
  }

  function queryAll(root, selector) {
    return Array.from(root.querySelectorAll(selector));
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function numericInput(element, fallback, minimum, maximum) {
    const parsed = Number(element && element.value);
    if (!Number.isFinite(parsed)) return fallback;
    return clamp(parsed, minimum, maximum);
  }

  function setText(root, selector, value) {
    const element = query(root, selector);
    if (element) element.textContent = String(value);
  }

  function setBar(root, selector, probability) {
    const element = query(root, selector);
    if (!element) return;

    const boundedProbability = clamp(probability, 0, 1);
    const percentage = boundedProbability * 100;
    element.style.width = `${percentage.toFixed(1)}%`;

    const track = element.closest(".probability-track");
    if (track) {
      const row = track.closest(".probability-row");
      const label = row ? query(row, ":scope > span:first-child") : null;
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", percentage.toFixed(1));
      track.setAttribute("aria-valuetext", `${percentage.toFixed(1)}%`);
      if (!track.hasAttribute("aria-label") && label) {
        track.setAttribute(
          "aria-label",
          `${label.textContent.trim()} probability`,
        );
      }
    }
  }

  function percent(probability, digits) {
    return `${(clamp(probability, 0, 1) * 100).toFixed(digits || 0)}%`;
  }

  function setupCanvas(canvas, draw) {
    if (!canvas || typeof canvas.getContext !== "function") return;

    function resizeAndDraw() {
      const ratio = clamp(window.devicePixelRatio || 1, 1, 2);
      const width = Math.max(280, Math.floor(canvas.clientWidth));
      const height = Math.max(220, Math.floor(canvas.clientHeight));
      const pixelWidth = Math.floor(width * ratio);
      const pixelHeight = Math.floor(height * ratio);

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      const context = canvas.getContext("2d");
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      draw(context, width, height);
    }

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(resizeAndDraw);
      observer.observe(canvas);
    } else {
      window.addEventListener("resize", resizeAndDraw, { passive: true });
    }

    resizeAndDraw();
    return resizeAndDraw;
  }

  function initMenu() {
    const toggle = document.querySelector(".lesson-menu-button");
    const nav = document.querySelector(".lesson-site-nav");
    if (!toggle || !nav) return;

    // The current shared main.js owns data-open, Escape and resize behavior.
    // Keep this fallback only for older cached versions that toggle .active.
    if (nav.hasAttribute("data-open")) return;

    toggle.addEventListener("click", function () {
      window.requestAnimationFrame(function () {
        toggle.setAttribute(
          "aria-expanded",
          nav.classList.contains("active") ? "true" : "false",
        );
      });
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("active");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("active")) {
        nav.classList.remove("active");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  function initDoubleSlit(root) {
    const canvas = query(root, "canvas");
    const separationInput = query(root, '[data-control="separation"]');
    const detectorInput = query(root, '[data-control="which-path"]');
    let redraw;

    function draw(context, width, height) {
      const separation = numericInput(separationInput, 4, 2, 8);
      const whichPath = Boolean(detectorInput && detectorInput.checked);
      const sourceX = width * 0.08;
      const barrierX = width * 0.38;
      const screenX = width * 0.7;
      const middleY = height * 0.5;
      const slitGap = separation * Math.min(9, height / 28);

      context.fillStyle = "#07111f";
      context.fillRect(0, 0, width, height);

      context.strokeStyle = "#64748b";
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(barrierX, 18);
      context.lineTo(barrierX, middleY - slitGap - 8);
      context.moveTo(barrierX, middleY - slitGap + 8);
      context.lineTo(barrierX, middleY + slitGap - 8);
      context.moveTo(barrierX, middleY + slitGap + 8);
      context.lineTo(barrierX, height - 18);
      context.stroke();

      context.fillStyle = "#00d4ff";
      context.beginPath();
      context.arc(sourceX, middleY, 7, 0, TWO_PI);
      context.fill();

      context.strokeStyle = "rgba(0, 212, 255, 0.35)";
      context.lineWidth = 1.5;
      [middleY - slitGap, middleY + slitGap].forEach(function (slitY) {
        context.beginPath();
        context.moveTo(sourceX + 8, middleY);
        context.lineTo(barrierX - 4, slitY);
        context.stroke();
        for (let radius = 18; radius < screenX - barrierX; radius += 24) {
          context.beginPath();
          context.arc(barrierX, slitY, radius, -0.85, 0.85);
          context.stroke();
        }
      });

      context.strokeStyle = "#94a3b8";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(screenX, 16);
      context.lineTo(screenX, height - 16);
      context.stroke();

      const maxBar = width - screenX - 24;
      for (let row = 0; row < height - 30; row += 3) {
        const y = row + 15;
        const normalized = (y - middleY) / (height * 0.44);
        // This dimensionless Gaussian envelope and cos^2 fringe term are a
        // qualitative two-path model, not a calibrated diffraction geometry.
        const intensity = doubleSlitIntensity(
          normalized,
          separation,
          whichPath,
        );
        const bar = intensity * maxBar;
        context.fillStyle = `rgba(168, 85, 247, ${0.25 + intensity * 0.75})`;
        context.fillRect(screenX + 4, y, bar, 2.3);
      }

      context.fillStyle = "#cbd5e1";
      context.font = "12px system-ui, sans-serif";
      context.fillText("source", 12, middleY + 24);
      context.fillText("two slits", barrierX - 28, 14);
      context.fillText("screen", screenX - 18, 14);

      if (whichPath) {
        context.strokeStyle = "#f59e0b";
        context.lineWidth = 2;
        context.strokeRect(barrierX - 12, middleY - slitGap - 12, 24, 24);
        context.strokeRect(barrierX - 12, middleY + slitGap - 12, 24, 24);
      }

      setText(root, '[data-output="separation"]', separation.toFixed(1));
      setText(
        root,
        "[data-readout]",
        whichPath
          ? "A reliable left/right record makes the paths distinguishable: their probabilities add, the cross-path term is absent, and the many-run curve has no fringes. Each run would still make one localized screen dot."
          : "No reliable path record: path amplitudes add before squaring, so the many-run probability curve has bright and dark fringes. Each run would still make one localized screen dot.",
      );
      if (canvas) {
        canvas.setAttribute(
          "aria-label",
          whichPath
            ? "Normalized many-run screen probability curve with a reliable left or right path record; the smooth distinguishable-path sum has no interference fringes"
            : "Normalized many-run screen probability curve with no reliable path record; bright and dark interference fringes are present",
        );
      }
    }

    redraw = setupCanvas(canvas, draw);
    [separationInput, detectorInput].forEach(function (control) {
      if (control) control.addEventListener("input", redraw);
    });
  }

  function initStateCompare(root) {
    const phaseInput = query(root, '[data-control="phase"]');
    const basisInput = query(root, '[data-control="basis"]');
    const sampleButton = query(root, '[data-action="sample"]');

    function probabilities() {
      const phase = (numericInput(phaseInput, 0, 0, 360) * Math.PI) / 180;
      const basis = basisInput ? basisInput.value : "Z";
      // H-basis interference maps the relative phase to P(+) = (1 + cos(phi)) / 2.
      // A 50/50 incoherent mixture has no off-diagonal term and remains at one half.
      const coherentZero = basis === "X" ? (1 + Math.cos(phase)) / 2 : 0.5;
      return {
        coherentZero: coherentZero,
        mixtureZero: 0.5,
        basis: basis,
        phase: phase,
      };
    }

    function render() {
      const values = probabilities();
      const outcomeLabels = values.basis === "X" ? ["+", "−"] : ["0", "1"];
      setText(
        root,
        '[data-output="phase"]',
        `${Math.round((values.phase * 180) / Math.PI)}°`,
      );
      setText(root, '[data-outcome-label="zero"]', outcomeLabels[0]);
      setText(root, '[data-outcome-label="one"]', outcomeLabels[1]);
      setBar(root, '[data-bar="coherent-0"]', values.coherentZero);
      setBar(root, '[data-bar="coherent-1"]', 1 - values.coherentZero);
      setBar(root, '[data-bar="mixture-0"]', values.mixtureZero);
      setBar(root, '[data-bar="mixture-1"]', 1 - values.mixtureZero);
      setText(
        root,
        '[data-value="coherent-0"]',
        percent(values.coherentZero, 1),
      );
      setText(
        root,
        '[data-value="coherent-1"]',
        percent(1 - values.coherentZero, 1),
      );
      setText(root, '[data-value="mixture-0"]', "50.0%");
      setText(root, '[data-value="mixture-1"]', "50.0%");
      setText(
        root,
        "[data-readout]",
        values.basis === "Z"
          ? "In the Z basis, both preparations look 50/50. This one measurement cannot reveal coherence."
          : "In the X basis, relative phase changes the coherent state’s outcomes; the classical mixture stays 50/50.",
      );
    }

    function sample() {
      const values = probabilities();
      const outcomeLabels = values.basis === "X" ? ["+", "−"] : ["0", "1"];
      const shots = 200;
      let coherentZeroCount = 0;
      let mixtureZeroCount = 0;
      for (let shot = 0; shot < shots; shot += 1) {
        if (Math.random() < values.coherentZero) coherentZeroCount += 1;
        if (Math.random() < values.mixtureZero) mixtureZeroCount += 1;
      }
      setText(
        root,
        "[data-sample-readout]",
        `${shots} simulated shots — coherent: ${coherentZeroCount} outcome ${
          outcomeLabels[0]
        } / ${shots - coherentZeroCount} outcome ${
          outcomeLabels[1]
        }; mixture: ${mixtureZeroCount} / ${shots - mixtureZeroCount}.`,
      );
    }

    [phaseInput, basisInput].forEach(function (control) {
      if (control)
        control.addEventListener("input", function () {
          render();
          setText(
            root,
            "[data-sample-readout]",
            "Settings changed. Sample again for counts from this preparation and basis.",
          );
        });
    });
    if (sampleButton) sampleButton.addEventListener("click", sample);
    render();
  }

  function complex(real, imaginary) {
    return { r: real, i: imaginary };
  }

  function addComplex(first, second) {
    return complex(first.r + second.r, first.i + second.i);
  }

  function multiplyComplex(first, second) {
    return complex(
      first.r * second.r - first.i * second.i,
      first.r * second.i + first.i * second.r,
    );
  }

  function scaleComplex(value, scale) {
    return complex(value.r * scale, value.i * scale);
  }

  function magnitudeSquared(value) {
    return value.r * value.r + value.i * value.i;
  }

  function blochCoordinatesFromAmplitudes(
    alphaReal,
    alphaImaginary,
    betaReal,
    betaImaginary,
  ) {
    const values = [alphaReal, alphaImaginary, betaReal, betaImaginary].map(
      Number,
    );
    if (!values.every(Number.isFinite)) {
      throw new TypeError("Bloch amplitudes must be finite numbers.");
    }

    const [alphaR, alphaI, betaR, betaI] = values;
    const norm =
      alphaR * alphaR + alphaI * alphaI + betaR * betaR + betaI * betaI;
    if (Math.abs(norm - 1) > 1e-9) {
      throw new RangeError(
        "Bloch amplitudes must describe a normalized state.",
      );
    }

    return {
      x: 2 * (alphaR * betaR + alphaI * betaI),
      y: 2 * (alphaR * betaI - alphaI * betaR),
      z: alphaR * alphaR + alphaI * alphaI - betaR * betaR - betaI * betaI,
    };
  }

  function formatComplex(value) {
    const real = Math.abs(value.r) < 0.0005 ? 0 : value.r;
    const imaginary = Math.abs(value.i) < 0.0005 ? 0 : value.i;
    if (imaginary === 0) return real.toFixed(3);
    if (real === 0) return `${imaginary.toFixed(3)}i`;
    return `${real.toFixed(3)} ${imaginary < 0 ? "−" : "+"} ${Math.abs(
      imaginary,
    ).toFixed(3)}i`;
  }

  function initBloch(root) {
    const canvas = query(root, "canvas");
    let alpha = complex(1, 0);
    let beta = complex(0, 0);
    let redraw;

    const matrices = {
      X: [
        [complex(0, 0), complex(1, 0)],
        [complex(1, 0), complex(0, 0)],
      ],
      Y: [
        [complex(0, 0), complex(0, -1)],
        [complex(0, 1), complex(0, 0)],
      ],
      Z: [
        [complex(1, 0), complex(0, 0)],
        [complex(0, 0), complex(-1, 0)],
      ],
      H: [
        [complex(Math.SQRT1_2, 0), complex(Math.SQRT1_2, 0)],
        [complex(Math.SQRT1_2, 0), complex(-Math.SQRT1_2, 0)],
      ],
      S: [
        [complex(1, 0), complex(0, 0)],
        [complex(0, 0), complex(0, 1)],
      ],
    };

    function applyGate(name) {
      if (name === "RESET") {
        alpha = complex(1, 0);
        beta = complex(0, 0);
      } else if (matrices[name]) {
        const matrix = matrices[name];
        const nextAlpha = addComplex(
          multiplyComplex(matrix[0][0], alpha),
          multiplyComplex(matrix[0][1], beta),
        );
        const nextBeta = addComplex(
          multiplyComplex(matrix[1][0], alpha),
          multiplyComplex(matrix[1][1], beta),
        );
        alpha = nextAlpha;
        beta = nextBeta;
      }
      render();
    }

    function coordinates() {
      // Pure-state amplitudes map to Bloch coordinates
      // (2 Re(alpha* beta), 2 Im(alpha* beta), |alpha|^2 - |beta|^2).
      return blochCoordinatesFromAmplitudes(alpha.r, alpha.i, beta.r, beta.i);
    }

    function draw(context, width, height) {
      const point = coordinates();
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.34;

      context.fillStyle = "#07111f";
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "#475569";
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(cx, cy, radius, 0, TWO_PI);
      context.stroke();
      context.beginPath();
      context.ellipse(cx, cy, radius, radius * 0.28, 0, 0, TWO_PI);
      context.stroke();
      context.beginPath();
      context.moveTo(cx, cy - radius - 14);
      context.lineTo(cx, cy + radius + 14);
      context.moveTo(cx - radius - 14, cy);
      context.lineTo(cx + radius + 14, cy);
      context.moveTo(cx - radius * 0.43, cy + radius * 0.23);
      context.lineTo(cx + radius * 0.43, cy - radius * 0.23);
      context.stroke();

      const endX = cx + radius * (point.x * 0.82 + point.y * 0.34);
      const endY = cy - radius * (point.z * 0.88 + point.y * 0.18);
      context.strokeStyle = "#00d4ff";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, cy);
      context.lineTo(endX, endY);
      context.stroke();
      context.fillStyle = "#a855f7";
      context.beginPath();
      context.arc(endX, endY, 7, 0, TWO_PI);
      context.fill();

      context.fillStyle = "#cbd5e1";
      context.font = "12px system-ui, sans-serif";
      context.fillText("|0⟩  +Z", cx + 8, cy - radius - 5);
      context.fillText("|1⟩  −Z", cx + 8, cy + radius + 14);
      context.fillText("|+⟩  +X", cx + radius + 8, cy + 4);
      context.fillText("|−⟩  −X", cx - radius - 58, cy + 4);
      context.fillText(
        "|+i⟩  +Y",
        cx + radius * 0.43 + 5,
        cy - radius * 0.23 - 5,
      );
      context.fillText(
        "|−i⟩  −Y",
        cx - radius * 0.43 - 55,
        cy + radius * 0.23 + 13,
      );
    }

    function render() {
      const p0 = magnitudeSquared(alpha);
      const point = coordinates();
      const thetaDegrees = (Math.acos(clamp(point.z, -1, 1)) * 180) / Math.PI;
      const distanceFromPole = Math.hypot(point.x, point.y);
      const phiDegrees =
        ((Math.atan2(point.y, point.x) * 180) / Math.PI + 360) % 360;
      const angleSummary =
        distanceFromPole < 0.0005
          ? `Bloch angles: θ = ${Math.round(
              thetaDegrees,
            )}°; φ is undefined at the pole.`
          : `Bloch angles: θ = ${Math.round(thetaDegrees)}°; φ = ${Math.round(
              phiDegrees,
            )}°.`;
      setText(
        root,
        '[data-output="state"]',
        `(${formatComplex(alpha)})|0⟩ + (${formatComplex(beta)})|1⟩`,
      );
      setText(root, '[data-output="p0"]', percent(p0, 1));
      setText(root, '[data-output="p1"]', percent(1 - p0, 1));
      setText(root, '[data-output="bloch-angles"]', angleSummary);
      setBar(root, '[data-bar="p0"]', p0);
      setBar(root, '[data-bar="p1"]', 1 - p0);
      if (canvas) {
        canvas.setAttribute(
          "aria-label",
          `Projected Bloch-sphere state vector. ${angleSummary} Probability of zero ${percent(
            p0,
            1,
          )}; probability of one ${percent(1 - p0, 1)}.`,
        );
      }
      if (redraw) redraw();
    }

    queryAll(root, "[data-gate]").forEach(function (button) {
      button.addEventListener("click", function () {
        applyGate(button.getAttribute("data-gate"));
      });
    });

    redraw = setupCanvas(canvas, draw);
    render();
  }

  function initPhaseExplorer(root) {
    const phaseInput = query(root, '[data-control="phase"]');

    function render() {
      const degrees = numericInput(phaseInput, 0, 0, 360);
      const phase = (degrees * Math.PI) / 180;
      const plus = (1 + Math.cos(phase)) / 2;
      setText(root, '[data-output="phase"]', `${Math.round(degrees)}°`);
      setText(
        root,
        '[data-output="state"]',
        `(|0⟩ + e^(i·${Math.round(degrees)}°)|1⟩)/√2`,
      );
      setBar(root, '[data-bar="plus"]', plus);
      setBar(root, '[data-bar="minus"]', 1 - plus);
      setText(root, '[data-value="plus"]', percent(plus, 1));
      setText(root, '[data-value="minus"]', percent(1 - plus, 1));
      setText(
        root,
        "[data-readout]",
        `After a final H gate: P(0) = cos²(φ/2) = ${percent(
          plus,
          1,
        )}. Phase becomes visible through interference.`,
      );
    }

    if (phaseInput) phaseInput.addEventListener("input", render);
    render();
  }

  function initBell(root) {
    const aliceInput = query(root, '[data-control="alice-basis"]');
    const bobInput = query(root, '[data-control="bob-basis"]');
    const sampleButton = query(root, '[data-action="sample"]');

    function correlation() {
      const alice = numericInput(aliceInput, 0, -180, 180);
      const bob = numericInput(bobInput, 0, -180, 180);
      // For |Phi+> and axes restricted to the X-Z plane, the correlation tensor
      // reduces to E(a,b) = cos(a-b); each local marginal is still uniform.
      return bellCorrelation(alice, bob);
    }

    function render() {
      const expectation = correlation();
      const same = (1 + expectation) / 2;
      setBar(root, '[data-bar="same"]', same);
      setBar(root, '[data-bar="different"]', 1 - same);
      setText(root, '[data-value="same"]', percent(same, 1));
      setText(root, '[data-value="different"]', percent(1 - same, 1));
      setText(
        root,
        "[data-readout]",
        `Bell-state model: correlation E = cos(θA − θB) = ${expectation.toFixed(
          3,
        )}. Each local outcome remains 50/50.`,
      );
    }

    function sample() {
      const expectation = correlation();
      const sameProbability = (1 + expectation) / 2;
      const counts = { "00": 0, "01": 0, 10: 0, 11: 0 };
      const shots = 256;
      for (let shot = 0; shot < shots; shot += 1) {
        const alice = Math.random() < 0.5 ? 0 : 1;
        const same = Math.random() < sameProbability;
        const bob = same ? alice : 1 - alice;
        counts[`${alice}${bob}`] += 1;
      }
      setText(
        root,
        "[data-sample-readout]",
        `${shots} simulated pairs — 00: ${counts["00"]}, 01: ${counts["01"]}, 10: ${counts["10"]}, 11: ${counts["11"]}. No signal is sent between the sides.`,
      );
    }

    [aliceInput, bobInput].forEach(function (control) {
      if (control)
        control.addEventListener("input", function () {
          render();
          setText(
            root,
            "[data-sample-readout]",
            "Basis settings changed. Sample again for matching joint counts.",
          );
        });
    });
    if (sampleButton) sampleButton.addEventListener("click", sample);
    render();
  }

  function initChsh(root) {
    const controls = {
      alice: query(root, '[data-control="chsh-alice"]'),
      alicePrime: query(root, '[data-control="chsh-alice-prime"]'),
      bob: query(root, '[data-control="chsh-bob"]'),
      bobPrime: query(root, '[data-control="chsh-bob-prime"]'),
    };

    function angle(control, fallback) {
      return numericInput(control, fallback, -180, 180);
    }

    function render() {
      const settings = {
        alice: angle(controls.alice, 0),
        alicePrime: angle(controls.alicePrime, 90),
        bob: angle(controls.bob, 45),
        bobPrime: angle(controls.bobPrime, -45),
      };
      const correlations = {
        ab: bellCorrelation(settings.alice, settings.bob),
        abPrime: bellCorrelation(settings.alice, settings.bobPrime),
        aPrimeB: bellCorrelation(settings.alicePrime, settings.bob),
        aPrimeBPrime: bellCorrelation(settings.alicePrime, settings.bobPrime),
      };
      const value = chshValue(
        settings.alice,
        settings.alicePrime,
        settings.bob,
        settings.bobPrime,
      );
      const magnitude = Math.abs(value);

      Object.keys(settings).forEach(function (key) {
        setText(root, `[data-output="${key}"]`, `${settings[key].toFixed(0)}°`);
      });
      Object.keys(correlations).forEach(function (key) {
        setText(
          root,
          `[data-correlation="${key}"]`,
          correlations[key].toFixed(3),
        );
      });
      setText(root, '[data-output="chsh-value"]', value.toFixed(3));
      setText(
        root,
        "[data-readout]",
        magnitude > 2 + 1e-9
          ? `|S| = ${magnitude.toFixed(
              3,
            )} exceeds the classical local-hidden-variable bound of 2 in this ideal quantum model.`
          : `|S| = ${magnitude.toFixed(
              3,
            )} does not exceed the classical bound of 2 for these settings.`,
      );
    }

    Object.keys(controls).forEach(function (key) {
      const control = controls[key];
      if (control) control.addEventListener("input", render);
    });
    render();
  }

  function initMeasurementTiming(root) {
    const earlyInput = query(root, '[data-control="early-measurement"]');
    const sampleButton = query(root, '[data-action="sample"]');

    function zeroProbability() {
      return earlyInput && earlyInput.checked ? 0.5 : 1;
    }

    function render() {
      const p0 = zeroProbability();
      setBar(root, '[data-bar="zero"]', p0);
      setBar(root, '[data-bar="one"]', 1 - p0);
      setText(root, '[data-value="zero"]', percent(p0, 1));
      setText(root, '[data-value="one"]', percent(1 - p0, 1));
      setText(
        root,
        "[data-readout]",
        p0 === 1
          ? "H followed by H is the identity: amplitudes interfere back to |0⟩."
          : "The middle Z-basis measurement removes phase coherence. The final H now gives a 50/50 result.",
      );
    }

    function sample() {
      const p0 = zeroProbability();
      const shots = 200;
      let zeros = 0;
      for (let shot = 0; shot < shots; shot += 1) {
        if (Math.random() < p0) zeros += 1;
      }
      setText(
        root,
        "[data-sample-readout]",
        `${shots} educational simulator shots — 0: ${zeros}; 1: ${
          shots - zeros
        }.`,
      );
    }

    if (earlyInput)
      earlyInput.addEventListener("input", function () {
        render();
        setText(
          root,
          "[data-sample-readout]",
          "Circuit setting changed. Sample again for counts from this circuit.",
        );
      });
    if (sampleButton) sampleButton.addEventListener("click", sample);
    render();
  }

  function initDeutschJozsa(root) {
    const oracleInput = query(root, '[data-control="oracle"]');
    const runButton = query(root, '[data-action="run"]');
    const outputCells = queryAll(root, "[data-oracle-output]");

    function oracleValue(kind, input) {
      if (kind === "constant-one") return 1;
      if (kind === "balanced-parity")
        return (
          input.split("").reduce(function (sum, bit) {
            return sum + Number(bit);
          }, 0) % 2
        );
      if (kind === "balanced-first") return Number(input.charAt(0));
      return 0;
    }

    function render() {
      const kind = oracleInput ? oracleInput.value : "constant-zero";
      outputCells.forEach(function (cell) {
        const input = cell.getAttribute("data-oracle-output") || "00";
        cell.textContent = String(oracleValue(kind, input));
      });
      setText(
        root,
        "[data-readout]",
        "Make a prediction, then reveal the ideal one-query outcome.",
      );
    }

    function run() {
      const kind = oracleInput ? oracleInput.value : "constant-zero";
      const constant = kind.indexOf("constant") === 0;
      setText(
        root,
        "[data-readout]",
        constant
          ? "Ideal circuit outcome: input register 00 → the promise says the oracle is constant."
          : "Ideal circuit outcome: a non-zero input-register string → the promise says the oracle is balanced.",
      );
    }

    if (oracleInput) oracleInput.addEventListener("input", render);
    if (runButton) runButton.addEventListener("click", run);
    render();
  }

  function initGrover(root) {
    const targetInput = query(root, '[data-control="target"]');
    const stepButton = query(root, '[data-action="step"]');
    const resetButton = query(root, '[data-action="reset"]');
    const columns = queryAll(root, "[data-state]");
    const stateCount = columns.length || 8;
    let iteration = 0;

    function render() {
      const target = Math.round(
        numericInput(targetInput, 5, 0, stateCount - 1),
      );
      const theta = Math.asin(1 / Math.sqrt(stateCount));
      // With one marked item, Grover evolution stays in a two-dimensional plane:
      // the marked amplitude after k iterations is sin((2k + 1) theta).
      const targetAmplitude = Math.sin((2 * iteration + 1) * theta);
      const otherAmplitude =
        Math.cos((2 * iteration + 1) * theta) / Math.sqrt(stateCount - 1);
      const targetProbability = targetAmplitude * targetAmplitude;

      columns.forEach(function (column) {
        const index = Number(column.getAttribute("data-state"));
        const probability =
          index === target
            ? targetProbability
            : otherAmplitude * otherAmplitude;
        const bar = query(column, ".amplitude-bar");
        if (bar) bar.style.height = `${Math.max(1, probability * 100)}%`;
        column.classList.toggle("marked", index === target);
        column.setAttribute(
          "aria-label",
          `State ${index.toString(2).padStart(3, "0")}: ${percent(
            probability,
            1,
          )} probability`,
        );
      });

      setText(root, '[data-output="iteration"]', String(iteration));
      setText(root, '[data-output="success"]', percent(targetProbability, 1));
      setText(
        root,
        "[data-readout]",
        iteration === 0
          ? "Equal superposition: every state starts with the same 12.5% probability."
          : `After ${iteration} Grover iteration${
              iteration === 1 ? "" : "s"
            }, the marked-state probability is ${percent(
              targetProbability,
              1,
            )}. Too many iterations rotate past the target.`,
      );
    }

    if (targetInput) {
      targetInput.addEventListener("input", function () {
        iteration = 0;
        render();
      });
    }
    if (stepButton) {
      stepButton.addEventListener("click", function () {
        iteration += 1;
        render();
      });
    }
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        iteration = 0;
        render();
      });
    }
    render();
  }

  function modularPeriod(base, modulus) {
    const values = [];
    let value = 1;
    // Enumerate powers classically for this inspectable N=15 teaching example.
    // Shor's scalable quantum subroutine estimates this order without this loop.
    for (let exponent = 0; exponent < modulus * 2; exponent += 1) {
      values.push({ exponent: exponent, value: value });
      value = (value * base) % modulus;
      if (value === 1) {
        values.push({ exponent: exponent + 1, value: value });
        return { period: exponent + 1, values: values };
      }
    }
    return { period: null, values: values };
  }

  function initPeriodFinder(root) {
    const baseInput = query(root, '[data-control="base"]');
    const runButton = query(root, '[data-action="run"]');
    const tableBody = query(root, "[data-period-rows]");

    function render() {
      const base = Math.round(numericInput(baseInput, 2, 2, 14));
      const result = modularPeriod(base, 15);
      if (tableBody) {
        tableBody.replaceChildren();
        result.values.forEach(function (entry) {
          const row = document.createElement("tr");
          const exponentCell = document.createElement("td");
          const valueCell = document.createElement("td");
          exponentCell.textContent = String(entry.exponent);
          valueCell.textContent = `${base}^${entry.exponent} mod 15 = ${entry.value}`;
          row.append(exponentCell, valueCell);
          tableBody.appendChild(row);
        });
      }
      if (result.period) {
        const first = greatestCommonDivisor(
          Math.pow(base, result.period / 2) - 1,
          15,
        );
        const second = greatestCommonDivisor(
          Math.pow(base, result.period / 2) + 1,
          15,
        );
        setText(
          root,
          "[data-readout]",
          result.period % 2 === 0 &&
            first > 1 &&
            first < 15 &&
            second > 1 &&
            second < 15
            ? `Period r = ${result.period}. gcd(a^(r/2) − 1, 15) = ${first} and gcd(a^(r/2) + 1, 15) = ${second}.`
            : `Period r = ${result.period}, but this choice does not yield two non-trivial factors. Shor’s classical loop tries another base.`,
        );
      }
    }

    function greatestCommonDivisor(first, second) {
      let a = Math.abs(Math.round(first));
      let b = Math.abs(Math.round(second));
      while (b !== 0) {
        const remainder = a % b;
        a = b;
        b = remainder;
      }
      return a;
    }

    if (baseInput) baseInput.addEventListener("input", render);
    if (runButton) runButton.addEventListener("click", render);
    render();
  }

  function initQuizzes() {
    queryAll(document, "[data-quiz]").forEach(function (quiz) {
      const button = query(quiz, '[data-action="check"]');
      const feedback = query(quiz, "[data-feedback]");
      if (!button || !feedback) return;
      button.addEventListener("click", function () {
        const selected = query(quiz, 'input[type="radio"]:checked');
        if (!selected) {
          feedback.textContent = "Choose an answer first.";
          return;
        }
        const correct = selected.value === quiz.getAttribute("data-answer");
        const explanation =
          quiz.getAttribute(correct ? "data-correct" : "data-incorrect") || "";
        feedback.textContent = `${
          correct ? "Correct. " : "Not quite. "
        }${explanation}`;
      });
    });
  }

  const initializers = {
    "double-slit": initDoubleSlit,
    "state-compare": initStateCompare,
    bloch: initBloch,
    phase: initPhaseExplorer,
    bell: initBell,
    chsh: initChsh,
    "measurement-timing": initMeasurementTiming,
    "deutsch-jozsa": initDeutschJozsa,
    grover: initGrover,
    period: initPeriodFinder,
  };

  globalThis.QbitsOnlyLessonModels = Object.freeze({
    bellCorrelation: bellCorrelation,
    blochCoordinatesFromAmplitudes: blochCoordinatesFromAmplitudes,
    chshValue: chshValue,
    doubleSlitIntensity: doubleSlitIntensity,
  });

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      initMenu();
      queryAll(document, "[data-lab]").forEach(function (lab) {
        const initializer = initializers[lab.getAttribute("data-lab")];
        if (initializer) initializer(lab);
      });
      initQuizzes();
    });
  }
})();

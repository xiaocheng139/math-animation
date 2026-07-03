import { randInt, shuffle } from "../../quiz.js";

const MARKUP = `
  <main class="app-shell">
    <section class="workspace" aria-label="Multiplication grid workspace">
      <header class="topbar">
        <div>
          <p class="eyebrow">Area model</p>
          <h1>Multiplication Grid Animator</h1>
        </div>
        <div class="result-card" aria-live="polite">
          <span id="expressionLabel">15 x 15</span>
          <strong id="resultValue">225</strong>
        </div>
      </header>

      <section class="controls" aria-label="Grid controls">
        <div class="control-group">
          <span class="group-label">Original grid</span>
          <label>
            Rows
            <input id="baseRows" type="number" min="1" max="30" value="15" />
          </label>
          <label>
            Columns
            <input id="baseCols" type="number" min="1" max="30" value="15" />
          </label>
        </div>

        <div class="control-group">
          <span class="group-label">Target grid</span>
          <label>
            Rows
            <input id="targetRows" type="number" min="1" max="30" value="14" />
          </label>
          <label>
            Columns
            <input id="targetCols" type="number" min="1" max="30" value="16" />
          </label>
        </div>

        <div class="preset-group" aria-label="Preset targets">
          <button class="preset active" data-rows="14" data-cols="16" type="button">14 x 16</button>
          <button class="preset" data-rows="16" data-cols="16" type="button">16 x 16</button>
          <button class="preset" data-rows="13" data-cols="17" type="button">13 x 17</button>
        </div>

        <div class="mode-group" aria-label="Display mode">
          <button class="mode-button active" data-mode="grid" type="button">Grid</button>
          <button class="mode-button" data-mode="rect" type="button">Rectangle</button>
        </div>

        <div class="step-controls" aria-label="Animation step controls">
          <button id="prevButton" class="step-button" type="button" aria-label="Previous step">
            <span aria-hidden="true">&larr;</span>
            Prev
          </button>
          <button id="nextButton" class="step-button primary-button" type="button" aria-label="Next step">
            Next
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </section>

      <section class="stage-wrap">
        <div class="rect-toolbar is-hidden" id="rectToolbar" aria-label="Rectangle interaction controls">
          <span id="selectedPartLabel">Selected: overlap</span>
          <button id="rotateLeftButton" type="button">Rotate left</button>
          <button id="rotateRightButton" type="button">Rotate right</button>
          <button id="resetPartsButton" type="button">Reset pieces</button>
        </div>
        <div class="measurement-grid">
          <div class="axis-label axis-top"><span id="colAxis">15 columns wide</span></div>
          <div class="axis-label axis-left"><span id="rowAxis">15 rows tall</span></div>
          <div class="grid-stage" id="gridStage" aria-label="Animated multiplication grid"></div>
          <div class="rect-stage is-hidden" id="rectStage" aria-label="Animated multiplication rectangle"></div>
        </div>
      </section>
    </section>

    <aside class="math-panel" aria-label="Calculation breakdown">
      <details class="panel-section collapsible-section">
        <summary>
          <span class="panel-label">Original</span>
          <span aria-hidden="true">+</span>
        </summary>
        <div class="equation-line">
          <span id="baseExpression">15 x 15</span>
          <strong id="baseValue">225</strong>
        </div>
      </details>

      <details class="panel-section collapsible-section">
        <summary>
          <span class="panel-label">Change</span>
          <span aria-hidden="true">+</span>
        </summary>
        <div id="changeList" class="change-list"></div>
      </details>

      <div class="panel-section total-section">
        <p class="panel-label">Target</p>
        <div class="equation-line total-line">
          <span id="targetExpression">14 x 16</span>
          <strong id="targetValue">224</strong>
        </div>
      </div>
    </aside>
  </main>
  <div class="chip-row">
    <div class="chip try"><span class="chip-label">💡 Try this</span>
      Start at 15 × 15, then step to 14 × 16. Which one is bigger?</div>
    <div class="chip life"><span class="chip-label">🌟 Real life</span>
      A classroom has 15 rows with 15 chairs each. One row leaves, one chair joins every row — more seats or fewer?</div>
  </div>`;

export function mountPlay(container) {
  container.innerHTML = `<div class="area-model">${MARKUP}</div>`;
  const root = container.querySelector(".area-model");
  const windowListeners = [];
  const on = (target, type, fn) => {
    target.addEventListener(type, fn);
    if (target === window || target === document) windowListeners.push([target, type, fn]);
  };

  const elements = {
    baseRows: root.querySelector("#baseRows"),
    baseCols: root.querySelector("#baseCols"),
    targetRows: root.querySelector("#targetRows"),
    targetCols: root.querySelector("#targetCols"),
    stageWrap: root.querySelector(".stage-wrap"),
    gridStage: root.querySelector("#gridStage"),
    rectStage: root.querySelector("#rectStage"),
    rectToolbar: root.querySelector("#rectToolbar"),
    selectedPartLabel: root.querySelector("#selectedPartLabel"),
    rotateLeftButton: root.querySelector("#rotateLeftButton"),
    rotateRightButton: root.querySelector("#rotateRightButton"),
    resetPartsButton: root.querySelector("#resetPartsButton"),
    axisTop: root.querySelector(".axis-top"),
    axisLeft: root.querySelector(".axis-left"),
    prevButton: root.querySelector("#prevButton"),
    nextButton: root.querySelector("#nextButton"),
    presets: [...root.querySelectorAll(".preset")],
    modeButtons: [...root.querySelectorAll(".mode-button")],
    expressionLabel: root.querySelector("#expressionLabel"),
    resultValue: root.querySelector("#resultValue"),
    baseExpression: root.querySelector("#baseExpression"),
    baseValue: root.querySelector("#baseValue"),
    targetExpression: root.querySelector("#targetExpression"),
    targetValue: root.querySelector("#targetValue"),
    changeList: root.querySelector("#changeList"),
    rowAxis: root.querySelector("#rowAxis"),
    colAxis: root.querySelector("#colAxis"),
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const parseInput = (input) => clamp(Number.parseInt(input.value, 10) || 1, 1, 30);

  let currentPhase = "base";
  let currentMode = "grid";
  const RECT_GAP_UNITS = 1.25;
  const rectTransforms = {
    base: { dx: 0, dy: 0, rotation: 0 },
    row: { dx: 0, dy: 0, rotation: 0 },
    col: { dx: 0, dy: 0, rotation: 0 },
  };
  let selectedRectPart = "base";
  let activeDrag = null;

  function getState() {
    const baseRows = parseInput(elements.baseRows);
    const baseCols = parseInput(elements.baseCols);
    const targetRows = parseInput(elements.targetRows);
    const targetCols = parseInput(elements.targetCols);

    return {
      baseRows,
      baseCols,
      targetRows,
      targetCols,
      maxRows: Math.max(baseRows, targetRows),
      maxCols: Math.max(baseCols, targetCols),
    };
  }

  function formatSigned(value) {
    return value > 0 ? `+${value}` : `${value}`;
  }

  function buildTerms(state) {
    const rowDelta = state.targetRows - state.baseRows;
    const colDelta = state.targetCols - state.baseCols;
    const rowTerm = rowDelta * state.baseCols;
    const colTerm = colDelta * state.targetRows;

    const terms = [];
    if (rowDelta !== 0) {
      terms.push({
        key: "row",
        label: `${formatSigned(rowDelta)} row${Math.abs(rowDelta) === 1 ? "" : "s"} x ${state.baseCols}`,
        value: rowTerm,
        swatch: rowDelta > 0 ? "row" : "remove",
      });
    }
    if (colDelta !== 0) {
      terms.push({
        key: "col",
        label: `${formatSigned(colDelta)} column${Math.abs(colDelta) === 1 ? "" : "s"} x ${state.targetRows}`,
        value: colTerm,
        swatch: colDelta > 0 ? "col" : "remove",
      });
    }

    if (!terms.length) {
      terms.push({
        key: "same",
        label: "No row or column change",
        value: 0,
        swatch: "corner",
      });
    }

    return terms;
  }

  function classifyCell(row, col, state, phase) {
    const inBase = row <= state.baseRows && col <= state.baseCols;
    const inTarget = row <= state.targetRows && col <= state.targetCols;
    const rowAdded = row > state.baseRows && row <= state.targetRows && col <= state.baseCols;
    const colAdded = col > state.baseCols && col <= state.targetCols && row <= state.baseRows;
    const cornerAdded =
      row > state.baseRows &&
      row <= state.targetRows &&
      col > state.baseCols &&
      col <= state.targetCols;

    if (phase === "base") {
      if (!inBase) return "cell hidden-phase";
      return "cell base";
    }

    if (!inTarget && inBase) return "cell remove removing-phase";
    if (!inTarget) return "cell hidden-phase";
    if (rowAdded && colAdded) return "cell add-col";
    if (rowAdded) return "cell add-row";
    if (colAdded) return "cell add-col";
    if (cornerAdded) return "cell add-col";
    return "cell base";
  }

  function renderGrid(state, phase = currentPhase) {
    const totalCells = state.maxRows * state.maxCols;
    elements.gridStage.style.setProperty("--cols", state.maxCols);
    elements.gridStage.style.setProperty("--rows", state.maxRows);

    if (elements.gridStage.children.length !== totalCells) {
      elements.gridStage.replaceChildren();
      for (let row = 1; row <= state.maxRows; row += 1) {
        for (let col = 1; col <= state.maxCols; col += 1) {
          const cell = document.createElement("span");
          cell.setAttribute("aria-hidden", "true");
          cell.dataset.row = row;
          cell.dataset.col = col;
          elements.gridStage.appendChild(cell);
        }
      }
    }

    [...elements.gridStage.children].forEach((cell) => {
      const row = Number(cell.dataset.row);
      const col = Number(cell.dataset.col);
      cell.className = classifyCell(row, col, state, phase);
    });
  }

  function ensureRectPart(key) {
    let part = elements.rectStage.querySelector(`[data-part="${key}"]`);
    if (!part) {
      part = document.createElement("div");
      part.dataset.part = key;
      part.tabIndex = 0;
      const label = document.createElement("span");
      label.className = "rect-label";
      const topSide = document.createElement("span");
      topSide.className = "part-side top";
      const leftSide = document.createElement("span");
      leftSide.className = "part-side left";
      part.append(label, topSide, leftSide);
      part.addEventListener("pointerdown", handleRectPointerDown);
      part.addEventListener("focus", () => selectRectPart(key));
      part.addEventListener("click", () => selectRectPart(key));
      elements.rectStage.append(part);
    }
    return part;
  }

  function getTransform(key) {
    if (!rectTransforms[key]) {
      rectTransforms[key] = { dx: 0, dy: 0, rotation: 0 };
    }
    return rectTransforms[key];
  }

  function getPartName(key) {
    return {
      base: "overlap",
      row: "row change",
      col: "column change",
    }[key] || key;
  }

  function getPartTransform(key, hidden = false) {
    const transform = getTransform(key);
    const scale = hidden ? " scale(0.94)" : "";
    return `translate(${transform.dx}px, ${transform.dy}px) rotate(${transform.rotation}deg)${scale}`;
  }

  function resetRectTransforms() {
    Object.values(rectTransforms).forEach((transform) => {
      transform.dx = 0;
      transform.dy = 0;
      transform.rotation = 0;
    });
  }

  function selectRectPart(key) {
    const part = elements.rectStage.querySelector(`[data-part="${key}"]`);
    if (!part || part.classList.contains("is-part-hidden")) return;
    selectedRectPart = key;
    elements.selectedPartLabel.textContent = `Selected: ${getPartName(key)}`;
    [...elements.rectStage.querySelectorAll(".rect-part")].forEach((rectPart) => {
      rectPart.classList.toggle("is-selected", rectPart.dataset.part === key);
    });
  }

  function applyRectTransform(part, hidden = false) {
    part.style.transform = getPartTransform(part.dataset.part, hidden);
  }

  function syncRectSelection() {
    const selectedPart = elements.rectStage.querySelector(`[data-part="${selectedRectPart}"]`);
    if (!selectedPart || selectedPart.classList.contains("is-part-hidden")) {
      selectedRectPart = "base";
    }
    elements.selectedPartLabel.textContent = `Selected: ${getPartName(selectedRectPart)}`;
    [...elements.rectStage.querySelectorAll(".rect-part")].forEach((rectPart) => {
      rectPart.classList.toggle(
        "is-selected",
        rectPart.dataset.part === selectedRectPart && !rectPart.classList.contains("is-part-hidden"),
      );
    });
  }

  function handleRectPointerDown(event) {
    if (currentMode !== "rect" || event.currentTarget.classList.contains("is-part-hidden")) return;

    const part = event.currentTarget;
    selectRectPart(part.dataset.part);
    const transform = getTransform(part.dataset.part);
    activeDrag = {
      part,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startDx: transform.dx,
      startDy: transform.dy,
    };
    part.classList.add("is-dragging");
    part.setPointerCapture(event.pointerId);
  }

  function handleRectPointerMove(event) {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;

    const transform = getTransform(activeDrag.part.dataset.part);
    transform.dx = activeDrag.startDx + event.clientX - activeDrag.startX;
    transform.dy = activeDrag.startDy + event.clientY - activeDrag.startY;
    applyRectTransform(activeDrag.part);
  }

  function handleRectPointerUp(event) {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;

    activeDrag.part.classList.remove("is-dragging");
    activeDrag = null;
  }

  function rotateSelectedPart(amount) {
    const part = elements.rectStage.querySelector(`[data-part="${selectedRectPart}"]`);
    if (!part || part.classList.contains("is-part-hidden")) return;

    const transform = getTransform(selectedRectPart);
    transform.rotation = (transform.rotation + amount + 360) % 360;
    applyRectTransform(part);
  }

  function resetPlacedParts() {
    resetRectTransforms();
    [...elements.rectStage.querySelectorAll(".rect-part")].forEach((part) => {
      applyRectTransform(part, part.classList.contains("is-part-hidden"));
    });
  }

  function placeRectPart(part, config, unit) {
    const left = Math.round(config.x * unit);
    const top = Math.round(config.y * unit);
    const width = Math.round(config.width * unit);
    const height = Math.round(config.height * unit);

    part.className = [
      "rect-part",
      config.kind,
      config.hidden ? "is-part-hidden" : "",
      selectedRectPart === part.dataset.part && !config.hidden ? "is-selected" : "",
      config.width <= 1.6 ? "slim-col" : "",
      config.height <= 1.6 ? "slim-row" : "",
    ]
      .filter(Boolean)
      .join(" ");
    part.style.left = `${left}px`;
    part.style.top = `${top}px`;
    part.style.width = `${width}px`;
    part.style.height = `${height}px`;
    applyRectTransform(part, config.hidden);
    part.querySelector(".rect-label").textContent = config.label;
    part.querySelector(".part-side.top").textContent = config.widthLabel;
    part.querySelector(".part-side.left").textContent = config.heightLabel;
    part.setAttribute("aria-hidden", config.hidden ? "true" : "false");
  }

  function getRectLayout(state, phase = currentPhase) {
    const rowDelta = state.targetRows - state.baseRows;
    const colDelta = state.targetCols - state.baseCols;
    const commonRows = Math.min(state.baseRows, state.targetRows);
    const commonCols = Math.min(state.baseCols, state.targetCols);
    const rowPartY = rowDelta > 0 ? state.baseRows + RECT_GAP_UNITS : state.targetRows + RECT_GAP_UNITS;
    const colPartX = colDelta > 0 ? state.baseCols + RECT_GAP_UNITS : state.targetCols + RECT_GAP_UNITS;
    const rowPartWidth = state.baseCols;
    const colPartHeight = state.targetRows;
    const targetWidthUnits =
      colDelta === 0 ? state.targetCols : Math.min(state.baseCols, state.targetCols) + RECT_GAP_UNITS + Math.abs(colDelta);
    const targetHeightUnits =
      rowDelta === 0 ? state.targetRows : Math.max(state.targetRows, Math.min(state.baseRows, state.targetRows) + RECT_GAP_UNITS + Math.abs(rowDelta));
    const widthUnits = Math.max(state.baseCols, targetWidthUnits, rowPartWidth);
    const heightUnits = Math.max(state.baseRows, targetHeightUnits, colPartHeight);

    if (phase === "base") {
      return {
        widthUnits,
        heightUnits,
        guideWidthUnits: state.baseCols,
        guideHeightUnits: state.baseRows,
        parts: {
          base: {
            kind: "base",
            x: 0,
            y: 0,
            width: state.baseCols,
            height: state.baseRows,
            widthLabel: `${state.baseCols}`,
            heightLabel: `${state.baseRows}`,
            label: `${state.baseRows} x ${state.baseCols}`,
          },
          row: {
            kind: rowDelta > 0 ? "add-row" : "remove",
            x: 0,
            y: rowDelta === 0 ? state.baseRows + RECT_GAP_UNITS : rowPartY,
            width: rowPartWidth,
            height: Math.max(Math.abs(rowDelta), 1),
            widthLabel: `${rowPartWidth}`,
            heightLabel: `${Math.abs(rowDelta)}`,
            label: `${formatSigned(rowDelta * state.baseCols)}`,
            hidden: true,
          },
          col: {
            kind: colDelta > 0 ? "add-col" : "remove",
            x: colDelta === 0 ? state.baseCols + RECT_GAP_UNITS : colPartX,
            y: 0,
            width: Math.max(Math.abs(colDelta), 1),
            height: Math.max(colPartHeight, 1),
            widthLabel: `${Math.abs(colDelta)}`,
            heightLabel: `${colPartHeight}`,
            label: `${formatSigned(colDelta * state.targetRows)}`,
            hidden: true,
          },
        },
      };
    }

    return {
      widthUnits,
      heightUnits,
      guideWidthUnits: targetWidthUnits,
      guideHeightUnits: state.targetRows,
      parts: {
        base: {
          kind: "base",
          x: 0,
          y: 0,
          width: commonCols,
          height: commonRows,
          widthLabel: `${commonCols}`,
          heightLabel: `${commonRows}`,
          label: `${commonRows} x ${commonCols}`,
        },
        row: {
          kind: rowDelta > 0 ? "add-row" : "remove",
          x: 0,
          y: rowDelta === 0 ? commonRows + RECT_GAP_UNITS : rowPartY,
          width: rowPartWidth,
          height: Math.max(Math.abs(rowDelta), 1),
          widthLabel: `${rowPartWidth}`,
          heightLabel: `${Math.abs(rowDelta)}`,
          label: `${formatSigned(rowDelta * state.baseCols)}`,
          hidden: rowDelta === 0,
        },
        col: {
          kind: colDelta > 0 ? "add-col" : "remove",
          x: colDelta === 0 ? commonCols + RECT_GAP_UNITS : colPartX,
          y: 0,
          width: Math.max(Math.abs(colDelta), 1),
          height: Math.max(colPartHeight, 1),
          widthLabel: `${Math.abs(colDelta)}`,
          heightLabel: `${colPartHeight}`,
          label: `${formatSigned(colDelta * state.targetRows)}`,
          hidden: colDelta === 0,
        },
      },
    };
  }

  function renderRectangle(state, phase = currentPhase) {
    const layout = getRectLayout(state, phase);
    const availableWidth = Math.max(elements.stageWrap.clientWidth - 128, 280);
    const availableHeight = Math.max(elements.stageWrap.clientHeight - 96, 260);
    const unit = Math.max(12, Math.floor(Math.min(availableWidth / layout.widthUnits, availableHeight / layout.heightUnits, 30)));
    elements.rectStage.style.setProperty("--rect-width", `${Math.round(layout.widthUnits * unit)}px`);
    elements.rectStage.style.setProperty("--rect-height", `${Math.round(layout.heightUnits * unit)}px`);
    elements.rectStage.dataset.unit = unit;
    elements.rectStage.dataset.guideWidthUnits = layout.guideWidthUnits;
    elements.rectStage.dataset.guideHeightUnits = layout.guideHeightUnits;

    Object.entries(layout.parts).forEach(([key, config]) => {
      placeRectPart(ensureRectPart(key), config, unit);
    });
    syncRectSelection();
  }

  function syncDimensionGuides(state, phase = currentPhase) {
    if (currentMode === "rect") {
      const unit = Number(elements.rectStage.dataset.unit) || 1;
      const guideWidthUnits = Number(elements.rectStage.dataset.guideWidthUnits) || state.baseCols;
      const guideHeightUnits = Number(elements.rectStage.dataset.guideHeightUnits) || state.baseRows;
      elements.axisTop.style.width = `${Math.round(guideWidthUnits * unit)}px`;
      elements.axisTop.style.marginLeft = "0px";
      elements.axisLeft.style.height = `${Math.round(guideHeightUnits * unit)}px`;
      elements.axisLeft.style.marginTop = "0px";
      return;
    }

    const displayRows = phase === "base" ? state.baseRows : state.targetRows;
    const displayCols = phase === "base" ? state.baseCols : state.targetCols;
    const firstCell = elements.gridStage.querySelector('[data-row="1"][data-col="1"]');
    const widthCell = elements.gridStage.querySelector(`[data-row="1"][data-col="${displayCols}"]`);
    const heightCell = elements.gridStage.querySelector(`[data-row="${displayRows}"][data-col="1"]`);

    if (!firstCell || !widthCell || !heightCell) return;

    const stageRect = elements.gridStage.getBoundingClientRect();
    const firstRect = firstCell.getBoundingClientRect();
    const widthRect = widthCell.getBoundingClientRect();
    const heightRect = heightCell.getBoundingClientRect();

    elements.axisTop.style.width = `${widthRect.right - firstRect.left}px`;
    elements.axisTop.style.marginLeft = `${firstRect.left - stageRect.left}px`;
    elements.axisLeft.style.height = `${heightRect.bottom - firstRect.top}px`;
    elements.axisLeft.style.marginTop = `${firstRect.top - stageRect.top}px`;
  }

  function renderMath(state, phase = currentPhase) {
    const baseValue = state.baseRows * state.baseCols;
    const targetValue = state.targetRows * state.targetCols;
    const targetExpression = `${state.targetRows} x ${state.targetCols}`;
    const baseExpression = `${state.baseRows} x ${state.baseCols}`;
    const displayRows = phase === "base" ? state.baseRows : state.targetRows;
    const displayCols = phase === "base" ? state.baseCols : state.targetCols;
    const displayExpression = phase === "base" ? baseExpression : targetExpression;
    const displayValue = phase === "base" ? baseValue : targetValue;

    elements.expressionLabel.textContent = displayExpression;
    elements.resultValue.textContent = displayValue;
    elements.baseExpression.textContent = baseExpression;
    elements.baseValue.textContent = baseValue;
    elements.targetExpression.textContent = targetExpression;
    elements.targetValue.textContent = targetValue;
    elements.rowAxis.textContent = `${displayRows} row${displayRows === 1 ? "" : "s"} tall`;
    elements.colAxis.textContent = `${displayCols} column${displayCols === 1 ? "" : "s"} wide`;

    elements.changeList.replaceChildren(
      ...buildTerms(state).map((term) => {
        const row = document.createElement("div");
        row.className = "change-row";

        const name = document.createElement("span");
        name.className = "change-name";

        const swatch = document.createElement("span");
        swatch.className = `swatch ${term.swatch}`;
        swatch.setAttribute("aria-hidden", "true");

        const label = document.createElement("span");
        label.textContent = term.label;

        const value = document.createElement("strong");
        value.textContent = formatSigned(term.value);

        name.append(swatch, label);
        row.append(name, value);
        return row;
      }),
    );
  }

  function syncPresetState(state) {
    elements.presets.forEach((preset) => {
      const isActive =
        Number(preset.dataset.rows) === state.targetRows &&
        Number(preset.dataset.cols) === state.targetCols;
      preset.classList.toggle("active", isActive);
    });
  }

  function render(phase = currentPhase) {
    const state = getState();
    for (const [key, input] of Object.entries({
      baseRows: elements.baseRows,
      baseCols: elements.baseCols,
      targetRows: elements.targetRows,
      targetCols: elements.targetCols,
    })) {
      input.value = state[key];
    }

    renderGrid(state, phase);
    renderRectangle(state, phase);
    elements.gridStage.classList.toggle("is-hidden", currentMode !== "grid");
    elements.rectStage.classList.toggle("is-hidden", currentMode !== "rect");
    elements.rectToolbar.classList.toggle("is-hidden", currentMode !== "rect");
    syncDimensionGuides(state, phase);
    renderMath(state, phase);
    syncPresetState(state);
    elements.modeButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.mode === currentMode);
    });
    elements.prevButton.disabled = phase === "base";
    elements.nextButton.disabled = phase === "target";
  }

  function updateFromInput() {
    currentPhase = "base";
    selectedRectPart = "base";
    resetRectTransforms();
    render("base");
  }

  elements.prevButton.addEventListener("click", () => {
    currentPhase = "base";
    render("base");
  });

  elements.nextButton.addEventListener("click", () => {
    currentPhase = "target";
    render("target");
  });

  [elements.baseRows, elements.baseCols, elements.targetRows, elements.targetCols].forEach((input) => {
    input.addEventListener("input", updateFromInput);
  });

  on(window, "pointermove", handleRectPointerMove);
  on(window, "pointerup", handleRectPointerUp);
  on(window, "pointercancel", handleRectPointerUp);

  on(window, "resize", () => {
    render(currentPhase);
  });

  elements.presets.forEach((preset) => {
    preset.addEventListener("click", () => {
      elements.targetRows.value = preset.dataset.rows;
      elements.targetCols.value = preset.dataset.cols;
      currentPhase = "base";
      selectedRectPart = "base";
      resetRectTransforms();
      render("base");
    });
  });

  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentMode = button.dataset.mode;
      render(currentPhase);
    });
  });

  elements.rotateLeftButton.addEventListener("click", () => rotateSelectedPart(-90));
  elements.rotateRightButton.addEventListener("click", () => rotateSelectedPart(90));
  elements.resetPartsButton.addEventListener("click", resetPlacedParts);

  render();

  return () => {
    for (const [target, type, fn] of windowListeners) {
      target.removeEventListener(type, fn);
    }
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(12, 18);
    const b = randInt(12, 18);
    const prompt = `What is ${a} × ${b}?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = a * b;
    const wrongs = new Set([correct + 10, correct - 10, correct + b, correct - a]
      .filter((w) => w > 0 && w !== correct));
    const tens = b * 10;
    const rest = (a - 10) * b;
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].slice(0, 3).map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Build the rectangle: 10 × ${b} = ${tens}, then ${a - 10} more rows of ${b} = ${rest}. Add them!`,
    };
  }
  return {
    type: "choice", prompt: "What is 12 × 12?",
    hint: "10 × 12 = 120, then 2 more rows of 12 = 24. Add them!",
    choices: [{ label: "144", correct: true }, { label: "124", correct: false }, { label: "142", correct: false }],
  };
}

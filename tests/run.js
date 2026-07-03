const results = [];

export function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

export function assert(cond, msg = "assertion failed") {
  if (!cond) throw new Error(msg);
}

export function assertEqual(actual, expected, msg = "") {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${msg} expected ${b}, got ${a}`.trim());
}

export function render() {
  const failed = results.filter((r) => !r.ok);
  document.querySelector("#results").innerHTML = results
    .map(
      (r) =>
        `<li class="${r.ok ? "pass" : "fail"}">${r.ok ? "✓" : "✗"} ${r.name}${
          r.ok ? "" : ` — ${r.error.message}`
        }</li>`
    )
    .join("");
  const summary = document.querySelector("#summary");
  summary.textContent =
    failed.length === 0
      ? `All ${results.length} tests passed`
      : `${failed.length} of ${results.length} tests FAILED`;
  summary.className = failed.length === 0 ? "pass" : "fail";
}

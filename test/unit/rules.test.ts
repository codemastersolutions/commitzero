import test from "node:test";
import assert from "node:assert";
import { isBypassCommit, lintCommit, defaultOptions } from "../../dist/esm/core/rules.js";

test("valid conventional commit", () => {
  const res = lintCommit({ type: "feat", subject: "add x" }, defaultOptions);
  assert.equal(res.valid, true);
});

test("invalid type", () => {
  const res = lintCommit({ type: "foo", subject: "x" }, defaultOptions);
  assert.equal(res.valid, false);
});

test("require blank line between header and body", () => {
  const res = lintCommit(
    {
      type: "feat",
      subject: "add x",
      body: "details",
      meta: { header: "feat: add x", hasBlankAfterHeader: false, hasBlankBeforeFooter: false },
    },
    defaultOptions
  );
  assert.equal(res.valid, false);
});

test("breaking change requires footer", () => {
  const res = lintCommit({ type: "feat", subject: "add x!", isBreaking: true }, defaultOptions);
  assert.equal(res.valid, false);
});

test("scope rules cover requireScope, allowed scopes, pattern and lowercase", () => {
  {
    const res = lintCommit(
      { type: "feat", subject: "add x" },
      { ...defaultOptions, requireScope: true }
    );
    assert.equal(res.valid, false);
    assert.ok(res.errors.length > 0);
  }

  {
    const res = lintCommit(
      { type: "feat", scope: "core", subject: "add x" },
      { ...defaultOptions, scopes: ["api"] }
    );
    assert.equal(res.valid, false);
  }

  {
    const res = lintCommit(
      { type: "feat", scope: "bad@", subject: "add x" },
      { ...defaultOptions, scopes: ["bad@"] }
    );
    assert.equal(res.valid, false);
  }

  {
    const res = lintCommit(
      { type: "feat", scope: "Core", subject: "add x" },
      { ...defaultOptions, scopes: ["Core"] }
    );
    assert.equal(res.valid, false);
  }
});

test("type rules cover lowercase enforcement", () => {
  const res = lintCommit({ type: "FEAT", subject: "add x" }, defaultOptions);
  assert.equal(res.valid, false);
});

test("subject, footer and breaking options cover warnings and errors", () => {
  const tooLong = "a".repeat(defaultOptions.maxSubjectLength + 1);
  const res1 = lintCommit({ type: "feat", subject: tooLong }, defaultOptions);
  assert.equal(res1.valid, true);
  assert.ok(res1.warnings.length > 0);

  const res2 = lintCommit(
    {
      type: "feat",
      subject: "add x",
      footers: [{ key: "Unknown", value: "1" }],
      meta: { header: "feat: add x", hasBlankAfterHeader: true, hasBlankBeforeFooter: true },
    },
    defaultOptions
  );
  assert.equal(res2.valid, true);
  assert.ok(res2.warnings.length > 0);

  const res3 = lintCommit(
    { type: "feat", subject: "add x!", isBreaking: true },
    { ...defaultOptions, allowBreaking: false }
  );
  assert.equal(res3.valid, false);
});

test("subject rules cover empty and period-ending subjects", () => {
  const res1 = lintCommit({ type: "feat", subject: "   " }, defaultOptions);
  assert.equal(res1.valid, false);
  const res2 = lintCommit({ type: "feat", subject: "add x." }, defaultOptions);
  assert.equal(res2.valid, false);
});

test("footer rules require blank line before footers when footers exist", () => {
  const res = lintCommit(
    {
      type: "feat",
      subject: "add x",
      footers: [{ key: "Refs", value: "123" }],
      meta: { header: "feat: add x", hasBlankAfterHeader: true, hasBlankBeforeFooter: false },
    },
    defaultOptions
  );
  assert.equal(res.valid, false);
});

test("breaking rules allow breaking when configured and footer is present", () => {
  const ok = lintCommit(
    {
      type: "feat",
      subject: "add x",
      isBreaking: true,
      footers: [{ key: "BREAKING CHANGE", value: "details" }],
      meta: { header: "feat!: add x", hasBlankAfterHeader: true, hasBlankBeforeFooter: true },
    },
    defaultOptions
  );
  assert.equal(ok.valid, true);

  const notAllowed = lintCommit(
    {
      type: "feat",
      subject: "add x",
      isBreaking: true,
      footers: [{ key: "BREAKING CHANGE", value: "details" }],
      meta: { header: "feat!: add x", hasBlankAfterHeader: true, hasBlankBeforeFooter: true },
    },
    { ...defaultOptions, allowBreaking: false }
  );
  assert.equal(notAllowed.valid, false);
});

test("isBypassCommit detects fixup, squash, amend, merge and revert messages", () => {
  assert.equal(isBypassCommit("fixup! feat: add thing"), true);
  assert.equal(isBypassCommit("squash! fix memory leak"), true);
  assert.equal(isBypassCommit("amend! refactor core"), true);
  assert.equal(isBypassCommit("Merge branch 'feature/x' into main"), true);
  assert.equal(isBypassCommit("merge remote-tracking branch 'origin/main'"), true);
  assert.equal(isBypassCommit('Revert "feat: add thing"'), true);
  assert.equal(isBypassCommit('revert "fix: bug"'), true);
  assert.equal(isBypassCommit("WIP: working on it"), true);
  assert.equal(isBypassCommit("wip almost done"), true);
  assert.equal(isBypassCommit("WIP temporary"), true);

  assert.equal(isBypassCommit("feat: add thing"), false);
  assert.equal(isBypassCommit("fix: bug"), false);
  assert.equal(isBypassCommit(""), false);
  assert.equal(isBypassCommit("fixup without exclamation"), false);
});

test("lintCommit bypasses all rules for special commit messages", () => {
  const cases = [
    "fixup! feat: add x",
    "squash! docs update",
    "amend! change api",
    "Merge branch 'x' into y",
    'Revert "feat: add bad thing"',
    "WIP: doing something",
  ];
  for (const header of cases) {
    const parsed = {
      type: "",
      subject: "",
      meta: { header, hasBlankAfterHeader: false, hasBlankBeforeFooter: false },
    };
    const res = lintCommit(parsed, defaultOptions);
    assert.equal(res.valid, true, `Expected bypass for header: ${header}`);
    assert.deepEqual(res.errors, []);
  }
});

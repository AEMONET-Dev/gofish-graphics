import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBenchArgs, syntheticSweep } from "./bench-sweep.ts";

const families = { count: ["spread", "stack"], nest: true };
const sizes = (argv: string[], family: string) =>
  syntheticSweep(families, parseBenchArgs(argv))
    .filter((point) => point.family === family)
    .map((point) => point.n);

test("full main and manual benchmarks retain the original count and depth grids", () => {
  assert.deepEqual(
    sizes(["all"], "spread"),
    [10, 30, 100, 300, 1000, 3000, 10000, 30000]
  );
  assert.deepEqual(sizes(["all"], "nest"), [1, 2, 4, 8, 16, 32, 64, 128]);
});

test("PR cap removes only oversized count points from every family", () => {
  const argv = ["synthetic", "--max-n", "10000"];
  for (const family of families.count) {
    assert.deepEqual(sizes(argv, family), [10, 30, 100, 300, 1000, 3000, 10000]);
  }
  assert.deepEqual(sizes(argv, "nest"), sizes([], "nest"));
  assert.deepEqual(
    syntheticSweep(
      families,
      parseBenchArgs([
        ...argv,
        "--ab-dir",
        "/tmp/base",
        "--ab-out",
        "/tmp/result.json",
      ])
    ),
    syntheticSweep(families, parseBenchArgs(argv))
  );
});

test("mode parsing ignores cap, filter and interleaving option values", () => {
  const args = parseBenchArgs([
    "--max-n",
    "10000",
    "--filter",
    "SpReAd",
    "--ab-dir",
    "/tmp/base",
    "synthetic",
  ]);
  assert.equal(args.mode, "synthetic");
  assert.equal(args.abDir, "/tmp/base");
  assert.deepEqual(
    new Set(syntheticSweep(families, args).map(({ family }) => family)),
    new Set(["spread"])
  );
  assert.equal(parseBenchArgs(["--max-n", "10000"]).mode, "all");
});

test("quick sweep is unchanged without a cap and respects a smaller cap", () => {
  assert.deepEqual(sizes(["--quick"], "spread"), [10, 100, 1000]);
  assert.deepEqual(sizes(["--quick", "--max-n", "100"], "spread"), [10, 100]);
  assert.deepEqual(sizes(["--quick", "--max-n", "100"], "nest"), [2, 8]);
});

test("invalid cap is rejected instead of silently skipping all count measurements", () => {
  for (const argv of [
    ["--max-n"],
    ["--max-n", "--quick"],
    ["--max-n", "NaN"],
    ["--max-n", "0"],
    ["--max-n", "9"],
    ["--max-n", "10.5"],
    ["--max-n", "99999999999999999999"],
  ]) {
    assert.throws(
      () => parseBenchArgs(argv),
      /--max-n must be an integer of at least 10/
    );
  }
});

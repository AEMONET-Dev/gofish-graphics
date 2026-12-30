/** Parse bench options without launching a browser or building the engine. */
export function parseBenchArgs(argv: string[]) {
  const filterIdx = argv.indexOf("--filter");
  const abDirIdx = argv.indexOf("--ab-dir");
  const abOutIdx = argv.indexOf("--ab-out");
  const rulerIdx = argv.indexOf("--ruler");
  const maxNIdx = argv.indexOf("--max-n");
  const flagValueIdxs = new Set(
    [filterIdx, abDirIdx, abOutIdx, rulerIdx, maxNIdx]
      .filter((i) => i >= 0)
      .map((i) => i + 1)
  );
  const value = (i: number) => (i >= 0 ? argv[i + 1] : undefined);
  let maxN: number | undefined;
  if (maxNIdx >= 0) {
    const raw = value(maxNIdx);
    const count = Number(raw);
    if (
      !raw ||
      !/^\d+$/.test(raw) ||
      !Number.isSafeInteger(count) ||
      count < 10
    ) {
      throw new Error("--max-n must be an integer of at least 10");
    }
    maxN = count;
  }

  return {
    mode:
      argv.find((a, i) => !a.startsWith("--") && !flagValueIdxs.has(i)) ??
      "all",
    quick: argv.includes("--quick"),
    filter: value(filterIdx),
    abDir: value(abDirIdx),
    abOut: value(abOutIdx),
    rulerDir: value(rulerIdx),
    maxN,
  };
}

/** The (family, n) sweep points, shared by the plain and A/B paths. */
export function syntheticSweep(
  families: { count: string[]; nest: boolean },
  { quick, filter, maxN }: Pick<
    ReturnType<typeof parseBenchArgs>,
    "quick" | "filter" | "maxN"
  >
): { family: string; n: number }[] {
  const filterLc = filter?.toLowerCase();
  // Preserve the full default grid for main and manual runs. The optional cap
  // applies only to count families, not to the separate tree depth experiment.
  const counts = quick
    ? [10, 100, 1000]
    : [10, 30, 100, 300, 1000, 3000, 10000, 30000];
  const depths = quick ? [2, 8] : [1, 2, 4, 8, 16, 32, 64, 128];
  const out: { family: string; n: number }[] = [];
  const countFamilies = filterLc
    ? families.count.filter((f) => f.includes(filterLc))
    : families.count;
  for (const family of countFamilies)
    for (const n of counts)
      if (maxN === undefined || n <= maxN) out.push({ family, n });
  if (families.nest && (!filterLc || "nest".includes(filterLc)))
    for (const depth of depths) out.push({ family: "nest", n: depth });
  return out;
}

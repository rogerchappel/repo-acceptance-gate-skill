export function renderMarkdown(report) {
  const lines = [
    "# Repository Acceptance Gate",
    "",
    `Repository: ${report.root}`,
    `Package: ${report.packageName || "n/a"}`,
    `Generated: ${report.generatedAt}`,
    `Recommendation: ${report.recommendation}`,
    "",
    "## Checks",
    "",
    "| Check | Result | Evidence |",
    "| --- | --- | --- |"
  ];
  for (const check of report.checks) {
    lines.push(`| ${escapeTableCell(check.id)} | ${check.pass ? "pass" : "missing"} | ${escapeTableCell(check.message)} |`);
  }
  lines.push("", "## Language manifests", "", `- Python pyproject.toml: ${report.manifests?.python?.pyprojectToml ? "present" : "absent"}`, `- Python requirements.txt: ${report.manifests?.python?.requirementsTxt ? "present" : "absent"}`, `- Rust Cargo.toml: ${report.manifests?.rust?.cargoToml ? "present" : "absent"}`, "", "## Commands", "");
  for (const [name, command] of Object.entries(report.commands)) {
    lines.push(`- npm run ${renderCodeSpan(name)}: ${renderCodeSpan(command)}`);
  }
  if (!Object.keys(report.commands).length) lines.push("No required package scripts detected.");
  if (report.summary.blockers.length) lines.push("", "## Blockers", "", ...report.summary.blockers.map((item) => `- ${item}`));
  return lines.join("\n") + "\n";
}

export function renderSarif(report) {
  const results = report.checks
    .filter((check) => !check.pass)
    .map((check) => ({
      ruleId: check.id,
      level: report.recommendation === "block" ? "error" : "warning",
      message: { text: check.message },
    }));
  const rules = report.checks.map((check) => ({
    id: check.id,
    shortDescription: { text: check.message },
  }));
  return JSON.stringify({
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: { name: "repo-acceptance-gate", rules } },
      results,
      properties: { recommendation: report.recommendation },
    }],
  }, null, 2) + "\n";
}

function escapeTableCell(value) {
  return String(value).replaceAll("\\", "\\\\").replaceAll("|", "\\|").replaceAll(/\r?\n/g, "<br>");
}

function renderCodeSpan(value) {
  const text = String(value);
  const longestDelimiter = Math.max(0, ...Array.from(text.matchAll(/`+/g), (match) => match[0].length));
  const delimiter = "`".repeat(longestDelimiter + 1);
  const padding = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return `${delimiter}${padding}${text}${padding}${delimiter}`;
}

export function renderReport(report, format = "markdown") {
  if (format === "json") return JSON.stringify(report, null, 2) + "\n";
  if (format === "sarif") return renderSarif(report);
  return renderMarkdown(report);
}

#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { scanRepo } from "./scan.js";
import { evaluate } from "./evaluate.js";
import { renderReport } from "./render.js";
import { initialPolicyJson } from "./policy.js";

const [command, ...args] = process.argv.slice(2);

try {
  if (!command || command === "--help") help();
  else if (command === "check" || command === "explain") await check(args, command);
  else if (command === "init-policy") await initPolicy(args);
  else if (command === "pr-snippet") await prSnippet(args);
  else throw new Error(`Unknown command: ${command}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function check(args, command) {
  const { positional, options } = parseArgs(args, {
    command,
    options: ["policy", "format", "fail-on"],
    maxPositionals: 1,
  });
  const root = positional[0] || ".";
  if (options.format && !["markdown", "json", "sarif"].includes(options.format)) {
    throw new Error(`Unsupported value for --format: ${options.format} (expected markdown, json, or sarif)`);
  }
  if (options["fail-on"] && !["ship", "incubate", "block"].includes(options["fail-on"])) {
    throw new Error(`Unsupported value for --fail-on: ${options["fail-on"]} (expected ship, incubate, or block)`);
  }
  let policy = {};
  if (options.policy) {
    const contents = await readFile(options.policy, "utf8");
    try {
      policy = JSON.parse(contents);
    } catch {
      throw new Error(`Policy file is not valid JSON: ${options.policy}`);
    }
  }
  const report = evaluate(await scanRepo(root, policy), policy);
  process.stdout.write(renderReport(report, options.format || "markdown"));
  if (options["fail-on"] && report.recommendation === options["fail-on"]) process.exitCode = 2;
}

async function prSnippet(args) {
  const { positional, options } = parseArgs(args, {
    command: "pr-snippet",
    options: ["format", "out"],
    maxPositionals: 1,
  });
  if (options.format && options.format !== "markdown") {
    throw new Error(`Unsupported value for --format: ${options.format} (expected markdown)`);
  }
  const root = positional[0] || ".";
  const report = evaluate(await scanRepo(root));
  const snippet = [
    "## Acceptance summary",
    "",
    `- Recommendation: **${report.recommendation}**`,
    `- Checks: ${report.summary.passCount}/${report.summary.totalChecks} passed`,
    `- Blockers: ${report.summary.blockers.length ? report.summary.blockers.join("; ") : "none"}`,
    "",
    "## Verification",
    "",
    "```sh",
    "npm test",
    "npm run check",
    "npm run smoke",
    "```",
    "",
  ].join("\n");
  if (options.out) await writeFile(options.out, snippet);
  else process.stdout.write(snippet);
}

async function initPolicy(args) {
  const { options } = parseArgs(args, {
    command: "init-policy",
    options: ["out"],
    maxPositionals: 0,
  });
  if (options.out) await writeFile(options.out, initialPolicyJson());
  else process.stdout.write(initialPolicyJson());
}

function parseArgs(args, { command, options: supportedOptions, maxPositionals }) {
  const options = {};
  const positional = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith("--")) {
      if (positional.length === maxPositionals) {
        throw new Error(`Unexpected argument for ${command}: ${arg}`);
      }
      positional.push(arg);
      continue;
    }

    const key = arg.slice(2);
    if (!supportedOptions.includes(key)) {
      throw new Error(`Unknown option for ${command}: ${arg}`);
    }
    if (Object.hasOwn(options, key)) {
      throw new Error(`Duplicate option for ${command}: ${arg}`);
    }

    const next = args[index + 1];
    if (!next || next.startsWith("--")) {
      throw new Error(`Missing value for ${arg}`);
    }
    options[key] = args[++index];
  }
  return { positional, options };
}

function help() {
  process.stdout.write("repo-acceptance-gate <check|explain|init-policy|pr-snippet>\n");
}

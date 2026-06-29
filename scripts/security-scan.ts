#!/usr/bin/env bun
/**
 * CI security scan.
 *
 * Calls the Supabase Management API linter to detect new security findings
 * (missing RLS, exposed auth schema, security definer issues, etc.) and
 * compares the result against an allow-list of known/accepted findings in
 * `.security-baseline.json`.
 *
 * Exits with code 1 when any NEW finding (not in the baseline) is detected,
 * which fails the CI build.
 *
 * Required env vars:
 *   - SUPABASE_ACCESS_TOKEN  (personal access token for Management API)
 *   - SUPABASE_PROJECT_REF   (project ref id)
 */

import { writeFileSync, readFileSync, existsSync } from "node:fs";

const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF;

if (!ACCESS_TOKEN || !PROJECT_REF) {
  console.error(
    "Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF environment variables.",
  );
  process.exit(2);
}

type Finding = {
  name: string;
  level: "ERROR" | "WARN" | "INFO";
  facing: string;
  categories: string[];
  description: string;
  detail: string;
  cache_key: string;
  remediation?: string;
  metadata?: Record<string, unknown>;
};

async function fetchFindings(): Promise<Finding[]> {
  const url = `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/linter/run?linter=security`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
  });
  if (!res.ok) {
    throw new Error(
      `Linter request failed: ${res.status} ${res.statusText} ${await res.text()}`,
    );
  }
  return (await res.json()) as Finding[];
}

function loadBaseline(): Set<string> {
  const path = ".security-baseline.json";
  if (!existsSync(path)) return new Set();
  const raw = JSON.parse(readFileSync(path, "utf8")) as {
    accepted: string[];
  };
  return new Set(raw.accepted ?? []);
}

const findings = await fetchFindings();
const baseline = loadBaseline();

const blocking = findings.filter(
  (f) => f.level === "ERROR" && !baseline.has(f.cache_key),
);

writeFileSync(
  "security-report.json",
  JSON.stringify({ findings, blocking }, null, 2),
);

console.log(`Total findings: ${findings.length}`);
console.log(`Accepted in baseline: ${baseline.size}`);
console.log(`Blocking (new ERROR-level): ${blocking.length}`);

if (blocking.length > 0) {
  console.error("\n❌ New security findings detected:");
  for (const f of blocking) {
    console.error(`- [${f.level}] ${f.name}: ${f.description}`);
    console.error(`  cache_key: ${f.cache_key}`);
    if (f.remediation) console.error(`  fix: ${f.remediation}`);
  }
  console.error(
    "\nIf any of these are intentional, add their cache_key to .security-baseline.json.",
  );
  process.exit(1);
}

console.log("✅ No new security findings.");

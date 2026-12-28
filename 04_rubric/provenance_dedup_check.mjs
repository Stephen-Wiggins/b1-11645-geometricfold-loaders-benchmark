import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (p) => fs.readFileSync(path.resolve(ROOT, p), "utf8");
const sha = (v) => crypto.createHash("sha256").update(v).digest("hex");

const specPath = "02_inputs/spec_11645_geometricfold_.json";
const bpPath = "02_inputs/blueprint_11645.svg";
const specRaw = read(specPath);
const specJson = JSON.parse(specRaw);
const specSha = sha(specRaw);
const bpSha = sha(read(bpPath));
const sumsRaw = read("02_inputs/SHA256SUMS");

const gplViolations = [];
const lockJson = JSON.parse(read("03_solution/package-lock.json"));
for (const [pkg, meta] of Object.entries(lockJson.packages || {})) {
  if (/\b(?:A|L)?GPL/i.test(meta.license || "")) gplViolations.push(pkg);
}

const externalUrlViolations = [];
const secretViolations = [];
const privacyFlags = [];

function scan(relDir) {
  const fullDir = path.join(ROOT, relDir);
  for (const ent of fs.readdirSync(fullDir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".git", "licenses", "screenshots"].includes(ent.name)) continue;
    const rel = relDir ? `${relDir}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      scan(rel);
      continue;
    }
    if (!/\.(ts|tsx|js|mjs|css|html|md|json|yml)$/.test(rel)) continue;
    if (/package-lock|provenance_report|GeometricFold-02634\.html/.test(rel)) continue;
    const txt = read(rel);
    const cleaned = txt.replace(/https?:\/\/(?:www\.w3\.org\/2000\/svg|127\.0\.0\.1(?::\d+)?)/gi, "");
    if (/\.(ts|tsx|js|mjs|css|html)$/.test(rel) && /https?:\/\//i.test(cleaned)) {
      externalUrlViolations.push(rel);
    }
    if (/(?:sk-|gh[op]_|ch_live_|github_pat_)[a-z0-9_-]{16,}|BEGIN (?:OPENSSH |RSA )?PRIVATE KEY/i.test(txt)) {
      secretViolations.push(rel);
    }
    if (/(?:\/Users\/|\/home\/)[\w.-]+\/|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(txt)) {
      privacyFlags.push(rel);
    }
  }
}
scan("");

const peers = [
  { gameId: "11651-kineticpulse", sha256: "b1_11651_orbital_reference" },
  { gameId: "11642-kineticorb", sha256: "b1_11642_kineticorb_reference" },
];
const peerFile = path.resolve(ROOT, "../clawhunt-11642-b1-kineticorb-loaderlab/02_inputs/spec_11642_kineticorb_loa.json");
if (fs.existsSync(peerFile)) {
  peers[1].sha256 = sha(fs.readFileSync(peerFile, "utf8"));
}

const report = {
  benchmarkId: specJson.benchmarkId,
  brand: specJson.brand,
  spec_sha256: specSha,
  blueprint_sha256: bpSha,
  sha256sums_valid: sumsRaw.includes(specSha) && sumsRaw.includes(bpSha),
  gpl_violations: gplViolations,
  external_url_violations: externalUrlViolations,
  secret_violations: secretViolations,
  privacy_flags: privacyFlags,
  peers,
  unique: peers.every((p) => p.sha256 !== specSha),
  checked_at: new Date().toISOString(),
};

const out = JSON.stringify(report, null, 2) + "\n";
fs.writeFileSync(path.join(ROOT, "04_rubric/provenance_report.json"), out, "utf8");
console.log(out);

if (
  process.argv.includes("--strict") &&
  (!report.sha256sums_valid ||
    !report.unique ||
    report.gpl_violations.length ||
    report.external_url_violations.length ||
    report.secret_violations.length ||
    report.privacy_flags.length)
) {
  process.exitCode = 1;
}

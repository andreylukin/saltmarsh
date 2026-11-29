import { existsSync, readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const projectRoot = resolve(fileURLToPath(root));
const file = process.env.ASSET_QUEUE_FILE || new URL("art/production/asset-queue.json", root);
const { contract, workerLimit, jobs } = JSON.parse(readFileSync(file, "utf8"));
const [command = "next", id] = process.argv.slice(2);
const byId = new Map(jobs.map(job => [job.id, job]));
const states = new Set(["queued", "active", "review", "revise", "approved"]);

function requireThat(condition, error) {
  if (!condition) throw new Error(error);
}

function projectPath(path) {
  const absolute = resolve(projectRoot, path);
  requireThat(absolute.startsWith(projectRoot + sep), `Path outside the project: ${path}`);
  return absolute;
}

requireThat(Number.isInteger(workerLimit) && workerLimit > 0, "Invalid worker limit");
requireThat(byId.size === jobs.length, "Duplicate job IDs");
requireThat(existsSync(projectPath(contract)), `Missing contract: ${contract}`);

const seen = new Set();
const visiting = new Set();
function checkDependencies(job) {
  requireThat(!visiting.has(job.id), `Dependency cycle at ${job.id}`);
  if (seen.has(job.id)) return;
  visiting.add(job.id);
  for (const id of job.dependsOn) {
    requireThat(byId.has(id), `Missing dependency ${id} for ${job.id}`);
    checkDependencies(byId.get(id));
  }
  visiting.delete(job.id);
  seen.add(job.id);
}

const owned = new Map();
for (const job of jobs) {
  requireThat(states.has(job.state), `Invalid state for ${job.id}`);
  requireThat(job.task?.trim() && job.owns.length && job.checks.length, `Incomplete brief for ${job.id}`);
  checkDependencies(job);
  for (const path of job.inputs) requireThat(existsSync(projectPath(path)), `Missing input for ${job.id}: ${path}`);
  for (const path of job.owns) {
    const absolute = projectPath(path);
    requireThat(!owned.has(absolute), `Shared output path for ${job.id}: ${path}`);
    owned.set(absolute, job.id);
  }
  if (["active", "review", "approved"].includes(job.state)) {
    requireThat(job.dependsOn.every(id => byId.get(id).state === "approved"), `Unapproved dependency for ${job.id}`);
  }
  if (job.state === "approved") {
    requireThat(job.review?.by?.trim() && job.review?.evidence?.length, `Missing approval evidence for ${job.id}`);
    for (const path of job.review.evidence) {
      requireThat(existsSync(projectPath(path)), `Missing approval evidence: ${path}`);
    }
  }
}
for (const [path, owner] of owned) {
  for (let parent = resolve(path, ".."); parent !== resolve(parent, ".."); parent = resolve(parent, "..")) {
    requireThat(!owned.has(parent), `Overlapping outputs for ${owner} and ${owned.get(parent)}: ${path}`);
  }
}

function brief(job) {
  const inputs = job.inputs.map(path => `- ${path}`);
  const dependencies = job.dependsOn.map(id => `- Approved handoff for ${id}`);
  return [
    `# ${job.id}`,
    job.task,
    `Read ${contract} first.`,
    "Inputs", ...inputs, ...dependencies,
    "Write only to", ...job.owns.map(path => `- ${path}`),
    "Acceptance checks", ...job.checks.map(check => `- ${check}`),
    ...(job.note ? [`Previous review — ${job.note}`] : []),
    "Return the editable source, preview export, source or license record, and evidence for each check."
  ].join("\n");
}

if (command === "check") {
  console.log(`Validated ${jobs.length} asset jobs.`);
} else if (command === "brief") {
  requireThat(byId.has(id), `Unknown job: ${id}`);
  console.log(brief(byId.get(id)));
} else if (command === "next") {
  const pending = jobs.filter(job => ["queued", "revise"].includes(job.state));
  const ready = pending.filter(job => job.dependsOn.every(id => byId.get(id).state === "approved"));
  const available = Math.max(0, workerLimit - jobs.filter(job => job.state === "active").length);
  console.log(`${ready.length} ready, ${pending.length - ready.length} waiting for dependencies, ${available} worker slots free.`);
  for (const job of ready.slice(0, available)) console.log(`\n${brief(job)}`);
} else {
  throw new Error("Usage: node scripts/asset-queue.mjs [check | next | brief <job-id>]");
}

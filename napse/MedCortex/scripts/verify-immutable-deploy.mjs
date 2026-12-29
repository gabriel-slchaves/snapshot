import { readFile } from "node:fs/promises";

const workflowPaths = [
  ".github/workflows/deploy-homolog.yml",
  ".github/workflows/deploy-production.yml",
  ".github/workflows/deploy-edge-homolog.yml",
  ".github/workflows/deploy-edge-production.yml",
];

const entries = await Promise.all(
  workflowPaths.map(async path => [path, await readFile(path, "utf8")])
);
const workflows = Object.fromEntries(entries);
const homolog = workflows[".github/workflows/deploy-homolog.yml"];
const production = workflows[".github/workflows/deploy-production.yml"];
const compose = await readFile("deploy/hostinger/docker-compose.yml", "utf8");
const ansibleDeploy = await readFile(
  "infra/ansible/playbooks/deploy.yml",
  "utf8"
);
const rollbackRunbook = await readFile("infra/runbooks/rollback.md", "utf8");
const secretsRunbook = await readFile(
  "infra/runbooks/secrets-rotation.md",
  "utf8"
);
const envContract = await readFile(
  "infra/env-contracts/vps-stack.env.example",
  "utf8"
);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

for (const [path, source] of entries) {
  assert(
    !source.includes("ssh-keyscan"),
    `${path} must not trust a host key collected during deployment.`
  );
  assert(
    source.includes("VPS_SSH_KNOWN_HOSTS"),
    `${path} must require the pinned VPS_SSH_KNOWN_HOSTS secret.`
  );
  assert(
    source.includes("StrictHostKeyChecking yes"),
    `${path} must fail closed when the SSH host key changes.`
  );
  assert(
    source.includes('ssh-keygen -F "$host_pattern"'),
    `${path} must verify that the pinned file contains the configured host and port.`
  );
}

assert(
  homolog.includes("workflow_run:") &&
    homolog.includes("github.event.workflow_run.conclusion == 'success'") &&
    homolog.includes("ref: ${{ github.event.workflow_run.head_sha }}"),
  "Homolog must deploy the exact SHA from a successful CI run."
);
assert(
  homolog.includes("actions/upload-artifact@v4") &&
    homolog.includes(
      "medcortex-release-${{ github.event.workflow_run.head_sha }}"
    ) &&
    homolog.indexOf("Publish homolog-approved immutable release") >
      homolog.indexOf("Deploy homolog stack"),
  "Homolog must publish a SHA-addressed release bundle."
);
assert(
  homolog.includes("release-manifest.json") &&
    homolog.includes("SHA256SUMS") &&
    homolog.includes("medcortex-web-production-image.tar.gz"),
  "The homolog release bundle must contain provenance, checksums, and production images."
);
assert(
  homolog.includes("docker compose") && homolog.includes("up -d --no-build"),
  "Homolog must deploy only prebuilt images."
);

assert(
  production.includes("workflow_dispatch:") &&
    production.includes("homolog_run_id:") &&
    production.includes("release_sha:"),
  "Production must be a manual promotion with an exact homolog run and release SHA."
);
assert(
  production.includes("actions/download-artifact@v4") &&
    production.includes("run-id: ${{ inputs.homolog_run_id }}"),
  "Production must download the exact homolog release artifact."
);
assert(
  production.includes("sha256sum --check SHA256SUMS") &&
    production.includes('manifest.sourceBranch !== "homolog"') &&
    production.includes(
      "manifest.sourceRunId !== process.env.HOMOLOG_RUN_ID"
    ) &&
    production.includes("!/^\\d+$/.test(manifest.ciRunId)"),
  "Production must verify release checksums and homolog provenance."
);
assert(
  !/(^|\s)docker\s+build(?:\s|$)/m.test(production),
  "Production must never build container images."
);
assert(
  !/(^|\s)--build(?:\s|$)/m.test(production),
  "Production compose must never rebuild services."
);
assert(
  production.includes("up -d --no-build"),
  "Production must explicitly reject image builds during compose up."
);

const appService = compose.match(
  /^\s{2}app:\s*$([\s\S]*?)(?=^\s{2}[a-zA-Z0-9_-]+:\s*$)/m
);
assert(appService, "The app service must exist in the Hostinger compose file.");
assert(
  appService[1].includes(
    "image: ${MEDCORTEX_WEB_IMAGE:?MEDCORTEX_WEB_IMAGE is required}"
  ),
  "The web service must use the promoted image selected by the env file."
);
assert(
  !/^\s{4}build:\s*$/m.test(appService[1]),
  "The web service must not define a server-side build."
);
for (const [path, source] of [
  ["infra/ansible/playbooks/deploy.yml", ansibleDeploy],
  ["infra/runbooks/rollback.md", rollbackRunbook],
  ["infra/runbooks/secrets-rotation.md", secretsRunbook],
]) {
  assert(
    !/(^|\s)--build(?:\s|$)/m.test(source) &&
      !/(^|\s)docker\s+build(?:\s|$)/m.test(source),
    `${path} must not instruct production to rebuild a release.`
  );
  assert(
    source.includes("--no-build"),
    `${path} must explicitly preserve immutable images.`
  );
}
assert(
  envContract.includes(
    "MEDCORTEX_WEB_IMAGE=cliniccortex-medcortex-web-homolog:replace-with-release-sha"
  ),
  "The VPS env contract must require a release-addressed web image."
);

console.log("Immutable deployment controls verified.");

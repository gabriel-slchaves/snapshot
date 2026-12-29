import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeHttpUrl,
  createProject,
  addProjectSource,
  createReference,
  attachReference,
  filterReferences,
  createArtifactVersion
} from "../src/lib/domain.mjs";

test("normalizeHttpUrl adds https and normalizes hostnames", () => {
  assert.equal(normalizeHttpUrl("Example.com"), "https://example.com/");
  assert.equal(normalizeHttpUrl("https://example.com/work"), "https://example.com/work");
});

test("normalizeHttpUrl rejects unsupported protocols and credentials", () => {
  assert.throws(() => normalizeHttpUrl("javascript:alert(1)"), /HTTP ou HTTPS/);
  assert.throws(() => normalizeHttpUrl("https://user:pass@example.com"), /credenciais/);
});

test("createProject stores context and a normalized primary source", () => {
  const project = createProject(
    { name: "LocaBens", website: "locabens.com.br", niche: "Imobiliário", specialty: "Residencial" },
    { id: "project-1", now: "2026-12-28T12:00:00.000Z" }
  );

  assert.equal(project.id, "project-1");
  assert.equal(project.website, "https://locabens.com.br/");
  assert.equal(project.niche, "Imobiliário");
  assert.equal(project.specialty, "Residencial");
  assert.deepEqual(project.sources.map((item) => item.url), ["https://locabens.com.br/"]);
  assert.deepEqual(project.referenceIds, []);
});

test("createProject requires a company or project name", () => {
  assert.throws(() => createProject({ name: " " }), /nome do projeto/);
});

test("addProjectSource adds a URL without mutating the original project", () => {
  const project = createProject({ name: "Studio", website: "studio.example" }, { id: "p1" });
  const updated = addProjectSource(project, { title: "Portfolio", url: "studio.example/work" }, { id: "s2" });

  assert.equal(project.sources.length, 1);
  assert.equal(updated.sources.length, 2);
  assert.equal(updated.sources[1].url, "https://studio.example/work");
  assert.equal(updated.sources[1].title, "Portfolio");
});

test("addProjectSource prevents duplicate URLs", () => {
  const project = createProject({ name: "Studio", website: "studio.example" }, { id: "p1" });
  assert.throws(() => addProjectSource(project, { url: "https://studio.example/" }), /cadastrada no projeto/);
});

test("createReference stores niche, specialty and reference metadata", () => {
  const reference = createReference(
    {
      title: "Editorial homepage",
      url: "example.com/editorial",
      niche: "Imobiliário",
      specialty: "Alto padrão",
      category: "Website",
      pattern: "Hero",
      tags: ["editorial", "fotografia"],
      notes: "Composição com bastante espaço negativo"
    },
    { id: "ref-1", now: "2026-12-28T12:00:00.000Z" }
  );

  assert.equal(reference.url, "https://example.com/editorial");
  assert.equal(reference.niche, "Imobiliário");
  assert.equal(reference.specialty, "Alto padrão");
  assert.equal(reference.category, "Website");
  assert.equal(reference.pattern, "Hero");
  assert.deepEqual(reference.tags, ["editorial", "fotografia"]);
});

test("createReference uses Geral when no classification is supplied", () => {
  const reference = createReference({ title: "Universal grid", url: "example.com/grid" }, { id: "ref-2" });
  assert.equal(reference.niche, "Geral");
  assert.equal(reference.specialty, "Geral");
});

test("attachReference links one reusable reference once", () => {
  const project = { id: "p1", referenceIds: [] };
  const linked = attachReference(project, "ref-1");
  const linkedAgain = attachReference(linked, "ref-1");

  assert.deepEqual(linked.referenceIds, ["ref-1"]);
  assert.deepEqual(linkedAgain.referenceIds, ["ref-1"]);
  assert.deepEqual(project.referenceIds, []);
});

test("filterReferences includes Geral references for a selected niche and specialty", () => {
  const references = [
    { id: "1", title: "Luxury homes", url: "https://a.example", niche: "Imobiliário", specialty: "Alto padrão", category: "Website", tags: [] },
    { id: "2", title: "Universal grid", url: "https://b.example", niche: "Geral", specialty: "Geral", category: "Layout", tags: [] },
    { id: "3", title: "Legal editorial", url: "https://c.example", niche: "Jurídico", specialty: "Corporativo", category: "Website", tags: [] }
  ];

  const filtered = filterReferences(references, { niche: "Imobiliário", specialty: "Alto padrão" });
  assert.deepEqual(filtered.map((item) => item.id), ["1", "2"]);
});

test("filterReferences searches title, category, pattern, tags and notes", () => {
  const references = [
    { id: "1", title: "Homepage", url: "https://a.example", niche: "Geral", specialty: "Geral", category: "Website", pattern: "Editorial hero", tags: ["fotografia"], notes: "Tipografia grande" },
    { id: "2", title: "Brochure", url: "https://b.example", niche: "Geral", specialty: "Geral", category: "Print", pattern: "Folder", tags: [], notes: "" }
  ];

  assert.deepEqual(filterReferences(references, { query: "tipografia" }).map((item) => item.id), ["1"]);
  assert.deepEqual(filterReferences(references, { query: "editorial hero" }).map((item) => item.id), ["1"]);
});

test("createArtifactVersion snapshots direction and reference provenance", () => {
  const artifact = createArtifactVersion({
    projectId: "p1",
    type: "landing-page",
    title: "Homepage concept",
    html: "<main>Preview</main>",
    briefVersion: 2,
    directionVersion: 3,
    designSystemVersion: 1,
    referenceIds: ["r1", "r2"]
  }, { id: "a1", now: "2026-12-28T12:00:00.000Z" });

  assert.equal(artifact.id, "a1");
  assert.equal(artifact.versionGroupId, "a1");
  assert.equal(artifact.directionVersion, 3);
  assert.deepEqual(artifact.referenceIds, ["r1", "r2"]);
  assert.equal(artifact.status, "draft");
});


test("normalizes bare Instagram host to its canonical public hostname", () => {
  assert.equal(normalizeHttpUrl("instagram.com/locabens"), "https://www.instagram.com/locabens");
});

const GENERAL = "Geral";

function makeId(prefix = "id") {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeHttpUrl(input) {
  const raw = clean(input);
  if (!raw) throw new Error("Informe uma URL.");

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const candidate = hasScheme ? raw : "https://" + raw;

  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("URL inválida.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Use somente endereços HTTP ou HTTPS.");
  }
  if (!url.hostname) throw new Error("URL inválida.");
  if (url.username || url.password) {
    throw new Error("URLs com credenciais embutidas não são permitidas.");
  }

  url.hostname = url.hostname.toLowerCase();
  if (url.hostname === "instagram.com") url.hostname = "www.instagram.com";
  url.hash = "";
  return url.toString();
}

export function createProject(input = {}, options = {}) {
  const name = clean(input.name);
  if (!name) throw new Error("Informe o nome do projeto.");

  const id = options.id ?? makeId("project");
  const now = options.now ?? new Date().toISOString();
  const website = clean(input.website) ? normalizeHttpUrl(input.website) : "";

  const sources = website
    ? [{ id: id + "-source-1", title: "Site principal", url: website, kind: "website", createdAt: now }]
    : [];

  return {
    id,
    name,
    website,
    niche: clean(input.niche) || GENERAL,
    specialty: clean(input.specialty) || GENERAL,
    status: "draft",
    brief: {
      objective: clean(input.objective),
      audience: clean(input.audience),
      offer: clean(input.offer),
      notes: clean(input.briefNotes)
    },
    brandProfile: {
      logoAssetId: null,
      colors: [],
      fonts: [],
      images: [],
      signals: {},
      reviewStatus: "draft"
    },
    creativeDirection: {
      version: 1,
      status: "draft",
      desiredPerception: clean(input.desiredPerception),
      preserve: "",
      change: "",
      avoid: "",
      visualNotes: "",
      palette: [],
      approvedReferenceIds: [],
      rejectedReferenceIds: []
    },
    sources,
    referenceIds: [],
    artifactIds: [],
    createdAt: now,
    updatedAt: now
  };
}

export function addProjectSource(project, input = {}, options = {}) {
  if (!project?.id) throw new Error("Projeto inválido.");
  const url = normalizeHttpUrl(input.url);

  if ((project.sources ?? []).some((source) => source.url === url)) {
    throw new Error("Esta URL já está cadastrada no projeto.");
  }

  const now = options.now ?? new Date().toISOString();
  const source = {
    id: options.id ?? makeId("source"),
    title: clean(input.title) || new URL(url).hostname,
    url,
    kind: input.kind === "reference" ? "reference" : "website",
    notes: clean(input.notes),
    createdAt: now
  };

  return {
    ...project,
    sources: [...(project.sources ?? []), source],
    updatedAt: now
  };
}

export function createReference(input = {}, options = {}) {
  const title = clean(input.title);
  if (!title) throw new Error("Informe um título para a referência.");

  const url = clean(input.url) ? normalizeHttpUrl(input.url) : "";
  const assetId = clean(input.assetId);
  if (!url && !assetId) throw new Error("Adicione uma URL ou um arquivo visual.");

  const tags = Array.isArray(input.tags)
    ? input.tags.map(clean).filter(Boolean)
    : clean(input.tags).split(",").map((tag) => tag.trim()).filter(Boolean);
  const now = options.now ?? new Date().toISOString();

  return {
    id: options.id ?? makeId("reference"),
    title,
    url,
    assetId: assetId || null,
    niche: clean(input.niche) || GENERAL,
    specialty: clean(input.specialty) || GENERAL,
    category: clean(input.category) || "Geral",
    pattern: clean(input.pattern),
    tags: [...new Set(tags)],
    notes: clean(input.notes),
    origin: input.origin === "captured" ? "captured" : input.origin === "uploaded" ? "uploaded" : "url",
    rightsStatus: clean(input.rightsStatus) || "unknown",
    status: "review",
    createdAt: now,
    updatedAt: now
  };
}

export function attachReference(project, referenceId) {
  if (!project?.id) throw new Error("Projeto inválido.");
  const id = clean(referenceId);
  if (!id) throw new Error("Referência inválida.");

  const current = project.referenceIds ?? [];
  if (current.includes(id)) return project;

  const now = new Date().toISOString();
  return {
    ...project,
    referenceIds: [...current, id],
    updatedAt: now
  };
}

export function detachReference(project, referenceId) {
  const id = clean(referenceId);
  return {
    ...project,
    referenceIds: (project.referenceIds ?? []).filter((item) => item !== id),
    updatedAt: new Date().toISOString()
  };
}

export function filterReferences(references = [], filters = {}) {
  const niche = clean(filters.niche);
  const specialty = clean(filters.specialty);
  const category = clean(filters.category);
  const pattern = clean(filters.pattern);
  const query = clean(filters.query).toLocaleLowerCase("pt-BR");

  return references.filter((reference) => {
    const nicheMatch = !niche || reference.niche === niche || reference.niche === GENERAL;
    const specialtyMatch = !specialty || reference.specialty === specialty || reference.specialty === GENERAL;
    const categoryMatch = !category || reference.category === category;
    const patternMatch = !pattern || reference.pattern === pattern;
    const searchable = [
      reference.title,
      reference.url,
      reference.niche,
      reference.specialty,
      reference.category,
      reference.pattern,
      reference.notes,
      ...(reference.tags ?? [])
    ].join(" ").toLocaleLowerCase("pt-BR");

    return nicheMatch && specialtyMatch && categoryMatch && patternMatch && (!query || searchable.includes(query));
  });
}

export function createArtifactVersion(input = {}, options = {}) {
  const projectId = clean(input.projectId);
  const title = clean(input.title);
  const html = typeof input.html === "string" ? input.html : "";

  if (!projectId) throw new Error("Artefato sem projeto.");
  if (!title) throw new Error("Informe o título do artefato.");
  if (!html) throw new Error("O artefato precisa conter uma representação editável.");

  const id = options.id ?? makeId("artifact");
  return {
    id,
    versionGroupId: clean(input.versionGroupId) || id,
    projectId,
    type: clean(input.type) || "custom",
    title,
    html,
    briefVersion: Number(input.briefVersion) || 1,
    directionVersion: Number(input.directionVersion) || 1,
    designSystemVersion: Number(input.designSystemVersion) || 1,
    referenceIds: [...new Set(input.referenceIds ?? [])],
    revision: Number(input.revision) || 1,
    status: "draft",
    origin: clean(input.origin) || "deterministic-renderer",
    createdAt: options.now ?? new Date().toISOString()
  };
}

export function generalClassification() {
  return GENERAL;
}

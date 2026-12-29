"use client";

export type ReviewStatus = "draft" | "review" | "approved" | "rejected";

export type ProjectSource = {
  id: string;
  title: string;
  url: string;
  kind: "website" | "reference";
  notes?: string;
  assetId?: string;
  inspection?: SiteInspection;
  createdAt: string;
};

export type SiteInspection = {
  title: string;
  description: string;
  screenshotAssetId: string;
  colors: string[];
  fonts: string[];
  headings: string[];
  images: Array<{ src: string; alt: string; width: number; height: number }>;
  capturedAt: string;
};

export type ProjectRecord = {
  id: string;
  name: string;
  website: string;
  niche: string;
  specialty: string;
  status: "draft" | "active" | "archived";
  brief: {
    objective: string;
    audience: string;
    offer: string;
    notes: string;
  };
  brandProfile: {
    logoAssetId: string | null;
    colors: string[];
    fonts: string[];
    images: string[];
    signals: Record<string, unknown>;
    reviewStatus: ReviewStatus;
  };
  creativeDirection: {
    version: number;
    status: ReviewStatus;
    desiredPerception: string;
    preserve: string;
    change: string;
    avoid: string;
    visualNotes: string;
    palette: string[];
    approvedReferenceIds: string[];
    rejectedReferenceIds: string[];
  };
  sources: ProjectSource[];
  referenceIds: string[];
  artifactIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ReferenceRecord = {
  id: string;
  title: string;
  url: string;
  assetId: string | null;
  niche: string;
  specialty: string;
  category: string;
  pattern: string;
  tags: string[];
  notes: string;
  origin: "url" | "uploaded" | "captured";
  rightsStatus: string;
  previewCapturedAt?: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
};

export type AssetRecord = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  role: "logo" | "project-image" | "reference-image" | "site-screenshot" | "artifact-preview";
  projectId?: string;
  blob: Blob;
  createdAt: string;
};

export type ArtifactRecord = {
  id: string;
  versionGroupId: string;
  projectId: string;
  type: "identity-board" | "mockups" | "landing-page" | string;
  title: string;
  html: string;
  briefVersion: number;
  directionVersion: number;
  designSystemVersion: number;
  referenceIds: string[];
  revision: number;
  status: ReviewStatus;
  origin: string;
  edits: Record<string, string>;
  createdAt: string;
};

const DB_NAME = "napse-creative-engine";
const DB_VERSION = 1;
const STORES = ["projects", "references", "assets", "artifacts"] as const;
const MAX_BACKUP_BYTES = 100 * 1024 * 1024;

let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB não está disponível neste navegador."));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("projects")) {
        const store = db.createObjectStore("projects", { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!db.objectStoreNames.contains("references")) {
        const store = db.createObjectStore("references", { keyPath: "id" });
        store.createIndex("niche", "niche");
        store.createIndex("specialty", "specialty");
        store.createIndex("createdAt", "createdAt");
      }
      if (!db.objectStoreNames.contains("assets")) {
        const store = db.createObjectStore("assets", { keyPath: "id" });
        store.createIndex("projectId", "projectId");
        store.createIndex("role", "role");
      }
      if (!db.objectStoreNames.contains("artifacts")) {
        const store = db.createObjectStore("artifacts", { keyPath: "id" });
        store.createIndex("projectId", "projectId");
        store.createIndex("createdAt", "createdAt");
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error("Não foi possível abrir o armazenamento local."));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error("Feche outras abas do Creative Engine para concluir a atualização do armazenamento."));
    };
  });

  return databasePromise;
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Falha na transação local."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Transação local cancelada."));
  });
}

async function putRecord<T extends { id: string }>(storeName: typeof STORES[number], record: T): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).put(record);
  await transactionComplete(transaction);
}

async function readAll<T>(storeName: typeof STORES[number]): Promise<T[]> {
  const db = await openDatabase();
  const transaction = db.transaction(storeName, "readonly");
  const request = transaction.objectStore(storeName).getAll();
  const result = await new Promise<T[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error ?? new Error("Falha ao ler registros locais."));
  });
  await transactionComplete(transaction);
  return result;
}

async function deleteRecord(storeName: typeof STORES[number], id: string): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).delete(id);
  await transactionComplete(transaction);
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return (await readAll<ProjectRecord>("projects")).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveProject(project: ProjectRecord): Promise<void> {
  await putRecord("projects", project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(["projects", "artifacts"], "readwrite");
  transaction.objectStore("projects").delete(id);

  const artifactsStore = transaction.objectStore("artifacts");
  const all = artifactsStore.getAll();
  all.onsuccess = () => {
    for (const artifact of all.result as ArtifactRecord[]) {
      if (artifact.projectId === id) artifactsStore.delete(artifact.id);
    }
  };
  await transactionComplete(transaction);
}

export async function listReferences(): Promise<ReferenceRecord[]> {
  return (await readAll<ReferenceRecord>("references")).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveReference(reference: ReferenceRecord): Promise<void> {
  await putRecord("references", reference);
}

export async function deleteReference(id: string): Promise<void> {
  await deleteRecord("references", id);
}

export async function listAssets(): Promise<AssetRecord[]> {
  return readAll<AssetRecord>("assets");
}

export async function getAsset(id: string): Promise<AssetRecord | undefined> {
  const db = await openDatabase();
  const transaction = db.transaction("assets", "readonly");
  const request = transaction.objectStore("assets").get(id);
  const result = await new Promise<AssetRecord | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as AssetRecord | undefined);
    request.onerror = () => reject(request.error ?? new Error("Falha ao carregar arquivo local."));
  });
  await transactionComplete(transaction);
  return result;
}

export async function saveAsset(asset: AssetRecord): Promise<void> {
  await putRecord("assets", asset);
}

export async function deleteAsset(id: string): Promise<void> {
  await deleteRecord("assets", id);
}

export async function listArtifacts(projectId?: string): Promise<ArtifactRecord[]> {
  const records = await readAll<ArtifactRecord>("artifacts");
  return records
    .map((item) => ({
      ...item,
      versionGroupId: item.versionGroupId || item.id,
      edits: item.edits || {}
    }))
    .filter((item) => !projectId || item.projectId === projectId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveArtifact(artifact: ArtifactRecord): Promise<void> {
  await putRecord("artifacts", artifact);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Não foi possível preparar um arquivo para backup."));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error("Arquivo inválido no backup.");
  const mimeType = match[1] || "application/octet-stream";
  const binary = match[2]
    ? atob(match[3])
    : decodeURIComponent(match[3]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mimeType });
}

export async function createWorkspaceBackup(): Promise<Blob> {
  const [projects, references, assets, artifacts] = await Promise.all([
    readAll<ProjectRecord>("projects"),
    readAll<ReferenceRecord>("references"),
    readAll<AssetRecord>("assets"),
    readAll<ArtifactRecord>("artifacts")
  ]);

  const serializedAssets = await Promise.all(assets.map(async (asset) => ({
    id: asset.id,
    name: asset.name,
    mimeType: asset.mimeType,
    size: asset.size,
    role: asset.role,
    projectId: asset.projectId,
    createdAt: asset.createdAt,
    dataUrl: await blobToDataUrl(asset.blob)
  })));

  const payload = {
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    projects,
    references,
    assets: serializedAssets,
    artifacts
  };

  const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
  if (blob.size > MAX_BACKUP_BYTES) {
    throw new Error("O backup ultrapassou 100 MB. Remova arquivos grandes e tente novamente.");
  }
  return blob;
}

export async function restoreWorkspaceBackup(file: File): Promise<void> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error("O arquivo de backup ultrapassa 100 MB.");
  const parsed = JSON.parse(await file.text()) as {
    schemaVersion: number;
    projects: ProjectRecord[];
    references: ReferenceRecord[];
    assets: Array<Omit<AssetRecord, "blob"> & { dataUrl: string }>;
    artifacts: ArtifactRecord[];
  };

  if (
    parsed.schemaVersion !== DB_VERSION ||
    !Array.isArray(parsed.projects) ||
    !Array.isArray(parsed.references) ||
    !Array.isArray(parsed.assets) ||
    !Array.isArray(parsed.artifacts)
  ) {
    throw new Error("Formato ou versão de backup não reconhecidos.");
  }

  const restoredAssets: AssetRecord[] = parsed.assets.map((asset) => {
    const { dataUrl, ...metadata } = asset;
    const blob = dataUrlToBlob(dataUrl);
    if (blob.size > 20 * 1024 * 1024) throw new Error("Um arquivo do backup ultrapassa o limite de 20 MB.");
    return { ...metadata, blob };
  });

  const db = await openDatabase();
  const transaction = db.transaction([...STORES], "readwrite");
  for (const storeName of STORES) transaction.objectStore(storeName).clear();

  for (const record of parsed.projects) transaction.objectStore("projects").put(record);
  for (const record of parsed.references) transaction.objectStore("references").put(record);
  for (const record of restoredAssets) transaction.objectStore("assets").put(record);
  for (const record of parsed.artifacts) transaction.objectStore("artifacts").put(record);

  await transactionComplete(transaction);
}

export async function clearWorkspace(): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction([...STORES], "readwrite");
  for (const storeName of STORES) transaction.objectStore(storeName).clear();
  await transactionComplete(transaction);
}

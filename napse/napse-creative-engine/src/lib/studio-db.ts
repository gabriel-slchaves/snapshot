export type StudioMockup = { id: string; title: string; dataUrl: string; prompt: string };
export type StudioCreation = {
  id: string;
  url: string;
  companyName: string;
  createdAt: string;
  deliverables: string[];
  mockupSelection?: string[];
  businessProfile: Record<string, unknown>;
  opportunity: Record<string, unknown>;
  brandDirection: Record<string, unknown>;
  identityHtml: string;
  landingHtml: string;
  mockups: StudioMockup[];
  pdfDataUrl: string;
  siteAnalysis: Record<string, unknown>;
  siteScreenshotDataUrl?: string;
  referenceIds: string[];
  warnings: string[];
};

const DB_NAME = "napse-creative-studio";
const DB_VERSION = 1;
const STORE = "creations";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB não está disponível neste navegador."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o histórico de criações."));
  });
}

export async function saveStudioCreation(creation: StudioCreation): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE, "readwrite");
  transaction.objectStore(STORE).put(creation);
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Não foi possível salvar a criação."));
    transaction.onabort = () => reject(transaction.error ?? new Error("O salvamento foi cancelado."));
  });
  db.close();
}

export async function listStudioCreations(): Promise<StudioCreation[]> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE, "readonly");
  const request = transaction.objectStore(STORE).getAll();
  const result = await new Promise<StudioCreation[]>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as StudioCreation[]);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível carregar as criações."));
  });
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Falha ao ler o histórico."));
  });
  db.close();
  return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

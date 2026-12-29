export function normalizeHttpUrl(input: string): string;
export function createProject(input: {
  name: string;
  website?: string;
  niche?: string;
  specialty?: string;
  objective?: string;
  audience?: string;
  offer?: string;
  briefNotes?: string;
  desiredPerception?: string;
}, options?: { id?: string; now?: string }): import("./db").ProjectRecord;
export function addProjectSource(project: import("./db").ProjectRecord, input: {
  title?: string;
  url: string;
  kind?: "website" | "reference";
  notes?: string;
}, options?: { id?: string; now?: string }): import("./db").ProjectRecord;
export function createReference(input: {
  title: string;
  url?: string;
  assetId?: string;
  niche?: string;
  specialty?: string;
  category?: string;
  pattern?: string;
  tags?: string[] | string;
  notes?: string;
  origin?: "url" | "uploaded" | "captured";
  rightsStatus?: string;
}, options?: { id?: string; now?: string }): import("./db").ReferenceRecord;
export function attachReference(project: import("./db").ProjectRecord, referenceId: string): import("./db").ProjectRecord;
export function detachReference(project: import("./db").ProjectRecord, referenceId: string): import("./db").ProjectRecord;
export function filterReferences(references: import("./db").ReferenceRecord[], filters?: {
  niche?: string;
  specialty?: string;
  category?: string;
  pattern?: string;
  query?: string;
}): import("./db").ReferenceRecord[];
export function createArtifactVersion(input: Record<string, unknown>, options?: { id?: string; now?: string }): import("./db").ArtifactRecord;
export function generalClassification(): string;

"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDownToLine, ArrowUpRight, Check, ChevronRight, FileImage, FileText, Globe2,
  ImagePlus, Library, Link2, LoaderCircle, Monitor, Palette, Plus, RefreshCw,
  Sparkles, WandSparkles, X
} from "lucide-react";
import { createReference, normalizeHttpUrl } from "@/src/lib/domain.mjs";
import {
  getAsset, listReferences, saveAsset, saveReference,
  type AssetRecord, type ReferenceRecord
} from "@/src/lib/db";
import { listStudioCreations, saveStudioCreation, type StudioCreation } from "@/src/lib/studio-db";
import { DEFAULT_MOCKUP_IDS, MOCKUP_CATALOG, type Deliverable } from "@/src/lib/creative-skills";

type View = "studio" | "library" | "creations";
type PreviewTab = "identity" | "landing" | "mockups";

const OPTIONS: Array<{ id: Deliverable; title: string; description: string; icon: typeof Palette }> = [
  { id: "identity", title: "Identidade visual", description: "Conceito, paleta, tipografia e prancha de marca.", icon: Palette },
  { id: "landing", title: "Landing page", description: "Página completa, responsiva e exportável.", icon: Monitor },
  { id: "mockups", title: "Mockups", description: "Cartão, papelaria e aplicações visuais.", icon: ImagePlus },
  { id: "pdf", title: "Apresentação PDF", description: "Uma proposta visual organizada para apresentar.", icon: FileText }
];

function makeId(prefix: string): string {
  return prefix + "-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
}
function downloadBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
async function downloadDataUrl(dataUrl: string, filename: string) {
  const response = await fetch(dataUrl);
  downloadBlob(await response.blob(), filename);
}
function safeFilename(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "criacao";
}
function dataUrlExtension(dataUrl: string): string {
  const mime = dataUrl.match(/^data:([^;,]+)/i)?.[1]?.toLowerCase() ?? "";
  if (mime === "image/svg+xml") return "svg";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return "png";
}
async function compressImage(blob: Blob): Promise<string> {
  const source = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = source;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Não foi possível abrir uma imagem de referência."));
    });
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível processar uma imagem de referência.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally { URL.revokeObjectURL(source); }
}

type GenerationResponse = Omit<StudioCreation, "id" | "createdAt" | "companyName" | "siteScreenshotDataUrl"> & { companyName: string; url: string; mockupSelection?: string[] };

export default function HomePage() {
  const [view, setView] = useState<View>("studio");
  const [url, setUrl] = useState("");
  const [deliverables, setDeliverables] = useState<Deliverable[]>(["identity", "landing", "mockups", "pdf"]);
  const [selectedMockupIds, setSelectedMockupIds] = useState<string[]>(DEFAULT_MOCKUP_IDS);
  const [references, setReferences] = useState<ReferenceRecord[]>([]);
  const [referencePreviews, setReferencePreviews] = useState<Record<string, string>>({});
  const [selectedReferenceIds, setSelectedReferenceIds] = useState<string[]>([]);
  const [creations, setCreations] = useState<StudioCreation[]>([]);
  const [activeCreation, setActiveCreation] = useState<StudioCreation | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("identity");
  const [loadingStage, setLoadingStage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showReferencePicker, setShowReferencePicker] = useState(false);
  const [referenceTitle, setReferenceTitle] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [referenceNotes, setReferenceNotes] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [savingReference, setSavingReference] = useState(false);
  const [refinement, setRefinement] = useState("");

  const selectedReferences = useMemo(
    () => references.filter((reference) => selectedReferenceIds.includes(reference.id)),
    [references, selectedReferenceIds]
  );
  const companyDescription = typeof activeCreation?.businessProfile?.summary === "string"
    ? activeCreation.businessProfile.summary
    : "";
  const rawPalette = activeCreation?.brandDirection?.palette;
  const palette = Array.isArray(rawPalette) ? rawPalette as Array<Record<string, unknown>> : [];

  async function refreshLibrary() {
    const items = await listReferences();
    setReferences(items);
    const previews: Record<string, string> = {};
    for (const item of items) {
      if (!item.assetId) continue;
      const asset = await getAsset(item.assetId);
      if (asset) previews[item.id] = URL.createObjectURL(asset.blob);
    }
    setReferencePreviews(previews);
  }

  async function refreshCreations() {
    setCreations(await listStudioCreations());
  }

  useEffect(() => {
    refreshLibrary().catch((caught) => setError(caught instanceof Error ? caught.message : "Falha ao carregar a biblioteca."));
    refreshCreations().catch((caught) => setError(caught instanceof Error ? caught.message : "Falha ao carregar as criações."));
  }, []);

  useEffect(() => () => {
    Object.values(referencePreviews).forEach((preview) => URL.revokeObjectURL(preview));
  }, [referencePreviews]);

  function toggleDeliverable(id: Deliverable) {
    setDeliverables((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  function toggleReference(id: string) {
    setSelectedReferenceIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleMockup(id: string) {
    setSelectedMockupIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  async function buildReferencePayload() {
    const payload: Array<{
      id: string;
      title: string;
      url: string;
      category: string;
      pattern: string;
      tags: string[];
      notes: string;
      imageDataUrl: string;
      siteSnapshot: Record<string, unknown>;
    }> = [];
    for (const reference of selectedReferences.slice(0, 8)) {
      let imageDataUrl = "";
      if (reference.assetId) {
        const asset = await getAsset(reference.assetId);
        if (asset) imageDataUrl = await compressImage(asset.blob);
      }
      let siteSnapshot: Record<string, unknown> = {};
      if (reference.url && !imageDataUrl && payload.filter((item) => Boolean(item.siteSnapshot && Object.keys(item.siteSnapshot).length)).length < 2) {
        try {
          const response = await fetch("/api/inspect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: reference.url })
          });
          const inspected = await response.json();
          if (response.ok) {
            siteSnapshot = inspected.data ?? {};
            if (inspected.screenshotDataUrl) imageDataUrl = await compressImage(await (await fetch(inspected.screenshotDataUrl)).blob());
          }
        } catch {
          // Keep blocked inspiration URLs as textual references.
        }
      }
      payload.push({
        id: reference.id, title: reference.title, url: reference.url,
        category: reference.category, pattern: reference.pattern, tags: reference.tags,
        notes: reference.notes, imageDataUrl, siteSnapshot
      });
    }
    return payload;
  }

  async function generate(refinementPrompt = "") {
    setError("");
    setNotice("");
    if (!url.trim() && !activeCreation) {
      setError("Cole o endereço do site ou Instagram da empresa.");
      return;
    }
    if (!deliverables.length) {
      setError("Selecione pelo menos um entregável.");
      return;
    }
    setIsGenerating(true);
    let normalizedUrl = activeCreation?.url ?? "";
    let siteAnalysis: Record<string, unknown> = activeCreation?.siteAnalysis ?? {};
    let screenshotDataUrl = activeCreation?.siteScreenshotDataUrl ?? "";
    const warnings: string[] = [];

    try {
      if (!activeCreation || !refinementPrompt) {
        normalizedUrl = normalizeHttpUrl(url);
        setLoadingStage("Analisando o site e coletando sinais visuais...");
        try {
          const inspection = await fetch("/api/inspect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: normalizedUrl })
          });
          const inspectionResult = await inspection.json();
          if (inspection.ok) {
            siteAnalysis = inspectionResult.data ?? {};
            screenshotDataUrl = inspectionResult.screenshotDataUrl ?? "";
          } else {
            warnings.push("A inspeção automática não conseguiu capturar o site: " + (inspectionResult.error ?? "acesso bloqueado."));
          }
        } catch {
          warnings.push("Não foi possível capturar o site. A geração seguirá usando o endereço e as referências selecionadas.");
        }
      }

      setLoadingStage("Compondo briefing, skills e direção criativa...");
      const referencePayload = await buildReferencePayload();
      setLoadingStage("Executando auditoria, redesign da identidade e produção dos entregáveis...");
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: normalizedUrl || activeCreation?.url,
          deliverables, siteAnalysis, screenshotDataUrl, references: referencePayload,
          selectedMockups: selectedMockupIds,
          refinementPrompt, previousDirection: activeCreation?.brandDirection ?? {},
          previousLandingHtml: activeCreation?.landingHtml ?? ""
        })
      });
      const result = await response.json() as GenerationResponse & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "A geração não foi concluída.");

      setLoadingStage("Salvando a proposta e preparando os materiais...");
      const creation: StudioCreation = {
        ...result,
        id: makeId("creation"),
        createdAt: new Date().toISOString(),
        companyName: result.companyName,
        siteScreenshotDataUrl: screenshotDataUrl,
        warnings: [...warnings, ...(result.warnings ?? [])]
      };
      await saveStudioCreation(creation);
      setActiveCreation(creation);
      setCreations((current) => [creation, ...current]);
      setUrl(creation.url);
      setRefinement("");
      if (creation.identityHtml) setPreviewTab("identity");
      else if (creation.landingHtml) setPreviewTab("landing");
      else setPreviewTab("mockups");
      setNotice("Proposta gerada e salva neste navegador.");
      setView("studio");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível gerar a proposta.");
    } finally {
      setIsGenerating(false);
      setLoadingStage("");
    }
  }

  async function saveNewReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingReference(true);
    setError("");
    try {
      let assetId = "";
      if (referenceFile) {
        if (!referenceFile.type.startsWith("image/") || referenceFile.size > 15 * 1024 * 1024) throw new Error("Use uma imagem de até 15 MB.");
        assetId = makeId("asset");
        const asset: AssetRecord = {
          id: assetId, name: referenceFile.name, mimeType: referenceFile.type,
          size: referenceFile.size, role: "reference-image", blob: referenceFile,
          createdAt: new Date().toISOString()
        };
        await saveAsset(asset);
      }
      const title = referenceTitle.trim() || referenceFile?.name || new URL(normalizeHttpUrl(referenceUrl)).hostname;
      const record = createReference({
        title, url: referenceUrl.trim() ? referenceUrl : "", assetId,
        category: "Inspiração visual", niche: "Geral", specialty: "Geral",
        notes: referenceNotes, origin: referenceFile ? "uploaded" : "url"
      });
      await saveReference(record);
      setReferenceTitle("");
      setReferenceUrl("");
      setReferenceNotes("");
      setReferenceFile(null);
      setShowReferencePicker(false);
      await refreshLibrary();
      setNotice("Referência adicionada à biblioteca.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar a referência.");
    } finally { setSavingReference(false); }
  }

  function openCreation(creation: StudioCreation) {
    setActiveCreation(creation);
    setUrl(creation.url);
    setDeliverables(creation.deliverables.filter((item): item is Deliverable => ["identity", "landing", "mockups", "pdf"].includes(item)));
    setSelectedReferenceIds(creation.referenceIds);
    setSelectedMockupIds(creation.mockupSelection?.length ? creation.mockupSelection : DEFAULT_MOCKUP_IDS);
    setView("studio");
    if (creation.identityHtml) setPreviewTab("identity");
    else if (creation.landingHtml) setPreviewTab("landing");
    else setPreviewTab("mockups");
  }

  return (
    <main className="studio-shell">
      <header className="topbar">
        <button className="wordmark" onClick={() => { setView("studio"); setActiveCreation(null); }}>
          <span className="wordmark-symbol"><Sparkles size={18}/></span>
          <span>NAPSE <b>CREATIVE STUDIO</b></span>
        </button>
        <nav className="top-nav" aria-label="Navegação principal">
          <button className={view === "studio" ? "nav-link active" : "nav-link"} onClick={() => setView("studio")}><WandSparkles size={15}/> Criar</button>
          <button className={view === "library" ? "nav-link active" : "nav-link"} onClick={() => setView("library")}><Library size={15}/> Referências <span>{references.length}</span></button>
          <button className={view === "creations" ? "nav-link active" : "nav-link"} onClick={() => setView("creations")}><FileImage size={15}/> Criações <span>{creations.length}</span></button>
        </nav>
        <div className="top-status"><span className="status-light"></span> LOCAL STUDIO</div>
      </header>

      <div className="page-wrap">
        {view === "studio" && (
          <>
            {!activeCreation ? (
              <section className="intro-block">
                <div className="eyebrow">ESTÚDIO DE CRIAÇÃO COM IA</div>
                <h1>Uma empresa.<br/><em>Uma nova presença.</em></h1>
                <p>Adicione o link da empresa. A IA audita a identidade atual, desenvolve um redesign que preserva o DNA da marca e aplica a nova direção nos materiais.</p>
              </section>
            ) : (
              <section className="result-heading">
                <div><div className="eyebrow">PROPOSTA CRIATIVA</div><h1>{activeCreation.companyName}</h1>
                  <a className="source-link" href={activeCreation.url} target="_blank" rel="noreferrer"><Globe2 size={13}/>{activeCreation.url}<ArrowUpRight size={12}/></a>
                </div>
                <button className="button-secondary" onClick={() => { setActiveCreation(null); setNotice(""); setError(""); }}><Plus size={15}/> Nova criação</button>
              </section>
            )}

            {!activeCreation && (
              <section className="create-panel">
                <label className="url-label" htmlFor="company-url">LINK DO SITE OU INSTAGRAM</label>
                <div className="url-entry">
                  <Link2 size={19}/>
                  <input id="company-url" value={url} onChange={(event) => setUrl(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void generate(); }} placeholder="https://empresa.com.br ou instagram.com/empresa"/>
                  <button className="button-primary" onClick={() => void generate()} disabled={isGenerating}><Sparkles size={16}/> Gerar proposta</button>
                </div>
                <div className="url-foot"><span>Sem briefing manual. O sistema constrói o contexto automaticamente.</span><span>Site ou perfil público</span></div>
              </section>
            )}

            {!activeCreation && (
              <section className="selection-section">
                <div className="section-head"><div><div className="eyebrow">ENTREGÁVEIS</div><h2>O que vamos criar?</h2></div><span className="selected-count">{deliverables.length} selecionados</span></div>
                <div className="deliverable-grid">
                  {OPTIONS.map((item) => {
                    const Icon = item.icon;
                    const selected = deliverables.includes(item.id);
                    return <button key={item.id} className={selected ? "deliverable-card selected" : "deliverable-card"} onClick={() => toggleDeliverable(item.id)} aria-pressed={selected}>
                      <span className="deliverable-icon"><Icon size={19}/></span>
                      <span className="deliverable-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                      <span className="selection-check">{selected ? <Check size={14}/> : <Plus size={14}/>}</span>
                    </button>;
                  })}
                </div>
                {deliverables.includes("mockups") && <section className="mockup-selection">
                  <div className="mockup-selection-heading">
                    <div><strong>Quais aplicações você quer visualizar?</strong><small>{selectedMockupIds.length} aplicações selecionadas. A direção-mestre definida será aplicada em todas.</small></div>
                    <button type="button" className="button-tertiary" onClick={() => setSelectedMockupIds(DEFAULT_MOCKUP_IDS)}>Kit essencial</button>
                  </div>
                  {(["Papelaria", "Produtos", "Ambiente", "Digital"] as const).map((category) => <div className="mockup-category" key={category}>
                    <div className="mockup-category-title">{category}</div>
                    <div className="mockup-option-grid">
                      {MOCKUP_CATALOG.filter((item) => item.category === category).map((item) => {
                        const selected = selectedMockupIds.includes(item.id);
                        return <button type="button" key={item.id} className={selected ? "mockup-option selected" : "mockup-option"} onClick={() => toggleMockup(item.id)} aria-pressed={selected}>
                          <span className="mockup-option-check">{selected ? <Check size={12}/> : <Plus size={12}/>}</span>
                          <span><strong>{item.title}</strong><small>{item.description}</small></span>
                        </button>;
                      })}
                    </div>
                  </div>)}
                  {!selectedMockupIds.length && <p className="mockup-selection-hint">Selecione ao menos uma aplicação para gerar mockups.</p>}
                </section>}
                <div className="reference-selection">
                  <div><strong>Referências visuais</strong><small>{selectedReferenceIds.length ? selectedReferenceIds.length + " selecionadas" : "Opcional — a IA também consegue trabalhar sem referências manuais."}</small></div>
                  <button className="button-tertiary" onClick={() => setShowReferencePicker((value) => !value)}><Library size={14}/>{showReferencePicker ? "Fechar" : "Selecionar referências"}<ChevronRight size={14}/></button>
                </div>
                {showReferencePicker && <div className="reference-picker">
                  {references.length ? references.map((reference) => <button key={reference.id} className={selectedReferenceIds.includes(reference.id) ? "reference-option selected" : "reference-option"} onClick={() => toggleReference(reference.id)}>
                    {referencePreviews[reference.id] ? <img src={referencePreviews[reference.id]} alt=""/> : <span className="reference-placeholder"><ImagePlus size={18}/></span>}
                    <span><strong>{reference.title}</strong><small>{reference.category} · {reference.url ? new URL(reference.url).hostname : "Arquivo local"}</small></span>
                    <span className="selection-check">{selectedReferenceIds.includes(reference.id) ? <Check size={14}/> : <Plus size={14}/>}</span>
                  </button>) : <div className="reference-empty">Sua biblioteca está vazia. <button onClick={() => setView("library")}>Adicionar referências</button></div>}
                </div>}
              </section>
            )}

            {activeCreation && (
              <section className="result-layout">
                <aside className="result-sidebar">
                  <div className="eyebrow">ENTREGÁVEIS GERADOS</div>
                  <div className="result-tabs">
                    {activeCreation.identityHtml && <button className={previewTab === "identity" ? "result-tab active" : "result-tab"} onClick={() => setPreviewTab("identity")}><Palette size={16}/> Identidade visual</button>}
                    {activeCreation.landingHtml && <button className={previewTab === "landing" ? "result-tab active" : "result-tab"} onClick={() => setPreviewTab("landing")}><Monitor size={16}/> Landing page</button>}
                    {activeCreation.mockups.length > 0 && <button className={previewTab === "mockups" ? "result-tab active" : "result-tab"} onClick={() => setPreviewTab("mockups")}><ImagePlus size={16}/> Mockups <span>{activeCreation.mockups.length}</span></button>}
                    {activeCreation.pdfDataUrl && <button className="result-tab" onClick={() => void downloadDataUrl(activeCreation.pdfDataUrl, safeFilename(activeCreation.companyName) + "-proposta.pdf")}><FileText size={16}/> Baixar apresentação PDF <ArrowDownToLine size={14}/></button>}
                  </div>
                  <div className="brand-summary"><div className="eyebrow">DIREÇÃO CRIATIVA</div><strong>{String(activeCreation.brandDirection.idea ?? "Conceito visual")}</strong>
                    <p>{String(activeCreation.brandDirection.artDirection ?? activeCreation.brandDirection.imageryDirection ?? "")}</p>
                    {palette.length > 0 && <div className="palette-dots">{palette.slice(0, 5).map((item, index) => <span key={index} title={String(item.hex)} style={{ background: String(item.hex) }}/>)}</div>}
                  </div>
                </aside>
                <div className="preview-area">
                  <div className="preview-toolbar"><span>{previewTab === "identity" ? "PRANCHA DE IDENTIDADE" : previewTab === "landing" ? "PRÉVIA DA LANDING PAGE" : "APLICAÇÕES DA MARCA"}</span>
                    <div className="preview-actions">
                      {previewTab === "landing" && activeCreation.landingHtml && <button className="button-tertiary" onClick={() => downloadBlob(new Blob([activeCreation.landingHtml], { type: "text/html" }), safeFilename(activeCreation.companyName) + "-landing.html")}><ArrowDownToLine size={13}/> HTML</button>}
                      {previewTab === "identity" && activeCreation.identityHtml && <button className="button-tertiary" onClick={() => downloadBlob(new Blob([activeCreation.identityHtml], { type: "text/html" }), safeFilename(activeCreation.companyName) + "-identidade.html")}><ArrowDownToLine size={13}/> HTML</button>}
                      {previewTab === "mockups" && activeCreation.mockups.map((mockup) => <button key={mockup.id} className="button-tertiary" onClick={() => void downloadDataUrl(mockup.dataUrl, safeFilename(activeCreation.companyName) + "-" + safeFilename(mockup.title) + "." + dataUrlExtension(mockup.dataUrl))}><ArrowDownToLine size={13}/> {mockup.title}</button>)}
                    </div>
                  </div>
                  {previewTab === "identity" && activeCreation.identityHtml && <iframe className="artifact-frame" title="Prancha de identidade visual" srcDoc={activeCreation.identityHtml} sandbox=""/>}
                  {previewTab === "landing" && activeCreation.landingHtml && <iframe className="artifact-frame landing-frame" title="Prévia da landing page" srcDoc={activeCreation.landingHtml} sandbox=""/>}
                  {previewTab === "mockups" && <div className="mockup-gallery">{activeCreation.mockups.map((mockup) => <article key={mockup.id}><img src={mockup.dataUrl} alt={mockup.title}/><div><strong>{mockup.title}</strong><button onClick={() => void downloadDataUrl(mockup.dataUrl, safeFilename(activeCreation.companyName) + "-" + safeFilename(mockup.title) + "." + dataUrlExtension(mockup.dataUrl))}><ArrowDownToLine size={14}/></button></div></article>)}</div>}
                  {previewTab === "mockups" && activeCreation.mockups.length === 0 && <div className="empty-panel"><ImagePlus size={27}/><h3>Mockups não foram gerados</h3><p>Confira a configuração do provedor de imagens em .env.local e tente gerar novamente.</p></div>}
                  {activeCreation.warnings.length > 0 && <div className="warning-list">{activeCreation.warnings.map((warning, index) => <p key={index}>{warning}</p>)}</div>}
                </div>
                <section className="refine-panel">
                  <div className="refine-mark"><WandSparkles size={18}/></div>
                  <div className="refine-body"><strong>Refine a proposta</strong><p>Peça alterações em linguagem natural. A direção atual será enviada como contexto.</p>
                    <textarea value={refinement} onChange={(event) => setRefinement(event.target.value)} placeholder="Ex.: deixe a identidade mais contemporânea, reduza o contraste e dê mais destaque à fotografia." rows={3}/>
                  </div>
                  <button className="button-primary" disabled={isGenerating || !refinement.trim()} onClick={() => void generate(refinement)}><RefreshCw size={15}/> Refinar com IA</button>
                </section>
                {companyDescription && <div className="business-context"><div className="eyebrow">LEITURA DA EMPRESA</div><p>{String(companyDescription)}</p></div>}
              </section>
            )}

            {isGenerating && <div className="generation-overlay" role="status"><div className="generation-card">
              <div className="loader-icon"><LoaderCircle size={25}/></div><div className="eyebrow">CREATIVE ENGINE</div><h2>Criando sua proposta.</h2>
              <p>{loadingStage || "Preparando o estúdio..."}</p><div className="loading-track"><span/></div><small>As etapas criativas estão sendo executadas automaticamente.</small>
            </div></div>}
          </>
        )}

        {view === "library" && <section className="library-view">
          <div className="view-heading"><div><div className="eyebrow">BIBLIOTECA VISUAL</div><h1>Referências</h1><p>Guarde sites, imagens e direções visuais para orientar novas criações.</p></div>
            <button className="button-primary" onClick={() => setShowReferencePicker((value) => !value)}><Plus size={15}/> Adicionar referência</button>
          </div>
          {showReferencePicker && <form className="reference-form" onSubmit={saveNewReference}>
            <div className="field-grid">
              <label>Nome da referência<input value={referenceTitle} onChange={(event) => setReferenceTitle(event.target.value)} placeholder="Ex.: Identidade editorial"/></label>
              <label>URL<input value={referenceUrl} onChange={(event) => setReferenceUrl(event.target.value)} placeholder="https://site-de-referencia.com"/></label>
              <label className="span-two">Imagem local<input type="file" accept="image/*" onChange={(event: ChangeEvent<HTMLInputElement>) => setReferenceFile(event.target.files?.[0] ?? null)}/></label>
              <label className="span-two">Observações<textarea value={referenceNotes} onChange={(event) => setReferenceNotes(event.target.value)} placeholder="O que vale observar nesta referência?"/></label>
            </div>
            <div className="form-footer"><button type="button" className="button-secondary" onClick={() => setShowReferencePicker(false)}>Cancelar</button><button className="button-primary" disabled={savingReference}><Plus size={14}/> Salvar referência</button></div>
          </form>}
          {references.length ? <div className="library-grid">{references.map((reference) => <article className="library-card" key={reference.id}>
            {referencePreviews[reference.id] ? <img src={referencePreviews[reference.id]} alt={reference.title}/> : <div className="library-card-blank"><Link2 size={24}/></div>}
            <div className="library-card-copy"><strong>{reference.title}</strong><span>{reference.url || "Imagem enviada"}</span><small>{reference.notes || reference.category}</small></div>
          </article>)}</div> : <div className="empty-panel"><Library size={26}/><h3>Sua biblioteca começa aqui.</h3><p>Adicione URLs e imagens. A IA poderá consultar essas referências durante a criação.</p></div>}
        </section>}

        {view === "creations" && <section className="creations-view">
          <div className="view-heading"><div><div className="eyebrow">HISTÓRICO</div><h1>Criações</h1><p>Propostas geradas anteriormente neste navegador.</p></div><button className="button-primary" onClick={() => { setActiveCreation(null); setView("studio"); }}><Plus size={15}/> Nova criação</button></div>
          {creations.length ? <div className="creation-list">{creations.map((creation) => <button className="creation-row" key={creation.id} onClick={() => openCreation(creation)}>
            <span className="creation-icon"><Sparkles size={18}/></span><span className="creation-meta"><strong>{creation.companyName}</strong><small>{creation.url} · {new Date(creation.createdAt).toLocaleDateString("pt-BR")}</small></span><span className="creation-deliverables">{creation.deliverables.length} entregáveis</span><ChevronRight size={17}/>
          </button>)}</div> : <div className="empty-panel"><FileImage size={26}/><h3>Nenhuma criação ainda.</h3><p>As propostas geradas serão salvas aqui automaticamente.</p><button className="button-primary" onClick={() => setView("studio")}>Criar primeira proposta</button></div>}
        </section>}

        {(error || notice) && <div className={error ? "toast error" : "toast success"}><span>{error || notice}</span><button onClick={() => { setError(""); setNotice(""); }}><X size={15}/></button></div>}
      </div>
      <footer className="app-footer"><span>NAPSE CREATIVE STUDIO</span><span>AI-ASSISTED BRAND & DIGITAL DESIGN</span></footer>
    </main>
  );
}

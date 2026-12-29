export type Deliverable = "identity" | "landing" | "mockups" | "pdf";

export type MockupOption = {
  id: string;
  title: string;
  category: "Papelaria" | "Produtos" | "Ambiente" | "Digital";
  description: string;
  promptHint: string;
};

export const MOCKUP_CATALOG: MockupOption[] = [
  { id: "business-card", title: "Cartão de visita", category: "Papelaria", description: "Cartões frente e verso, acabamento e papel.", promptHint: "A premium business card set, front and back, paper stock, print finish and realistic tactile details." },
  { id: "stationery-set", title: "Conjunto de papelaria", category: "Papelaria", description: "Papel timbrado, envelope, pasta e cartão coordenados.", promptHint: "A coordinated corporate stationery suite with letterhead, envelope, folder and business card." },
  { id: "notebook", title: "Caderno ou caderneta", category: "Papelaria", description: "Capa, lombada, miolo e detalhes de impressão.", promptHint: "A premium branded notebook or pocket journal, visible cover, spine, paper texture and binding." },
  { id: "book-catalog", title: "Livro ou catálogo", category: "Papelaria", description: "Capa editorial e publicação impressa.", promptHint: "A refined editorial book or company catalogue with cover design, spine, pages and print finishing." },
  { id: "notepad", title: "Bloco de notas", category: "Papelaria", description: "Bloco destacável, folhas e embalagem.", promptHint: "A branded tear-off notepad with printed sheets, paper edges and a coordinated desk arrangement." },
  { id: "folder", title: "Pasta institucional", category: "Papelaria", description: "Pasta de apresentação e documentos.", promptHint: "A premium presentation folder with realistic folded construction, document inserts and printed finish." },
  { id: "bottle", title: "Garrafa", category: "Produtos", description: "Garrafa reutilizável com aplicação da marca.", promptHint: "A premium reusable bottle with the brand applied as a physically printed or engraved mark." },
  { id: "mug", title: "Caneca ou copo", category: "Produtos", description: "Objeto de uso cotidiano com identidade aplicada.", promptHint: "A ceramic mug or reusable tumbler with a restrained, accurately applied brand mark." },
  { id: "tote-bag", title: "Tote bag", category: "Produtos", description: "Sacola de tecido, impressão e textura.", promptHint: "A premium cotton canvas tote bag with the identity screen-printed or woven into the material." },
  { id: "packaging", title: "Embalagem", category: "Produtos", description: "Caixa, rótulo, papel de seda ou embalagem de produto.", promptHint: "A product packaging system with box, label and tissue paper adapted to the company's actual offering." },
  { id: "storefront-sign", title: "Fachada e letreiro", category: "Ambiente", description: "Marca aplicada à fachada de um estabelecimento.", promptHint: "A realistic storefront facade and dimensional signage, photographed in its real architectural context." },
  { id: "sidewalk-sign", title: "Placa de calçada", category: "Ambiente", description: "Cavalete ou display de rua em contexto urbano.", promptHint: "A premium A-frame sidewalk sign in a believable street scene, with realistic perspective and shadows." },
  { id: "billboard", title: "Outdoor / billboard", category: "Ambiente", description: "Campanha de grande formato em ambiente real.", promptHint: "A large-format outdoor billboard in a real urban or roadside setting, photographed with believable scale." },
  { id: "vehicle-graphics", title: "Veículo adesivado", category: "Ambiente", description: "Identidade aplicada à frota ou veículo comercial.", promptHint: "A commercial vehicle with tasteful branded livery, accurately placed graphics and realistic reflections." },
  { id: "website-device", title: "Website em dispositivos", category: "Digital", description: "Experiência digital aplicada em desktop e mobile.", promptHint: "A responsive website presentation on desktop and mobile devices, using the approved visual system." },
  { id: "social-kit", title: "Sistema para redes sociais", category: "Digital", description: "Composições de posts e capas coordenadas.", promptHint: "A coherent set of social media campaign layouts and profile assets built from the approved identity." }
];

export const DEFAULT_MOCKUP_IDS = ["business-card", "stationery-set", "notebook", "bottle"];

type Skill = { id: string; label: string; appliesTo: Deliverable[]; instructions: string };

const SKILLS: Skill[] = [
  { id: "business-researcher", label: "Business Researcher", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Interprete a empresa a partir de evidências do site, perfil, materiais e referências. Diferencie fatos observados, ativos existentes e hipóteses. Entenda o setor, oferta, público, posicionamento e códigos visuais já reconhecíveis. Não invente números, clientes, certificações, depoimentos, prêmios ou funcionalidades." },
  { id: "brand-auditor", label: "Brand Auditor", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Faça um diagnóstico da identidade atual antes de propor mudanças. Avalie logo, paleta, tipografia, símbolos, fotografia, composição, tom e consistência. Identifique o que é distintivo e merece continuidade, o que está fraco ou datado e o que está ausente. Não trate a identidade atual como algo a ignorar." },
  { id: "visual-researcher", label: "Visual Researcher", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Separe evidências da marca existente de referências externas de direção visual. Da empresa, extraia ativos e sinais de reconhecimento. Das referências escolhidas, extraia princípios de direção de arte, composição, ritmo, fotografia, materialidade e acabamento. As referências externas orientam a qualidade e a linguagem, mas não substituem nem apagam automaticamente a identidade da empresa." },
  { id: "brand-strategist", label: "Brand Strategist", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Desenvolva um redesign real da identidade da própria empresa, não uma marca nova desconectada. Pode redesenhar o logo, inclusive símbolo e wordmark, preservando âncoras reconhecíveis do DNA original. Pode evoluir a paleta com tons semelhantes, variações de matiz/saturação/luminosidade e acentos complementares, registrando a relação de cada cor com a original. Pode propor novo par tipográfico, mantendo o caráter da marca. Inove na execução sem perder a mão do original. Justifique o que foi mantido, reinterpretado, substituído ou criado." },
  { id: "art-director", label: "Art Director", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Transforme o diagnóstico em redesign de identidade completo: redesenhe logo/wordmark se isso fortalecer a marca; evolua e harmonize a paleta usando cores preservadas, tons derivados e complementares; componha um par tipográfico coerente. Documente âncoras de DNA visual e regras de continuidade. Inclua grafismos, composição, fotografia, materiais, textura, contraste e usos. Todos os entregáveis devem obedecer à identidade-mestre aprovada." },
  { id: "visual-identity-designer", label: "Visual Identity Designer", appliesTo: ["identity", "mockups", "pdf"], instructions: "Construa uma identidade que funcione em tela, impressão, sinalização e objetos. Redesenhe o logo com liberdade controlada, preservando o DNA reconhecível; crie outro apenas se o existente não oferecer âncora útil. Proponha quatro ou cinco cores HEX com funções e origem (preservada, refinada, complementar ou neutra), além de hierarquia e combinação tipográfica, grafismos e regras de aplicação." },
  { id: "web-designer", label: "Web Designer", appliesTo: ["landing", "pdf"], instructions: "Gere HTML completo, responsivo e visualmente acabado para uma landing page. O HTML deve ser autocontido, com CSS em <style>, sem JavaScript, dependências externas obrigatórias ou funcionalidades de backend fingidas. Use a identidade-mestre sem criar uma paleta paralela. Use conteúdo específico da empresa e CTAs honestos." },
  { id: "mockup-designer", label: "Mockup Designer", appliesTo: ["mockups", "pdf"], instructions: "Produza aplicações físicas e digitais selecionadas pelo usuário, não uma lista genérica automática. Cada peça deve parecer um mockup profissional de portfólio: objeto/cena específicos, materiais realistas, perspectiva, escala, luz, sombra, composição editorial e acabamento. A identidade-mestre é fixa: nunca invente uma segunda paleta, outro logo ou tipografia incompatível. Adapte a aplicação ao setor e ao objeto real." },
  { id: "presentation-designer", label: "Presentation Designer", appliesTo: ["pdf"], instructions: "Organize uma apresentação comercial curta e editorial: contexto, diagnóstico, evolução da identidade, sistema visual, presença digital e aplicações. Mostre o que foi preservado e o que evoluiu. Não apresente hipóteses como fatos." },
  { id: "creative-critic", label: "Creative Critic", appliesTo: ["identity", "landing", "mockups", "pdf"], instructions: "Revise a aderência do redesign à empresa e a unidade entre todos os entregáveis. Verifique se a paleta, logo, tipografia e grafismos são consistentes. Rejeite imagens com outra identidade, cores conflitantes, logos inventados ou aplicações incompatíveis. Corrija inconsistências antes de concluir." }
];

export function resolveSkills(deliverables: Deliverable[]): Skill[] {
  const selected = new Set(deliverables);
  return SKILLS.filter((skill) => skill.appliesTo.some((item) => selected.has(item)));
}

export function buildSkillInstructions(deliverables: Deliverable[]): string {
  return resolveSkills(deliverables).map((skill, index) =>
    (index + 1) + ". " + skill.label + " (" + skill.id + "):\n" + skill.instructions
  ).join("\n\n");
}

export function getSkillManifest() {
  return SKILLS.map(({ id, label, appliesTo }) => ({ id, label, appliesTo }));
}

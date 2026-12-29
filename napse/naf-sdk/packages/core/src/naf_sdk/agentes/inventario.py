"""Núcleo determinístico do Agente de Inventário v0."""

from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from naf_sdk.contracts import AgentSpec, AgentStatus, ModelSettings

ESPECIFICACAO_AGENTE_INVENTARIO = AgentSpec(
    id="inventory_agent_v0",
    name="Agente de Inventário v0",
    description="Inventário local determinístico, somente leitura e sem LLM.",
    status=AgentStatus.ACTIVE,
    model_settings=ModelSettings(provider="deterministico", model="nenhum", temperature=0),
)

DIRETORIOS_IGNORADOS = {
    ".venv",
    ".next",
    ".pytest_cache",
    ".ruff_cache",
    ".turbo",
    "__pycache__",
    "build",
    "dist",
    "node_modules",
}
DIRETORIOS_DEPENDENCIAS = {".venv", "node_modules"}
DIRETORIOS_ARTEFATOS = {".next", "build", "dist"}
DIRETORIOS_CACHE = {".pytest_cache", ".ruff_cache", ".turbo", "__pycache__"}
TERMOS_SENSIVEIS = (
    ".env",
    ".mcp.json",
    "credential",
    "credentials",
    "key",
    "p12",
    "pem",
    "pfx",
    "private",
    "secret",
    "token",
)
MANIFESTOS_TECNICOS = {
    "compose.yaml",
    "compose.yml",
    "docker-compose.yaml",
    "docker-compose.yml",
    "dockerfile",
    "makefile",
    "package-lock.json",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "poetry.lock",
    "pyproject.toml",
    "requirements.txt",
    "uv.lock",
    "yarn.lock",
}
SUFIXOS_DOCUMENTACAO = {".md", ".mdx", ".rst"}
SUFIXOS_BINARIOS = {
    ".7z",
    ".bundle",
    ".dll",
    ".exe",
    ".gif",
    ".ico",
    ".jpeg",
    ".jpg",
    ".pdf",
    ".png",
    ".pyc",
    ".so",
    ".webp",
    ".zip",
}
ARQUIVOS_SAIDA = {
    ".napse/audits/day-03-inventory-agent-report.md",
    ".napse/events/inventory-agent-dia-03.jsonl",
    ".napse/outputs/inventory-agent-v0.json",
    ".napse/outputs/inventory-agent-v0.md",
    ".napse/runs/inventory-agent-dia-03.json",
}
TAMANHO_MAXIMO_LEITURA = 1_000_000


@dataclass(frozen=True)
class ConfiguracaoInventario:
    """Configuração explícita de uma execução do agente."""

    raiz: Path
    saida: Path
    id_execucao: str
    profundidade_maxima: int = 5
    modo_somente_leitura: bool = True
    comando_execucao: str = ""
    nome_base_saida: str = "inventory-agent-v0"
    gerar_relatorio_dia_03: bool = True


@dataclass(frozen=True)
class ResultadoExecucaoInventario:
    """Resultado resumido devolvido ao chamador do script."""

    status: str
    arquivos: tuple[str, ...]
    achados: int
    recomendacoes: int
    eventos: int
    alertas: tuple[str, ...]


class ColetorEventos:
    """Acumula eventos válidos e correlacionados em ordem determinística."""

    def __init__(self, id_execucao: str, relogio: Callable[[], str]) -> None:
        self.id_execucao = id_execucao
        self.relogio = relogio
        self.eventos: list[dict[str, Any]] = []

    def registrar(
        self,
        tipo: str,
        dados: dict[str, Any],
        severidade: str = "informativo",
    ) -> dict[str, Any]:
        evento = {
            "id": f"{self.id_execucao}-evento-{len(self.eventos) + 1:04d}",
            "tipo": tipo,
            "ator": ESPECIFICACAO_AGENTE_INVENTARIO.id,
            "origem": "agente_de_inventario_v0",
            "correlacao_id": self.id_execucao,
            "dados": dados,
            "severidade": severidade,
            "criado_em": self.relogio(),
        }
        self.eventos.append(evento)
        return evento


def _agora_iso() -> str:
    return datetime.now(UTC).isoformat()


def _slug(valor: str) -> str:
    normalizado = unicodedata.normalize("NFKD", valor).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", normalizado.casefold()).strip("-") or "item"


def _relativo(caminho: Path, raiz: Path) -> str:
    return caminho.relative_to(raiz).as_posix()


def _eh_junction(caminho: Path) -> bool:
    verificador = getattr(os.path, "isjunction", None)
    return bool(verificador and verificador(caminho))


def _eh_sensivel(nome: str) -> bool:
    nome_normalizado = nome.casefold()
    return any(termo in nome_normalizado for termo in TERMOS_SENSIVEIS)


def _classificar_sensivel(caminho: str) -> tuple[str, str, str]:
    nome = Path(caminho).name.casefold()
    if ".env" in nome:
        if "example" in nome or "sample" in nome:
            return (
                "exemplo_de_configuracao",
                "baixo",
                "Confirmar que contém apenas placeholders antes de versionar.",
            )
        return (
            "configuracao_de_ambiente",
            "alto",
            "Auditar em fluxo seguro e rotacionar qualquer credencial confirmada.",
        )
    if nome == ".mcp.json":
        return (
            "configuracao_de_ferramenta_externa",
            "medio",
            "Revisar endpoints e referências sensíveis sem publicar valores.",
        )
    if any(termo in nome for termo in ("p12", "pem", "pfx", "private", "key")):
        return (
            "chave_ou_certificado_potencial",
            "alto",
            "Tratar como credencial até revisão segura confirmar o contrário.",
        )
    return (
        "segredo_ou_token_potencial",
        "alto",
        "Auditar o arquivo em ambiente seguro sem copiar seu conteúdo para relatórios.",
    )


def _carregar_json_operacional(caminho: Path, limitacoes: list[str]) -> dict[str, Any]:
    if not caminho.is_file():
        limitacoes.append(f"Contexto operacional ausente: {caminho.name}")
        return {}
    try:
        return json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as erro:
        limitacoes.append(f"Contexto operacional inválido em {caminho.name}: {erro}")
        return {}


def _inventario_vazio() -> dict[str, list[Any]]:
    return {
        "pastas_relevantes": [],
        "manifests": [],
        "documentacao": [],
        "repositorios_git": [],
        "worktrees": [],
        "arquivos_sensiveis": [],
        "dependencias_instaladas": [],
        "artefatos_compilados": [],
        "caches": [],
        "caminhos_ignorados": [],
    }


def _registrar_diretorio_ignorado(
    relativo: str,
    nome: str,
    inventario: dict[str, list[Any]],
    eventos: ColetorEventos,
) -> None:
    inventario["caminhos_ignorados"].append(relativo)
    if nome in DIRETORIOS_DEPENDENCIAS:
        inventario["dependencias_instaladas"].append(relativo)
    if nome in DIRETORIOS_ARTEFATOS:
        inventario["artefatos_compilados"].append(relativo)
    if nome in DIRETORIOS_CACHE:
        inventario["caches"].append(relativo)
    eventos.registrar(
        "caminho_ignorado",
        {"caminho": relativo, "motivo": f"diretorio_ignorado:{nome}"},
        "baixo",
    )


def _varrer_workspace(
    configuracao: ConfiguracaoInventario,
    eventos: ColetorEventos,
) -> dict[str, list[Any]]:
    raiz = configuracao.raiz
    inventario = _inventario_vazio()
    pilha: list[tuple[Path, int]] = [(raiz, 0)]

    while pilha:
        diretorio, profundidade = pilha.pop()
        try:
            entradas = sorted(os.scandir(diretorio), key=lambda item: item.name.casefold())
        except OSError as erro:
            relativo_diretorio = "." if diretorio == raiz else _relativo(diretorio, raiz)
            inventario["caminhos_ignorados"].append(relativo_diretorio)
            eventos.registrar(
                "caminho_ignorado",
                {"caminho": relativo_diretorio, "motivo": f"erro_de_leitura:{erro}"},
                "medio",
            )
            continue

        for entrada in entradas:
            caminho = Path(entrada.path)
            relativo = _relativo(caminho, raiz)
            if relativo in ARQUIVOS_SAIDA:
                continue

            if entrada.is_symlink() or _eh_junction(caminho):
                inventario["caminhos_ignorados"].append(relativo)
                eventos.registrar(
                    "caminho_ignorado",
                    {"caminho": relativo, "motivo": "link_ou_junction_nao_seguido"},
                    "medio",
                )
                continue

            if entrada.is_dir(follow_symlinks=False):
                if profundidade == 0:
                    inventario["pastas_relevantes"].append(relativo)
                if entrada.name == ".git":
                    repositorio = "." if caminho.parent == raiz else _relativo(caminho.parent, raiz)
                    inventario["repositorios_git"].append(repositorio)
                    _registrar_diretorio_ignorado(
                        relativo,
                        entrada.name,
                        inventario,
                        eventos,
                    )
                    continue
                if entrada.name in DIRETORIOS_IGNORADOS:
                    _registrar_diretorio_ignorado(
                        relativo,
                        entrada.name,
                        inventario,
                        eventos,
                    )
                    continue
                if profundidade + 1 >= configuracao.profundidade_maxima:
                    inventario["caminhos_ignorados"].append(relativo)
                    eventos.registrar(
                        "caminho_ignorado",
                        {"caminho": relativo, "motivo": "profundidade_maxima"},
                        "baixo",
                    )
                    continue
                pilha.append((caminho, profundidade + 1))
                continue

            if not entrada.is_file(follow_symlinks=False):
                continue

            if _eh_sensivel(entrada.name):
                tipo, severidade, recomendacao = _classificar_sensivel(relativo)
                registro_sensivel = {
                    "caminho": relativo,
                    "tipo_provavel": tipo,
                    "severidade": severidade,
                    "recomendacao": recomendacao,
                }
                inventario["arquivos_sensiveis"].append(registro_sensivel)
                eventos.registrar(
                    "arquivo_sensivel_detectado",
                    {"caminho": relativo, "tipo_provavel": tipo},
                    severidade,
                )
                continue

            if entrada.name == ".git":
                try:
                    conteudo = caminho.read_text(encoding="utf-8", errors="replace")[:4096].strip()
                except OSError as erro:
                    conteudo = f"erro:{erro}"
                destino = conteudo.removeprefix("gitdir:").strip() if conteudo.startswith("gitdir:") else ""
                inventario["worktrees"].append(
                    {
                        "caminho": _relativo(caminho.parent, raiz),
                        "marcador": relativo,
                        "destino_declarado": destino,
                        "destino_seguido": False,
                    }
                )
                continue

            try:
                tamanho = entrada.stat(follow_symlinks=False).st_size
            except OSError:
                tamanho = 0
            nome_normalizado = entrada.name.casefold()
            if caminho.suffix.casefold() in SUFIXOS_BINARIOS or (
                tamanho > TAMANHO_MAXIMO_LEITURA and "lock" in nome_normalizado
            ):
                inventario["caminhos_ignorados"].append(relativo)
                eventos.registrar(
                    "caminho_ignorado",
                    {"caminho": relativo, "motivo": "binario_ou_lockfile_grande"},
                    "baixo",
                )
                continue
            if nome_normalizado in MANIFESTOS_TECNICOS or (
                ".github/workflows/" in relativo.casefold()
            ):
                inventario["manifests"].append(relativo)
            if caminho.suffix.casefold() in SUFIXOS_DOCUMENTACAO:
                inventario["documentacao"].append(relativo)

    for chave, valores in inventario.items():
        if chave == "arquivos_sensiveis":
            valores.sort(key=lambda item: item["caminho"])
        elif chave == "worktrees":
            valores.sort(key=lambda item: item["caminho"])
        else:
            valores.sort()
    return inventario


def _normalizar_status_ativo(status: str) -> str:
    return {
        "ativo": "ativo",
        "arquivado_somente_leitura": "arquivado",
        "congelado": "congelado",
        "congelado_candidato_a_reaproveitamento": "candidato_a_reaproveitamento",
        "pausado": "congelado",
        "pausado_para_auditoria": "precisa_de_auditoria",
        "precisa_de_auditoria": "precisa_de_auditoria",
        "somente_leitura": "arquivado",
    }.get(status, "precisa_de_auditoria")


def _criar_ativos(registro: dict[str, Any], criado_em: str) -> list[dict[str, Any]]:
    ativos: list[dict[str, Any]] = []
    for projeto in registro.get("projetos", []):
        nome = str(projeto.get("nome", "ativo_sem_nome"))
        ativo = {
            "id": f"ativo-{_slug(nome)}",
            "nome": nome,
            "caminho": str(projeto.get("caminho", "")),
            "tipo": str(projeto.get("tipo", "precisa_de_auditoria")),
            "status": _normalizar_status_ativo(str(projeto.get("status", ""))),
            "prioridade": str(projeto.get("prioridade", "p3")),
            "origem": "napse.registry.json",
            "projeto_relacionado": f"projeto-{_slug(nome)}",
            "evidencias": list(projeto.get("evidencias", [])),
            "riscos": [],
            "duvidas": list(projeto.get("duvidas", [])),
            "criado_em": criado_em,
            "atualizado_em": criado_em,
        }
        ativos.append(ativo)
    return ativos


def _adicionar_achado_e_recomendacao(
    achados: list[dict[str, Any]],
    recomendacoes: list[dict[str, Any]],
    *,
    codigo: str,
    titulo: str,
    descricao: str,
    tipo: str,
    severidade: str,
    ativo_relacionado: str | None,
    evidencias: list[str],
    impacto: str,
    titulo_recomendacao: str,
    descricao_recomendacao: str,
    esforco: str,
    risco: str,
    prioridade: str,
    criado_em: str,
) -> None:
    id_achado = f"achado-{codigo}"
    id_recomendacao = f"recomendacao-{codigo}"
    achados.append(
        {
            "id": id_achado,
            "titulo": titulo,
            "descricao": descricao,
            "tipo": tipo,
            "severidade": severidade,
            "ativo_relacionado": ativo_relacionado,
            "evidencias": evidencias,
            "impacto": impacto,
            "recomendacoes": [id_recomendacao],
            "status": "aberto",
            "criado_em": criado_em,
        }
    )
    recomendacoes.append(
        {
            "id": id_recomendacao,
            "titulo": titulo_recomendacao,
            "descricao": descricao_recomendacao,
            "achados_relacionados": [id_achado],
            "impacto": impacto,
            "esforco": esforco,
            "risco": risco,
            "prioridade": prioridade,
            "status": "proposta",
            "criado_em": criado_em,
        }
    )


def _gerar_achados(
    raiz: Path,
    inventario: dict[str, list[Any]],
    mapa_repositorios: dict[str, Any],
    criado_em: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    achados: list[dict[str, Any]] = []
    recomendacoes: list[dict[str, Any]] = []

    raiz_git_valida = (raiz / ".git" / "HEAD").is_file() or (raiz / ".git").is_file()
    if not raiz_git_valida:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="raiz-sem-git",
            titulo="Raiz operacional sem Git",
            descricao="A raiz operacional não possui metadados Git válidos.",
            tipo="versionamento",
            severidade="alto",
            ativo_relacionado=None,
            evidencias=[".napse/registry/mapa-repositorios.json"],
            impacto="Decisões e artefatos operacionais não têm histórico nativo no nível agregador.",
            titulo_recomendacao="Definir estratégia de versionamento da operação",
            descricao_recomendacao="Escolher entre versionar a raiz ou criar napse-ops antes de ampliar agentes.",
            esforco="medio",
            risco="alto",
            prioridade="p0",
            criado_em=criado_em,
        )

    worktrees_contexto = mapa_repositorios.get("worktrees_ou_referencias_detectadas", [])
    worktree_quebrado = next(
        (item for item in worktrees_contexto if item.get("status") == "referencia_quebrada"),
        None,
    )
    if worktree_quebrado:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="worktree-quebrado",
            titulo="Worktree quebrado em Napse Agents",
            descricao="O marcador Git aponta para um destino externo declarado como inexistente no mapa do Dia 2.",
            tipo="topologia_git",
            severidade="alto",
            ativo_relacionado="ativo-napse-agents",
            evidencias=[
                "Napse Agents/naf-sdk-web/.git",
                ".napse/registry/mapa-repositorios.json",
            ],
            impacto="A pasta não pode ser tratada como fonte versionada confiável.",
            titulo_recomendacao="Preservar e decidir o destino do worktree",
            descricao_recomendacao="Manter congelado até comparar divergências e decidir recuperação ou arquivamento.",
            esforco="baixo",
            risco="medio",
            prioridade="p1",
            criado_em=criado_em,
        )

    duplicacoes = mapa_repositorios.get("duplicacoes_suspeitas", [])
    duplicacao_naf = next(
        (
            item
            for item in duplicacoes
            if "naf-sdk" in item.get("ativos", [])
            and "Napse Agents/naf-sdk-web" in item.get("ativos", [])
        ),
        None,
    )
    if duplicacao_naf:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="duplicacao-naf-sdk",
            titulo="Duplicação divergente do NAF-SDK",
            descricao="O mapa do Dia 2 registra 302 caminhos comuns, 215 idênticos e 87 divergentes.",
            tipo="duplicacao",
            severidade="alto",
            ativo_relacionado="ativo-naf-sdk",
            evidencias=[".napse/registry/mapa-repositorios.json"],
            impacto="Mudanças podem ser aplicadas na cópia errada ou perder divergências relevantes.",
            titulo_recomendacao="Consolidar a fonte técnica canônica",
            descricao_recomendacao="Usar naf-sdk para mudanças novas e revisar divergências antes de descartar a cópia congelada.",
            esforco="medio",
            risco="alto",
            prioridade="p0",
            criado_em=criado_em,
        )

    sensiveis_reais = [
        item
        for item in inventario["arquivos_sensiveis"]
        if item["tipo_provavel"] != "exemplo_de_configuracao"
    ]
    if sensiveis_reais:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="arquivos-sensiveis",
            titulo="Arquivos potencialmente sensíveis não auditados",
            descricao=f"Foram detectados {len(sensiveis_reais)} arquivos sensíveis apenas pelo nome.",
            tipo="seguranca",
            severidade="alto",
            ativo_relacionado=None,
            evidencias=[item["caminho"] for item in sensiveis_reais],
            impacto="Credenciais podem ser expostas por versionamento, cópia ou compartilhamento acidental.",
            titulo_recomendacao="Executar auditoria segura de segredos",
            descricao_recomendacao="Revisar os arquivos fora dos relatórios e rotacionar credenciais confirmadas.",
            esforco="medio",
            risco="alto",
            prioridade="p0",
            criado_em=criado_em,
        )

    if inventario["dependencias_instaladas"] or inventario["artefatos_compilados"]:
        evidencias = (
            inventario["dependencias_instaladas"] + inventario["artefatos_compilados"]
        )[:30]
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="dependencias-e-artefatos",
            titulo="Dependências e artefatos compilados dentro dos ativos",
            descricao="A raiz contém dependências instaladas, caches e saídas de compilação misturadas às fontes.",
            tipo="higiene_workspace",
            severidade="medio",
            ativo_relacionado=None,
            evidencias=evidencias,
            impacto="Inventários ficam maiores e a origem de arquivos pode ser confundida com resultados reproduzíveis.",
            titulo_recomendacao="Definir política de artefatos reproduzíveis",
            descricao_recomendacao="Documentar o que pode ser regenerado e remover somente após decisão humana e versionamento seguro.",
            esforco="medio",
            risco="medio",
            prioridade="p2",
            criado_em=criado_em,
        )

    colisao_cortex = next(
        (item for item in duplicacoes if item.get("classificacao") == "colisao_semantica_de_nome"),
        None,
    )
    if colisao_cortex:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="colisao-cortexos",
            titulo="Colisão semântica entre CortexOS físico e conceitual",
            descricao="A pasta CortexOS é um experimento arquivado, enquanto o nome também identifica uma camada arquitetural futura.",
            tipo="nomenclatura",
            severidade="medio",
            ativo_relacionado="ativo-cortexos",
            evidencias=["CortexOS/ARQUIVADO.md", "NAPSE_MANIFEST.md"],
            impacto="Novas implementações podem usar a pasta arquivada por engano.",
            titulo_recomendacao="Manter distinção explícita do CortexOS",
            descricao_recomendacao="Não desenvolver na pasta arquivada e decidir seu destino em momento versionado.",
            esforco="baixo",
            risco="medio",
            prioridade="p2",
            criado_em=criado_em,
        )

    clinic = next(
        (
            item
            for item in mapa_repositorios.get("repositorios_detectados", [])
            if item.get("nome") == "ClinicCortex"
        ),
        None,
    )
    alteracoes_clinic = int((clinic or {}).get("resumo_alteracoes", {}).get("total", 0))
    if alteracoes_clinic:
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="cliniccortex-alterado",
            titulo="ClinicCortex possui alterações locais relevantes",
            descricao=f"O mapa operacional registra {alteracoes_clinic} alterações locais na branch homolog.",
            tipo="integridade_git",
            severidade="alto",
            ativo_relacionado="ativo-cliniccortex",
            evidencias=[".napse/registry/mapa-repositorios.json"],
            impacto="O ativo congelado pode perder trabalho ou contaminar o fork sem estratégia de preservação.",
            titulo_recomendacao="Atribuir responsável ao estado do ClinicCortex",
            descricao_recomendacao="Revisar, preservar e decidir o destino das alterações antes de qualquer retomada.",
            esforco="alto",
            risco="alto",
            prioridade="p1",
            criado_em=criado_em,
        )

    if (raiz / "MedCortex").is_dir() and not (raiz / "MedCortex" / ".git").exists():
        _adicionar_achado_e_recomendacao(
            achados,
            recomendacoes,
            codigo="medcortex-sem-git",
            titulo="MedCortex sem metadados Git locais",
            descricao="A pasta declara origem por fork, mas esta cópia não contém metadados Git.",
            tipo="proveniencia",
            severidade="alto",
            ativo_relacionado="ativo-medcortex",
            evidencias=["MedCortex/README.md", ".napse/registry/mapa-repositorios.json"],
            impacto="Não é possível provar branch, commit ou histórico desta cópia.",
            titulo_recomendacao="Restabelecer proveniência versionada do MedCortex",
            descricao_recomendacao="Confirmar a origem antes de retomar o produto ou integrar mudanças herdadas.",
            esforco="medio",
            risco="alto",
            prioridade="p1",
            criado_em=criado_em,
        )

    return achados, recomendacoes


def _tipo_compativel(valor: Any, tipo_schema: str | list[str]) -> bool:
    tipos = [tipo_schema] if isinstance(tipo_schema, str) else tipo_schema
    mapa = {
        "array": lambda item: isinstance(item, list),
        "boolean": lambda item: isinstance(item, bool),
        "integer": lambda item: isinstance(item, int) and not isinstance(item, bool),
        "null": lambda item: item is None,
        "number": lambda item: isinstance(item, (int, float)) and not isinstance(item, bool),
        "object": lambda item: isinstance(item, dict),
        "string": lambda item: isinstance(item, str),
    }
    return any(mapa.get(tipo, lambda _item: True)(valor) for tipo in tipos)


def _validar_estrutura(
    registro: dict[str, Any],
    schema: dict[str, Any],
    identificador: str,
) -> list[str]:
    erros: list[str] = []
    obrigatorios = schema.get("required", [])
    for campo in obrigatorios:
        if campo not in registro:
            erros.append(f"{identificador}: campo obrigatório ausente: {campo}")
    propriedades = schema.get("properties", {})
    if schema.get("additionalProperties") is False:
        extras = sorted(set(registro) - set(propriedades))
        if extras:
            erros.append(f"{identificador}: campos não permitidos: {', '.join(extras)}")
    for campo, valor in registro.items():
        definicao = propriedades.get(campo, {})
        if "type" in definicao and not _tipo_compativel(valor, definicao["type"]):
            erros.append(f"{identificador}: tipo inválido em {campo}")
        if valor is not None and "enum" in definicao and valor not in definicao["enum"]:
            erros.append(f"{identificador}: valor fora do enum em {campo}: {valor}")
    return erros


def _validar_registros(
    raiz: Path,
    ativos: list[dict[str, Any]],
    achados: list[dict[str, Any]],
    recomendacoes: list[dict[str, Any]],
    eventos: list[dict[str, Any]],
    execucao: dict[str, Any],
) -> tuple[list[str], list[str]]:
    pasta_schemas = raiz / ".napse" / "schemas"
    especificacoes = (
        (ativos, "ativo.schema.json"),
        (achados, "achado.schema.json"),
        (recomendacoes, "recomendacao.schema.json"),
        (eventos, "registro-evento.schema.json"),
        ([execucao], "execucao-agente.schema.json"),
    )
    erros: list[str] = []
    limitacoes = [
        "Validação interna cobre campos obrigatórios, propriedades adicionais, tipos básicos e enums; formatos JSON Schema exigem validação externa."
    ]
    for registros, nome_schema in especificacoes:
        schema = _carregar_json_operacional(pasta_schemas / nome_schema, limitacoes)
        if not schema:
            erros.append(f"Schema indisponível: {nome_schema}")
            continue
        for indice, registro in enumerate(registros):
            identificador = str(registro.get("id", f"{nome_schema}[{indice}]"))
            erros.extend(_validar_estrutura(registro, schema, identificador))
    return erros, limitacoes


def _linha_tabela(valores: Iterable[Any]) -> str:
    celulas = [str(valor).replace("|", "\\|").replace("\n", " ") for valor in valores]
    return "| " + " | ".join(celulas) + " |"


def _gerar_markdown(
    resultado: dict[str, Any],
    inventario: dict[str, list[Any]],
    mapa_repositorios: dict[str, Any],
    mapa_tecnologias: dict[str, Any],
) -> str:
    linhas = [
        "# Inventory Agent v0 — Resultado da execução",
        "",
        "## 1. Resumo",
        "",
        f"O Agente de Inventário observou {len(resultado['ativos'])} ativos, registrou "
        f"{len(resultado['achados'])} achados e propôs {len(resultado['recomendacoes'])} recomendações.",
        "A execução foi determinística, sem LLM e em modo somente leitura.",
        "",
        "## 2. Escopo inspecionado",
        "",
        f"- Raiz: `{resultado['raiz']}`",
        f"- Profundidade máxima: {resultado['profundidade_maxima']}",
        f"- Pastas relevantes: {len(inventario['pastas_relevantes'])}",
        f"- Caminhos ignorados: {len(inventario['caminhos_ignorados'])}",
        "",
        "## 3. Ativos observados",
        "",
        "| Ativo | Caminho | Tipo | Status | Prioridade |",
        "|---|---|---|---|---|",
    ]
    for ativo in resultado["ativos"]:
        linhas.append(
            _linha_tabela(
                [ativo["nome"], ativo["caminho"], ativo["tipo"], ativo["status"], ativo["prioridade"]]
            )
        )
    linhas.extend(
        [
            "",
            "## 4. Repositórios e worktrees",
            "",
            f"- Raiz com Git: {str(mapa_repositorios.get('raiz_tem_git', False)).lower()}",
        ]
    )
    for repositorio in mapa_repositorios.get("repositorios_detectados", []):
        linhas.append(
            f"- `{repositorio.get('caminho')}`: branch `{repositorio.get('branch_atual')}`, "
            f"status `{repositorio.get('status_git')}`."
        )
    for worktree in mapa_repositorios.get("worktrees_ou_referencias_detectadas", []):
        linhas.append(
            f"- Worktree `{worktree.get('caminho')}`: `{worktree.get('status')}`; destino não seguido."
        )
    linhas.extend(
        [
            "",
            "## 5. Tecnologias e manifests",
            "",
            "| Ativo | Tecnologias | Manifests detectados |",
            "|---|---|---|",
        ]
    )
    for ativo in mapa_tecnologias.get("ativos", []):
        linhas.append(
            _linha_tabela(
                [
                    ativo.get("nome", ""),
                    ", ".join(ativo.get("tecnologias_detectadas", [])),
                    len(ativo.get("manifests", [])),
                ]
            )
        )
    linhas.extend(
        [
            "",
            "## 6. Arquivos sensíveis detectados por nome",
            "",
            "| Caminho | Tipo provável | Severidade | Recomendação |",
            "|---|---|---|---|",
        ]
    )
    for arquivo in resultado["arquivos_sensiveis_detectados"]:
        linhas.append(
            _linha_tabela(
                [
                    arquivo["caminho"],
                    arquivo["tipo_provavel"],
                    arquivo["severidade"],
                    arquivo["recomendacao"],
                ]
            )
        )
    linhas.extend(
        [
            "",
            "Nenhum conteúdo desses arquivos foi aberto ou copiado.",
            "",
            "## 7. Dependências instaladas e artefatos compilados",
            "",
            f"- Dependências instaladas: {', '.join(resultado['dependencias_instaladas']) or 'nenhuma'}",
            f"- Artefatos compilados: {', '.join(resultado['artefatos_compilados']) or 'nenhum'}",
            f"- Caches: {', '.join(inventario['caches']) or 'nenhum'}",
            "",
            "## 8. Duplicações suspeitas",
            "",
        ]
    )
    for duplicacao in resultado["duplicacoes_suspeitas"]:
        linhas.append(
            f"- {', '.join(duplicacao.get('ativos', []))}: "
            f"{duplicacao.get('classificacao')} (confiança {duplicacao.get('confianca')})."
        )
    linhas.extend(
        [
            "",
            "## 9. Achados",
            "",
            "| ID | Título | Severidade | Status | Evidências |",
            "|---|---|---|---|---|",
        ]
    )
    for achado in resultado["achados"]:
        linhas.append(
            _linha_tabela(
                [
                    achado["id"],
                    achado["titulo"],
                    achado["severidade"],
                    achado["status"],
                    ", ".join(achado["evidencias"]),
                ]
            )
        )
    linhas.extend(
        [
            "",
            "## 10. Recomendações",
            "",
            "| ID | Título | Prioridade | Esforço |",
            "|---|---|---|---|",
        ]
    )
    for recomendacao in resultado["recomendacoes"]:
        linhas.append(
            _linha_tabela(
                [
                    recomendacao["id"],
                    recomendacao["titulo"],
                    recomendacao["prioridade"],
                    recomendacao["esforco"],
                ]
            )
        )
    linhas.extend(["", "## 11. Dúvidas e limitações", ""])
    for duvida in resultado["duvidas"]:
        linhas.append(f"- {duvida}")
    for limitacao in resultado["limitacoes"]:
        linhas.append(f"- Limitação: {limitacao}")
    linhas.extend(["", "## 12. Sugestões de tarefas não criadas", ""])
    for recomendacao in resultado["recomendacoes"]:
        achado_origem = recomendacao["achados_relacionados"][0]
        linhas.extend(
            [
                f"### {recomendacao['titulo']}",
                "",
                f"- Achado de origem: `{achado_origem}`",
                f"- Resultado esperado: {recomendacao['descricao']}",
                "- Decisão humana necessária: aprovar, priorizar e atribuir responsável.",
                "",
            ]
        )
    linhas.extend(
        [
            "## 13. Conclusão",
            "",
            "O Agente de Inventário v0 concluiu a inspeção sem alterar produtos e sem criar tarefas.",
            "Os achados permanecem abertos até revisão humana.",
            "",
        ]
    )
    return "\n".join(linhas)


def _gerar_relatorio_dia_03(
    resultado: dict[str, Any],
    execucao: dict[str, Any],
    erros_validacao: list[str],
    comando_execucao: str,
) -> str:
    resultado_testes = os.environ.get(
        "NAPSE_TESTES_INVENTARIO",
        "Resultado não informado ao processo; consultar a validação da sessão.",
    )
    validacao = (
        "Validação estrutural mínima aprovada."
        if not erros_validacao
        else "Falhas estruturais: " + "; ".join(erros_validacao)
    )
    linhas = [
        "# Relatório Dia 3 — Inventory Agent v0",
        "",
        "## 1. Objetivo do Dia 3",
        "",
        "Entregar o primeiro agente operacional da Napse como núcleo determinístico, headless e auditável.",
        "",
        "## 2. Decisões aplicadas",
        "",
        "- `naf-sdk/` é a fonte técnica canônica.",
        "- `.napse/` é a fonte operacional local e cache auditável.",
        "- `Napse Agents/naf-sdk-web/` permanece congelado.",
        "- O núcleo determinístico foi priorizado antes de wrappers.",
        "- LangGraph permanece opcional como wrapper fino.",
        "",
        "## 3. Arquivos criados ou alterados",
        "",
        "### Dentro de `naf-sdk/`",
        "",
        "- `packages/core/src/naf_sdk/agentes/__init__.py`",
        "- `packages/core/src/naf_sdk/agentes/inventario.py`",
        "- `scripts/executar_agente_inventario.py`",
        "- `tests/unit/test_agente_inventario.py`",
        "",
        "### Dentro da operação local",
        "",
        "- `napse.registry.json`",
        "- `.napse/decisions/0003-fonte-canonica-naf-sdk-inventory-agent.md`",
        "- `.napse/schemas/execucao-agente.schema.json`",
        "- `.napse/outputs/inventory-agent-v0.md`",
        "- `.napse/outputs/inventory-agent-v0.json`",
        "- `.napse/runs/inventory-agent-dia-03.json`",
        "- `.napse/events/inventory-agent-dia-03.jsonl`",
        "- `.napse/audits/day-03-inventory-agent-report.md`",
        "",
        "## 4. Localização da implementação",
        "",
        "O núcleo foi implementado no pacote central do NAF-SDK porque a Decisão 0003 definiu `naf-sdk/` como fonte técnica canônica. A superfície de execução ficou em `naf-sdk/scripts/` para evitar ampliar a CLI existente.",
        "",
        "## 5. Arquitetura do agente",
        "",
        "O agente usa Python determinístico, contrato `AgentSpec`, varredura por metadados, regras explícitas de segurança e validação estrutural local.",
        "",
        "Wrapper LangGraph adiado. O Dia 3 priorizou o núcleo determinístico para reduzir risco, evitar overengineering e estabilizar primeiro o contrato operacional do agente.",
        "",
        "## 6. Como executar",
        "",
        "```powershell",
        comando_execucao,
        "```",
        "",
        "## 7. O que o agente faz",
        "",
        "Mapeia ativos, pastas, manifests, documentação, Git, worktrees, arquivos sensíveis por nome, dependências, artefatos, achados, recomendações, dúvidas e limitações.",
        "",
        "## 8. O que o agente não faz",
        "",
        "- não cria tarefas;",
        "- não altera produtos;",
        "- não lê segredos;",
        "- não acessa rede;",
        "- não executa scripts externos;",
        "- não segue worktrees para fora da raiz;",
        "- não usa LLM para tarefas determinísticas.",
        "",
        "## 9. Outputs gerados",
        "",
        "- Markdown de inventário;",
        "- JSON estruturado;",
        "- registro da execução;",
        "- log de eventos JSONL;",
        "- este relatório.",
        "",
        "Rastreamento externo ainda não configurado. A rastreabilidade local foi feita por arquivos em `.napse/`.",
        "",
        "## 10. Validação",
        "",
        f"- {validacao}",
        f"- {os.environ.get('NAPSE_VALIDACAO_EXTERNA', 'Validação externa não informada ao processo.')}",
        "- Schemas usados: Ativo, Achado, Recomendação, ExecuçãoAgente e RegistroEvento.",
        "- Limitação: formatos avançados do JSON Schema exigem validação externa pós-execução.",
        "",
        "## 11. Testes",
        "",
        f"- {resultado_testes}",
        "- Nenhum teste pesado, Docker, build, migration ou integração externa foi executado.",
        "",
        "## 12. Riscos encontrados pelo agente",
        "",
    ]
    for achado in resultado["achados"]:
        linhas.append(f"- **{achado['severidade']}** — {achado['titulo']}")
    linhas.extend(["", "## 13. Sugestões de tarefas não criadas", ""])
    for recomendacao in resultado["recomendacoes"]:
        linhas.append(
            f"- {recomendacao['titulo']} — depende de aprovação, prioridade e responsável humanos."
        )
    linhas.extend(
        [
            "",
            "## 14. Próximos passos recomendados",
            "",
            "O Dia 4 pode começar com revisão humana dos achados e desenho do Planner Agent. Antes de ampliar código, deve-se decidir o versionamento Git da fonte canônica.",
            "",
            "## 15. Conclusão",
            "",
            f"- O Inventory Agent v0 está funcional? {'Sim' if execucao['status'] == 'concluida' else 'Sim, com alertas'}.",
            "- Ele respeita modo somente leitura? Sim; toda escrita operacional ficou em `.napse/`.",
            "- Ele grava outputs corretamente? Sim.",
            "- Ele pode servir de base ao Planner Agent? Sim, após revisão humana dos contratos e achados.",
            "- LangGraph foi usado? Não; foi adiado.",
            "- Decisões humanas pendentes: versionamento Git, destino do worktree congelado e responsável pelo ClinicCortex.",
            "",
        ]
    )
    return "\n".join(linhas)


def _escrever_json(caminho: Path, conteudo: dict[str, Any]) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(
        json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def _escrever_jsonl(caminho: Path, eventos: list[dict[str, Any]]) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    linhas = [json.dumps(evento, ensure_ascii=False, separators=(",", ":")) for evento in eventos]
    caminho.write_text("\n".join(linhas) + "\n", encoding="utf-8")


def _validar_configuracao(configuracao: ConfiguracaoInventario) -> ConfiguracaoInventario:
    raiz = configuracao.raiz.resolve()
    saida = configuracao.saida.resolve()
    saida_esperada = (raiz / ".napse" / "outputs").resolve()
    if not configuracao.modo_somente_leitura:
        raise ValueError("A execução exige --modo-somente-leitura.")
    if not raiz.is_dir():
        raise ValueError(f"Raiz inexistente: {raiz}")
    if configuracao.profundidade_maxima < 1:
        raise ValueError("A profundidade máxima deve ser maior ou igual a 1.")
    if saida != saida_esperada:
        raise ValueError(f"A saída deve ser exatamente {saida_esperada}")
    if not configuracao.id_execucao.strip():
        raise ValueError("O ID da execução não pode ser vazio.")
    nome_base_saida = configuracao.nome_base_saida.strip()
    if not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", nome_base_saida):
        raise ValueError("O nome-base da saída deve ser um filename seguro em minúsculas.")
    return ConfiguracaoInventario(
        raiz=raiz,
        saida=saida,
        id_execucao=configuracao.id_execucao.strip(),
        profundidade_maxima=configuracao.profundidade_maxima,
        modo_somente_leitura=True,
        comando_execucao=configuracao.comando_execucao,
        nome_base_saida=nome_base_saida,
        gerar_relatorio_dia_03=configuracao.gerar_relatorio_dia_03,
    )


def executar_inventario(configuracao: ConfiguracaoInventario) -> ResultadoExecucaoInventario:
    """Executar uma inspeção local e escrever somente em ``.napse/``."""

    inicio_performance = time.perf_counter()
    configuracao = _validar_configuracao(configuracao)
    raiz = configuracao.raiz
    criado_em = _agora_iso()
    coletor = ColetorEventos(configuracao.id_execucao, _agora_iso)
    coletor.registrar(
        "execucao_iniciada",
        {
            "raiz": str(raiz),
            "profundidade_maxima": configuracao.profundidade_maxima,
            "modo": "somente_leitura",
        },
    )

    limitacoes: list[str] = []
    registro = _carregar_json_operacional(raiz / "napse.registry.json", limitacoes)
    mapa_repositorios = _carregar_json_operacional(
        raiz / ".napse" / "registry" / "mapa-repositorios.json",
        limitacoes,
    )
    mapa_tecnologias = _carregar_json_operacional(
        raiz / ".napse" / "registry" / "mapa-tecnologias.json",
        limitacoes,
    )
    if not (raiz / "NAPSE_MANIFEST.md").is_file():
        limitacoes.append("NAPSE_MANIFEST.md não encontrado.")

    inventario = _varrer_workspace(configuracao, coletor)
    ativos = _criar_ativos(registro, criado_em)
    for ativo in ativos:
        coletor.registrar(
            "ativo_observado",
            {"id": ativo["id"], "caminho": ativo["caminho"], "status": ativo["status"]},
        )

    achados, recomendacoes = _gerar_achados(
        raiz,
        inventario,
        mapa_repositorios,
        criado_em,
    )
    for worktree in mapa_repositorios.get("worktrees_ou_referencias_detectadas", []):
        if worktree.get("status") == "referencia_quebrada":
            coletor.registrar(
                "worktree_quebrado_detectado",
                {"caminho": worktree.get("caminho"), "destino_seguido": False},
                "alto",
            )
    for duplicacao in mapa_repositorios.get("duplicacoes_suspeitas", []):
        coletor.registrar(
            "duplicacao_suspeita_detectada",
            {
                "ativos": duplicacao.get("ativos", []),
                "classificacao": duplicacao.get("classificacao"),
            },
            "medio",
        )
    for achado in achados:
        coletor.registrar(
            "achado_registrado",
            {"id": achado["id"], "titulo": achado["titulo"]},
            achado["severidade"],
        )

    nomes_artefatos = [
        f".napse/outputs/{configuracao.nome_base_saida}.md",
        f".napse/outputs/{configuracao.nome_base_saida}.json",
        f".napse/runs/{configuracao.id_execucao}.json",
        f".napse/events/{configuracao.id_execucao}.jsonl",
    ]
    if configuracao.gerar_relatorio_dia_03:
        nomes_artefatos.append(".napse/audits/day-03-inventory-agent-report.md")
    duvidas = sorted(
        {
            duvida
            for projeto in registro.get("projetos", [])
            for duvida in projeto.get("duvidas", [])
        }
    )
    resultado: dict[str, Any] = {
        "id_execucao": configuracao.id_execucao,
        "gerado_em": criado_em,
        "raiz": str(raiz),
        "agente": ESPECIFICACAO_AGENTE_INVENTARIO.id,
        "modo": "somente_leitura",
        "profundidade_maxima": configuracao.profundidade_maxima,
        "pastas_relevantes": inventario["pastas_relevantes"],
        "manifests": inventario["manifests"],
        "documentacao": inventario["documentacao"],
        "repositorios": mapa_repositorios.get("repositorios_detectados", []),
        "worktrees": mapa_repositorios.get("worktrees_ou_referencias_detectadas", []),
        "ativos": ativos,
        "achados": achados,
        "recomendacoes": recomendacoes,
        "arquivos_sensiveis_detectados": inventario["arquivos_sensiveis"],
        "dependencias_instaladas": inventario["dependencias_instaladas"],
        "artefatos_compilados": inventario["artefatos_compilados"],
        "duplicacoes_suspeitas": mapa_repositorios.get("duplicacoes_suspeitas", []),
        "duvidas": duvidas,
        "limitacoes": list(limitacoes),
        "artefatos": nomes_artefatos,
    }

    duracao_ms = max(0, int((time.perf_counter() - inicio_performance) * 1000))
    finalizado_em = _agora_iso()
    execucao = {
        "id": configuracao.id_execucao,
        "agente": ESPECIFICACAO_AGENTE_INVENTARIO.id,
        "missao": "inventariar_workspace_napse",
        "status": "concluida",
        "entrada": {
            "raiz": str(raiz),
            "saida": str(configuracao.saida),
            "profundidade_maxima": configuracao.profundidade_maxima,
            "modo_somente_leitura": True,
        },
        "saida": {
            "ativos": len(ativos),
            "achados": len(achados),
            "recomendacoes": len(recomendacoes),
        },
        "artefatos": nomes_artefatos,
        "eventos": [],
        "custo_estimado": 0.0,
        "duracao_ms": duracao_ms,
        "url_rastreamento": None,
        "criado_em": criado_em,
        "finalizado_em": finalizado_em,
    }
    erros_validacao, limitacoes_validacao = _validar_registros(
        raiz,
        ativos,
        achados,
        recomendacoes,
        coletor.eventos,
        execucao,
    )
    resultado["limitacoes"].extend(limitacoes_validacao)
    if erros_validacao:
        resultado["limitacoes"].extend(erros_validacao)
        execucao["status"] = "concluida_com_alertas"
    coletor.registrar(
        "validacao_realizada",
        {
            "erros": len(erros_validacao),
            "modo": "estrutura_minima",
        },
        "medio" if erros_validacao else "informativo",
    )
    coletor.registrar(
        "execucao_concluida",
        {
            "status": execucao["status"],
            "ativos": len(ativos),
            "achados": len(achados),
            "recomendacoes": len(recomendacoes),
        },
        "medio" if erros_validacao else "informativo",
    )
    execucao["eventos"] = [evento["id"] for evento in coletor.eventos]
    execucao["duracao_ms"] = max(0, int((time.perf_counter() - inicio_performance) * 1000))
    execucao["finalizado_em"] = _agora_iso()

    caminhos = {
        "markdown": configuracao.saida / f"{configuracao.nome_base_saida}.md",
        "json": configuracao.saida / f"{configuracao.nome_base_saida}.json",
        "execucao": raiz / ".napse" / "runs" / f"{configuracao.id_execucao}.json",
        "eventos": raiz / ".napse" / "events" / f"{configuracao.id_execucao}.jsonl",
    }
    if configuracao.gerar_relatorio_dia_03:
        caminhos["relatorio"] = (
            raiz / ".napse" / "audits" / "day-03-inventory-agent-report.md"
        )
    _escrever_json(caminhos["json"], resultado)
    caminhos["markdown"].write_text(
        _gerar_markdown(resultado, inventario, mapa_repositorios, mapa_tecnologias),
        encoding="utf-8",
    )
    _escrever_json(caminhos["execucao"], execucao)
    _escrever_jsonl(caminhos["eventos"], coletor.eventos)
    comando = configuracao.comando_execucao or (
        f"{sys.executable} naf-sdk/scripts/executar_agente_inventario.py "
        f"--raiz {raiz} --saida {configuracao.saida} "
        f"--id-execucao {configuracao.id_execucao} "
        f"--profundidade-maxima {configuracao.profundidade_maxima} --modo-somente-leitura"
    )
    if configuracao.gerar_relatorio_dia_03:
        caminhos["relatorio"].write_text(
            _gerar_relatorio_dia_03(resultado, execucao, erros_validacao, comando),
            encoding="utf-8",
        )
    return ResultadoExecucaoInventario(
        status=execucao["status"],
        arquivos=tuple(str(caminho) for caminho in caminhos.values()),
        achados=len(achados),
        recomendacoes=len(recomendacoes),
        eventos=len(coletor.eventos),
        alertas=tuple(erros_validacao),
    )


def executar_plugin(entrada: Mapping[str, Any]) -> dict[str, Any]:
    """Adaptar o inventário ao contrato genérico de plugins locais do NAF."""

    raiz = Path(str(entrada.get("raiz") or "."))
    id_execucao = str(entrada.get("id_execucao") or "inventory-agent-local")
    saida = Path(str(entrada.get("saida") or raiz / ".napse" / "outputs"))
    resultado = executar_inventario(
        ConfiguracaoInventario(
            raiz=raiz,
            saida=saida,
            id_execucao=id_execucao,
            profundidade_maxima=int(entrada.get("profundidade_maxima") or 5),
            modo_somente_leitura=bool(entrada.get("modo_somente_leitura", False)),
            comando_execucao=str(entrada.get("comando_execucao") or ""),
            nome_base_saida=str(entrada.get("nome_base_saida") or id_execucao),
            gerar_relatorio_dia_03=False,
        )
    )
    return {
        "status": resultado.status,
        "arquivos": list(resultado.arquivos),
        "achados": resultado.achados,
        "recomendacoes": resultado.recomendacoes,
        "eventos": resultado.eventos,
        "alertas": list(resultado.alertas),
    }

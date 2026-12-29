"""Catálogo local canônico de agentes plugáveis do NAF."""

from __future__ import annotations

import importlib
import json
import os
import shutil
from collections.abc import Mapping
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from pydantic import ValidationError

from naf_sdk.contracts import (
    AgentCatalogEntry,
    AgentCatalogSnapshot,
    AgentExecutionMode,
    LocalAgentManifest,
    LocalModelProvider,
    LocalModelProviderStatus,
)

NOME_MANIFESTO = "agent.json"
VARIAVEL_CAMINHOS_PLUGINS = "NAF_AGENT_PLUGIN_PATHS"
HTTP_BAD_REQUEST = 400


class ErroCatalogoAgentes(RuntimeError):  # noqa: N818 - nome público em português-br
    """Falha explícita de descoberta ou execução de plugin local."""


def _eh_junction(caminho: Path) -> bool:
    verificador = getattr(os.path, "isjunction", None)
    return bool(verificador and verificador(caminho))


def _eh_reparse_point(caminho: Path) -> bool:
    return caminho.is_symlink() or _eh_junction(caminho)


def localizar_raiz_naf(inicio: str | Path = ".") -> Path:
    """Localizar a raiz do monorepo sem seguir referências externas."""

    inicio_resolvido = Path(inicio).resolve()
    candidatos = (inicio_resolvido, *inicio_resolvido.parents)
    for candidato in candidatos:
        if (candidato / "packages" / "core").is_dir() and (candidato / "agents").is_dir():
            return candidato
        filho_naf = candidato / "naf-sdk"
        if (filho_naf / "packages" / "core").is_dir() and (filho_naf / "agents").is_dir():
            return filho_naf.resolve()
    return inicio_resolvido


def _raizes_plugins(raiz_naf: Path) -> tuple[Path, ...]:
    raizes: list[Path] = [raiz_naf / "agents"]
    adicionais = os.environ.get(VARIAVEL_CAMINHOS_PLUGINS, "")
    for valor in adicionais.split(os.pathsep):
        if valor.strip():
            raizes.append(Path(valor.strip()).expanduser().resolve())
    return tuple(dict.fromkeys(raizes))


def _manifestos_em(raiz_plugins: Path) -> tuple[Path, ...]:
    if not raiz_plugins.is_dir() or _eh_reparse_point(raiz_plugins):
        return ()
    manifestos: list[Path] = []
    for filho in raiz_plugins.iterdir():
        if not filho.is_dir() or _eh_reparse_point(filho):
            continue
        manifesto = filho / NOME_MANIFESTO
        if manifesto.is_file() and not _eh_reparse_point(manifesto):
            manifestos.append(manifesto)
    return tuple(sorted(manifestos))


def _carregar_manifesto(caminho: Path) -> LocalAgentManifest:
    try:
        dados = json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as erro:
        raise ErroCatalogoAgentes(f"manifesto_invalido:{caminho}:{erro}") from erro
    try:
        return LocalAgentManifest.model_validate(dados)
    except ValidationError as erro:
        raise ErroCatalogoAgentes(f"contrato_invalido:{caminho}:{erro}") from erro


def _bloqueios_runtime(manifesto: LocalAgentManifest) -> tuple[str, ...]:
    bloqueios = [
        f"comando_local_ausente:{comando}"
        for comando in manifesto.runtime_commands
        if shutil.which(comando) is None
    ]
    if ":" not in manifesto.entrypoint:
        bloqueios.append("entrypoint_invalido")
    if bloqueios or manifesto.runtime_healthcheck_url is None:
        return tuple(bloqueios)
    healthcheck = manifesto.runtime_healthcheck_url
    parsed = urlparse(healthcheck)
    if parsed.scheme not in {"http", "https"} or parsed.hostname not in {
        "127.0.0.1",
        "::1",
        "localhost",
    }:
        bloqueios.append("healthcheck_de_runtime_deve_usar_loopback")
        return tuple(bloqueios)
    try:
        with urlopen(Request(healthcheck, method="GET"), timeout=0.25) as resposta:
            if resposta.status >= HTTP_BAD_REQUEST:
                bloqueios.append("servico_local_indisponivel")
    except OSError:
        bloqueios.append("servico_local_indisponivel")
    return tuple(bloqueios)


def _status_provedor(opcao: LocalModelProvider) -> LocalModelProviderStatus:
    comandos_ausentes = [
        f"comando_local_ausente:{comando}"
        for comando in opcao.runtime_commands
        if shutil.which(comando) is None
    ]
    bloqueios: list[str] = []
    parsed = urlparse(opcao.healthcheck_url)
    if parsed.scheme not in {"http", "https"} or parsed.hostname not in {
        "127.0.0.1",
        "::1",
        "localhost",
    }:
        bloqueios.append("healthcheck_de_runtime_deve_usar_loopback")
    else:
        try:
            with urlopen(Request(opcao.healthcheck_url, method="GET"), timeout=0.25) as resposta:
                if resposta.status >= HTTP_BAD_REQUEST:
                    bloqueios.append("servico_local_indisponivel")
        except OSError:
            bloqueios.append("servico_local_indisponivel")
    if bloqueios:
        bloqueios = comandos_ausentes + bloqueios
    return LocalModelProviderStatus(
        provider=opcao.provider,
        label=opcao.label,
        endpoint=opcao.endpoint,
        default_model=opcao.default_model,
        ready=not bloqueios,
        blockers=tuple(bloqueios),
    )


def _status_provedores(
    manifesto: LocalAgentManifest,
) -> tuple[LocalModelProviderStatus, ...]:
    return tuple(_status_provedor(opcao) for opcao in manifesto.provider_options)


def carregar_catalogo_agentes(inicio: str | Path = ".") -> AgentCatalogSnapshot:
    """Descobrir manifestos sem importar ou executar seus entrypoints."""

    raiz_naf = localizar_raiz_naf(inicio)
    entradas: list[AgentCatalogEntry] = []
    diagnosticos: list[str] = []
    ids: set[str] = set()
    for raiz_plugins in _raizes_plugins(raiz_naf):
        for caminho in _manifestos_em(raiz_plugins):
            try:
                manifesto = _carregar_manifesto(caminho)
            except ErroCatalogoAgentes as erro:
                diagnosticos.append(str(erro))
                continue
            if manifesto.agent.id in ids:
                diagnosticos.append(f"id_duplicado:{manifesto.agent.id}:{caminho}")
                continue
            ids.add(manifesto.agent.id)
            status_provedores = _status_provedores(manifesto)
            if manifesto.execution_mode == AgentExecutionMode.LOCAL_MODEL:
                bloqueios = (
                    ()
                    if any(status.ready for status in status_provedores)
                    else ("nenhum_provedor_local_disponivel",)
                )
                if not status_provedores:
                    bloqueios = ("provedores_locais_nao_configurados",)
            else:
                bloqueios = _bloqueios_runtime(manifesto)
            entradas.append(
                AgentCatalogEntry(
                    manifest=manifesto,
                    manifest_path=caminho.relative_to(raiz_naf).as_posix()
                    if caminho.is_relative_to(raiz_naf)
                    else str(caminho),
                    ready=not bloqueios,
                    blockers=bloqueios,
                    provider_statuses=status_provedores,
                )
            )
    entradas.sort(key=lambda entrada: entrada.manifest.agent.id)
    return AgentCatalogSnapshot(
        root=str(raiz_naf),
        agents=tuple(entradas),
        diagnostics=tuple(sorted(diagnosticos)),
    )


def obter_agente_local(
    agent_id: str,
    inicio: str | Path = ".",
) -> AgentCatalogEntry | None:
    """Obter um agente do mesmo catálogo usado por todas as superfícies."""

    for entrada in carregar_catalogo_agentes(inicio).agents:
        if entrada.manifest.agent.id == agent_id:
            return entrada
    return None


def executar_agente_local(
    agent_id: str,
    entrada: Mapping[str, Any],
    inicio: str | Path = ".",
) -> dict[str, Any]:
    """Importar e executar explicitamente um plugin já validado pelo catálogo."""

    agente = obter_agente_local(agent_id, inicio)
    if agente is None:
        raise ErroCatalogoAgentes(f"agente_nao_encontrado:{agent_id}")
    entrada_plugin = dict(entrada)
    if agente.manifest.execution_mode == AgentExecutionMode.LOCAL_MODEL:
        provedor = str(
            entrada_plugin.get("provedor")
            or agente.manifest.agent.model_settings.provider
        )
        status = next(
            (
                item
                for item in agente.provider_statuses
                if item.provider == provedor
            ),
            None,
        )
        if status is None:
            raise ErroCatalogoAgentes(
                f"provedor_nao_suportado:{provedor}"
            )
        if not status.ready:
            raise ErroCatalogoAgentes(
                f"provedor_bloqueado:{provedor}:{','.join(status.blockers)}"
            )
        entrada_plugin.setdefault("provedor", status.provider)
        entrada_plugin.setdefault("endpoint", status.endpoint)
        if status.default_model:
            entrada_plugin.setdefault("modelo", status.default_model)
    elif not agente.ready:
        raise ErroCatalogoAgentes(f"agente_bloqueado:{agent_id}:{','.join(agente.blockers)}")
    modulo_nome, separador, callable_nome = agente.manifest.entrypoint.partition(":")
    if not separador or not modulo_nome or not callable_nome:
        raise ErroCatalogoAgentes(f"entrypoint_invalido:{agente.manifest.entrypoint}")
    try:
        modulo = importlib.import_module(modulo_nome)
        executor = getattr(modulo, callable_nome)
    except (ImportError, AttributeError) as erro:
        raise ErroCatalogoAgentes(
            f"entrypoint_indisponivel:{agente.manifest.entrypoint}:{erro}"
        ) from erro
    if agente.manifest.execution_mode != AgentExecutionMode.LOCAL_MODEL:
        entrada_plugin.setdefault("modelo", agente.manifest.agent.model_settings.model)
    elif (
        entrada_plugin.get("provedor")
        == agente.manifest.agent.model_settings.provider
    ):
        entrada_plugin.setdefault("modelo", agente.manifest.agent.model_settings.model)
    entrada_plugin.setdefault(
        "temperatura",
        agente.manifest.agent.model_settings.temperature,
    )
    resultado = executor(entrada_plugin)
    if not isinstance(resultado, Mapping):
        raise ErroCatalogoAgentes("resultado_plugin_deve_ser_objeto")
    return dict(resultado)

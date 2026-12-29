"""Adaptador OpenAI-compatible para provedores locais selecionáveis."""

from __future__ import annotations

import json
import os
from collections.abc import Mapping
from typing import Any
from urllib.parse import urlparse
from urllib.request import Request, urlopen

PROVEDORES = {
    "lm_studio": {
        "endpoint": "http://127.0.0.1:1234/v1/chat/completions",
        "variavel_endpoint": "NAF_LM_STUDIO_URL",
        "variavel_modelo": "NAF_LM_STUDIO_MODEL",
    },
    "ollama": {
        "endpoint": "http://127.0.0.1:11434/v1/chat/completions",
        "variavel_endpoint": "NAF_OLLAMA_URL",
        "variavel_modelo": "NAF_OLLAMA_MODEL",
    },
}
HOSTS_LOOPBACK = {"127.0.0.1", "::1", "localhost"}


def _configuracao_provedor(entrada: Mapping[str, Any]) -> tuple[str, Mapping[str, str]]:
    provedor = str(
        entrada.get("provedor")
        or os.environ.get("NAF_LOCAL_PROVIDER")
        or "lm_studio"
    )
    configuracao = PROVEDORES.get(provedor)
    if configuracao is None:
        disponiveis = ", ".join(sorted(PROVEDORES))
        raise ValueError(
            f"Provedor local não suportado: {provedor}. Disponíveis: {disponiveis}."
        )
    return provedor, configuracao


def _endpoint_local(
    entrada: Mapping[str, Any],
    configuracao: Mapping[str, str],
) -> str:
    variavel = configuracao["variavel_endpoint"]
    endpoint = str(
        entrada.get("endpoint")
        or os.environ.get("NAF_LOCAL_ENDPOINT")
        or os.environ.get(variavel)
        or configuracao["endpoint"]
    )
    parsed = urlparse(endpoint)
    if parsed.scheme not in {"http", "https"} or parsed.hostname not in HOSTS_LOOPBACK:
        raise ValueError("O adaptador local aceita somente endpoints loopback.")
    return endpoint


def executar_plugin(entrada: Mapping[str, Any]) -> dict[str, Any]:
    """Executar uma geração local sem fallback silencioso para API remota."""

    prompt = str(entrada.get("prompt") or "").strip()
    if not prompt:
        raise ValueError("O campo 'prompt' é obrigatório.")
    provedor, configuracao = _configuracao_provedor(entrada)
    endpoint = _endpoint_local(entrada, configuracao)
    variavel_modelo = configuracao["variavel_modelo"]
    modelo = str(
        entrada.get("modelo")
        or os.environ.get("NAF_LOCAL_MODEL")
        or os.environ.get(variavel_modelo)
        or ""
    ).strip()
    if not modelo:
        raise ValueError(
            f"Informe um modelo para o provedor {provedor}."
        )
    timeout = float(entrada.get("timeout_segundos") or 120)
    temperatura = float(entrada.get("temperatura") or 0.2)
    corpo = json.dumps(
        {
            "model": modelo,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": temperatura,
            "stream": False,
        },
        ensure_ascii=False,
    ).encode("utf-8")
    requisicao = Request(
        endpoint,
        data=corpo,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(requisicao, timeout=timeout) as resposta:
        dados = json.loads(resposta.read().decode("utf-8"))
    escolhas = dados.get("choices")
    if not isinstance(escolhas, list) or not escolhas:
        raise ValueError("O provedor local não devolveu uma escolha de chat.")
    mensagem = escolhas[0].get("message") if isinstance(escolhas[0], dict) else None
    if not isinstance(mensagem, dict):
        raise ValueError("O provedor local não devolveu uma mensagem válida.")
    return {
        "status": "concluida",
        "provedor": provedor,
        "modelo": modelo,
        "resposta": str(mensagem.get("content") or ""),
        "execucao_remota": False,
    }

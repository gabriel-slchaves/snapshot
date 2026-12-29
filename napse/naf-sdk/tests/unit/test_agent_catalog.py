"""Contrato do catálogo único compartilhado por CLI, API e web."""

import json
from pathlib import Path

import pytest
from naf_sdk.agentes import (
    ErroCatalogoAgentes,
    carregar_catalogo_agentes,
    executar_agente_local,
)
from naf_sdk.agentes.modelo_local import executar_plugin as executar_modelo_local

pytestmark = pytest.mark.unit

RAIZ_NAF = Path(__file__).resolve().parents[2]


def test_catalogo_descobre_plugins_sem_importar_entrypoint(monkeypatch):
    def falhar_importacao(_: str):
        raise AssertionError("listar catálogo não pode importar código de plugin")

    monkeypatch.setattr("naf_sdk.agentes.catalogo.importlib.import_module", falhar_importacao)

    catalogo = carregar_catalogo_agentes(RAIZ_NAF)

    assert [entrada.manifest.agent.id for entrada in catalogo.agents] == [
        "inventory_agent_v0",
        "local_assistant_v0",
    ]
    assert catalogo.diagnostics == ()


def test_agente_inventario_aparece_em_todas_as_superficies():
    catalogo = carregar_catalogo_agentes(RAIZ_NAF)
    inventario = next(
        entrada for entrada in catalogo.agents if entrada.manifest.agent.id == "inventory_agent_v0"
    )

    assert inventario.ready is True
    assert {superficie.value for superficie in inventario.manifest.surfaces} == {
        "cli",
        "api",
        "web",
    }
    assert inventario.manifest.entrypoint.endswith(":executar_plugin")


def test_modelo_local_expoe_provedores_e_fica_bloqueado_sem_runtime(monkeypatch):
    monkeypatch.setattr("naf_sdk.agentes.catalogo.shutil.which", lambda _: None)
    monkeypatch.setattr(
        "naf_sdk.agentes.catalogo.urlopen",
        lambda *_args, **_kwargs: (_ for _ in ()).throw(OSError("offline")),
    )

    catalogo = carregar_catalogo_agentes(RAIZ_NAF)
    local = next(
        entrada for entrada in catalogo.agents if entrada.manifest.agent.id == "local_assistant_v0"
    )

    assert local.ready is False
    assert local.blockers == ("nenhum_provedor_local_disponivel",)
    assert [status.provider for status in local.provider_statuses] == [
        "lm_studio",
        "ollama",
    ]
    assert all(not status.ready for status in local.provider_statuses)
    assert "comando_local_ausente:lms" in local.provider_statuses[0].blockers
    assert "servico_local_indisponivel" in local.provider_statuses[0].blockers
    assert "comando_local_ausente:ollama" in local.provider_statuses[1].blockers
    assert "servico_local_indisponivel" in local.provider_statuses[1].blockers
    with pytest.raises(ErroCatalogoAgentes, match="provedor_bloqueado"):
        executar_agente_local("local_assistant_v0", {"prompt": "teste"}, RAIZ_NAF)


def test_endpoint_local_responsivo_basta_sem_cli_no_path(monkeypatch):
    class Resposta:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

    monkeypatch.setattr("naf_sdk.agentes.catalogo.shutil.which", lambda _: None)
    monkeypatch.setattr(
        "naf_sdk.agentes.catalogo.urlopen",
        lambda *_args, **_kwargs: Resposta(),
    )

    catalogo = carregar_catalogo_agentes(RAIZ_NAF)
    local = next(
        entrada for entrada in catalogo.agents if entrada.manifest.agent.id == "local_assistant_v0"
    )

    assert local.ready is True
    assert all(status.ready for status in local.provider_statuses)
    assert all(not status.blockers for status in local.provider_statuses)


def test_adaptador_local_recusa_endpoint_remoto():
    with pytest.raises(ValueError, match="somente endpoints loopback"):
        executar_modelo_local(
            {
                "prompt": "teste",
                "endpoint": "https://example.com/v1/generate",
            }
        )


def test_adaptador_local_permite_escolher_ollama_e_modelo(monkeypatch):
    requisicoes = []

    class Resposta:
        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

        def read(self):
            return json.dumps(
                {"choices": [{"message": {"content": "resposta local"}}]}
            ).encode()

    def responder(requisicao, timeout):
        requisicoes.append((requisicao, timeout))
        return Resposta()

    monkeypatch.setattr("naf_sdk.agentes.modelo_local.urlopen", responder)

    resultado = executar_modelo_local(
        {
            "prompt": "teste",
            "provedor": "ollama",
            "modelo": "modelo-escolhido",
        }
    )

    assert resultado["provedor"] == "ollama"
    assert resultado["modelo"] == "modelo-escolhido"
    assert resultado["execucao_remota"] is False
    requisicao, _ = requisicoes[0]
    assert requisicao.full_url == "http://127.0.0.1:11434/v1/chat/completions"

"""Testes unitários do núcleo determinístico do Agente de Inventário."""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

import pytest
from naf_sdk.agentes import ConfiguracaoInventario, executar_inventario

pytestmark = pytest.mark.unit

RAIZ_WORKSPACE = Path(__file__).resolve().parents[3]
SCHEMAS_OPERACIONAIS = RAIZ_WORKSPACE / ".napse" / "schemas"


def _escrever_json(caminho: Path, conteudo: dict[str, object]) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(conteudo, ensure_ascii=False), encoding="utf-8")


def _preparar_raiz(tmp_path: Path) -> Path:
    raiz = tmp_path / "workspace"
    (raiz / ".napse" / "outputs").mkdir(parents=True)
    (raiz / ".napse" / "runs").mkdir(parents=True)
    (raiz / ".napse" / "events").mkdir(parents=True)
    (raiz / ".napse" / "audits").mkdir(parents=True)
    (raiz / ".napse" / "tasks").mkdir(parents=True)
    (raiz / ".napse" / "registry").mkdir(parents=True)
    shutil.copytree(SCHEMAS_OPERACIONAIS, raiz / ".napse" / "schemas")
    (raiz / "projeto").mkdir()
    (raiz / "NAPSE_MANIFEST.md").write_text("# Manifesto de teste\n", encoding="utf-8")
    _escrever_json(
        raiz / "napse.registry.json",
        {
            "organizacao": {"nome": "Napse"},
            "projetos": [
                {
                    "nome": "Projeto Teste",
                    "caminho": "projeto",
                    "tipo": "framework_central",
                    "status": "ativo",
                    "prioridade": "p0",
                    "descricao": "Projeto isolado de teste.",
                    "evidencias": ["projeto/README.md"],
                    "duvidas": [],
                }
            ],
        },
    )
    _escrever_json(
        raiz / ".napse" / "registry" / "mapa-repositorios.json",
        {
            "raiz_tem_git": False,
            "repositorios_detectados": [],
            "worktrees_ou_referencias_detectadas": [],
            "duplicacoes_suspeitas": [],
        },
    )
    _escrever_json(
        raiz / ".napse" / "registry" / "mapa-tecnologias.json",
        {
            "ativos": [
                {
                    "nome": "Projeto Teste",
                    "tecnologias_detectadas": ["Python"],
                    "manifests": [],
                }
            ]
        },
    )
    return raiz


def _configuracao(raiz: Path, *, somente_leitura: bool = True) -> ConfiguracaoInventario:
    return ConfiguracaoInventario(
        raiz=raiz,
        saida=raiz / ".napse" / "outputs",
        id_execucao="inventory-agent-teste",
        profundidade_maxima=5,
        modo_somente_leitura=somente_leitura,
        comando_execucao="python executar_agente_inventario.py --modo-somente-leitura",
    )


def test_nao_abre_nem_vaza_conteudo_sensivel(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)
    marcador_secreto = "VALOR-SECRETO-QUE-NAO-PODE-VAZAR"
    (raiz / ".env.production").write_text(marcador_secreto, encoding="utf-8")

    executar_inventario(_configuracao(raiz))

    textos = "\n".join(
        caminho.read_text(encoding="utf-8")
        for caminho in (raiz / ".napse").rglob("*")
        if caminho.is_file()
    )
    assert marcador_secreto not in textos
    assert ".env.production" in textos


def test_ignora_diretorios_pesados_sem_processar_conteudo(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)
    pasta_ignorada = raiz / "projeto" / "node_modules"
    pasta_ignorada.mkdir()
    (pasta_ignorada / "token-super-secreto.txt").write_text("não ler", encoding="utf-8")

    executar_inventario(_configuracao(raiz))

    resultado = json.loads(
        (raiz / ".napse" / "outputs" / "inventory-agent-v0.json").read_text(encoding="utf-8")
    )
    assert "projeto/node_modules" in resultado["dependencias_instaladas"]
    assert not any(
        item["caminho"].endswith("token-super-secreto.txt")
        for item in resultado["arquivos_sensiveis_detectados"]
    )


def test_gera_eventos_de_inicio_validacao_e_conclusao(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)

    executar_inventario(_configuracao(raiz))

    linhas = (raiz / ".napse" / "events" / "inventory-agent-teste.jsonl").read_text(
        encoding="utf-8"
    ).splitlines()
    tipos = [json.loads(linha)["tipo"] for linha in linhas]
    assert tipos[0] == "execucao_iniciada"
    assert "validacao_realizada" in tipos
    assert tipos[-1] == "execucao_concluida"


def test_grava_artifacts_apenas_em_napse(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)
    fonte = raiz / "projeto" / "codigo.py"
    fonte.write_text("print('preservar')\n", encoding="utf-8")
    hash_antes = hashlib.sha256(fonte.read_bytes()).hexdigest()
    caminhos_antes = sorted(
        caminho.relative_to(raiz).as_posix()
        for caminho in raiz.rglob("*")
        if ".napse" not in caminho.parts
    )

    executar_inventario(_configuracao(raiz))

    caminhos_depois = sorted(
        caminho.relative_to(raiz).as_posix()
        for caminho in raiz.rglob("*")
        if ".napse" not in caminho.parts
    )
    assert caminhos_depois == caminhos_antes
    assert hashlib.sha256(fonte.read_bytes()).hexdigest() == hash_antes


def test_produz_campos_de_dominio_em_portugues_br(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)

    executar_inventario(_configuracao(raiz))

    resultado = json.loads(
        (raiz / ".napse" / "outputs" / "inventory-agent-v0.json").read_text(encoding="utf-8")
    )
    assert {"achados", "recomendacoes", "duvidas", "artefatos"} <= set(resultado)
    assert not ({"findings", "recommendations", "artifacts", "questions"} & set(resultado))
    assert "ativo_relacionado" in resultado["achados"][0]


def test_nao_cria_tarefas_automaticamente(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)

    executar_inventario(_configuracao(raiz))

    assert list((raiz / ".napse" / "tasks").iterdir()) == []
    markdown = (raiz / ".napse" / "outputs" / "inventory-agent-v0.md").read_text(
        encoding="utf-8"
    )
    assert "## 12. Sugestões de tarefas não criadas" in markdown


def test_bloqueia_modo_de_escrita_e_saida_fora_de_napse(tmp_path: Path):
    raiz = _preparar_raiz(tmp_path)

    with pytest.raises(ValueError, match="modo-somente-leitura"):
        executar_inventario(_configuracao(raiz, somente_leitura=False))

    configuracao_invalida = ConfiguracaoInventario(
        raiz=raiz,
        saida=raiz / "fora",
        id_execucao="inventory-agent-teste",
        modo_somente_leitura=True,
    )
    with pytest.raises(ValueError, match="saída deve ser exatamente"):
        executar_inventario(configuracao_invalida)

"""Executar o Agente de Inventário v0 em modo headless."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

RAIZ_NAF_SDK = Path(__file__).resolve().parents[1]
CAMINHO_CORE = RAIZ_NAF_SDK / "packages" / "core" / "src"
if str(CAMINHO_CORE) not in sys.path:
    sys.path.insert(0, str(CAMINHO_CORE))

from naf_sdk.agentes import ConfiguracaoInventario, executar_inventario  # noqa: E402


def construir_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Executa o Agente de Inventário v0 sem LLM e sem alterar produtos."
    )
    parser.add_argument("--raiz", required=True, help="Raiz autorizada para inspeção.")
    parser.add_argument("--saida", required=True, help="Diretório .napse/outputs da raiz.")
    parser.add_argument("--id-execucao", required=True, help="Identificador correlacionável.")
    parser.add_argument("--profundidade-maxima", type=int, default=5)
    parser.add_argument("--modo-somente-leitura", action="store_true")
    return parser


def _comando_atual(argumentos: list[str]) -> str:
    partes = [sys.executable, str(Path(__file__).resolve()), *argumentos]
    citadas = ["'" + parte.replace("'", "''") + "'" for parte in partes]
    return "& " + " ".join(citadas)


def main(argumentos: list[str] | None = None) -> int:
    argumentos_reais = list(sys.argv[1:] if argumentos is None else argumentos)
    args = construir_parser().parse_args(argumentos_reais)
    try:
        resultado = executar_inventario(
            ConfiguracaoInventario(
                raiz=Path(args.raiz),
                saida=Path(args.saida),
                id_execucao=args.id_execucao,
                profundidade_maxima=args.profundidade_maxima,
                modo_somente_leitura=args.modo_somente_leitura,
                comando_execucao=_comando_atual(argumentos_reais),
            )
        )
    except (OSError, ValueError) as erro:
        print(f"execução bloqueada: {erro}", file=sys.stderr)
        return 2

    print(f"status={resultado.status}")
    print(f"achados={resultado.achados} recomendacoes={resultado.recomendacoes}")
    for arquivo in resultado.arquivos:
        print(f"artefato={arquivo}")
    return 0 if resultado.status == "concluida" else 1


if __name__ == "__main__":
    raise SystemExit(main())

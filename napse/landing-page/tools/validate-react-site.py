from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ROUTES = [
    ("/", "Home.tsx"),
    ("/capacidades", "Capabilities.tsx"),
    ("/engenharia-de-ia", "AIEngineering.tsx"),
    ("/metodo", "Method.tsx"),
    ("/demonstracoes", "Demonstrations.tsx"),
    ("/empresa", "Company.tsx"),
    ("/contato", "Contact.tsx"),
]

errors: list[str] = []
checks: list[str] = []


def require(condition: bool, message: str) -> None:
    (checks if condition else errors).append(message)


router = (ROOT / "src/app/router.tsx").read_text(encoding="utf-8")
for route, filename in ROUTES:
    require(f'path="{route}"' in router, f"route {route} is declared")
    require((ROOT / "src/pages" / filename).is_file(), f"page exists for {route}")

tokens = (ROOT / "src/styles/tokens.css").read_text(encoding="utf-8")
official_tokens = {
    "ink": "#061F18",
    "ink-2": "#04130F",
    "ink-3": "#0A2C22",
    "green-deep": "#145C43",
    "green": "#29A87A",
    "mint": "#91DDB5",
    "pale": "#E7F7D4",
    "paper": "#F3F8F1",
    "white": "#F5FAF6",
}
for name, value in official_tokens.items():
    require(re.search(rf"--{re.escape(name)}:\s*{re.escape(value)}\s*;", tokens, re.I) is not None,
            f"official color token --{name} is preserved")
for family in ("Manrope", "Inter", "DM Mono"):
    require(family in tokens, f"{family} type family is configured")

html = (ROOT / "index.html").read_text(encoding="utf-8")
require('name="robots" content="noindex,nofollow"' in html, "review noindex,nofollow directive is present")
require('lang="pt-BR"' in html, "document language is Portuguese (Brazil)")
require("/assets/hero-character.webp" in html, "hero asset is prioritized for loading")

contact = (ROOT / "src/components/ui/ContactLink.tsx").read_text(encoding="utf-8")
require("https://wa.me/5518991657817" in contact, "WhatsApp CTA retains the verified existing destination")

demo = (ROOT / "src/pages/Demonstrations.tsx").read_text(encoding="utf-8")
for phrase in ("Simulação local", "dados fictícios", "Nenhum serviço externo", "SEM DADOS DE PRODUÇÃO"):
    require(phrase.lower() in demo.lower(), f"demonstration is explicitly marked: {phrase}")

claims = "\n".join((ROOT / "src/pages" / name).read_text(encoding="utf-8") for _, name in ROUTES)
require("A primeira conversa é gratuita" in claims, "free initial conversation qualification remains in copy")
require("quando contratadas" in claims or "conforme o contrato" in claims, "maintenance scope remains conditional")
require("catálogo fechado" in claims or "plataforma" in claims, "no ready-made platform is not implied")

manifest = json.loads((ROOT / "assets/asset-manifest.json").read_text(encoding="utf-8"))
for asset in ("brand-lockup-original.png", "hero-character.webp", "waves.webp", "favicon.png", "og-cover.jpg"):
    source, deployed = ROOT / "assets" / asset, ROOT / "public/assets" / asset
    require(source.is_file(), f"source asset exists: {asset}")
    require(deployed.is_file(), f"public deployment asset exists: {asset}")
    if source.is_file() and deployed.is_file():
        require(hashlib.sha256(source.read_bytes()).digest() == hashlib.sha256(deployed.read_bytes()).digest(),
                f"deployed asset is byte-identical: {asset}")
    declared = any(Path(item["path"]).name == asset for item in manifest["landingAssets"])
    require(declared, f"asset provenance lists {asset}")

require((ROOT / "public/robots.txt").is_file(), "robots.txt is emitted in the public build")
require((ROOT / "docs/design/NAPSE-DESIGN-PLAYBOOK.md").is_file(), "Napse design playbook exists")

for check in checks:
    print(f"PASS  {check}")
for error in errors:
    print(f"FAIL  {error}")
print(f"\n{len(checks)} checks passed, {len(errors)} failed.")
raise SystemExit(1 if errors else 0)

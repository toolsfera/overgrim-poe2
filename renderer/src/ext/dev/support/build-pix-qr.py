"""Desenha o QR do Pix de apoio (ui/support/support-link.ts), sem usar serviço de fora.

    pip install segno
    python src/ext/dev/support/build-pix-qr.py      (na pasta renderer)
"""
import re
from pathlib import Path

import segno

RENDERER = Path(__file__).resolve().parents[4]
SOURCE = RENDERER / "src/ext/ui/support/support-link.ts"
OUT = RENDERER / "public/images/ext/pix-qr.svg"

code = re.search(r'PIX_CODE: string =\s*"([^"]+)"', SOURCE.read_text("utf-8"))[1]
qr = segno.make(code, error="m", micro=False)
# Fundo branco e margem de 4 módulos: sem isso, muita câmera não lê sobre um tema escuro.
qr.save(str(OUT), scale=1, border=4, dark="#000", light="#fff", desc=code, xmldecl=False, svgclass=None, lineclass=None, omitsize=True)
print(f"versão {qr.version}, {OUT.stat().st_size} bytes")

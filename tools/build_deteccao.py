#!/usr/bin/env python3
"""Coloca os fontes de tools/deteccao/ (C# e PowerShell) dentro do MesmoTools.jsx.

Rode depois de mudar um .cs ou .ps1, antes do build_en.py.
"""
import json
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
panel = root / "MesmoTools.jsx"
code = panel.read_text(encoding="utf-8")

for var, name in (("LINHA", "LinhaCentral"), ("RASTREIO", "Rastreio")):
    for kind, ext in (("PS", "ps1"), ("CS", "cs")):
        lines = (root / "tools" / "deteccao" / f"{name}.{ext}").read_text(encoding="utf-8").rstrip().split("\n")
        body = ",\n".join("        " + json.dumps(line) for line in lines)
        tag = f"{var}_{kind}"
        pattern = re.compile(rf"(    // <{tag}>[^\n]*\n).*?(    // </{tag}>\n)", re.S)
        if len(pattern.findall(code)) != 1:
            raise SystemExit(f"Marcador {tag} não encontrado no MesmoTools.jsx")
        block = f"    var {tag} = [\n{body}\n    ];\n"
        code = pattern.sub(lambda m: m.group(1) + block + m.group(2), code)

panel.write_text(code, encoding="utf-8")
print("ok", panel)

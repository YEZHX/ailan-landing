"""Визитка card/: QR-код на сайт в оборот карты и контакт yerbota.vcf.

Запуск (segno стоит в .venv Ailan):  "../AILan-Desktop/.venv/Scripts/python.exe" tools/card.py
Новый человек на визитке: строка в PEOPLE в card/index.html и свой .vcf здесь.
"""
import re
from pathlib import Path

import segno

CARD = Path(__file__).resolve().parent.parent / "card"
SITE = "https://yezhx.github.io/ailan-landing/"

VCF = """BEGIN:VCARD
VERSION:3.0
N:Жаксылыков;Ербота;;;
FN:Ербота Жаксылыков
ORG:Ailan
TITLE:CEO · основатель
TEL;TYPE=CELL:+77765071200
URL:{site}
NOTE:Ailan — голосовой помощник для компьютера на казахском и русском
END:VCARD
"""


def main():
    page = CARD / "index.html"
    svg = segno.make(SITE, error="q").svg_inline(omitsize=True, border=0, dark="#0A1120", light="#F3EFE6")
    html, n = re.subn(r"<!--qr-->.*?<!--/qr-->", lambda m: "<!--qr-->" + svg + "<!--/qr-->", page.read_text(encoding="utf-8"), flags=re.S)
    assert n == 1, "в card/index.html нет места для QR"
    page.write_text(html, encoding="utf-8", newline="\n")
    (CARD / "yerbota.vcf").write_text(VCF.format(site=SITE), encoding="utf-8", newline="\r\n")  # vCard требует CRLF
    print("ok", SITE)


if __name__ == "__main__":
    main()

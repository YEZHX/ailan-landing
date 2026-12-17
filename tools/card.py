"""Визитки card/: данные людей, QR-код на сайт и файлы контактов (<id>.vcf).

Запуск (segno стоит в .venv Ailan):  "../AILan-Desktop/.venv/Scripts/python.exe" tools/card.py
Ссылка на визитку: card/?p=<id>; у первого человека (yerbota) — просто card/.
Новый человек: строка в PEOPLE, запуск, публикация. Контакт — phone (звонок и WhatsApp) и/или tg (Telegram).
"""
import json
import re
from pathlib import Path

import segno

CARD = Path(__file__).resolve().parent.parent / "card"
SITE = "https://yezhx.github.io/ailan-landing/"

PEOPLE = {
    "yerbota": {"name": {"ru": "Ербота Жаксылыков", "kk": "Ербота Жаксылыков", "en": "Yerbota Zhaksylykov"},
                "role": {"ru": "CEO · основатель", "kk": "CEO · негізін қалаушы", "en": "CEO · founder"},
                "phone": "+7 776 507 12 00"},
    "asiya": {"name": {"ru": "Әсия Төлеубек", "kk": "Әсия Төлеубек", "en": "Assiya Toleubek"},
              "role": {"ru": "CPO · сооснователь", "kk": "CPO · тең құрылтайшы", "en": "CPO · co-founder"},
              "tg": "asiyasiyasiya"},
    "albina": {"name": {"ru": "Альбина Бактыгалиева", "kk": "Альбина Бактыгалиева", "en": "Albina Baktygalieva"},
               "role": {"ru": "CTO · сооснователь", "kk": "CTO · тең құрылтайшы", "en": "CTO · co-founder"},
               "tg": "affosya"},
}


def vcard(p):
    first, last = p["name"]["ru"].split(" ", 1)
    lines = ["BEGIN:VCARD", "VERSION:3.0", f"N:{last};{first};;;", f"FN:{first} {last}", "ORG:Ailan", f"TITLE:{p['role']['ru']}"]
    if p.get("phone"):
        lines.append("TEL;TYPE=CELL:+" + re.sub(r"[^0-9]", "", p["phone"]))
    if p.get("tg"):
        lines += [f"item1.URL:https://t.me/{p['tg']}", "item1.X-ABLabel:Telegram"]
    lines += [f"item2.URL:{SITE}", "item2.X-ABLabel:Ailan",
              "NOTE:Ailan — голосовой помощник для компьютера на казахском и русском", "END:VCARD", ""]
    return "\r\n".join(lines)                                       # vCard требует CRLF


def main():
    page = CARD / "index.html"
    html = page.read_text(encoding="utf-8")
    qr = segno.make(SITE, error="q").svg_inline(omitsize=True, border=0, dark="#0A1120", light="#F3EFE6")
    people = "const PEOPLE = " + json.dumps(PEOPLE, ensure_ascii=False) + ";"
    for start, end, body in (("<!--qr-->", "<!--/qr-->", qr), ("/*people*/", "/*/people*/", people)):
        html, n = re.subn(re.escape(start) + ".*?" + re.escape(end), lambda m: start + body + end, html, flags=re.S)
        assert n == 1, f"в card/index.html нет места {start}"
    page.write_text(html, encoding="utf-8", newline="\n")
    for pid, p in PEOPLE.items():
        (CARD / f"{pid}.vcf").write_bytes(vcard(p).encode("utf-8"))
    print("ok:", ", ".join(SITE + "card/" + ("" if pid == "yerbota" else f"?p={pid}") for pid in PEOPLE))


if __name__ == "__main__":
    main()

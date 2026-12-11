"""Script markup parser matching SKILL (4).md markup.mjs semantics."""

from __future__ import annotations

import re
from dataclasses import dataclass

_PART_RE = re.compile(r"[^\s{]*\{[^}]*\}\S*|\S+")
_SHOWN_SAID_RE = re.compile(r"^(.*)\{([^|]*)\|([^}]*)\}(.*)$")


@dataclass
class Token:
    """Single caption/speech token parsed from marked-up script text."""

    d: str
    said: str
    key: bool = False
    icon: str | None = None
    br: bool = False

    def to_dict(self) -> dict:
        return {
            "d": self.d,
            "said": self.said,
            "key": self.key,
            "icon": self.icon,
            "br": self.br,
        }


def parse(src: str) -> list[Token]:
    """Parse Chibi script markup into a list of Token objects."""
    out: list[Token] = []
    br = True
    for raw in _PART_RE.findall(src):
        if raw == "/":
            br = True
            continue
        icon: str | None = None
        key = False
        if raw.startswith("@") and ":" in raw:
            idx = raw.index(":")
            icon = raw[1:idx]
            raw = raw[idx + 1 :]
        core = raw
        tail = ""
        if raw.startswith("*") and raw.rfind("*") > 0:
            j = raw.rfind("*")
            key = True
            core = raw[1:j]
            tail = raw[j + 1 :]
        d = core
        said = core
        match = _SHOWN_SAID_RE.match(core)
        if match:
            d = match.group(1) + match.group(2) + match.group(4)
            said = match.group(1) + match.group(3) + match.group(4)
        d = d.replace("_", " ") + tail
        said = said.replace("_", " ") + tail
        out.append(Token(d=d, said=said, key=key, icon=icon, br=br))
        br = False
    return out


def spoken(src: str) -> str:
    """Return plain spoken text from marked-up script."""
    return " ".join(tok.said for tok in parse(src))

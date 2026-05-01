import re

# ── String case helpers ──────────────────────────────────────────────────────

def _to_snake(s: str) -> str:
    s = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1_\2", s)
    s = re.sub(r"([a-z\d])([A-Z])", r"\1_\2", s)
    return re.sub(r"[\s\-]+", "_", s).lower()


def _to_kebab(s: str) -> str:
    s = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1-\2", s)
    s = re.sub(r"([a-z\d])([A-Z])", r"\1-\2", s)
    return re.sub(r"[\s_]+", "-", s).lower()


def _to_pascal(s: str) -> str:
    return "".join(w.capitalize() for w in re.split(r"[\s\-_]+", s) if w)


def _to_camel(s: str) -> str:
    parts = [w for w in re.split(r"[\s\-_]+", s) if w]
    if not parts:
        return s
    return parts[0].lower() + "".join(w.capitalize() for w in parts[1:])


FILTERS: dict[str, object] = {
    "snake":  _to_snake,
    "kebab":  _to_kebab,
    "pascal": _to_pascal,
    "camel":  _to_camel,
    "upper":  lambda s: re.sub(r"[\s\-]+", "_", s).upper(),
    "dot":    lambda s: re.sub(r"[\s\-_]+", ".", s).lower(),
    "path":   lambda s: re.sub(r"[\s\-_.]+", "/", s).lower(),
    "lower":  lambda s: s.lower(),
    "title":  lambda s: " ".join(w.capitalize() for w in re.split(r"[\s\-_]+", s) if w),
}

_VAR_RE = re.compile(r"\{\{\s*(\w+)(?:\s*\|\s*(\w+))?\s*\}\}")


def render_path(path: str, variables: dict[str, str]) -> str:
    def replace(m: re.Match) -> str:
        value = variables.get(m.group(1), m.group(0))
        fn = m.group(2)
        if fn and fn in FILTERS:
            return FILTERS[fn](str(value))
        return str(value)

    return _VAR_RE.sub(replace, path)

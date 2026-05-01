import io
import json
import zipfile
from pathlib import Path

from ..config import TEMPLATE_STORE
from ..models.schemas import TreeNode
from .renderer import render_path


def load_tree(template_id: str) -> list[TreeNode]:
    path = TEMPLATE_STORE / template_id / "tree.json"
    if not path.exists():
        raise FileNotFoundError(f"Template not found: {template_id}")
    data = json.loads(path.read_text(encoding="utf-8"))
    return [TreeNode(**n) for n in data["nodes"]]


def build_zip(template_id: str, variables: dict[str, str]) -> bytes:
    tree = load_tree(template_id)
    buf = io.BytesIO()

    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for node in tree:
            dest = render_path(node.path, variables)
            if not dest:
                continue
            if node.type == "dir":
                # Explicit directory entry for maximum extractor compatibility
                info = zipfile.ZipInfo(dest if dest.endswith("/") else dest + "/")
                info.external_attr = 0o40755 << 16
                zf.writestr(info, "")
            else:
                zf.writestr(dest, "")

    buf.seek(0)
    return buf.getvalue()

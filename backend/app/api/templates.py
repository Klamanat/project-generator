import json
from pathlib import Path

import yaml
from fastapi import APIRouter, HTTPException

from ..config import TEMPLATE_STORE
from ..core.renderer import render_path
from ..models.schemas import TemplateDetail, TemplateSummary, TreeNode

router = APIRouter()


def _load_template_detail(template_dir: Path) -> TemplateDetail | None:
    manifest_path = template_dir / "manifest.yaml"
    tree_path     = template_dir / "tree.json"
    if not manifest_path.exists() or not tree_path.exists():
        return None

    manifest  = yaml.safe_load(manifest_path.read_text(encoding="utf-8")) or {}
    tree_data = json.loads(tree_path.read_text(encoding="utf-8"))
    nodes     = [TreeNode(**n) for n in tree_data.get("nodes", [])]

    file_count = sum(1 for n in nodes if n.type == "file")
    dir_count  = sum(1 for n in nodes if n.type == "dir")

    return TemplateDetail(
        **{k: v for k, v in manifest.items() if k not in ("fileCount", "dirCount")},
        fileCount=file_count,
        dirCount=dir_count,
        tree=nodes,
    )


@router.get("/templates", response_model=list[TemplateSummary])
async def list_templates() -> list[TemplateSummary]:
    if not TEMPLATE_STORE.exists():
        return []

    results: list[TemplateSummary] = []
    for d in sorted(TEMPLATE_STORE.iterdir()):
        if not d.is_dir():
            continue
        detail = _load_template_detail(d)
        if detail:
            results.append(TemplateSummary(**detail.model_dump(exclude={"tree", "excludeExtra"})))

    return results


@router.get("/templates/{template_id}", response_model=TemplateDetail)
async def get_template(template_id: str) -> TemplateDetail:
    template_dir = TEMPLATE_STORE / template_id
    detail = _load_template_detail(template_dir)
    if not detail:
        raise HTTPException(404, "Template not found")
    return detail


@router.get("/templates/{template_id}/tree", response_model=list[TreeNode])
async def preview_tree(template_id: str, projectName: str = "") -> list[TreeNode]:
    """Return rendered tree with variables substituted (client-side only needs raw tree,
    but this endpoint is useful for server-side preview / testing)."""
    template_dir = TEMPLATE_STORE / template_id
    detail = _load_template_detail(template_dir)
    if not detail:
        raise HTTPException(404, "Template not found")

    if not projectName:
        return detail.tree

    variables = {"projectName": projectName}
    return [TreeNode(path=render_path(n.path, variables), type=n.type) for n in detail.tree]

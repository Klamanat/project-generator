import io
import json
import re
import shutil
import tempfile
import uuid
import zipfile
from datetime import datetime
from pathlib import Path

import yaml
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from ..config import TEMPLATE_STORE
from ..core.scanner import detect_path_variables, scan_template, strip_common_prefix
from ..models.schemas import RegisterResponse, TemplateSummary, VariableDefinition

router = APIRouter()


# ── Helpers ──────────────────────────────────────────────────────────────────

def _extract_zip(zip_bytes: bytes, dest: Path) -> None:
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for member in zf.namelist():
            # Prevent path traversal
            resolved = (dest / member).resolve()
            if not str(resolved).startswith(str(dest.resolve())):
                continue
            try:
                zf.extract(member, dest)
            except Exception:
                pass


def _make_id(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return f"{slug}-{uuid.uuid4().hex[:8]}"


def _load_manifest(template_dir: Path) -> dict:
    path = template_dir / "manifest.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {}


# ── Routes ───────────────────────────────────────────────────────────────────

@router.post("/templates", response_model=RegisterResponse)
async def register_template(
    file: UploadFile = File(...),
    name: str = Form(...),
    description: str = Form(""),
    tags: str = Form(""),
    variables: str = Form("[]"),
    excludeExtra: str = Form("[]"),
) -> RegisterResponse:
    zip_bytes = await file.read()
    if not zip_bytes:
        raise HTTPException(400, "Empty file")

    try:
        extra_excludes: list[str] = json.loads(excludeExtra)
        var_data: list[dict] = json.loads(variables)
    except json.JSONDecodeError as e:
        raise HTTPException(400, f"Invalid JSON: {e}")

    # Extract ZIP to temp directory, scan, then save
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        _extract_zip(zip_bytes, tmp_path)

        nodes = scan_template(tmp_path, extra_excludes)
        nodes = strip_common_prefix(nodes)

    detected_vars = detect_path_variables(nodes)

    # Build variable definitions — use provided ones, fill missing with auto-detected
    provided_names = {v["name"] for v in var_data if "name" in v}
    var_defs: list[VariableDefinition] = []
    for v in var_data:
        try:
            var_defs.append(VariableDefinition(**v))
        except Exception:
            pass

    for var_name in detected_vars:
        if var_name not in provided_names:
            var_defs.append(VariableDefinition(
                name=var_name,
                label=var_name.replace("_", " ").title(),
                description="",
                default="my-project",
                required=True,
            ))

    template_id = _make_id(name)
    template_dir = TEMPLATE_STORE / template_id
    template_dir.mkdir(parents=True, exist_ok=True)

    # Save tree.json
    tree_data = {"nodes": [n.model_dump() for n in nodes]}
    (template_dir / "tree.json").write_text(
        json.dumps(tree_data, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Save manifest.yaml
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]
    manifest = {
        "id": template_id,
        "name": name,
        "description": description,
        "tags": tag_list,
        "createdAt": datetime.now().strftime("%Y-%m-%d"),
        "variables": [v.model_dump() for v in var_defs],
        "excludeExtra": extra_excludes,
    }
    (template_dir / "manifest.yaml").write_text(
        yaml.dump(manifest, allow_unicode=True, sort_keys=False), encoding="utf-8"
    )

    file_count = sum(1 for n in nodes if n.type == "file")
    dir_count  = sum(1 for n in nodes if n.type == "dir")

    return RegisterResponse(
        id=template_id,
        name=name,
        fileCount=file_count,
        dirCount=dir_count,
        detectedPathVars=detected_vars,
        tree=nodes,
    )


@router.delete("/templates/{template_id}")
async def delete_template(template_id: str) -> dict:
    template_dir = TEMPLATE_STORE / template_id
    if not template_dir.exists():
        raise HTTPException(404, "Template not found")
    shutil.rmtree(template_dir)
    return {"message": "Deleted"}

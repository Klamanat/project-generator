import io

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from ..core.archiver import build_zip
from ..models.schemas import GenerateRequest

router = APIRouter()


@router.post("/generate")
async def generate(req: GenerateRequest) -> StreamingResponse:
    try:
        zip_bytes = build_zip(req.templateId, req.variables)
    except FileNotFoundError:
        raise HTTPException(404, f"Template not found: {req.templateId}")
    except Exception as e:
        raise HTTPException(500, str(e))

    project_name = req.variables.get("projectName", "project")
    safe_name    = "".join(c for c in project_name if c.isalnum() or c in "-_.")
    filename     = f"{safe_name or 'project'}.zip"

    return StreamingResponse(
        io.BytesIO(zip_bytes),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

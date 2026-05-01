from __future__ import annotations
from typing import Literal
from pydantic import BaseModel


class VariableDefinition(BaseModel):
    name: str
    label: str
    description: str = ""
    type: Literal["string", "select", "boolean"] = "string"
    options: list[str] = []
    default: str = ""
    required: bool = True
    validation: str = ""


class TreeNode(BaseModel):
    path: str
    type: Literal["file", "dir"]


class TemplateSummary(BaseModel):
    id: str
    name: str
    description: str = ""
    tags: list[str] = []
    createdAt: str
    fileCount: int = 0
    dirCount: int = 0
    variables: list[VariableDefinition] = []


class TemplateDetail(TemplateSummary):
    tree: list[TreeNode] = []
    excludeExtra: list[str] = []


class RegisterResponse(BaseModel):
    id: str
    name: str
    fileCount: int
    dirCount: int
    detectedPathVars: list[str]
    tree: list[TreeNode]


class GenerateRequest(BaseModel):
    templateId: str
    variables: dict[str, str] = {}

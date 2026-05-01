import fnmatch
import re
from pathlib import Path

from ..models.schemas import TreeNode

# Covers Python, Node, JVM, Go, Rust, PHP, .NET, Ruby, Dart, Swift, and general build artifacts
GLOBAL_EXCLUDE: list[str] = [
    # Version control
    ".git", ".svn", ".hg",
    # Python
    "__pycache__", "*.pyc", "*.pyo", "*.pyd",
    ".venv", "venv", "env", "*.egg-info",
    ".pytest_cache", ".mypy_cache", ".ruff_cache", ".tox",
    # Node / JS / TS
    "node_modules", ".npm", ".next", ".nuxt", ".output",
    "coverage", ".turbo", ".parcel-cache",
    # JVM (Java / Kotlin / Scala)
    "*.class", "*.jar", ".gradle", ".idea", "*.iml",
    # Go
    "vendor",
    # .NET / C#
    "bin", "obj", ".vs",
    # Flutter / Dart
    ".dart_tool", ".flutter-plugins", ".flutter-plugins-dependencies",
    # Ruby
    ".bundle",
    # General
    ".DS_Store", "Thumbs.db", "*.log", "*.tmp",
    ".env", ".env.*", ".cache", "tmp", "temp",
]

_VAR_RE = re.compile(r"\{\{\s*(\w+)(?:\s*\|\s*\w+)?\s*\}\}")


def _is_excluded(name: str, patterns: list[str]) -> bool:
    return any(fnmatch.fnmatch(name, p) for p in patterns)


def scan_template(root: Path, exclude_extra: list[str] = []) -> list[TreeNode]:
    all_excludes = GLOBAL_EXCLUDE + exclude_extra
    nodes: list[TreeNode] = []

    for entry in sorted(root.rglob("*")):
        rel = entry.relative_to(root)
        # Exclude if any path component matches an exclude pattern
        if any(_is_excluded(part, all_excludes) for part in rel.parts):
            continue

        path_str = str(rel).replace("\\", "/")
        if entry.is_dir():
            path_str += "/"

        nodes.append(TreeNode(path=path_str, type="dir" if entry.is_dir() else "file"))

    return nodes


def strip_common_prefix(nodes: list[TreeNode]) -> list[TreeNode]:
    """Remove single shared top-level directory (common in GitHub ZIP exports)."""
    if not nodes:
        return nodes

    top_levels: set[str] = set()
    for node in nodes:
        parts = Path(node.path.rstrip("/")).parts
        if parts:
            top_levels.add(parts[0])

    if len(top_levels) != 1:
        return nodes

    prefix = top_levels.pop() + "/"
    result: list[TreeNode] = []
    for node in nodes:
        if node.path == prefix:
            continue
        new_path = node.path[len(prefix):] if node.path.startswith(prefix) else node.path
        if new_path:
            result.append(TreeNode(path=new_path, type=node.type))
    return result


def detect_path_variables(nodes: list[TreeNode]) -> list[str]:
    """Return sorted list of variable names found in {{ }} within path strings."""
    found: set[str] = set()
    for node in nodes:
        for m in _VAR_RE.finditer(node.path):
            found.add(m.group(1))
    return sorted(found)

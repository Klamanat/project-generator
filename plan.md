# Project Code Generator — Design Plan
> Generate ZIP โดย copy เฉพาะ **โครงสร้าง folder** จาก template project (ไม่เอาเนื้อหาไฟล์)
> รองรับ **ทุกภาษา / ทุก framework** — ระบบไม่สนใจว่าไฟล์ข้างในเป็นอะไร

---

## Core Concept

```
Template Project (โปรเจกต์จริง)
        │
        │  Admin ลงทะเบียน (upload ZIP / ระบุ folder path / Git URL)
        ▼
  Template Store
  (เก็บเฉพาะ directory tree + ชื่อไฟล์)
        │
        │  User เลือก template + กรอก variables (เช่น projectName)
        ▼
  Generation Engine
  (สร้าง folder/file structure ใหม่
   แทนค่า {{ }} ในชื่อ folder/ไฟล์
   ไฟล์ทุกตัวใน ZIP = ว่างเปล่า)
        │
        ▼
  ZIP file  ←  User download
```

> **ไม่ copy เนื้อหาไฟล์** — ZIP ที่ได้มีแค่โครงสร้าง folder + ไฟล์เปล่า
> ตัวแปรใช้ `{{ variableName }}` ฝังในชื่อ folder/ไฟล์เท่านั้น

---

## ภาพรวมระบบ

```
┌──────────────────────────────────────────────────────────────┐
│                         Browser                               │
│                                                               │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Admin Panel                                             │  │
│  │  Upload ZIP / ระบุ Folder Path / Git URL               │  │
│  │  → Preview tree → ตั้งชื่อ template → Save             │  │
│  └─────────────────────────┬──────────────────────────────┘  │
│                             │                                  │
│  ┌─────────────────────────▼──────────────────────────────┐  │
│  │ User Panel                                              │  │
│  │  เลือก Template → Preview โครงสร้าง → กรอก Variables   │  │
│  │  → Generate → Download ZIP                             │  │
│  └─────────────────────────┬──────────────────────────────┘  │
└───────────────────────────-│─────────────────────────────────┘
                             │ REST API
┌────────────────────────────▼─────────────────────────────────┐
│                    Backend API (FastAPI)                       │
│                                                               │
│  POST /api/admin/templates   ← Admin ลงทะเบียน template      │
│  GET  /api/templates         ← รายการ templates              │
│  GET  /api/templates/:id     ← รายละเอียด + variable defs    │
│  GET  /api/templates/:id/tree ← preview โครงสร้าง           │
│  POST /api/generate          ← Generate + Download ZIP       │
│                                                               │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────────┐  │
│  │   Scanner    │  │    Renderer   │  │    Archiver      │  │
│  │ (walk tree   │  │ (แทนค่า {{}} │  │ (สร้าง ZIP จาก  │  │
│  │  เก็บแค่     │  │  ในชื่อ path) │  │  folder tree)    │  │
│  │  dir/file    │  │               │  │                  │  │
│  │  names)      │  │               │  │                  │  │
│  └──────────────┘  └───────────────┘  └──────────────────┘  │
└────────────────────────────┬─────────────────────────────────┘
                             │
             ┌───────────────▼──────────────┐
             │       Template Store          │
             │                              │
             │  templates/                  │
             │    {id}/                     │
             │      manifest.yaml           │
             │      tree.json  ← directory  │
             │                   tree only  │
             └──────────────────────────────┘
```

---

## 1. สิ่งที่ระบบเก็บ (Template Store)

ระบบ **ไม่เก็บเนื้อหาไฟล์** เก็บแค่:

```json
// templates/fastapi-starter/tree.json
{
  "nodes": [
    { "path": "{{ projectName | snake }}/",                "type": "dir" },
    { "path": "{{ projectName | snake }}/app/",            "type": "dir" },
    { "path": "{{ projectName | snake }}/app/main.py",     "type": "file" },
    { "path": "{{ projectName | snake }}/app/models.py",   "type": "file" },
    { "path": "{{ projectName | snake }}/app/database.py", "type": "file" },
    { "path": "{{ projectName | snake }}/app/routers/",    "type": "dir" },
    { "path": "{{ projectName | snake }}/tests/",          "type": "dir" },
    { "path": "{{ projectName | snake }}/tests/test_main.py", "type": "file" },
    { "path": "Dockerfile",                                "type": "file" },
    { "path": "docker-compose.yml",                        "type": "file" },
    { "path": "requirements.txt",                          "type": "file" },
    { "path": "README.md",                                 "type": "file" }
  ]
}
```

---

## 2. Template Manifest

ไม่มี field `language` หรือ `framework` — ระบบ **language-agnostic** โดยสมบูรณ์
tags เป็น free-form ใส่อะไรก็ได้

```yaml
# templates/fastapi-starter/manifest.yaml
id: fastapi-starter
name: "FastAPI Starter"
description: "FastAPI + SQLAlchemy + Docker folder structure"
tags: [python, fastapi, docker]        # free-form, ใส่ได้ไม่จำกัด
createdAt: "2026-05-01"

variables:
  - name: projectName
    label: "Project Name"
    description: "ชื่อ project"
    type: string
    default: "my-project"
    required: true
    validation: "^[a-zA-Z0-9][a-zA-Z0-9_\\-]*$"   # รองรับหลาย naming convention

# exclude เพิ่มเติมเฉพาะ template นี้ (นอกเหนือจาก global defaults)
excludeExtra:
  - "*.db"
  - "migrations/versions/*"
```

---

## 2.1 Global Exclude List (ใช้กับทุก template)

ครอบคลุมทุกภาษา — Admin ไม่ต้องตั้งค่าเพิ่ม

```yaml
globalExclude:
  # Version control
  - ".git/**"
  - ".svn/**"
  - ".hg/**"

  # Python
  - "**/__pycache__/**"
  - "**/*.pyc"
  - "**/*.pyo"
  - "**/*.pyd"
  - ".venv/**"
  - "venv/**"
  - ".env"
  - "*.egg-info/**"
  - "dist/**"
  - "build/**"
  - ".pytest_cache/**"
  - ".mypy_cache/**"
  - ".ruff_cache/**"

  # Node / JavaScript / TypeScript
  - "node_modules/**"
  - ".npm/**"
  - "dist/**"
  - ".next/**"
  - ".nuxt/**"
  - ".output/**"
  - "coverage/**"
  - ".turbo/**"

  # Java / Kotlin / Scala (JVM)
  - "**/*.class"
  - "**/*.jar"
  - ".gradle/**"
  - "build/**"
  - "out/**"
  - ".idea/**"
  - "*.iml"
  - "target/**"           # Maven

  # Go
  - "vendor/**"
  - "**/*.exe"

  # Rust
  - "target/**"
  - "**/*.rlib"

  # Ruby
  - ".bundle/**"
  - "vendor/bundle/**"
  - "**/*.gem"

  # PHP
  - "vendor/**"           # Composer
  - ".php-cs-fixer.cache"

  # .NET / C#
  - "bin/**"
  - "obj/**"
  - "*.user"
  - ".vs/**"
  - "packages/**"

  # Swift / Xcode
  - ".build/**"
  - "*.xcworkspace/**"
  - "DerivedData/**"

  # Dart / Flutter
  - ".dart_tool/**"
  - ".flutter-plugins"
  - "build/**"

  # General build/cache/secrets
  - ".DS_Store"
  - "Thumbs.db"
  - "*.log"
  - "*.tmp"
  - ".env*"              # .env, .env.local, .env.production
  - "*.lock"             # ยกเว้นถ้า Admin เลือก include
  - ".cache/**"
  - "tmp/**"
  - "temp/**"
```

---

## 3. Scanner — อ่าน Template Project

เมื่อ Admin ลงทะเบียน template ระบบ **walk directory tree แล้วเก็บแค่ชื่อ path**
ไม่เปิดไฟล์ ไม่สนใจ extension ไม่สนใจว่าเป็นภาษาอะไร:

```python
import fnmatch
from pathlib import Path

GLOBAL_EXCLUDE = [
    ".git/**", ".svn/**",
    "**/__pycache__/**", "**/*.pyc", ".venv/**", "venv/**",
    "node_modules/**", ".next/**", ".nuxt/**", "coverage/**",
    "**/*.class", ".gradle/**", "target/**", ".idea/**",
    "vendor/**", ".bundle/**",
    "bin/**", "obj/**", ".vs/**",
    ".build/**", ".dart_tool/**",
    ".DS_Store", "Thumbs.db", "*.log", "*.tmp",
    ".env", ".env.*", ".cache/**", "tmp/**", "temp/**",
]

def is_excluded(path: Path, root: Path, extra: list[str] = []) -> bool:
    rel = str(path.relative_to(root)).replace("\\", "/")
    all_patterns = GLOBAL_EXCLUDE + extra
    return any(fnmatch.fnmatch(rel, p) or fnmatch.fnmatch(path.name, p)
               for p in all_patterns)

def scan_template(root: Path, exclude_extra: list[str] = []) -> list[TreeNode]:
    nodes = []
    for entry in sorted(root.rglob("*")):
        if is_excluded(entry, root, exclude_extra):
            continue
        rel_path = str(entry.relative_to(root)).replace("\\", "/")
        nodes.append(TreeNode(
            path=rel_path + ("/" if entry.is_dir() else ""),
            type="dir" if entry.is_dir() else "file",
        ))
    return nodes
```

> ไม่เปิดอ่านไฟล์เลย — ไม่สนใจว่า project เป็น Python, Java, Go, Rust, PHP หรืออะไร
> Variables ใน **ชื่อ path** เท่านั้น เช่น `{{ projectName | snake }}/app/`

---

## 4. Renderer — แทนค่า Variables ในชื่อ Path

ทำงานได้กับ path ของทุกภาษา ไม่ว่าจะเป็น `.py`, `.kt`, `.go`, `.rs`, `.php`, `.cs` ฯลฯ
Filters ออกแบบให้ครอบคลุม naming convention ของทุกภาษา:

```python
import re

FILTERS = {
    # Python, Go, Rust, C (snake_case)
    "snake":  lambda s: re.sub(r'[\s\-]+', '_', s).lower(),

    # URL, Docker image, npm package (kebab-case)
    "kebab":  lambda s: re.sub(r'[\s_]+', '-', s).lower(),

    # Java, Kotlin, C#, Swift, Dart (PascalCase / UpperCamelCase)
    "pascal": lambda s: ''.join(w.title() for w in re.split(r'[\s\-_]+', s)),

    # JavaScript, TypeScript (camelCase)
    "camel":  lambda s: (lambda p: p[0].lower() + ''.join(w.title() for w in p[1:])
                         )(re.split(r'[\s\-_]+', s)),

    # ENV variable, C macro (UPPER_SNAKE_CASE)
    "upper":  lambda s: re.sub(r'[\s\-]+', '_', s).upper(),

    # Java package (com.example.myproject → ใช้กับ groupId)
    "dot":    lambda s: re.sub(r'[\s\-_]+', '.', s).lower(),

    # Java package path (com/example/myproject)
    "path":   lambda s: re.sub(r'[\s\-_.]+', '/', s).lower(),

    # lowercase ล้วน
    "lower":  lambda s: s.lower(),
}

def render_path(path: str, variables: dict) -> str:
    def replacer(match):
        var_name   = match.group(1).strip()
        filter_name = match.group(2).strip() if match.group(2) else None
        value = variables.get(var_name, match.group(0))
        if filter_name and filter_name in FILTERS:
            value = FILTERS[filter_name](str(value))
        return value

    return re.sub(r'\{\{\s*(\w+)(?:\s*\|\s*(\w+))?\s*\}\}', replacer, path)
```

### ตัวอย่างแต่ละภาษา

| Template path | variables | ผลลัพธ์ |
|---|---|---|
| `{{ projectName \| snake }}/main.py` | `projectName=MyProject` | `my_project/main.py` |
| `{{ projectName \| pascal }}Application.kt` | `projectName=my-app` | `MyAppApplication.kt` |
| `{{ groupId \| path }}/{{ projectName \| pascal }}.java` | `groupId=com.example`, `projectName=my-app` | `com/example/MyApp.java` |
| `{{ projectName \| kebab }}-service/` | `projectName=MyService` | `my-service-service/` |
| `{{ projectName \| upper }}_CONFIG` | `projectName=my-app` | `MY_APP_CONFIG` |
| `{{ projectName \| camel }}Controller.ts` | `projectName=user-profile` | `userProfileController.ts` |
| `cmd/{{ projectName \| snake }}/main.go` | `projectName=MyTool` | `cmd/my_tool/main.go` |
| `{{ projectName }}.csproj` | `projectName=MyApp` | `MyApp.csproj` |

---

## 5. Generation Engine — สร้าง ZIP

```python
import io
import zipfile

def generate(template_id: str, variables: dict) -> bytes:
    template = load_template(template_id)   # โหลด manifest + tree.json

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for node in template.tree:
            # แทนค่า variables ในชื่อ path
            dest_path = render_path(node.path, variables)

            if node.type == "file":
                # เขียนไฟล์เปล่า
                zf.writestr(dest_path, "")
            # dir ไม่ต้องสร้างเอง zipfile จัดการให้จาก path

    return buf.getvalue()
```

> ไฟล์ทุกตัวใน ZIP = ว่างเปล่า (`""`)
> โครงสร้าง folder ถูก derive จาก path ของไฟล์โดยอัตโนมัติ

---

## 6. API Endpoints

### Admin

```
POST /api/admin/templates
Content-Type: multipart/form-data
Body:
  - file: <ZIP file>                    ← option A: upload ZIP ของ project
  - folderPath: "/path/to/project"      ← option B: local folder
  - gitUrl: "https://github.com/..."   ← option C: Git URL
  - name: "FastAPI Starter"
  - description: "..."
  - tags: ["python", "fastapi"]

Response:
{
  "id": "fastapi-starter-abc123",
  "name": "FastAPI Starter",
  "fileCount": 12,
  "dirCount": 5,
  "detectedPathVars": ["projectName"],   ← ตัวแปรที่เจอในชื่อ path
  "tree": [...]
}

DELETE /api/admin/templates/:id
```

### User

```
GET /api/templates
Response: [{ id, name, description, tags, fileCount, variables }, ...]

GET /api/templates/:id
Response: { ...manifest, tree: [{ path, type }, ...] }

GET /api/templates/:id/tree?projectName=my-project
Response:
[
  { "path": "my_project/",            "type": "dir"  },
  { "path": "my_project/app/",        "type": "dir"  },
  { "path": "my_project/app/main.py", "type": "file" },
  ...
]
← preview หลังแทนค่า variables แล้ว (live update ตามที่ user พิมพ์)

POST /api/generate
Body: { "templateId": "fastapi-starter", "variables": { "projectName": "awesome-api" } }
Response: application/zip
Content-Disposition: attachment; filename="awesome-api.zip"
```

---

## 7. Frontend

### Template Gallery
Tags มาจาก manifest ของแต่ละ template — ไม่ hardcode ในระบบ
```
┌──────────────────────────────────────────────────────────────────┐
│  [🔍 Search templates...]                                        │
│  Tags: [python ×] [fastapi ×] [go] [rust] [java] [php] [+more]  │
│                                                                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐ │
│  │ FastAPI    │  │ Express TS │  │ Spring Boot│  │ Laravel    │ │
│  │ Starter    │  │ Starter    │  │ Starter    │  │ Starter    │ │
│  │            │  │            │  │            │  │            │ │
│  │ python     │  │ typescript │  │ kotlin     │  │ php        │ │
│  │ fastapi    │  │ express    │  │ spring     │  │ laravel    │ │
│  │ docker     │  │ node       │  │ gradle     │  │ mysql      │ │
│  │            │  │            │  │            │  │            │ │
│  │ 12 files   │  │ 9 files    │  │ 18 files   │  │ 24 files   │ │
│  │ [Select]   │  │ [Select]   │  │ [Select]   │  │ [Select]   │ │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘ │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐ │
│  │ Go Gin     │  │ Rust Axum  │  │ Django     │  │ NestJS     │ │
│  │ Starter    │  │ Starter    │  │ Starter    │  │ Starter    │ │
│  │ ...        │  │ ...        │  │ ...        │  │ ...        │ │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

### Configure + Preview (2 columns)
```
┌────────────────────────┬────────────────────────────────┐
│  Configure             │  Preview Structure              │
│  ──────────────────    │  ─────────────────────────      │
│                        │                                 │
│  Project Name *        │  📁 awesome_api/                │
│  [awesome-api    ]     │    📁 app/                      │
│                        │      📄 main.py                 │
│  → folder: awesome_api │      📄 models.py               │
│                        │      📄 database.py             │
│                        │      📁 routers/                │
│                        │    📁 tests/                    │
│                        │      📄 test_main.py            │
│                        │    📄 Dockerfile                │
│                        │    📄 docker-compose.yml        │
│                        │    📄 requirements.txt          │
│                        │    📄 README.md                 │
│                        │                                 │
│  [⬇ Download ZIP ]    │  12 files · 5 folders           │
└────────────────────────┴────────────────────────────────┘
```

> Preview อัปเดต **realtime** ขณะ user พิมพ์ชื่อ project (ไม่ต้อง round-trip server)
> แค่ run `render_path()` ฝั่ง browser ด้วย JS

---

## 8. โครงสร้าง Project

```
project-generator/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TemplateGallery.tsx
│   │   │   ├── ConfigureForm.tsx
│   │   │   └── FileTreePreview.tsx
│   │   ├── lib/
│   │   │   ├── renderPath.ts    ← JS port ของ render_path() สำหรับ live preview
│   │   │   └── api.ts
│   │   └── App.tsx
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── admin.py         ← POST /api/admin/templates
│   │   │   ├── templates.py     ← GET /api/templates
│   │   │   └── generate.py      ← POST /api/generate
│   │   └── core/
│   │       ├── scanner.py       ← walk tree → list[TreeNode]
│   │       ├── renderer.py      ← render_path() แทนค่า {{ }}
│   │       └── archiver.py      ← สร้าง ZIP จาก tree
│   ├── template-store/
│   │   ├── fastapi-starter/
│   │   │   ├── manifest.yaml
│   │   │   └── tree.json
│   │   └── express-starter/
│   │       ├── manifest.yaml
│   │       └── tree.json
│   └── pyproject.toml
│
└── docker-compose.yml
```

---

## 9. Tech Stack

| Layer | เทคโนโลยี | เหตุผล |
|-------|----------|---------|
| Frontend | React + Vite + Tailwind + shadcn/ui | - |
| Backend | Python FastAPI | เบา, async |
| Validation | Pydantic v2 | schema-driven |
| ZIP | Python `zipfile` stdlib | in-memory, no temp files |
| Template store | Local disk (JSON files) | ไม่ต้อง DB สำหรับ MVP |
| Git clone | `gitpython` | สำหรับ Git URL registration |
| Deploy | Docker → Fly.io | stateless |

---

## 10. Implementation Phases

### Phase 1 — MVP (2 สัปดาห์)

- [ ] **Week 1: Backend**
  - `scanner.py` — walk tree, exclude patterns, เก็บ `tree.json`
  - `renderer.py` — `render_path()` แทนค่า `{{ var | filter }}`
  - `archiver.py` — loop tree → `zf.writestr(path, "")` → ZIP bytes
  - API: admin register (ZIP upload), list templates, generate ZIP

- [ ] **Week 2: Frontend**
  - Template gallery (card grid)
  - Configure form (แสดง variables จาก manifest)
  - Live preview tree (`renderPath.ts` ฝั่ง browser)
  - Download ZIP

**Deliverable**: Upload โปรเจกต์ → ได้ ZIP โครงสร้าง folder ว่างเปล่า

---

### Phase 2

- [ ] Admin UI: จัดการ templates (edit manifest, delete)
- [ ] Git URL registration
- [ ] Shareable URL (base64 config เป็น query param)
- [ ] Template tags + search/filter

---

## 11. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Language-agnostic** | ไม่เปิดอ่านไฟล์เลย — ไม่รู้และไม่สนใจว่าเป็นภาษาอะไร |
| **ไม่เก็บเนื้อหาไฟล์** | เบา, ไม่มี copyright issue, template store เล็กมาก |
| **ไฟล์ใน ZIP = ว่างเปล่า** | แค่ scaffold โครงสร้าง user ไป implement เอง |
| **Variables ในชื่อ path เท่านั้น** | ระบบง่ายมาก ไม่ต้องใช้ Jinja2 |
| **Global exclude ครอบคลุมทุกภาษา** | Admin ไม่ต้องตั้งค่าเพิ่ม รองรับ Python/Node/JVM/Go/Rust/PHP/.NET ฯลฯ |
| **Filters หลายแบบ** | `snake`, `pascal`, `camel`, `kebab`, `upper`, `dot`, `path` รองรับ naming convention ทุกภาษา |
| **Tags = free-form** | ไม่ hardcode ภาษา/framework ใน schema Admin ใส่ tag อะไรก็ได้ |
| **Live preview ฝั่ง browser** | `renderPath.ts` ทำงานบน client ไม่ต้อง round-trip server |
| **tree.json = source of truth** | เก็บแค่ list ของ path + type ไม่มีอะไรซับซ้อน |

---

## 12. ตัวอย่าง Templates ที่รองรับ

| Template | ภาษา | naming convention ใน path |
|----------|------|--------------------------|
| FastAPI Starter | Python | `{{ name \| snake }}/` |
| Express Starter | TypeScript | `{{ name \| kebab }}/` |
| Spring Boot | Kotlin/Java | `{{ groupId \| path }}/{{ name \| pascal }}/` |
| Laravel | PHP | `{{ name \| pascal }}/` |
| Go Gin | Go | `cmd/{{ name \| snake }}/` |
| Rust Axum | Rust | `{{ name \| snake }}/src/` |
| Django | Python | `{{ name \| snake }}/` |
| NestJS | TypeScript | `{{ name \| kebab }}/src/` |
| ASP.NET Core | C# | `{{ name \| pascal }}/` |
| Ruby on Rails | Ruby | `{{ name \| snake }}/` |
| Flutter | Dart | `{{ name \| snake }}/lib/` |
| Android | Kotlin | `app/src/main/java/{{ groupId \| path }}/` |

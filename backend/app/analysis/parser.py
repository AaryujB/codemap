"""Parse imports/exports and build dependency graph using AST analysis."""

import ast
import re
from pathlib import Path
from app.models.schemas import FileInfo, DependencyEdge


def parse_python_imports(content: str) -> list[str]:
    """Extract imports from Python files using AST."""
    imports = []
    try:
        tree = ast.parse(content)
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    imports.append(alias.name)
            elif isinstance(node, ast.ImportFrom):
                if node.module:
                    imports.append(node.module)
    except SyntaxError:
        # Fallback to regex for files with syntax errors
        imports = re.findall(r'^\s*(?:from|import)\s+([\w.]+)', content, re.MULTILINE)
    return imports


def parse_python_exports(content: str) -> list[str]:
    """Extract top-level definitions from Python files."""
    exports = []
    try:
        tree = ast.parse(content)
        for node in ast.iter_child_nodes(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if not node.name.startswith("_"):
                    exports.append(node.name)
            elif isinstance(node, ast.ClassDef):
                exports.append(node.name)
            elif isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name) and target.id == "__all__":
                        # Parse __all__ list
                        if isinstance(node.value, (ast.List, ast.Tuple)):
                            for elt in node.value.elts:
                                if isinstance(elt, ast.Constant) and isinstance(elt.value, str):
                                    exports.append(elt.value)
    except SyntaxError:
        pass
    return exports


def parse_js_imports(content: str) -> list[str]:
    """Extract imports from JS/TS files using regex."""
    imports = []
    # ES6 imports: import X from 'path' or import { X } from 'path'
    es6 = re.findall(r'''import\s+.*?\s+from\s+['"](.+?)['"]''', content)
    imports.extend(es6)
    # require() calls
    requires = re.findall(r'''require\s*\(\s*['"](.+?)['"]\s*\)''', content)
    imports.extend(requires)
    # Dynamic imports
    dynamic = re.findall(r'''import\s*\(\s*['"](.+?)['"]\s*\)''', content)
    imports.extend(dynamic)
    return imports


def parse_js_exports(content: str) -> list[str]:
    """Extract exports from JS/TS files."""
    exports = []
    # export function/class/const
    named = re.findall(r'export\s+(?:default\s+)?(?:function|class|const|let|var|async\s+function)\s+(\w+)', content)
    exports.extend(named)
    # export { name1, name2 }
    braced = re.findall(r'export\s*\{([^}]+)\}', content)
    for block in braced:
        names = [n.strip().split(' as ')[0].strip() for n in block.split(',')]
        exports.extend(n for n in names if n)
    # module.exports
    if 'module.exports' in content:
        exports.append('default')
    return exports


def parse_file(file_path: Path, language: str) -> tuple[list[str], list[str]]:
    """Parse a file and return (imports, exports)."""
    try:
        content = file_path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return [], []

    if language == "python":
        return parse_python_imports(content), parse_python_exports(content)
    elif language in ("javascript", "typescript"):
        return parse_js_imports(content), parse_js_exports(content)
    else:
        # Generic import detection via regex
        imports = re.findall(r'''(?:import|require|include|use)\s+['"]?([^\s'";\)]+)''', content)
        return imports, []


def resolve_import_to_file(
    import_path: str,
    source_file: str,
    all_files: dict[str, FileInfo],
    repo_path: Path,
) -> str | None:
    """Try to resolve an import string to an actual file in the repo."""
    # Convert dot notation to path (Python: app.services.foo -> app/services/foo)
    path_from_dots = import_path.replace(".", "/")

    # For relative JS imports (./foo, ../foo)
    if import_path.startswith("."):
        source_dir = str(Path(source_file).parent)
        resolved = str((Path(source_dir) / import_path).resolve())
        # Normalize back to relative
        try:
            resolved = str(Path(resolved).relative_to(Path.cwd()))
        except ValueError:
            resolved = path_from_dots

        candidates = [resolved]
    else:
        candidates = [path_from_dots]

    # Try various extensions and index files
    extensions = ["", ".py", ".js", ".ts", ".jsx", ".tsx", "/index.js", "/index.ts", "/__init__.py"]

    for candidate in candidates:
        for ext in extensions:
            full = candidate + ext
            # Normalize path
            full = full.lstrip("/")
            if full in all_files:
                return full

    return None


def build_dependency_graph(
    files: list[FileInfo],
    repo_path: Path,
) -> tuple[list[FileInfo], list[DependencyEdge]]:
    """Parse all files and build the dependency graph."""
    file_map = {f.path: f for f in files}
    edges: list[DependencyEdge] = []

    for file_info in files:
        file_path = repo_path / file_info.path
        imports, exports = parse_file(file_path, file_info.language)
        file_info.imports = imports
        file_info.exports = exports

        # Try to resolve each import to a file in the repo
        for imp in imports:
            target = resolve_import_to_file(imp, file_info.path, file_map, repo_path)
            if target and target != file_info.path:
                edges.append(DependencyEdge(
                    source=file_info.path,
                    target=target,
                    import_name=imp,
                ))

    return files, edges


def classify_file_layer(file_path: str, language: str) -> str:
    """Heuristic classification of files into architectural layers."""
    path_lower = file_path.lower()
    name = Path(file_path).stem.lower()

    # Entry points
    if name in ("main", "app", "index", "server", "manage", "wsgi", "asgi"):
        return "entry"
    if "dockerfile" in path_lower or name in ("setup", "pyproject"):
        return "config"

    # Route/controller layer
    if any(x in path_lower for x in ("route", "router", "controller", "endpoint", "view", "api/")):
        return "router"

    # Service/business logic
    if any(x in path_lower for x in ("service", "usecase", "interactor", "handler")):
        return "service"

    # Data/model layer
    if any(x in path_lower for x in ("model", "schema", "entity", "dto", "type")):
        return "model"

    # Database/repository
    if any(x in path_lower for x in ("repo", "database", "db", "migration", "seed", "orm")):
        return "database"

    # Utilities
    if any(x in path_lower for x in ("util", "helper", "lib/", "common", "shared")):
        return "util"

    # Config
    if any(x in path_lower for x in ("config", "setting", "env", "constant")):
        return "config"

    # Tests
    if any(x in path_lower for x in ("test", "spec", "__test__", ".test.")):
        return "test"

    # Middleware
    if "middleware" in path_lower:
        return "middleware"

    return "other"

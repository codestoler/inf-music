"""Refresh the GitHub Pages offline cache and create a standalone file:// edition."""
from hashlib import sha256
from json import dumps
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
site = root / "docs"
template = (root / "tools/sw.template.js").read_text()
files = sorted(
    path.relative_to(site).as_posix() for path in site.rglob("*")
    if path.is_file() and path.name != "sw.js"
    and not any(part.startswith(".") for part in path.relative_to(site).parts)
)
digest = sha256(template.encode())
for name in files:
    digest.update(name.encode() + b"\0" + sha256((site / name).read_bytes()).digest())
worker = template.replace("__VERSION__", digest.hexdigest()[:24])
(site / "sw.js").write_text(worker.replace("__FILES__", dumps(files, ensure_ascii=False)))

release = root / "release"
release.mkdir(exist_ok=True)
with NamedTemporaryFile(dir=release, suffix=".zip", delete=False) as tmp:
    archive = Path(tmp.name)
try:
    with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=9) as bundle:
        for name in [*files, "sw.js"]:
            bundle.write(site / name, "无限音乐/" + name)
    with ZipFile(archive) as bundle:
        if broken := bundle.testzip():
            raise ValueError(f"Invalid ZIP entry: {broken}")
    archive.replace(release / "inf-music-offline.zip")
finally:
    archive.unlink(missing_ok=True)

"""Package an explicit allowlist. Fixed ZIP metadata makes releases reproducible."""
from hashlib import sha256
from pathlib import Path
import json
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "extension"
SITE = ROOT / "site"
DIST = ROOT / "dist"
ARCHIVE = DIST / "Slop-extension.zip"
shared = ["icon128.png", "pulp.png", "snow.png", "splat.png", "tomatoes.png"]
files = sorted(shared + [
    "manifest.json", "worker.js", "overlay.js", "recorder.js", "README.txt",
    "Mediabunny-LICENSE.txt", "LICENSE.txt", "icon16.png", "icon32.png", "icon48.png"
])
pages = ["app.js", "browse.js", "index.html", "style.css", "Slop-on-page.mp4",
         "OpenRunde-Regular.woff2", "OpenRunde-Medium.woff2", "OpenRunde-Bold.woff2", "openrunde-OFL.txt"]
cutouts = ["sbf", "holmes", "kwon", "javice", "mashinsky",
           "strawberry", "banana", "pear", "orange", "pineapple"]
pages += [f"{name}{suffix}.webp" for name in cutouts for suffix in ("", "-thumb")]


def build():
    DIST.mkdir(exist_ok=True)
    for folder, names in [(EXT, shared), (SITE, pages)]:
        for name in names:
            (DIST / name).write_bytes((folder / name).read_bytes())
    with zipfile.ZipFile(ARCHIVE, "w") as archive:
        for name in files:
            entry = zipfile.ZipInfo("Slop/" + name, (2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, (EXT / name).read_bytes())
    digest = sha256(ARCHIVE.read_bytes()).hexdigest()
    (DIST / "SHA256SUMS").write_bytes(f"{digest}  {ARCHIVE.name}\n".encode())
    print(digest, ARCHIVE.name)


def verify():
    manifest = json.loads((EXT / "manifest.json").read_text())
    assert manifest["version"] == json.loads((ROOT / "package.json").read_text())["version"]
    assert set(manifest["permissions"]) == {"activeTab", "scripting", "tabCapture"}
    for key in ["host_permissions", "content_scripts", "optional_permissions", "optional_host_permissions"]:
        assert not manifest.get(key), key
    with zipfile.ZipFile(ARCHIVE) as archive:
        assert archive.namelist() == ["Slop/" + name for name in files]
        for name in files:
            assert archive.read("Slop/" + name) == (EXT / name).read_bytes(), name
    checksum = sha256(ARCHIVE.read_bytes()).hexdigest()
    assert checksum == (DIST / "SHA256SUMS").read_text().split()[0]
    for folder, names in [(EXT, shared), (SITE, pages)]:
        for name in names:
            assert (DIST / name).read_bytes() == (folder / name).read_bytes(), name
    print("Verified permissions, website assets, checksum and every extension file.")


if __name__ == "__main__":
    if "--verify" not in sys.argv:
        build()
    verify()

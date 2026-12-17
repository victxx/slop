"""Build Slop from an allowlist and check it against the reviewed release."""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "extension"
SITE = ROOT / "site"
DIST = ROOT / "dist"
ARCHIVE = DIST / "Slop-extension.zip"
RECEIPT = ROOT / "Slop-extension.sha256"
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


def require(condition, message):
    # These checks must still run under python -O.
    if not condition:
        raise SystemExit(message)


def check_source():
    manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    require(set(manifest) == {
        "manifest_version", "name", "description", "version", "action", "icons",
        "background", "permissions", "minimum_chrome_version", "content_security_policy"
    }, "Unexpected manifest field. Review the extension's access.")
    require(manifest["manifest_version"] == 3, "Manifest V3 required")
    require(manifest["version"] == json.loads((ROOT / "package.json").read_text())["version"],
            "Version mismatch")
    require(manifest["permissions"] == ["activeTab", "scripting", "tabCapture"], "Permission change")
    require(manifest["background"] == {"service_worker": "worker.js"}, "Unexpected background worker")
    require(set(manifest["action"]) == {"default_title", "default_icon"}, "Unexpected toolbar action")
    require(manifest["content_security_policy"] == {
        "extension_pages": "default-src 'none'; script-src 'self'; object-src 'none'; "
                           "connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"
    }, "Unexpected content security policy")
    require(not EXT.is_symlink(), "Invalid extension folder")
    for name in files:
        path = EXT / name
        require(path.is_file() and not path.is_symlink(), f"Invalid extension file: {name}")


def digest(path):
    checksum = sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            checksum.update(chunk)
    return checksum.hexdigest()


def build():
    DIST.mkdir(exist_ok=True)
    for folder, names in [(EXT, shared), (SITE, pages)]:
        for name in names:
            (DIST / name).write_bytes((folder / name).read_bytes())
    # Explicit metadata and uncompressed bytes keep the ZIP deterministic across platforms.
    with zipfile.ZipFile(ARCHIVE, "w") as archive:
        for name in files:
            entry = zipfile.ZipInfo("Slop/" + name, (2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, (EXT / name).read_bytes())
    checksum = f"{digest(ARCHIVE)}  {ARCHIVE.name}\n"
    (DIST / "SHA256SUMS").write_bytes(checksum.encode("ascii"))
    print(checksum.strip())


def verify_download(path):
    require(not path.is_symlink() and path.is_file(), "Expected an extension ZIP")
    require(RECEIPT.read_text(encoding="ascii").strip() == f"{digest(path)}  {ARCHIVE.name}",
            "ZIP differs from the checked-in release digest. Do not install it.")
    with zipfile.ZipFile(path) as archive:
        require(archive.namelist() == ["Slop/" + name for name in files], "Unexpected ZIP entries")
        for name in files:
            require(archive.read("Slop/" + name) == (EXT / name).read_bytes(), f"ZIP mismatch: {name}")
    print("Verified the ZIP against the release digest and every extension source file.")


def verify_folder(path):
    require(not path.is_symlink() and path.is_dir(), "Expected the unpacked Slop folder")
    require({item.name for item in path.iterdir()} == set(files), "Missing or unexpected files in folder")
    for name in files:
        item = path / name
        require(item.is_file() and not item.is_symlink() and digest(item) == digest(EXT / name),
                f"Unpacked file mismatch: {name}")
    print("The unpacked extension matches the source.")


def verify():
    verify_download(ARCHIVE)
    require((DIST / "SHA256SUMS").read_bytes() == RECEIPT.read_bytes(), "Checksum file mismatch")
    for folder, names in [(EXT, shared), (SITE, pages)]:
        for name in names:
            require(digest(DIST / name) == digest(folder / name), f"Website asset mismatch: {name}")
    print("Verified permissions, policy and website assets.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--verify", action="store_true", help="Check an existing build")
    mode.add_argument("--check-download", type=Path, metavar="ZIP")
    mode.add_argument("--check-folder", type=Path, metavar="FOLDER")
    args = parser.parse_args()
    check_source()
    if args.check_download:
        verify_download(args.check_download)
    elif args.check_folder:
        verify_folder(args.check_folder)
    else:
        if not args.verify:
            build()
        verify()

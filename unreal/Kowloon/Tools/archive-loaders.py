import sys
import tarfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


def files(source):
    for file in sorted(source.rglob("*")):
        name = file.relative_to(source)
        if file.is_file() and "Saved" not in name.parts:
            if file.suffix.lower() not in {".pdb", ".debug", ".sym"} and not file.name.startswith("Manifest_DebugFiles"):
                yield file, name.as_posix()


def windows_zip(source, output):
    if not (source / "Kowloon.exe").is_file():
        raise ValueError("Windows package is missing Kowloon.exe")
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=4, allowZip64=False) as archive:
        for file, name in files(source):
            archive.write(file, name)
    with ZipFile(output) as archive:
        damaged = archive.testzip()
        if damaged:
            raise ValueError(f"Could not verify {damaged} in {output}")


def linux_tar(source, output):
    executables = {"Kowloon.sh", "Kowloon/Binaries/Linux/Kowloon"}
    if not all((source / name).is_file() for name in executables):
        raise ValueError("Linux package is missing a launcher or executable")
    with tarfile.open(output, "w:gz", compresslevel=3) as archive:
        for file, name in files(source):
            info = archive.gettarinfo(str(file.resolve()), name)
            info.mode = 0o755 if name in executables or file.suffix == ".sh" else 0o644
            with file.open("rb") as data:
                archive.addfile(info, data)


def main(directory, version):
    root = Path(directory)
    platforms = [
        ("Windows", "Win64", "zip", windows_zip),
        ("Linux", "Linux", "tar.gz", linux_tar),
    ]
    for platform, staged, extension, write_archive in platforms:
        source = root / f"{platform.lower()}-x64"
        if (source / staged).is_dir():
            source = source / staged
        output = root / f"Kowloon-{platform}-x64-{version}.{extension}"
        temporary = output.with_name(output.name + ".tmp")
        try:
            write_archive(source, temporary)
            temporary.replace(output)
        finally:
            temporary.unlink(missing_ok=True)
        print(output)


if __name__ == "__main__":
    main(*sys.argv[1:])

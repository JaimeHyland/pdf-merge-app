"""Collect project text files into one file for sharing with ChatGPT.

Usage: python scripts/export_for_chatgpt.py [output-file]
Requires Python 3 and Git. Review the output for sensitive information.
"""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "chatgpt-project-export.txt"
EXCLUDED_DIRS = {".git", ".next", ".vercel", ".vscode", "node_modules", "vendor", "dist", "build", "out", "coverage"}
EXCLUDED_NAMES = {"package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb", "next-env.d.ts", "chatgpt-project-export.txt"}
DEFAULT_ASSETS = {"public/file.svg", "public/globe.svg", "public/next.svg", "public/vercel.svg", "public/window.svg", "app/favicon.ico"}
TEXT_EXTENSIONS = {".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".css", ".scss", ".html", ".json", ".md", ".mdx", ".txt", ".svg", ".yaml", ".yml", ".toml", ".sh", ".ps1", ".py"}
SECRET_EXTENSIONS = {".pem", ".key", ".p12", ".pfx", ".crt", ".cer", ".tsbuildinfo"}


def main():
    try:
        result = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
            cwd=ROOT, check=True, stdout=subprocess.PIPE,
        )
    except (OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"Could not list project files. Git and a Git checkout are required: {error}")

    files = sorted(set(result.stdout.decode("utf-8", errors="surrogateescape").split("\0")) - {""})
    sections = []
    included = []
    for name in files:
        path = ROOT / name
        if (set(Path(name).parts) & EXCLUDED_DIRS or path.name in EXCLUDED_NAMES
                or name in DEFAULT_ASSETS or path.name.lower().startswith(".env")
                or path.suffix.lower() in SECRET_EXTENSIONS or path.resolve() == OUTPUT
                or (path.suffix.lower() not in TEXT_EXTENSIONS and path.name != ".gitignore")):
            continue
        try:
            content = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as error:
            print(f"Skipping {name}: {error}", file=sys.stderr)
            continue
        if "\0" in content:
            continue
        included.append(name)
        sections.append(f"\n===== {name} =====\n\n{content}\n")

    header = ["Project source export for ChatGPT", "Files are separated by path. Review this export for sensitive information before sharing.", "", "Included files:"]
    header.extend(f"- {name}" for name in included)
    OUTPUT.write_text("\n".join(header + sections), encoding="utf-8")
    print(f"Exported {len(included)} files to {OUTPUT}")


if __name__ == "__main__":
    main()

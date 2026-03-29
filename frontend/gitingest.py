import os

# ----------------------------
# CONFIGURATION
# ----------------------------
PROJECT_PATH = "."  # <-- change this
OUTPUT_FILE = "merged_project.txt"

# Only include these extensions
ALLOWED_EXTENSIONS = {".py", ".jsx", ".js", ".html", ".css"}

# Ignore these folders
IGNORE_FOLDERS = {
    "node_modules",
    "__pycache__",
    ".git",
    "venv",
    "env",
    "dist",
    "build"
}


# ----------------------------
# Merge Logic
# ----------------------------
def should_ignore(path):
    for folder in IGNORE_FOLDERS:
        if folder in path.split(os.sep):
            return True
    return False


def merge_project(project_path, output_file):
    with open(output_file, "w", encoding="utf-8") as outfile:

        for root, dirs, files in os.walk(project_path):
            # Remove ignored directories
            dirs[:] = [d for d in dirs if d not in IGNORE_FOLDERS]

            for file in files:
                file_ext = os.path.splitext(file)[1]

                if file_ext in ALLOWED_EXTENSIONS:
                    full_path = os.path.join(root, file)

                    if should_ignore(full_path):
                        continue

                    relative_path = os.path.relpath(full_path, project_path)

                    outfile.write("\n")
                    outfile.write("=" * 80 + "\n")
                    outfile.write(f"FILE: {relative_path}\n")
                    outfile.write("=" * 80 + "\n\n")

                    try:
                        with open(full_path, "r", encoding="utf-8") as infile:
                            content = infile.read()
                            outfile.write(content)
                            outfile.write("\n\n")
                    except Exception as e:
                        outfile.write(f"[Could not read file: {e}]\n\n")

    print(f"\n✅ Merged project saved to: {output_file}")


# ----------------------------
# RUN
# ----------------------------
if __name__ == "__main__":
    merge_project(PROJECT_PATH, OUTPUT_FILE)

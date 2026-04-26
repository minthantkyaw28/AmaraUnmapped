"""Validates both context JSON files against contexts/_schema.json."""
import json
import sys
from pathlib import Path

try:
    import jsonschema
except ImportError:
    print("Installing jsonschema...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "jsonschema", "-q"])
    import jsonschema

ROOT = Path(__file__).parent.parent
schema_path = ROOT / "contexts" / "_schema.json"
context_files = [
    ROOT / "contexts" / "ukraine-europe.json",
    ROOT / "contexts" / "myanmar-asean.json",
]

with open(schema_path) as f:
    schema = json.load(f)

validator = jsonschema.Draft7Validator(schema)
all_ok = True

for ctx_path in context_files:
    with open(ctx_path) as f:
        instance = json.load(f)
    errors = list(validator.iter_errors(instance))
    if errors:
        print(f"FAIL: {ctx_path.name}")
        for e in errors:
            print(f"  - {e.json_path}: {e.message}")
        all_ok = False
    else:
        print(f"OK:   {ctx_path.name}")

sys.exit(0 if all_ok else 1)

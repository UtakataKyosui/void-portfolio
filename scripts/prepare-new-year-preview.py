"""Only rewrite the checked build artifact of the dedicated preview branch."""
import json
from pathlib import Path

path = Path(".cloudflare/output/v1/workers/default/worker.config.json")
config = json.loads(path.read_text())
assert config["name"] == "portfolio", "Unexpected source Worker; refusing deployment."
assert config["env"]["ASSETS"]["type"] == "assets"
config["name"] = "portfolio-newyear-preview-2027"
config["env"] = {"ASSETS": config["env"]["ASSETS"]}
config["workersDev"] = True
config["previewUrls"] = False
# No production DB, secrets, service bindings, custom routes or triggers.
for field in ("routes", "triggers", "durableObjects", "queues", "workflows", "services"):
    config.pop(field, None)
path.write_text(json.dumps(config, separators=(",", ":")))
print("Isolated Worker target:", config["name"], "- bindings:", list(config["env"]))

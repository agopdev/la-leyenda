import json
import os
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
values = {}
env_file = root / ".env"
if env_file.exists():
    for line in env_file.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            values[k.strip()] = v.strip().strip('"').strip("'")

keys = {
    "emailjsPublicKey": "EMAILJS_PUBLIC_KEY",
    "emailjsServiceId": "EMAILJS_SERVICE_ID",
    "emailjsTemplateId": "EMAILJS_TEMPLATE_ID",
    "playerEmail": "PLAYER_EMAIL",
    "alertEmail": "ALERT_EMAIL",
}
out = {js: os.environ.get(env) or values.get(env, "") for js, env in keys.items()}
(root / "secrets.js").write_text("window.LEGEND_SECRETS = " + json.dumps(out, indent=2) + ";\n")
missing = [env for js, env in keys.items() if not out[js]]
print("secrets.js escrito." + (" Faltan: " + ", ".join(missing) if missing else ""))

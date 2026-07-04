const fs = require("fs");
const path = require("path");
const appJson = require("./app.json");

const envPath = path.resolve(__dirname, ".env");
const env = {};

if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, "utf-8");
  raw.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const [key, ...rest] = trimmed.split("=");
    if (!key) return;
    env[key] = rest.join("=").trim();
  });
}

module.exports = () => ({
  ...appJson,
  extra: {
    ...(appJson.extra || {}),
    ...env,
  },
});

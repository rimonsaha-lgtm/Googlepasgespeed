const fs = require('fs');
const path = require('path');
const { normalizeHttpUrl } = require('./urlValidator');

const CONFIG_PATH = path.resolve(__dirname, '..', 'config', 'config.txt');

function getTestUrl() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file was not found at ${CONFIG_PATH}`);
  }

  const configContent = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const lines = configContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  const urlLine = lines.find((line) => line.toUpperCase().startsWith('URL='));

  if (!urlLine) {
    throw new Error('config/config.txt must contain a URL entry, for example: URL=https://example.com');
  }

  const url = urlLine.slice(urlLine.indexOf('=') + 1).trim();

  return normalizeHttpUrl(url);
}

module.exports = { getTestUrl };

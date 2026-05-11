# PageSpeed Playwright POM Framework

This project uses Playwright with JavaScript and a Page Object Model design to run Google PageSpeed Insights. You can run it from the browser UI or from the existing Playwright test that reads `config/config.txt`.

## Project Structure

```text
tests/
  pagespeed.spec.js
pages/
  PageSpeedPage.js
utils/
  configReader.js
config/
  config.txt
reports/
  results.json
public/
  index.html
server.js
playwright.config.js
package.json
README.md
```

## Run Browser UI

```bash
npm start
```

Open:

```text
http://localhost:3000
```

Paste a URL and submit. The backend runs the Playwright PageSpeed script in headless mode, shows the latest scores on the HTML page, writes `reports/results.json`, and creates a downloadable PDF in `reports/`.

## Setup

```bash
npm install
npx playwright install
```

## Configure Target URL

Update `config/config.txt`:

```text
URL=https://example.com
```

Only `http` and `https` URLs are supported.

## Run Tests

```bash
npx playwright test
```

You can also use:

```bash
npm test
```

## Report Output

The test writes the latest result to `reports/results.json`:

```json
{
  "testedUrl": "https://example.com/",
  "mobileScore": "92",
  "desktopScore": "99",
  "timestamp": "2026-05-11T10:00:00.000Z"
}
```

PageSpeed can be slow and occasionally rate-limited. The Playwright config uses one Chromium worker, headless mode, long timeouts, retries, traces, screenshots, and videos on failure.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PageSpeedPage } = require('../pages/PageSpeedPage');
const { normalizeHttpUrl } = require('./urlValidator');

const REPORTS_DIR = path.resolve(__dirname, '..', 'reports');

async function analyzePageSpeed(rawUrl) {
  const testedUrl = normalizeHttpUrl(rawUrl);
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    const pageSpeedPage = new PageSpeedPage(page);

    await pageSpeedPage.navigate();
    await pageSpeedPage.enterUrl(testedUrl);
    await pageSpeedPage.clickAnalyze();
    await pageSpeedPage.waitForResults();

    const { mobileScore, desktopScore } = await pageSpeedPage.getPerformanceScore();

    if (!mobileScore && !desktopScore) {
      throw new Error('At least one PageSpeed performance score should be available.');
    }

    const result = {
      testedUrl,
      mobileScore,
      desktopScore,
      timestamp: new Date().toISOString(),
    };

    const pdfFileName = `pagespeed-${Date.now()}.pdf`;
    const pdfPath = path.join(REPORTS_DIR, pdfFileName);

    await writeResultPdf(browser, result, pdfPath);
    writeLatestResult({ ...result, pdfFileName });

    return { ...result, pdfFileName, pdfUrl: `/reports/${pdfFileName}` };
  } finally {
    await browser.close();
  }
}

function writeLatestResult(result) {
  const reportPath = path.join(REPORTS_DIR, 'results.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`, 'utf-8');
}

async function writeResultPdf(browser, result, pdfPath) {
  const page = await browser.newPage();
  await page.setContent(buildReportHtml(result), { waitUntil: 'domcontentloaded' });
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: {
      top: '18mm',
      right: '16mm',
      bottom: '18mm',
      left: '16mm',
    },
  });
  await page.close();
}

function buildReportHtml(result) {
  const generatedAt = new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(result.timestamp));

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>PageSpeed Report</title>
  <style>
    body {
      color: #17202a;
      font-family: Arial, Helvetica, sans-serif;
      margin: 0;
      padding: 32px;
    }
    h1 {
      font-size: 26px;
      margin: 0 0 8px;
    }
    .muted {
      color: #5f6b7a;
      margin: 0 0 28px;
    }
    .url {
      background: #f3f6f8;
      border-left: 4px solid #1f7a8c;
      font-size: 14px;
      margin-bottom: 24px;
      padding: 14px 16px;
      word-break: break-all;
    }
    .scores {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(2, 1fr);
    }
    .score {
      border: 1px solid #d9e1e8;
      border-radius: 8px;
      padding: 22px;
    }
    .label {
      color: #4f5f70;
      font-size: 13px;
      margin-bottom: 10px;
      text-transform: uppercase;
    }
    .value {
      font-size: 42px;
      font-weight: 700;
      line-height: 1;
    }
  </style>
</head>
<body>
  <h1>PageSpeed Analysis Report</h1>
  <p class="muted">Generated ${escapeHtml(generatedAt)}</p>
  <div class="url">${escapeHtml(result.testedUrl)}</div>
  <section class="scores">
    <div class="score">
      <div class="label">Mobile Performance</div>
      <div class="value">${escapeHtml(result.mobileScore || 'N/A')}</div>
    </div>
    <div class="score">
      <div class="label">Desktop Performance</div>
      <div class="value">${escapeHtml(result.desktopScore || 'N/A')}</div>
    </div>
  </section>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

module.exports = { analyzePageSpeed };

const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { PageSpeedPage } = require('../pages/PageSpeedPage');
const { getTestUrl } = require('../utils/configReader');

test.describe('Google PageSpeed Insights', () => {
  test('captures mobile and desktop performance scores', async ({ page }) => {
    const testedUrl = getTestUrl();
    const pageSpeedPage = new PageSpeedPage(page);

    await pageSpeedPage.navigate();
    await pageSpeedPage.enterUrl(testedUrl);
    await pageSpeedPage.clickAnalyze();
    await pageSpeedPage.waitForResults();

    const { mobileScore, desktopScore } = await pageSpeedPage.getPerformanceScore();

    expect(mobileScore || desktopScore, 'At least one PageSpeed performance score should be available.').toBeTruthy();

    const result = {
      testedUrl,
      mobileScore,
      desktopScore,
      timestamp: new Date().toISOString(),
    };

    console.log('PageSpeed result:', JSON.stringify(result, null, 2));

    const reportPath = path.resolve(__dirname, '..', 'reports', 'results.json');
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`, 'utf-8');
  });
});

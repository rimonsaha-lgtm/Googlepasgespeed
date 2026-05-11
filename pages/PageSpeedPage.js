const { expect } = require('@playwright/test');

class PageSpeedPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.urlInputCandidates = [
      page.getByRole('textbox', { name: /url|web page/i }),
      page.getByPlaceholder(/https?:\/\/|enter a web page url|url/i),
      page.locator('input[type="url"]'),
      page.locator('input[name="url"]'),
      page.locator('input').first(),
    ];
    this.analyzeButton = page.getByRole('button', { name: /^analyze$/i });
    this.scoreGauge = page.locator('.lh-gauge__percentage, [class*="lh-gauge__percentage"]');
  }

  async navigate() {
    console.log('Opening PageSpeed Insights...');
    await this.page.goto('https://pagespeed.web.dev/', { waitUntil: 'domcontentloaded' });
    await expect(this.page).toHaveTitle(/PageSpeed/i);
  }

  async enterUrl(url) {
    const urlInput = await this.#firstVisibleLocator(this.urlInputCandidates, 'PageSpeed URL input');

    console.log(`Entering target URL: ${url}`);
    await urlInput.fill(url);
    await expect(urlInput).toHaveValue(url);
  }

  async clickAnalyze() {
    console.log('Starting PageSpeed analysis...');
    await expect(this.analyzeButton).toBeEnabled();
    await Promise.all([
      this.page.waitForLoadState('domcontentloaded').catch(() => {}),
      this.analyzeButton.click(),
    ]);
  }

  async waitForResults() {
    console.log('Waiting for PageSpeed results. This can take a few minutes...');

    await Promise.race([
      this.page.waitForURL(/analysis|report|pagespeed/i, { timeout: 120000 }),
      this.page.getByText(/diagnose performance issues|performance/i).first().waitFor({ state: 'visible', timeout: 120000 }),
    ]).catch(() => {});

    await expect
      .poll(
        async () => {
          const scoreCount = await this.scoreGauge.count().catch(() => 0);
          const pageText = await this.page.locator('body').innerText({ timeout: 5000 }).catch(() => '');

          return scoreCount > 0 || /performance/i.test(pageText);
        },
        {
          message: 'Expected PageSpeed report content to become visible.',
          timeout: 180000,
          intervals: [1000, 2000, 5000],
        },
      )
      .toBeTruthy();
  }

  async getPerformanceScore() {
    const mobileScore = await this.#getScoreForDevice('mobile');
    const desktopScore = await this.#getScoreForDevice('desktop');

    return { mobileScore, desktopScore };
  }

  async #getScoreForDevice(deviceName) {
    await this.#selectDeviceTab(deviceName);
    await this.#waitForScoreAfterTabSwitch();

    const score = await this.#extractVisiblePerformanceScore();
    console.log(`${this.#capitalize(deviceName)} performance score: ${score ?? 'Not found'}`);

    return score;
  }

  async #selectDeviceTab(deviceName) {
    const tab = this.page.getByRole('tab', { name: new RegExp(deviceName, 'i') });
    const button = this.page.getByRole('button', { name: new RegExp(deviceName, 'i') });
    const fallbackText = this.page.getByText(new RegExp(`^${deviceName}$`, 'i'));

    for (const locator of [tab, button, fallbackText]) {
      if (await this.#isVisible(locator)) {
        await locator.click().catch(() => {});
        return;
      }
    }

    console.log(`Could not find a dedicated ${deviceName} selector. Reading the currently visible score.`);
  }

  async #waitForScoreAfterTabSwitch() {
    await expect
      .poll(
        async () => (await this.#extractVisiblePerformanceScore()) !== null,
        {
          message: 'Expected a visible performance score after selecting a device tab.',
          timeout: 90000,
          intervals: [1000, 2000, 5000],
        },
      )
      .toBeTruthy();
  }

  async #extractVisiblePerformanceScore() {
    const reportScore = await this.page.evaluate(() => {
      const isVisible = (element) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
      };

      const gauges = Array.from(document.querySelectorAll('.lh-gauge, [class*="lh-gauge"]')).filter(isVisible);
      const performanceGauge = gauges.find((gauge) => /performance/i.test(gauge.textContent || ''));
      const scoreNode = performanceGauge?.querySelector('.lh-gauge__percentage, [class*="lh-gauge__percentage"]');
      const scoreText = scoreNode?.textContent?.trim();

      if (/^\d{1,3}$/.test(scoreText || '')) {
        return scoreText;
      }

      const visibleScores = Array.from(document.querySelectorAll('.lh-gauge__percentage, [class*="lh-gauge__percentage"]'))
        .filter(isVisible)
        .map((element) => element.textContent?.trim())
        .filter((text) => /^\d{1,3}$/.test(text || ''));

      return visibleScores[0] || null;
    });

    return reportScore;
  }

  async #firstVisibleLocator(locators, locatorName) {
    for (const locator of locators) {
      if (await this.#isVisible(locator)) {
        return locator.first();
      }
    }

    throw new Error(`Unable to find visible locator for ${locatorName}. The PageSpeed UI may have changed.`);
  }

  async #isVisible(locator) {
    return locator.first().isVisible({ timeout: 5000 }).catch(() => false);
  }

  #capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}

module.exports = { PageSpeedPage };

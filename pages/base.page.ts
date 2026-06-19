import { Page } from '@playwright/test';
import { MEDIUM_WAIT, LONG_WAIT, EXTRA_LONG_WAIT } from '../helpers/timeouts.helper';

/**
 * BasePage — Abstract base for all Page Objects. Provides shared navigation
 * helpers and the loading-spinner wait.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) { }

  /**
   * Wait for the global loading spinner to come and go. Probes 500 ms for
   * the spinner to appear; if it does, waits up to LONG_WAIT for it to hide.
   * Most clicks don't trigger a spinner, so we don't want to burn 30 s on
   * every step.
   */
  async waitForLoadingToDisappear(): Promise<void> {
    const loader = this.page.locator('.animate__animated.animate__zoomIn');
    const appeared = await loader
      .waitFor({ state: 'visible', timeout: 500 })
      .then(() => true)
      .catch(() => false);
    if (appeared) {
      await loader.waitFor({ state: 'hidden', timeout: LONG_WAIT }).catch(() => { });
    }
  }

  /** Open a top-level nav menu by its visible text. */
  async hoverNavMenu(menuText: string | RegExp): Promise<void> {
    const menu = this.page.getByRole('button', { name: menuText }).first();
    await menu.waitFor({ state: 'visible', timeout: EXTRA_LONG_WAIT });
    await menu.click();
  }

  /** Click a nav link and wait for the URL to match. */
  async clickNavLink(linkName: string | RegExp, expectedUrlPattern: RegExp): Promise<void> {
    const link = this.page.getByRole('link', { name: linkName }).first();
    await link.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await link.click();
    await this.page.waitForURL(expectedUrlPattern, { timeout: LONG_WAIT });
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
  }

  /** Move focus to a neutral area to close any open dropdown. */
  async dismissDropdowns(): Promise<void> {
    await this.page.locator('body').click({ position: { x: 10, y: 10 } });
  }
}

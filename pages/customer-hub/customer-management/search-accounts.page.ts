import { Page } from '@playwright/test';
import { BasePage } from '../../base.page';

/** SearchAccountsPage — Customer Hub → Customer Management landing screen. */
export class SearchAccountsPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async navigateViaNav(): Promise<void> {
    await this.hoverNavMenu(/Customer Hub/i);
    await this.clickNavLink(/Customer Management/i, /customer/i);
  }
}

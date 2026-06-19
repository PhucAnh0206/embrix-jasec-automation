import { test as base } from '@playwright/test';
import { Page, Locator } from '@playwright/test';
import { MEDIUM_WAIT } from '../helpers/timeouts.helper';

declare module '@playwright/test' {
  interface Page {
    navigateToHome(): Promise<void>;
  }
}

import { LoginPage } from '../pages/login.page';
import { SearchAccountsPage } from '../pages/customer-hub/customer-management/search-accounts.page';
import { CreateAccountPage } from '../pages/customer-hub/customer-management/create-account.page';
import { OrderManagementPage } from '../pages/customer-hub/order-management/order-management.page';
import { TestLogger } from '../helpers/test-logger';
import { ToastComponent } from '../pages/components/toast.component';
import { ReactSelectComponent } from '../pages/components/react-select.component';
import { TableComponent } from '../pages/components/table.component';
import { ScreenshotHelper } from '../helpers/screenshot.helper';

type AllFixtures = {
  testLogger: TestLogger;
  screenshotHelper: ScreenshotHelper;
  loginPage: LoginPage;
  searchAccountsPage: SearchAccountsPage;
  createAccountPage: CreateAccountPage;
  orderManagementPage: OrderManagementPage;
  toast: ToastComponent;
  reactSelect: (container: Locator) => ReactSelectComponent;
  table: (container: Locator) => TableComponent;
};

export const test = base.extend<AllFixtures>({
  page: async ({ page }, use) => {
    page.navigateToHome = async () => {
      await page.goto(process.env.EMBRIX_BASE_URL ?? '/');
      await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
      const loader = page.locator('.animate__animated.animate__zoomIn');
      await loader.waitFor({ state: 'hidden', timeout: MEDIUM_WAIT }).catch(() => { });
    };
    await use(page);
  },

  testLogger: async ({ }, use, testInfo) => {
    const logger = new TestLogger(testInfo.title);
    await use(logger);
    logger.flush();
    await testInfo.attach('test-log', {
      path: logger.getFilePath(),
      contentType: 'text/plain',
    }).catch(() => { });
  },

  screenshotHelper: async ({ page }, use, testInfo) => {
    await use(new ScreenshotHelper(page, testInfo));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  searchAccountsPage: async ({ page }, use) => {
    await use(new SearchAccountsPage(page));
  },

  createAccountPage: async ({ page }, use) => {
    await use(new CreateAccountPage(page));
  },

  orderManagementPage: async ({ page }, use) => {
    await use(new OrderManagementPage(page));
  },

  toast: async ({ page }, use) => {
    await use(new ToastComponent(page));
  },

  reactSelect: async ({ page }, use) => {
    await use((container: Locator) => new ReactSelectComponent(page, container));
  },

  table: async ({ page }, use) => {
    await use((container: Locator) => new TableComponent(page, container));
  },
});

export { expect } from '@playwright/test';

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../base.page';
import { SHORT_WAIT, MEDIUM_WAIT, LONG_WAIT, EXTRA_LONG_WAIT } from '../../../helpers/timeouts.helper';
import { TableComponent } from '../../components/table.component';
import { ToastComponent } from '../../components/toast.component';
import { ScreenshotHelper } from '../../../helpers/screenshot.helper';

/**
 * OrderManagementPage — Page Object for the Order Management screen
 * (Customer Hub → Order Management) and the Order Detail screen reached
 * after CREATE.
 */
export class OrderManagementPage extends BasePage {
  readonly table: TableComponent;
  readonly serviceTable: TableComponent;
  readonly toastComponent: ToastComponent;

  constructor(page: Page) {
    super(page);
    this.table = new TableComponent(page, this.page.locator('table').first());
    this.serviceTable = new TableComponent(page, this.page.locator('//div[not(@id="scrollableDiv")]/table'));
    this.toastComponent = new ToastComponent(page);
  }

  // ── Locators ────────────────────────────────────────────────────────

  private get createNewOrderButton() { return this.page.getByRole('link', { name: 'Create new order' }); }
  private get accountIdInput() { return this.page.locator('input[name="accountId"]'); }
  private get searchButton() { return this.page.getByRole('button', { name: 'Search' }); }
  private get referenceOrderInput() { return this.page.locator("//input[@name='referenceOrder']"); }
  private get primarySubPanel() { return this.page.locator('//span[@class="panel__title"][contains(text(),"Subscription: Primary")]'); }
  private get viewProvisioningModal() { return this.page.locator('//h5[@class="modal-title"][text()="View Provisioning Data"]/../..'); }
  private get viewProvisioningModalAddBtn() { return this.viewProvisioningModal.getByRole('button', { name: /\+?\s*Add/i }); }
  private get viewProvisioningModalProvisioningIDInput() { return this.viewProvisioningModal.locator("//input[@name='provisioningId']").last(); }
  private get viewProvisioningModalMeterReadingInput() { return this.viewProvisioningModal.locator("//input[@name='flexAttr1']").last(); }
  private get viewProvisioningModalSubmitButton() { return this.viewProvisioningModal.getByRole('button', { name: 'Submit' }); }
  private get createProvisioningOrderButton() { return this.page.getByRole('button', { name: 'Create' }); }
  private get submitOrderButton() { return this.page.getByRole('button', { name: /^\s*(Submit\s*order|Enviar\s*orden)\s*$/i }).first(); }
  private get addBundleButton() { return this.page.getByRole('button', { name: /ADD BUNDLE/i }); }
  private get nextButtonTop() { return this.page.getByRole('button', { name: /^NEXT$/i }).first(); }
  private get nextButtonBottom() { return this.page.getByRole('button', { name: /^NEXT$/i }).last(); }

  // ── Navigation ──────────────────────────────────────────────────────

  async navigateViaNav(): Promise<void> {
    await this.hoverNavMenu(/Customer Hub/i);
    await this.clickNavLink(/Order Management/i, /order/i);
  }

  async clickCreateNewOrder(): Promise<void> {
    await this.createNewOrderButton.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    // Dismiss any open nav dropdown that might intercept the click.
    await this.page.keyboard.press('Escape').catch(() => { });
    await this.dismissDropdowns();
    await this.createNewOrderButton.scrollIntoViewIfNeeded().catch(() => { });
    await this.createNewOrderButton.click();
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
    await this.accountIdInput.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
  }

  async searchAccountById(accountId: string): Promise<void> {
    await this.accountIdInput.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.accountIdInput.fill(accountId);
    await this.searchButton.click();
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });

    const row = this.table.rows.filter({ hasText: accountId }).first();
    await row.waitFor({ state: 'visible', timeout: MEDIUM_WAIT }).catch(() => { });
  }

  async getFirstRowCellValue(columnName: string): Promise<string> {
    return this.table.getFirstRowCellValue(columnName);
  }

  /** Click the radio in the Selected column of the first row to enter the wizard. */
  async clickNextInFirstRow(): Promise<void> {
    const nextButton = await this.table.getCellByLocation(0, 'Selected');
    await nextButton.click();
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
    await this.referenceOrderInput.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
  }

  // ── Wizard NEXT buttons ─────────────────────────────────────────────

  /** Top NEXT button (Select Account → Order Data → Add Subscription → Subscription Data → Create/Cancel). */
  async clickNextTop(): Promise<void> {
    await this.nextButtonTop.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.nextButtonTop.click();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
    await this.waitForLoadingToDisappear();
  }

  /** Bottom NEXT below "Subscription: Primary" (Subscription Terms → Purchase Options → Override Options). */
  async clickNextBelowSubscription(): Promise<void> {
    await this.nextButtonBottom.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.nextButtonBottom.click();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
    await this.waitForLoadingToDisappear();
  }

  // ── Bundle picker (Purchase Options → ADD BUNDLE) ───────────────────

  async clickAddBundle(): Promise<void> {
    await this.addBundleButton.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.addBundleButton.click();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
  }

  /**
   * Select a bundle by ID inside the "Choose Bundle" modal:
   *   filter row (Id) → SEARCH → tick row radio → footer Select.
   */
  async selectBundleById(bundleId: string): Promise<void> {
    const modal = this.page.locator(
      "//div[contains(@class,'modal') and .//h6[normalize-space()='Choose Bundle']]"
    ).first();
    await modal.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });

    const idInput = modal.locator("//input[@name='id']").first();
    if (await idInput.isVisible().catch(() => false)) {
      await idInput.fill(bundleId);
      await modal.getByRole('button', { name: /^SEARCH$/i }).first().click();
      await this.waitForLoadingToDisappear();
      await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
    }

    const row = modal.locator(`//tr[./td[normalize-space()=${qstr(bundleId)}]]`).first();
    await row.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    const radio = row.locator('input[type="radio"]').first();
    if (await radio.isVisible().catch(() => false)) {
      await radio.check({ force: true }).catch(async () => { await radio.click(); });
    } else {
      await row.locator('td').first().click();
    }

    await modal.getByRole('button', { name: /^Select$/i }).first().click();
    await modal.waitFor({ state: 'hidden', timeout: MEDIUM_WAIT }).catch(() => { });
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
  }

  // ── Meter modal (Override Options → View → +Add → Submit) ───────────

  async addMeterProvisioningData(provisioningId: string, lecturaInicialKwh: string | number): Promise<void> {
    await this.primarySubPanel.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.serviceTable.clickCellLink(0, 'View');
    await this.waitForLoadingToDisappear();
    await this.viewProvisioningModal.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });

    await this.viewProvisioningModalAddBtn.click();
    await expect(this.viewProvisioningModalProvisioningIDInput).toHaveValue('');

    await this.viewProvisioningModalProvisioningIDInput.waitFor({ state: 'visible', timeout: SHORT_WAIT });
    await this.viewProvisioningModalProvisioningIDInput.fill(provisioningId);

    await this.viewProvisioningModalMeterReadingInput.waitFor({ state: 'visible', timeout: SHORT_WAIT });
    await this.viewProvisioningModalMeterReadingInput.fill(String(lecturaInicialKwh));

    await this.viewProvisioningModalSubmitButton.click();
    await this.waitForLoadingToDisappear();
    await expect(this.viewProvisioningModal).not.toBeVisible({ timeout: MEDIUM_WAIT });
  }

  // ── CREATE / SUBMIT / REFRESH ───────────────────────────────────────

  async clickCreate(): Promise<void> {
    await this.createProvisioningOrderButton.waitFor({ state: 'visible', timeout: MEDIUM_WAIT });
    await this.createProvisioningOrderButton.click();
    await this.waitForLoadingToDisappear();
  }

  /**
   * Verify the order-creation success toast and wait for the redirect to the
   * Order Detail page. Returns the resulting URL. Throws (with a screenshot
   * via screenshotHelper, if provided) on error or timeout.
   */
  async isProvisioningOrderSuccessfulToastAppear(screenshotHelper?: ScreenshotHelper): Promise<string> {
    const successToast = this.toastComponent.successToast;
    const errorToast = this.toastComponent.errorToast;

    const winner = await Promise.race([
      successToast.waitFor({ state: 'visible', timeout: 2 * EXTRA_LONG_WAIT }).then(() => 'success' as const),
      errorToast.waitFor({ state: 'visible', timeout: 2 * EXTRA_LONG_WAIT }).then(() => 'error' as const),
    ]).catch(() => 'timeout' as const);

    if (winner === 'success') {
      await expect(successToast).toContainText('Create Order successfully');
      await this.page.waitForURL(/\/orders\/ORD-\d+\/detail/, { timeout: LONG_WAIT });
      await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
      return this.page.url();
    }

    if (winner === 'error') {
      if (screenshotHelper) {
        await screenshotHelper.captureAndAttach('error-toast-visible');
        await screenshotHelper.captureElementAndAttach('error-toast-detail', '.Toastify__toast--error');
      }
      throw new Error(`Provisioning Order Creation Failed: ${await this.toastComponent.getErrorMessage()}`);
    }

    if (screenshotHelper) {
      await screenshotHelper.captureAndAttach('toast-timeout-screen-state');
    }
    throw new Error('Timeout: neither success nor error toast appeared.');
  }

  async clickSubmitOrder(): Promise<void> {
    await this.submitOrderButton.scrollIntoViewIfNeeded().catch(() => { });
    await this.submitOrderButton.click();
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
  }

  /**
   * Refresh the order detail page by reloading the URL.
   *
   * Why reload instead of clicking the in-page REFRESH button: the button
   * enables → disables within milliseconds of order creation (the backend
   * auto-processes the order immediately), so a click races against the
   * disable transition and times out. A reload achieves the same goal —
   * re-fetch the order state — deterministically.
   */
  async clickRefresh(): Promise<void> {
    const url = this.page.url();
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await this.waitForLoadingToDisappear();
    await this.page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
  }

  /**
   * Assert the order reached COMPLETED status and the expected bundle is
   * attached. The Order Data → Status field renders either as a plain
   * disabled <input value="COMPLETED"> or as a react-select; we poll both
   * shapes so timing differences don't matter.
   */
  async verifyOrderCompletedWithBundle(expectedBundleName: string): Promise<void> {
    await this.page.waitForFunction(
      () => {
        const groups = Array.from(document.querySelectorAll('div')).filter((d) => {
          const span = d.querySelector(':scope > span');
          return (
            d.className.includes('form-group') &&
            span !== null &&
            (span.textContent || '').trim().toLowerCase() === 'status'
          );
        });
        for (const g of groups) {
          const input = g.querySelector('input') as HTMLInputElement | null;
          if (input && /^COMPLETED$/i.test(input.value || '')) return true;
          const sv = g.querySelector('.custom-react-select__single-value');
          if (sv && /^COMPLETED$/i.test((sv.textContent || '').trim())) return true;
        }
        return false;
      },
      undefined,
      { timeout: 2 * EXTRA_LONG_WAIT },
    );

    const bundleText = this.page.getByText(expectedBundleName, { exact: false }).first();
    await expect(bundleText).toBeVisible({ timeout: LONG_WAIT });
  }
}

/** XPath-safe string literal — handles single/double quotes. */
function qstr(s: string): string {
  if (!s.includes("'")) return `'${s}'`;
  if (!s.includes('"')) return `"${s}"`;
  return `concat('${s.split("'").join(`',"'",'`)}')`;
}

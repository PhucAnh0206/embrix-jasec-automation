# jasec-auto — Embrix O2X Automation for Jasec

Playwright automation suite targeting the Jasec Embrix CoreUI tenant
(`https://core-ui.jasec-dev.embrix.org/`). Mirrors the `embrix-auto` structure
and shares the same fixtures, helpers, and component conventions.

## Scope (initial)

- **TC-C01 — Creación de Cuenta residencial prepago** (4 rows: JSC-001..JSC-004)
  per the Congero document _"Energia Prepago - Creación de Cuentas.pdf"_.
  Step-by-step UI flow: CREATE NEW → Account Info → Contact → Address →
  Payment Profile → Billing Profile → CREATE ACCOUNT → CREATE NEW ORDER →
  ADD BUNDLE `B-100000-E` → meter data (Provisioning ID + Lectura Inicial kWh)
  → CREATE → SUBMIT ORDER → REFRESH → verify ELECTRICITY service ACTIVE.

## Setup

```powershell
# 1. Install dependencies (this also runs `playwright install` for browsers)
npm install

# 2. Confirm .env values (already provided for jasec-dev)
type .env

# 3. Run TC-C01 in headed mode (recommended for the demo)
npm run test:tc-c01
```

The first run will execute `auth.setup.ts`, log in once with
`EMBRIX_USER=congeroadmin`, and save the session to
`playwright/.auth/user.json`. Subsequent tests reuse the session.

## Useful scripts

| Script | What it runs |
|--------|--------------|
| `npm run test:setup` | One-shot login + persist session |
| `npm run test:tc-c01` | Run TC-C01 only, headed |
| `npm run test:regression:jasec` | All Jasec regression specs |
| `npm run test:regression:jasec:headed` | Same, headed |
| `npm run test:smoke:jasec` | Smoke health-check |
| `npm run report` | Open last HTML report |

## Test data

Edit `test-data/jasec-prepaid-accounts.data.json` to add more rows or change
inputs. The spec is data-driven — each row generates its own Playwright `test()`.

## Key files

- `pages/customer-hub/customer-management/create-account.page.ts` —
  the new Page Object covering the multi-section Create Account form.
- `pages/customer-hub/order-management/order-management.page.ts` —
  extended with `clickAddBundle`, `selectBundleById`, `addMeterProvisioningData`,
  `clickSubmitOrder`, `clickRefresh`, `verifyElectricityServiceActive`.
- `tests/regression/jasec/tc-c01-prepaid-account-creation.spec.ts` —
  the data-driven TC-C01 spec.

## Inherited from embrix-auto (reusable as-is)

- Auth setup (`tests/auth.setup.ts`), fixtures, page-factory, login page.
- `BasePage`, `TableComponent`, `ReactSelectComponent`, `ToastComponent`.
- Loggers, screenshot helper, timeouts.
- Account-detail page objects (account-info, bills, services) — useful for
  follow-on verification specs.

## Known caveats (selectors not yet verified live)

Because the Create Account form was not available to inspect when the page
object was authored, several selectors use heuristic / multi-strategy
fallbacks. After the first dry run, expect to tighten these in
`create-account.page.ts`:

- React-Select containers are matched by the hidden `<input name="...">`
  inside them — names assumed: `accountCategory`, `customerSegment`,
  `currency`, `accountType`, `paymentMethod`, `paymentTerm`, `country`.
- Plain inputs assumed by `name=`: `customerId`, `legalEntity`,
  `firstName`, `lastName`, `email`, `street`, `state`, `city`,
  `postalCode`, `billingDom`, `sellingCompany`.
- "Use As Billing" role radio: clicked by label text.
- Section panels: matched by header text (e.g. "Create Account Info").

If any selector misses, the failure will be obvious (timeout on a single
field) and easy to fix in one place.

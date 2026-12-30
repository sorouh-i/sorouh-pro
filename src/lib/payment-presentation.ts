type AnyRecord = Record<string, unknown>;

export type PaymentPresentation = {
  destinationName: string;
  destinationType: string;
  destinationLogoUrl: string;
  countryName: string;
  countryCode: string;
  originalCurrency: string;
  originalAmount: number;
  currencyName: string;
  currencySymbol: string;
  currencyLogoUrl: string;
  network: string;
  requestReference: string;
  transferReference: string;
};

const records = (value: unknown): AnyRecord[] =>
  Array.isArray(value) ? value.filter((item): item is AnyRecord => Boolean(item) && typeof item === "object" && !Array.isArray(item)) : [];
const valueOf = (record: AnyRecord | undefined, key: string): unknown => record?.[key];
const stringOf = (value: unknown): string => typeof value === "string" ? value : value == null ? "" : String(value);

/** Resolves display-only payment metadata. Does not return IBANs, wallets, or approval instructions. */
export function paymentPresentation(database: unknown, details: AnyRecord = {}, investor?: AnyRecord): PaymentPresentation {
  const db: AnyRecord = database && typeof database === "object" ? database as AnyRecord : {};
  const bankAccountId = stringOf(details.destinationBankAccountId || details.savedAccountId || details.destinationId);
  const account = records(db.companyBankAccounts).find((item) => item.id === bankAccountId)
    || records(investor?.bankAccounts).find((item) => item.id === bankAccountId);
  const bank = records(db.bankDirectory).find((item) =>
    (details.bankDirectoryId && item.id === details.bankDirectoryId) ||
    (account?.bankDirectoryId && item.id === account.bankDirectoryId) ||
    (details.destinationName && stringOf(item.name).toLowerCase() === stringOf(details.destinationName).toLowerCase())
  );
  const platformName = stringOf(details.destinationPlatformName || details.destinationName);
  const platform = records(db.companyPaymentPlatforms).find((item) => stringOf(item.name).toLowerCase() === platformName.toLowerCase());
  const method = records(db.companyPaymentMethods).find((item) => item.id === details.cryptoOptionId || item.id === details.destinationId);
  const currencyCode = stringOf(details.currency || details.originalCurrency || "SAR").toUpperCase();
  const currency = records(db.supportedCurrencies).find((item) => item.code === currencyCode);
  const countryCode = stringOf(details.bankCountryCode || valueOf(account, "bankCountryCode") || valueOf(bank, "countryCode"));
  const country = records(db.bankDirectoryCountries).find((item) => item.code === countryCode);
  const destinationType = stringOf(details.destinationType || (details.destinationPlatformName ? "platform" : ""));
  const destinationName = stringOf(details.destinationName || details.destinationPlatformName || valueOf(account, "bankName") || valueOf(bank, "name"));
  return {
    destinationName,
    destinationType,
    destinationLogoUrl: stringOf(details.destinationLogoUrl || details.bankLogoUrl || details.destinationPlatformLogoUrl || details.paymentMethodLogoUrl || valueOf(account, "logoUrl") || valueOf(bank, "logoUrl") || valueOf(platform, "logoUrl") || valueOf(method, "logoUrl")),
    countryName: stringOf(details.bankCountryName || valueOf(country, "name")),
    countryCode,
    originalCurrency: currencyCode,
    originalAmount: Number(details.originalAmount) || 0,
    currencyName: stringOf(valueOf(currency, "name") || currencyCode),
    currencySymbol: stringOf(valueOf(currency, "symbol") || currencyCode),
    currencyLogoUrl: stringOf(details.currencyLogoUrl || valueOf(currency, "logoUrl")),
    network: stringOf(details.network || valueOf(method, "network")),
    requestReference: stringOf(details.requestReference),
    transferReference: stringOf(details.transferReference),
  };
}

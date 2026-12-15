/**
 * Jest stand-in for react-native-purchases (mapped in package.json "jest.moduleNameMapper").
 * The real package loads ES modules and native code Jest can't run. Tests spy on these methods.
 */
const noCustomer = { entitlements: { active: {}, all: {} } };

export const PURCHASES_ERROR_CODE = {
  PURCHASE_CANCELLED_ERROR: '1',
  PAYMENT_PENDING_ERROR: '20',
} as const;

export const INTRO_ELIGIBILITY_STATUS = {
  INTRO_ELIGIBILITY_STATUS_UNKNOWN: 0,
  INTRO_ELIGIBILITY_STATUS_INELIGIBLE: 1,
  INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2,
  INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS: 3,
} as const;

const Purchases = {
  configure: (_config: { apiKey: string; appUserID?: string | null }) => {},
  logIn: async (_id: string) => ({ customerInfo: noCustomer, created: false }),
  logOut: async () => noCustomer,
  getCustomerInfo: async () => noCustomer,
  getOfferings: async () => ({ current: null, all: {} }),
  purchasePackage: async (_pkg: unknown) => ({ customerInfo: noCustomer, productIdentifier: '' }),
  restorePurchases: async () => noCustomer,
  checkTrialOrIntroductoryPriceEligibility: async (_ids: string[]) => ({}),
  addCustomerInfoUpdateListener: (_l: unknown) => {},
  removeCustomerInfoUpdateListener: (_l: unknown) => true,
};

export default Purchases;

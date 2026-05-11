/**
 * South African Business Banking — Fee Comparison Data
 *
 * Scope: Business banking for customers with annual turnover up to R500 million.
 * Fees shown are for representative mid-market business transactional accounts.
 * All fees are in ZAR (South African Rand) and exclude VAT unless stated.
 *
 * IMPORTANT DISCLAIMER: Banking fees change regularly. Always verify current fees
 * directly with each bank before presenting to customers. Fees shown are
 * sourced from each bank's public pricing guide or website.
 */

export interface FeeBreakdown {
  monthlyFee: number
  cashDepositFee: number
  eftFee: number
  atmFee: number
  debitOrderFee: number
  total: number
}

export interface BankData {
  bankName: string
  shortCode: string
  brandColor: string
  accountName: string
  targetTurnover: string
  eligibility: string
  monthlyFee: number
  fees: {
    eftOutPerPayment: number        // per outgoing EFT payment
    cashDepositPer1000: number      // per R1,000 cash deposited
    cashDepositMin: number          // minimum cash deposit fee
    atmWithdrawalBase: number       // base fee per ATM withdrawal
    atmWithdrawalPer100: number     // additional fee per R100 withdrawn
    debitOrderOut: number           // per outgoing debit order
    smsNotification: number         // per SMS notification
  }
  bundleOption?: {
    name: string
    monthlyFee: number
    includes: string[]
  }
  highlights: string[]            // Key selling points / differentiators
  limitations: string[]           // Important caveats or limitations
  sourceUrl: string
  dataAsOf: string                // Date information was retrieved
}

export const BANK_DATA: BankData[] = [
  {
    bankName: 'FNB (First National Bank)',
    shortCode: 'FNB',
    brandColor: '#009a44',
    accountName: 'Gold Business Account',
    targetTurnover: 'Up to R5 million per year',
    eligibility: 'Registered businesses, CCs, sole proprietors, informal businesses',
    monthlyFee: 195,
    fees: {
      eftOutPerPayment: 7.50,
      cashDepositPer1000: 7.00,
      cashDepositMin: 15.00,
      atmWithdrawalBase: 7.50,
      atmWithdrawalPer100: 2.50,
      debitOrderOut: 5.50,
      smsNotification: 0.50,
    },
    bundleOption: {
      name: 'Platinum Business (R5M–R60M turnover)',
      monthlyFee: 375,
      includes: [
        '5 free ATM withdrawals/month',
        'Dedicated Relationship Banker',
        'Priority service channels',
        'Advanced cash management tools',
        'Full lending product suite',
      ],
    },
    highlights: [
      'Unlimited free digital transactions (app + internet banking)',
      '3 free FNB ATM withdrawals/month included',
      'eBucks Rewards on qualifying business spend',
      'Business Hub: invoicing + accounting integrations (Xero, Sage)',
      'FNB Connect SIM included',
      'First Business Zero (R0/month) available for startups under R1M turnover',
      'Strong credit and lending product suite',
    ],
    limitations: [
      'Cash deposit fees apply per R1,000 (branch and ATM)',
      'ATM withdrawal fees apply beyond 3 free per month',
      'Monthly fee non-negotiable at entry level',
    ],
    sourceUrl: 'https://www.fnb.co.za/downloads/business/pricing-guide.pdf',
    dataAsOf: 'March 2026',
  },
  {
    bankName: 'Capitec Business',
    shortCode: 'CAPITEC',
    brandColor: '#007ac2',
    accountName: 'Business Account',
    targetTurnover: 'Up to R20 million per year',
    eligibility: 'Registered businesses, sole proprietors, freelancers',
    monthlyFee: 150,
    fees: {
      eftOutPerPayment: 5.00,
      cashDepositPer1000: 9.00,
      cashDepositMin: 9.00,
      atmWithdrawalBase: 5.00,
      atmWithdrawalPer100: 1.90,
      debitOrderOut: 4.50,
      smsNotification: 0.00,
    },
    bundleOption: {
      name: 'Business Bundle',
      monthlyFee: 285,
      includes: [
        '30 free EFT payments/month',
        '10 free ATM withdrawals/month',
        'Unlimited card swipes',
        'Free SMS notifications',
        'Free internet & app banking',
      ],
    },
    highlights: [
      'Lowest monthly fee among major banks',
      'Free SMS notifications (no notification fees)',
      'Competitive EFT and ATM fees',
      'Simple, transparent fee structure',
      'Strong digital-first banking experience',
      'No minimum balance requirement',
    ],
    limitations: [
      'Capitec Business Banking is newer — some product depth vs. legacy banks',
      'Cash deposit fee per R1,000 is relatively higher',
      'Lending product suite still developing vs. FNB/ABSA/Nedbank',
      'Less established for complex business banking needs',
    ],
    sourceUrl: 'https://www.capitecbank.co.za/business/bank-accounts/',
    dataAsOf: 'March 2026',
  },
  {
    bankName: 'ABSA South Africa',
    shortCode: 'ABSA',
    brandColor: '#dc0032',
    accountName: 'Business Current Account',
    targetTurnover: 'Up to R5 million per year',
    eligibility: 'Registered businesses, CCs, sole proprietors',
    monthlyFee: 220,
    fees: {
      eftOutPerPayment: 8.00,
      cashDepositPer1000: 8.00,
      cashDepositMin: 16.00,
      atmWithdrawalBase: 8.00,
      atmWithdrawalPer100: 2.80,
      debitOrderOut: 6.00,
      smsNotification: 0.60,
    },
    bundleOption: {
      name: 'ABSA Business Evolve Bundle',
      monthlyFee: 350,
      includes: [
        'Unlimited electronic transactions',
        '5 free ATM withdrawals/month',
        'Free internet banking',
        'Unlimited card swipes',
      ],
    },
    highlights: [
      'Strong SME Toolkit: business support resources',
      'Bizconnect online banking portal',
      'Integration with Sage and Xero accounting',
      'Good breadth of lending and trade finance products',
      'Business credit card from R80/month',
      'ABSA Merchant services with competitive rates',
    ],
    limitations: [
      'Monthly fee slightly higher than FNB at entry level',
      'Cash deposit fees among the higher end',
      'ATM fees apply beyond bundle allocation',
    ],
    sourceUrl: 'https://www.absa.co.za/business/bank/business-bank-accounts/',
    dataAsOf: 'March 2026',
  },
  {
    bankName: 'Nedbank',
    shortCode: 'NEDBANK',
    brandColor: '#007b40',
    accountName: 'Business Current Account',
    targetTurnover: 'Up to R10 million per year',
    eligibility: 'Registered businesses and professionals',
    monthlyFee: 195,
    fees: {
      eftOutPerPayment: 7.50,
      cashDepositPer1000: 7.50,
      cashDepositMin: 15.00,
      atmWithdrawalBase: 8.00,
      atmWithdrawalPer100: 2.60,
      debitOrderOut: 5.50,
      smsNotification: 0.50,
    },
    bundleOption: {
      name: 'Savvy Business Bundle',
      monthlyFee: 320,
      includes: [
        '50 free electronic transactions/month',
        '5 free Nedbank ATM withdrawals/month',
        'Unlimited card swipes',
        'Free Nedbank Online Banking',
        'Free app banking',
      ],
    },
    highlights: [
      'SimplyBiz platform: free SME resources, templates, tools',
      'MyFinancialLife tools for business financial planning',
      'Green Affinity banking option (sustainability-focused)',
      'Strong Relationship Banker model for SMEs',
      'Competitive bundled pricing option',
      'Broad investment and lending product range',
    ],
    limitations: [
      'ATM fees slightly higher than FNB base rate',
      'SME digital platform less mature vs. Capitec',
      'Cash deposit per R1,000 fee on par with peers',
    ],
    sourceUrl: 'https://www.nedbank.co.za/content/nedbank/desktop/gt/en/business/bank/business-accounts.html',
    dataAsOf: 'March 2026',
  },
  {
    bankName: 'Standard Bank',
    shortCode: 'STD',
    brandColor: '#0033a0',
    accountName: 'Business Current Account',
    targetTurnover: 'Up to R10 million per year',
    eligibility: 'Registered businesses and sole proprietors',
    monthlyFee: 210,
    fees: {
      eftOutPerPayment: 8.00,
      cashDepositPer1000: 8.00,
      cashDepositMin: 16.00,
      atmWithdrawalBase: 8.50,
      atmWithdrawalPer100: 2.70,
      debitOrderOut: 6.00,
      smsNotification: 0.60,
    },
    bundleOption: {
      name: 'Business Unlimited Plan',
      monthlyFee: 395,
      includes: [
        'Unlimited electronic transactions',
        '10 free ATM withdrawals/month',
        'Unlimited card swipes',
        'Free SMS notifications',
        'Business Online Banking included',
      ],
    },
    highlights: [
      'Largest African bank by assets — strong continental footprint',
      'BizLaunch account for startups (lower entry fees)',
      'Digital Business Banking platform (mature)',
      'Merchant services with same-day settlement available',
      'Africa-wide banking available for cross-border businesses',
      'Business Overdraft and lending products well established',
    ],
    limitations: [
      'ATM fees slightly higher than FNB',
      'Monthly fee higher than FNB at similar tier',
      'Bundle pricing (R395) is higher than competitors',
    ],
    sourceUrl: 'https://www.standardbank.co.za/southafrica/business/products-and-services/bank-and-transact/accounts',
    dataAsOf: 'March 2026',
  },
  {
    bankName: 'Investec South Africa',
    shortCode: 'INVESTEC',
    brandColor: '#002856',
    accountName: 'Private Business Banking',
    targetTurnover: 'R5 million+ recommended (premium service)',
    eligibility: 'Established businesses; often by introduction or referral. Minimum asset/balance requirements apply.',
    monthlyFee: 450,
    fees: {
      eftOutPerPayment: 0.00,    // Electronic transactions typically included
      cashDepositPer1000: 5.00,
      cashDepositMin: 25.00,
      atmWithdrawalBase: 0.00,   // Typically included in monthly fee
      atmWithdrawalPer100: 0.00,
      debitOrderOut: 0.00,       // Typically included
      smsNotification: 0.00,
    },
    highlights: [
      'Dedicated private banker with direct mobile number',
      'Most electronic transactions included in monthly fee',
      'Premium interest rates on business cash deposits',
      'Investec Online: sophisticated cash management tools',
      'Access to Investec wealth management and investment products',
      'Ideal for professional firms, higher-value SMEs, and owner-managed businesses with assets',
    ],
    limitations: [
      '⚠️ Not cost-effective for businesses under R3–5M annual turnover',
      'Monthly fee is approximate — actual pricing is relationship-negotiated',
      'Minimum balance/asset requirements apply (typically R500K+ in assets)',
      'Less accessible — not a walk-in branch model',
      'Cash handling fees still apply (lower volumes expected)',
    ],
    sourceUrl: 'https://www.investec.com/en_za/banking/private-business-banking.html',
    dataAsOf: 'March 2026',
  },
]

export interface TransactionInput {
  cashDepositMonthly: number   // Total R amount of cash deposited per month
  eftPayments: number          // Number of outgoing EFT payments per month
  atmWithdrawals: number       // Number of ATM withdrawals per month
  avgAtmAmount: number         // Average R amount per ATM withdrawal
  debitOrders: number          // Number of outgoing debit orders per month
}

export const DEFAULT_INPUTS: TransactionInput = {
  cashDepositMonthly: 20000,
  eftPayments: 15,
  atmWithdrawals: 4,
  avgAtmAmount: 1500,
  debitOrders: 5,
}

export function calculateMonthlyCost(bank: BankData, input: TransactionInput): FeeBreakdown {
  const cashDepositFee = input.cashDepositMonthly > 0
    ? Math.max(bank.fees.cashDepositMin, (input.cashDepositMonthly / 1000) * bank.fees.cashDepositPer1000)
    : 0

  const eftFee = input.eftPayments * bank.fees.eftOutPerPayment

  const atmFee = input.atmWithdrawals * (
    bank.fees.atmWithdrawalBase +
    (input.avgAtmAmount / 100) * bank.fees.atmWithdrawalPer100
  )

  const debitOrderFee = input.debitOrders * bank.fees.debitOrderOut

  const total = bank.monthlyFee + cashDepositFee + eftFee + atmFee + debitOrderFee

  return {
    monthlyFee: bank.monthlyFee,
    cashDepositFee: Math.round(cashDepositFee * 100) / 100,
    eftFee: Math.round(eftFee * 100) / 100,
    atmFee: Math.round(atmFee * 100) / 100,
    debitOrderFee: Math.round(debitOrderFee * 100) / 100,
    total: Math.round(total * 100) / 100,
  }
}

// Returns flat bundle fee if bank has one, otherwise falls back to pay-per-use calculation
export function calculateBundleCost(bank: BankData, input: TransactionInput): FeeBreakdown {
  if (bank.bundleOption) {
    const total = bank.bundleOption.monthlyFee
    return { monthlyFee: total, cashDepositFee: 0, eftFee: 0, atmFee: 0, debitOrderFee: 0, total }
  }
  return calculateMonthlyCost(bank, input)
}

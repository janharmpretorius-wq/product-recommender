// ─── Credit Assessment Scorecard — Mock Data ─────────────────────────────────
// All data is illustrative. In production, replace MOCK_ASSESSMENTS lookup
// with a real API call inside runAssessment().

export type Decision = 'APPROVE' | 'REFER' | 'DECLINE'
export type ScoreBand = 'A' | 'B' | 'C' | 'D' | 'E'
export type PolicyResult = 'PASS' | 'FAIL' | 'WARN'
export type PaymentHistory = 'Excellent' | 'Good' | 'Fair' | 'Poor'

export interface PolicyRule {
  ruleId: string
  ruleName: string
  result: PolicyResult
  customerMessage: string          // plain English for the customer conversation
  frontlineNote: string            // internal note, not shared with customer
}

export interface OwnerAccount {
  type: string
  balance: number
  status: 'Current' | 'Late' | 'Default' | 'Paid Up'
  lateMonths?: number
}

export interface OwnerBureau {
  ownerName: string
  ownerRole: string
  idNumberMasked: string
  creditScore: number              // 0–999
  scoreBand: string                // 'Excellent (800–999)' etc
  adverseListings: number
  judgments: number
  paymentHistory: PaymentHistory
  debtToIncomeRatio: number        // percentage
  monthsInCredit: number
  activeAccounts: number
  accounts: OwnerAccount[]
  deceasedFlag: boolean
  fraudFlag: boolean
  sequestrationFlag: boolean
}

export interface ProductDecision {
  productName: string
  productCode: string
  requestedAmount: number
  decision: Decision
  approvedAmount?: number
  interestRate?: string            // e.g. 'Prime + 3.5%'
  term?: string                    // e.g. '60 months'
  instalment?: string              // e.g. '~R4,285/mo'
  customerFriendlyReasons: string[]
  whatToImprove?: string[]
  rateNumeric?: number     // annual rate as decimal, e.g. 0.1525 = Prime+3.5% @ 11.75% prime
  termMonths?: number      // loan term in months (instalment products)
  isRevolving?: boolean    // true for overdraft / credit-card (interest-only calc)
}

export interface CreditAssessmentResult {
  assessmentId: string
  assessmentDate: string
  businessName: string
  registrationNumber: string
  industry: string
  turnover: string
  businessAge: string
  overallDecision: Decision
  overallScore: number             // 0–1000
  scoreBand: ScoreBand
  scoreBandLabel: string
  policyRules: PolicyRule[]
  owners: OwnerBureau[]
  productDecisions: ProductDecision[]
  customerSummary: string          // paragraph for the frontline to read/adapt to customer
  frontlineSummary: string         // internal context for the banker
  conversationStarters: string[]
  reapplicationGuidance?: string   // populated for declines
}

export interface ScenarioOption {
  id: string
  businessName: string
  industry: string
  overallDecision: Decision
  label: string                    // for dropdown display
}

// ─── Scenario Dropdown List ───────────────────────────────────────────────────
export const SCENARIO_LIST: ScenarioOption[] = [
  { id: 'thabo-hardware',      businessName: "Thabo's Hardware & Tools CC",       industry: 'Retail & Wholesale',           overallDecision: 'APPROVE',  label: "✅ Thabo's Hardware & Tools CC — Approved" },
  { id: 'sunrise-produce',     businessName: 'Sunrise Fresh Produce (Pty) Ltd',   industry: 'Food & Beverage',              overallDecision: 'REFER',    label: "⚠️ Sunrise Fresh Produce (Pty) Ltd — Referred" },
  { id: 'nomsa-boutique',      businessName: "Nomsa's Fashion Boutique CC",        industry: 'Retail & Wholesale',           overallDecision: 'DECLINE',  label: "❌ Nomsa's Fashion Boutique CC — Declined (Business Rescue)" },
  { id: 'techstart',           businessName: 'TechStart Solutions (Pty) Ltd',      industry: 'IT & Technology',              overallDecision: 'DECLINE',  label: '❌ TechStart Solutions (Pty) Ltd — Declined (New Business)' },
  { id: 'metro-property',      businessName: 'Metro Property Holdings CC',         industry: 'Property & Real Estate',       overallDecision: 'REFER',    label: '⚠️ Metro Property Holdings CC — Partial / Mixed Result' },
  { id: 'african-spice',       businessName: 'African Spice Trading (Pty) Ltd',    industry: 'Import & Export / Trade',      overallDecision: 'APPROVE',  label: '✅ African Spice Trading (Pty) Ltd — Approved (Property Finance)' },
  { id: 'bright-future',       businessName: 'Bright Future Academy CC',           industry: 'Education & Training',         overallDecision: 'DECLINE',  label: '❌ Bright Future Academy CC — Declined (Score / Bureau)' },
  { id: 'cape-coast',          businessName: 'Cape Coast Construction CC',         industry: 'Construction & Civil Engineering', overallDecision: 'REFER', label: '⚠️ Cape Coast Construction CC — Referred (Industry Risk)' },
  { id: 'limpopo-logistics',   businessName: 'Limpopo Logistics (Pty) Ltd',        industry: 'Automotive & Transport',       overallDecision: 'APPROVE',  label: '✅ Limpopo Logistics (Pty) Ltd — Approved (Multi-product, 3 owners)' },
  { id: 'rainbow-retail',      businessName: 'Rainbow Retail Group CC',            industry: 'Retail & Wholesale',           overallDecision: 'DECLINE',  label: '❌ Rainbow Retail Group CC — Declined (Fraud Indicator)' },
]

// ─── Helper ───────────────────────────────────────────────────────────────────
function fmt(n: number): string {
  return 'R ' + n.toLocaleString('en-ZA')
}

// ─── Mock Assessments ─────────────────────────────────────────────────────────
export const MOCK_ASSESSMENTS: Record<string, CreditAssessmentResult> = {

  // ── 1. Thabo's Hardware ─ APPROVED ──────────────────────────────────────────
  'thabo-hardware': {
    assessmentId: 'CA-2026-0001',
    assessmentDate: '9 April 2026',
    businessName: "Thabo's Hardware & Tools CC",
    registrationNumber: '2018/123456/23',
    industry: 'Retail & Wholesale',
    turnover: 'R3.5 million p.a.',
    businessAge: '42 months (3.5 years)',
    overallDecision: 'APPROVE',
    overallScore: 742,
    scoreBand: 'B',
    scoreBandLabel: 'Band B — Good',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',      result: 'PASS', customerMessage: 'Your business is registered and in good standing.',                                  frontlineNote: 'CIPC status confirmed active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',            result: 'PASS', customerMessage: 'No business rescue proceedings on record.',                                          frontlineNote: 'Confirmed — no rescue practitioner listed.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',        result: 'PASS', customerMessage: 'No fraud indicators detected on the business or its owners.',                        frontlineNote: 'Clean on all FNB fraud systems.' },
      { ruleId: 'P04', ruleName: 'No Active Sequestration or Liquidation', result: 'PASS', customerMessage: 'The business is not under sequestration or liquidation.',                      frontlineNote: 'CIPC liquidation register: clear.' },
      { ruleId: 'P05', ruleName: 'Owner — Not Deceased (Thabo Nkosi)', result: 'PASS', customerMessage: 'All owner identity checks have passed successfully.',                              frontlineNote: 'Home Affairs death register: clear.' },
      { ruleId: 'P06', ruleName: 'Identity Verified (FICA)',           result: 'PASS', customerMessage: 'All identity and FICA requirements have been met.',                                 frontlineNote: 'FICA docs on file — verified.' },
    ],
    owners: [
      {
        ownerName: 'Thabo Nkosi', ownerRole: 'Sole Director', idNumberMasked: '790101 **** 08 7',
        creditScore: 720, scoreBand: 'Good (670–749)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Excellent', debtToIncomeRatio: 28, monthsInCredit: 84, activeAccounts: 4,
        accounts: [
          { type: 'Home Loan', balance: 1200000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 180000, status: 'Current' },
          { type: 'Credit Card', balance: 25000, status: 'Current' },
          { type: 'Store Card', balance: 8000, status: 'Late', lateMonths: 1 },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 200000, decision: 'APPROVE',
        approvedAmount: 200000, interestRate: 'Prime + 3.5%', term: '60 months', instalment: '~R4,285/mo',
        rateNumeric: 0.1525, termMonths: 60,
        customerFriendlyReasons: ['Strong 3.5-year trading history supports repayment capacity.', 'Cash flow comfortably covers the monthly instalment.', 'Clean credit bureau record for the business owner.'],
      },
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 50000, decision: 'APPROVE',
        approvedAmount: 50000, interestRate: 'Prime + 4.0%', rateNumeric: 0.1575, isRevolving: true,
        customerFriendlyReasons: ['Overdraft approved as a working capital safety net.', 'Account conduct on existing FNB accounts is excellent.'],
      },
    ],
    customerSummary: "Great news for Thabo's Hardware! Your business has qualified for both credit facilities you applied for. Your 3.5 years of solid trading, healthy cash flow and clean credit history have all contributed to this positive outcome. The Term Loan of R200,000 is approved in full at Prime + 3.5%, and your R50,000 Overdraft is also approved as a working capital facility.",
    frontlineSummary: "Strong application — Band B score of 742. No policy fails. Single owner with a 720 bureau score and 28% DTI. Business age and turnover well within appetite. Both products approved at full requested amounts. Good opportunity to cross-sell Merchant, eWallet and Business Savings.",
    conversationStarters: [
      "Congratulate Thabo on his approval — both facilities came through in full.",
      "Walk him through the Term Loan instalment (R4,285/mo) and confirm it fits his cash flow.",
      "Introduce the Overdraft as a buffer for month-end cash flow pressure.",
      "Explore cross-sell: Merchant device for hardware store card payments, and FNB eWallet for casual staff payments.",
    ],
  },

  // ── 2. Sunrise Fresh Produce ─ REFER ────────────────────────────────────────
  'sunrise-produce': {
    assessmentId: 'CA-2026-0002',
    assessmentDate: '9 April 2026',
    businessName: 'Sunrise Fresh Produce (Pty) Ltd',
    registrationNumber: '2024/056789/07',
    industry: 'Food & Beverage',
    turnover: 'R8 million p.a.',
    businessAge: '18 months',
    overallDecision: 'REFER',
    overallScore: 548,
    scoreBand: 'C',
    scoreBandLabel: 'Band C — Refer for Review',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',           result: 'PASS', customerMessage: 'Your business registration is confirmed and active.',                      frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',                 result: 'PASS', customerMessage: 'No business rescue proceedings detected.',                                frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',             result: 'PASS', customerMessage: 'No fraud indicators on the business or its owners.',                       frontlineNote: 'Clean.' },
      { ruleId: 'P04', ruleName: 'No Sequestration or Liquidation',        result: 'PASS', customerMessage: 'The business is not under any insolvency proceedings.',                   frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner 1 — Not Deceased (Sipho Ndlovu)', result: 'PASS', customerMessage: 'Identity checks passed for all owners.',                                  frontlineNote: 'Clear.' },
      { ruleId: 'P06', ruleName: 'Owner 2 — Not Deceased (Priya Patel)',  result: 'PASS', customerMessage: 'Identity checks passed for all owners.',                                  frontlineNote: 'Clear.' },
      { ruleId: 'P07', ruleName: 'Minimum Business Age (12 months)',       result: 'WARN', customerMessage: 'Your business meets the minimum trading period, but is relatively new at 18 months.', frontlineNote: 'Business age 18 months — within policy but flagged as elevated risk by scorecard.' },
    ],
    owners: [
      {
        ownerName: 'Sipho Ndlovu', ownerRole: 'Director', idNumberMasked: '820315 **** 08 3',
        creditScore: 680, scoreBand: 'Good (650–699)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 35, monthsInCredit: 60, activeAccounts: 3,
        accounts: [
          { type: 'Vehicle Finance', balance: 220000, status: 'Current' },
          { type: 'Credit Card', balance: 18000, status: 'Current' },
          { type: 'Personal Loan', balance: 45000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Priya Patel', ownerRole: 'Director', idNumberMasked: '880922 **** 08 6',
        creditScore: 620, scoreBand: 'Fair (600–649)',
        adverseListings: 1, judgments: 0,
        paymentHistory: 'Fair', debtToIncomeRatio: 42, monthsInCredit: 48, activeAccounts: 3,
        accounts: [
          { type: 'Store Card', balance: 5000, status: 'Late', lateMonths: 2 },
          { type: 'Credit Card', balance: 22000, status: 'Current' },
          { type: 'Personal Loan', balance: 60000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 100000, decision: 'REFER',
        customerFriendlyReasons: ['The business is only 18 months old — we prefer a slightly longer track record for this facility.', 'One of the business owners has a recent late payment on their personal credit.', 'The fresh produce industry carries some additional risk due to seasonal cash flow patterns.'],
        whatToImprove: ['Allow 6 more months of trading to strengthen the business track record.', 'Clear the outstanding late payment on Owner 2\'s personal credit profile.'],
      },
      {
        productName: 'Business Credit Card', productCode: 'credit-card',
        requestedAmount: 30000, decision: 'REFER',
        customerFriendlyReasons: ['Credit card facility referred for the same reasons as the overdraft.', 'A shorter review may be needed compared to the overdraft.'],
        whatToImprove: ['Resolve Owner 2 adverse listing to strengthen the application.'],
      },
    ],
    customerSummary: "Thank you for your application, Sunrise Fresh Produce. Your application has been referred to our credit team for a manual review. All your business compliance checks have passed. The referral is mainly due to your business being 18 months old — we typically look for a slightly longer track record — and a minor credit concern on one of the owner profiles. A credit analyst will review your file and will be in touch within 2–3 business days.",
    frontlineSummary: "Band C score of 548 — within refer band. All policy rules pass with one WARN on business age (18 months). Owner 1 is acceptable (680 score, clean), but Owner 2 has a 620 score and 1 adverse listing with 42% DTI. Industry (fresh produce) carries supply chain and seasonal risk. Both products referred. Expect a possible conditional approval with reduced limits after manual review.",
    conversationStarters: [
      "Reassure the customer — a referral is not a decline. It simply means a credit specialist will review their file.",
      "Explain that the referral is mainly due to business age and one bureau note on Owner 2's profile.",
      "Set expectations: 2–3 business day turnaround for the manual review.",
      "Suggest they gather 3–6 months of business bank statements to support the review.",
    ],
  },

  // ── 3. Nomsa's Fashion Boutique ─ DECLINE (Business Rescue) ─────────────────
  'nomsa-boutique': {
    assessmentId: 'CA-2026-0003',
    assessmentDate: '9 April 2026',
    businessName: "Nomsa's Fashion Boutique CC",
    registrationNumber: '2020/234567/23',
    industry: 'Retail & Wholesale',
    turnover: 'R1.8 million p.a.',
    businessAge: '36 months (3 years)',
    overallDecision: 'DECLINE',
    overallScore: 0,
    scoreBand: 'E',
    scoreBandLabel: 'Band E — Policy Stop (Not Scored)',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',  result: 'PASS', customerMessage: 'Business registration is active.',                                                                    frontlineNote: 'CIPC confirmed active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',        result: 'FAIL', customerMessage: 'Our records show that this business is currently under Business Rescue proceedings. Unfortunately, we are unable to extend new credit facilities while Business Rescue is active.', frontlineNote: 'CIPC Business Rescue Practitioner (BRP) appointed: M. Van der Merwe. Date of appointment: January 2026. This is a hard-stop policy rule — no further assessment required.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',    result: 'PASS', customerMessage: 'No fraud indicators detected.',                                                                       frontlineNote: 'Clear.' },
    ],
    owners: [
      {
        ownerName: 'Nomsa Dlamini', ownerRole: 'Member', idNumberMasked: '850714 **** 08 5',
        creditScore: 680, scoreBand: 'Good (650–699)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 38, monthsInCredit: 72, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 850000, status: 'Current' },
          { type: 'Credit Card', balance: 15000, status: 'Current' },
          { type: 'Personal Loan', balance: 30000, status: 'Late', lateMonths: 1 },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 150000, decision: 'DECLINE',
        customerFriendlyReasons: ['This business is currently under Business Rescue. New credit cannot be extended during this period.'],
        whatToImprove: ['Successfully conclude the Business Rescue proceedings.', 'Once Business Rescue is finalised, the business can reapply for credit.', 'A letter from the Business Rescue Practitioner confirming conclusion of proceedings will be required.'],
      },
      {
        productName: 'Business Credit Card', productCode: 'credit-card',
        requestedAmount: 20000, decision: 'DECLINE',
        customerFriendlyReasons: ['Credit card cannot be issued while the business is under Business Rescue.'],
        whatToImprove: ['Reapply once Business Rescue is concluded.'],
      },
    ],
    customerSummary: "We understand that this is a challenging period for your business, Nomsa. Unfortunately, while a business is under Business Rescue proceedings, we are not able to extend any new credit facilities. This is a standard banking policy that protects both the business and FNB during the restructuring period. Once the Business Rescue is successfully concluded, we would encourage you to reapply, and we would be happy to review your application at that time.",
    frontlineSummary: "Hard policy stop — Business Rescue active (appointed January 2026). No scoring performed. All other owner details are acceptable (680 bureau score, clean). The application cannot proceed under any circumstances while Business Rescue is active. Be empathetic — this is often a stressful situation for the business owner. Focus on what they can do next.",
    conversationStarters: [
      "Approach this conversation with empathy — Business Rescue is a stressful situation.",
      "Clearly but kindly explain that the decline is due to an active Business Rescue — it is a standard policy, not a personal judgement.",
      "Ask the customer if they know the current status of the rescue proceedings.",
      "Offer to revisit the application once the rescue is concluded — make a note to follow up with the customer in 3–6 months.",
    ],
    reapplicationGuidance: "The business should work with their Business Rescue Practitioner (BRP) to conclude proceedings. Once a Section 132 completion certificate is issued, Nomsa can reapply for credit. At that point, a new application will be assessed on the business's current trading position and owner bureau profiles.",
  },

  // ── 4. TechStart Solutions ─ DECLINE (New Business / Score) ─────────────────
  'techstart': {
    assessmentId: 'CA-2026-0004',
    assessmentDate: '9 April 2026',
    businessName: 'TechStart Solutions (Pty) Ltd',
    registrationNumber: '2025/112233/07',
    industry: 'IT & Technology',
    turnover: 'R800,000 p.a.',
    businessAge: '8 months',
    overallDecision: 'DECLINE',
    overallScore: 312,
    scoreBand: 'E',
    scoreBandLabel: 'Band E — High Risk',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',      result: 'PASS', customerMessage: 'Business registration is confirmed and active.',                                         frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',            result: 'PASS', customerMessage: 'No business rescue proceedings on record.',                                             frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',        result: 'PASS', customerMessage: 'No fraud indicators detected.',                                                         frontlineNote: 'Clean.' },
      { ruleId: 'P04', ruleName: 'Minimum Business Age (12 months)',  result: 'FAIL', customerMessage: 'Your business has been trading for 8 months. We require a minimum of 12 months of trading history for most credit products.', frontlineNote: 'Hard stop for term loan. Overdraft minimum is also 12 months for this product tier. Business is below threshold.' },
      { ruleId: 'P05', ruleName: 'Owner — Not Deceased (Kagiso Mokoena)', result: 'PASS', customerMessage: 'Identity checks passed.',                                                          frontlineNote: 'Clear.' },
    ],
    owners: [
      {
        ownerName: 'Kagiso Mokoena', ownerRole: 'Director', idNumberMasked: '920830 **** 08 2',
        creditScore: 540, scoreBand: 'Fair (500–579)',
        adverseListings: 2, judgments: 1,
        paymentHistory: 'Poor', debtToIncomeRatio: 61, monthsInCredit: 36, activeAccounts: 4,
        accounts: [
          { type: 'Personal Loan', balance: 80000, status: 'Default' },
          { type: 'Credit Card', balance: 28000, status: 'Late', lateMonths: 3 },
          { type: 'Vehicle Finance', balance: 120000, status: 'Current' },
          { type: 'Store Card', balance: 4500, status: 'Default' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 500000, decision: 'DECLINE',
        customerFriendlyReasons: [
          'The business has only been trading for 8 months. We require at least 12 months of trading history.',
          'The requested amount of R500,000 is high relative to the current annual turnover of R800,000.',
          'The owner\'s personal credit profile shows some missed payments that need to be resolved.',
        ],
        whatToImprove: [
          'Continue trading for at least 4 more months to meet the 12-month minimum.',
          'Work on resolving the personal adverse credit listings and missed payments.',
          'Build up the business turnover before reapplying for a large loan.',
          'Consider starting with a smaller facility (e.g. Business Credit Card or Overdraft) once the 12-month milestone is reached.',
        ],
      },
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 50000, decision: 'DECLINE',
        customerFriendlyReasons: [
          'Overdraft also requires a minimum of 12 months of business trading.',
          'The owner\'s bureau profile makes it difficult to approve at this stage.',
        ],
        whatToImprove: ['Reapply in 4 months once the 12-month trading threshold is met.'],
      },
    ],
    customerSummary: "Thank you for your application, TechStart Solutions. We have reviewed your application carefully, and unfortunately we are not able to approve the credit facilities at this time. The main reasons are that your business is 8 months old — we require a minimum of 12 months of trading history — and there are some personal credit matters on the director's profile that need attention. The good news is that these are things you can work on, and we'd encourage you to reapply in a few months.",
    frontlineSummary: "Band E score (312). Two concurrent decline drivers: (1) Business age 8 months — hard stop at 12 months minimum. (2) Owner bureau is poor — 540 score, 2 adverse listings, 1 judgment, 61% DTI, 3 months late on credit card. Both factors would need to improve before any credit can be considered. Refer customer to a Business Banker who can help them build their banking profile over the next 6 months.",
    conversationStarters: [
      "Be direct but encouraging — explain that the decline is mainly a timing issue.",
      "Highlight the 12-month milestone as a clear, achievable target.",
      "Gently raise the personal credit concerns — frame it as 'something to work on together'.",
      "Offer to set up a Business Profile account now (no credit) and schedule a follow-up review in 4 months.",
    ],
    reapplicationGuidance: "Kagiso should focus on two things: (1) Reaching 12 months of business trading, and (2) resolving the adverse listings and missed payments on his personal credit profile. Paying the defaulted personal loan and credit card arrears should be a priority. Reapplication in 4–6 months is recommended.",
  },

  // ── 5. Metro Property Holdings ─ MIXED (Refer / Approve / Decline) ──────────
  'metro-property': {
    assessmentId: 'CA-2026-0005',
    assessmentDate: '9 April 2026',
    businessName: 'Metro Property Holdings CC',
    registrationNumber: '2019/345678/23',
    industry: 'Property & Real Estate',
    turnover: 'R5 million p.a.',
    businessAge: '60 months (5 years)',
    overallDecision: 'REFER',
    overallScore: 612,
    scoreBand: 'C',
    scoreBandLabel: 'Band C — Mixed Result',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',          result: 'PASS', customerMessage: 'Business registration confirmed and active.',                      frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',                result: 'PASS', customerMessage: 'No rescue proceedings.',                                          frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',            result: 'PASS', customerMessage: 'No fraud indicators detected.',                                   frontlineNote: 'Clean.' },
      { ruleId: 'P04', ruleName: 'No Sequestration or Liquidation',       result: 'PASS', customerMessage: 'No insolvency proceedings.',                                      frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner 1 — Not Deceased (Andre van Wyk)', result: 'PASS', customerMessage: 'All owner identity checks passed.',                              frontlineNote: 'Clear.' },
      { ruleId: 'P06', ruleName: 'Owner 2 — Not Deceased (Fatima Osman)', result: 'PASS', customerMessage: 'All owner identity checks passed.',                               frontlineNote: 'Clear.' },
    ],
    owners: [
      {
        ownerName: 'Andre van Wyk', ownerRole: 'Managing Member', idNumberMasked: '750210 **** 08 1',
        creditScore: 740, scoreBand: 'Good (700–769)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 44, monthsInCredit: 120, activeAccounts: 5,
        accounts: [
          { type: 'Home Loan', balance: 1800000, status: 'Current' },
          { type: 'Investment Property Loan', balance: 1200000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 290000, status: 'Current' },
          { type: 'Credit Card', balance: 35000, status: 'Current' },
          { type: 'Overdraft', balance: 20000, status: 'Late', lateMonths: 1 },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Fatima Osman', ownerRole: 'Member', idNumberMasked: '800507 **** 08 4',
        creditScore: 680, scoreBand: 'Good (650–699)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Excellent', debtToIncomeRatio: 30, monthsInCredit: 96, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 950000, status: 'Current' },
          { type: 'Credit Card', balance: 12000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 180000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 75000, decision: 'APPROVE',
        approvedAmount: 75000, interestRate: 'Prime + 3.75%', rateNumeric: 0.155, isRevolving: true,
        customerFriendlyReasons: ['Business cash flow and trading history support the overdraft.', 'Both owners have acceptable bureau profiles for this facility.'],
      },
      {
        productName: 'Commercial Property Finance', productCode: 'property-finance',
        requestedAmount: 3000000, decision: 'REFER',
        customerFriendlyReasons: [
          'The R3 million property finance application is within appetite, but requires additional assessment by our commercial property team.',
          'The combined existing debt of the owners is high — a detailed affordability assessment is needed.',
          'Property valuations and full financial statements will be required before a final decision.',
        ],
        whatToImprove: ['Provide 3 years of audited financial statements for the business.', 'Provide a property valuation report for the security property.'],
      },
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 1000000, decision: 'DECLINE',
        customerFriendlyReasons: [
          'The Term Loan cannot be approved at this stage — the combined debt obligations of both owners already exceed our preferred threshold.',
          'A R1 million unsecured term loan on top of existing property and vehicle commitments is not affordable at current levels.',
        ],
        whatToImprove: ['Reduce existing personal debt load before reapplying for the term loan.', 'Consider restructuring existing debt to reduce monthly obligations.'],
      },
    ],
    customerSummary: "Metro Property Holdings, here is the outcome of your credit application. Your R75,000 Overdraft has been approved — great news for your day-to-day working capital needs. Your Commercial Property Finance application has been referred to our commercial property team for a more detailed assessment, and they will be in touch within 5 business days. Unfortunately, the R1 million Business Term Loan cannot be approved at this time, mainly because the combined debt commitments of both directors are already at a high level.",
    frontlineSummary: "Mixed result — Band C score (612). All policies pass. Owner 1 (Andre) has high existing debt (44% DTI) including investment property. Owner 2 (Fatima) is clean. Overdraft approved in full. Property Finance referred to commercial team (correct escalation — standard for deals > R2M). Term Loan declined on affordability grounds — existing debt load is too high relative to business turnover.",
    conversationStarters: [
      "Lead with the positive: the Overdraft is approved in full.",
      "Explain the Property Finance refer — it's a standard process for deals of this size, not a negative signal.",
      "Be candid about the Term Loan decline: the combined personal debt of both directors is too high at this stage.",
      "Suggest they speak to a Business Banker about a debt consolidation review before reapplying for the term loan.",
    ],
    reapplicationGuidance: "Andre and Fatima should focus on reducing their combined personal debt exposure. Once the DTI ratio improves (particularly Andre's at 44%), a reapplication for the term loan would be considered. The property finance is in the best position — the commercial team referral is a pathway to approval.",
  },

  // ── 6. African Spice Trading ─ APPROVED (Property Finance + Asset Finance) ──
  'african-spice': {
    assessmentId: 'CA-2026-0006',
    assessmentDate: '9 April 2026',
    businessName: 'African Spice Trading (Pty) Ltd',
    registrationNumber: '2017/078901/07',
    industry: 'Import & Export / Trade',
    turnover: 'R12 million p.a.',
    businessAge: '84 months (7 years)',
    overallDecision: 'APPROVE',
    overallScore: 810,
    scoreBand: 'A',
    scoreBandLabel: 'Band A — Excellent',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',        result: 'PASS', customerMessage: 'Business registration confirmed and in good standing.',           frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',              result: 'PASS', customerMessage: 'No rescue proceedings.',                                         frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',          result: 'PASS', customerMessage: 'No fraud indicators detected.',                                  frontlineNote: 'Clean across all systems.' },
      { ruleId: 'P04', ruleName: 'No Sequestration or Liquidation',     result: 'PASS', customerMessage: 'No insolvency proceedings on record.',                           frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner — Not Deceased (Yasmin Moosa)', result: 'PASS', customerMessage: 'All identity checks passed.',                                   frontlineNote: 'Clear.' },
      { ruleId: 'P06', ruleName: 'Identity Verified (FICA)',             result: 'PASS', customerMessage: 'All FICA requirements are fully met.',                           frontlineNote: 'FICA on file — fully compliant.' },
    ],
    owners: [
      {
        ownerName: 'Yasmin Moosa', ownerRole: 'Sole Director', idNumberMasked: '710418 **** 08 1',
        creditScore: 800, scoreBand: 'Excellent (800–999)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Excellent', debtToIncomeRatio: 22, monthsInCredit: 180, activeAccounts: 4,
        accounts: [
          { type: 'Home Loan', balance: 1500000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 380000, status: 'Current' },
          { type: 'Credit Card', balance: 45000, status: 'Current' },
          { type: 'Business Overdraft', balance: 100000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Commercial Property Finance', productCode: 'property-finance',
        requestedAmount: 4000000, decision: 'APPROVE',
        approvedAmount: 4000000, interestRate: 'Prime + 1.5%', term: '240 months (20 years)', instalment: '~R35,200/mo',
        rateNumeric: 0.1325, termMonths: 240,
        customerFriendlyReasons: [
          'Excellent 7-year trading history with consistent turnover growth.',
          'Strong owner bureau profile — 800 credit score, zero adverse listings.',
          'Business cash flow comfortably supports the monthly bond repayment.',
          'The security property valuation supports the loan amount.',
        ],
      },
      {
        productName: 'Business Asset Finance', productCode: 'asset-finance',
        requestedAmount: 800000, decision: 'APPROVE',
        approvedAmount: 800000, interestRate: 'Prime + 2.5%', term: '60 months', instalment: '~R17,600/mo',
        rateNumeric: 0.1425, termMonths: 60,
        customerFriendlyReasons: [
          'Asset Finance approved at full amount for the import/export equipment.',
          'The business turnover and cash flow support both the property bond and this instalment.',
        ],
      },
    ],
    customerSummary: "Excellent news for African Spice Trading! Both your Commercial Property Finance of R4,000,000 and your Asset Finance of R800,000 have been approved in full. Your 7-year track record, strong business cash flow and excellent personal credit profile have resulted in our best rates — Prime + 1.5% on the property finance and Prime + 2.5% on the asset finance. We look forward to supporting your business growth.",
    frontlineSummary: "Band A score — 810. Exemplary application. Single owner, 800 bureau score, 22% DTI, 15 years of credit history. Business turnover R12M, 7 years trading. Both products approved at full amount with preferential rates. Significant cross-sell opportunity: FNB Trade Finance, FX Solutions, Business Savings/Money Market.",
    conversationStarters: [
      "Lead with a warm congratulation — both facilities approved at FNB's most competitive rates.",
      "Walk Yasmin through the combined monthly commitment (R35,200 + R17,600 = ~R52,800/mo) and confirm it's within budget.",
      "Explore FNB Trade Finance — ideal for import/export business with international payments.",
      "Introduce FX Forward Exchange Contracts to help manage currency risk on import/export transactions.",
    ],
  },

  // ── 7. Bright Future Academy ─ DECLINE (Score / Bureau) ─────────────────────
  'bright-future': {
    assessmentId: 'CA-2026-0007',
    assessmentDate: '9 April 2026',
    businessName: 'Bright Future Academy CC',
    registrationNumber: '2021/456789/23',
    industry: 'Education & Training',
    turnover: 'R2 million p.a.',
    businessAge: '36 months (3 years)',
    overallDecision: 'DECLINE',
    overallScore: 390,
    scoreBand: 'D',
    scoreBandLabel: 'Band D — High Risk',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',      result: 'PASS', customerMessage: 'Business registration is active.',                                   frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',            result: 'PASS', customerMessage: 'No business rescue proceedings.',                                   frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',        result: 'PASS', customerMessage: 'No fraud indicators detected.',                                     frontlineNote: 'Clean.' },
      { ruleId: 'P04', ruleName: 'No Sequestration or Liquidation',   result: 'PASS', customerMessage: 'No insolvency proceedings.',                                       frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner — Not Deceased (Bongani Zulu)', result: 'PASS', customerMessage: 'Identity verification passed.',                                   frontlineNote: 'Clear.' },
    ],
    owners: [
      {
        ownerName: 'Bongani Zulu', ownerRole: 'Member', idNumberMasked: '830619 **** 08 9',
        creditScore: 540, scoreBand: 'Fair (500–579)',
        adverseListings: 3, judgments: 0,
        paymentHistory: 'Poor', debtToIncomeRatio: 68, monthsInCredit: 48, activeAccounts: 5,
        accounts: [
          { type: 'Personal Loan', balance: 95000, status: 'Late', lateMonths: 4 },
          { type: 'Credit Card 1', balance: 32000, status: 'Late', lateMonths: 2 },
          { type: 'Credit Card 2', balance: 18000, status: 'Default' },
          { type: 'Store Card', balance: 6000, status: 'Late', lateMonths: 1 },
          { type: 'Vehicle Finance', balance: 195000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 300000, decision: 'DECLINE',
        customerFriendlyReasons: [
          'The business owner\'s personal credit profile shows several overdue accounts, making it difficult to approve new credit at this time.',
          'Monthly debt obligations are already very high relative to income — the new loan repayment would not be affordable.',
          'Three adverse credit listings on the owner\'s personal bureau profile need to be resolved first.',
        ],
        whatToImprove: [
          'Bring all overdue personal credit accounts up to date immediately.',
          'Contact a registered debt counsellor to help restructure personal debt obligations.',
          'Work towards clearing at least 2 of the 3 adverse listings.',
          'Aim to reduce the debt-to-income ratio below 45% before reapplying.',
        ],
      },
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 30000, decision: 'DECLINE',
        customerFriendlyReasons: [
          'Overdraft approval also requires a satisfactory personal bureau profile for the business owner.',
          'The same adverse credit profile issues apply.',
        ],
        whatToImprove: ['Address personal credit issues first — then reapply in 12+ months.'],
      },
    ],
    customerSummary: "Thank you for your application, Bright Future Academy. After a careful review, we are unfortunately unable to approve the credit facilities at this time. The main concern is the owner's personal credit profile, which shows a number of overdue accounts and a high debt load. While we can see the business has been trading well for 3 years, the credit assessment rules require us to look at the owner's personal financial position as well. We encourage you to work on resolving these personal credit matters, and to reapply in the future.",
    frontlineSummary: "Band D score — 390. All policy rules pass, but the scorecard is heavily penalised by the owner's bureau. Bongani has 540 bureau score, 68% DTI, 3 adverse listings, and is 4 months late on a personal loan. The business turnover (R2M, 3 years) is reasonable, but the owner credit profile is a hard obstacle. Both products declined. Refer to FNB's debt counselling referral service if appropriate.",
    conversationStarters: [
      "Have an honest, compassionate conversation about the personal credit situation.",
      "Do not create false hope — the decline is primarily driven by the owner's personal bureau.",
      "Offer a referral to FNB's debt counselling partners who can help Bongani restructure his personal debt.",
      "Set a realistic reapplication timeline — 12 months is the minimum, 18 months is more realistic.",
    ],
    reapplicationGuidance: "Bongani should prioritise bringing his personal accounts up to date and working to clear adverse listings. Engaging a registered National Credit Act (NCA) debt counsellor would help restructure his obligations. A DTI below 45% and a bureau score above 600 would significantly improve future prospects. Reapplication is recommended no sooner than 12–18 months.",
  },

  // ── 8. Cape Coast Construction ─ REFER (Industry Risk, 3 owners) ─────────────
  'cape-coast': {
    assessmentId: 'CA-2026-0008',
    assessmentDate: '9 April 2026',
    businessName: 'Cape Coast Construction CC',
    registrationNumber: '2021/567890/23',
    industry: 'Construction & Civil Engineering',
    turnover: 'R15 million p.a.',
    businessAge: '36 months (3 years)',
    overallDecision: 'REFER',
    overallScore: 612,
    scoreBand: 'C',
    scoreBandLabel: 'Band C — Refer for Review',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',             result: 'PASS', customerMessage: 'Business registration is confirmed and active.',                          frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',                   result: 'PASS', customerMessage: 'No business rescue proceedings.',                                        frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',               result: 'PASS', customerMessage: 'No fraud indicators detected.',                                         frontlineNote: 'Clean.' },
      { ruleId: 'P04', ruleName: 'Owner 1 — Not Deceased (Pieter Botha)',   result: 'PASS', customerMessage: 'All owner identity checks passed.',                                      frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner 2 — Not Deceased (Thandi Mbatha)',  result: 'PASS', customerMessage: 'All owner identity checks passed.',                                      frontlineNote: 'Clear.' },
      { ruleId: 'P06', ruleName: 'Owner 3 — Not Deceased (Gerrit du Plessis)', result: 'PASS', customerMessage: 'All owner identity checks passed.',                                  frontlineNote: 'Clear.' },
      { ruleId: 'P07', ruleName: 'Industry Risk — Construction',             result: 'WARN', customerMessage: 'The construction industry carries additional risk factors due to project-based revenue and cyclical cash flows. Your application has been referred for specialist review.', frontlineNote: 'Construction is an elevated-risk industry per FNB credit policy. Scorecard applies industry risk penalty of -80 points. Manual override required for approval.' },
    ],
    owners: [
      {
        ownerName: 'Pieter Botha', ownerRole: 'Managing Member', idNumberMasked: '720315 **** 08 2',
        creditScore: 710, scoreBand: 'Good (700–769)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 38, monthsInCredit: 144, activeAccounts: 4,
        accounts: [
          { type: 'Home Loan', balance: 980000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 310000, status: 'Current' },
          { type: 'Credit Card', balance: 22000, status: 'Current' },
          { type: 'Personal Loan', balance: 55000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Thandi Mbatha', ownerRole: 'Member', idNumberMasked: '840901 **** 08 7',
        creditScore: 640, scoreBand: 'Fair (600–649)',
        adverseListings: 1, judgments: 0,
        paymentHistory: 'Fair', debtToIncomeRatio: 45, monthsInCredit: 60, activeAccounts: 3,
        accounts: [
          { type: 'Personal Loan', balance: 72000, status: 'Late', lateMonths: 1 },
          { type: 'Credit Card', balance: 16000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 195000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Gerrit du Plessis', ownerRole: 'Member', idNumberMasked: '680522 **** 08 3',
        creditScore: 690, scoreBand: 'Good (650–699)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 32, monthsInCredit: 108, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 1100000, status: 'Current' },
          { type: 'Credit Card', balance: 28000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 245000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Asset Finance', productCode: 'asset-finance',
        requestedAmount: 1200000, decision: 'REFER',
        customerFriendlyReasons: [
          'Your business financials and trading history are strong.',
          'The construction industry requires a more detailed review of your project pipeline and cash flow.',
          'One of the owners has a minor credit concern that needs to be verified by our credit team.',
        ],
        whatToImprove: ['Provide a summary of current and upcoming construction contracts to support cash flow projections.'],
      },
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 200000, decision: 'REFER',
        customerFriendlyReasons: [
          'The overdraft amount is substantial and requires manual review given the industry risk profile.',
          'Our credit team will assess the construction contract pipeline to confirm cash flow support.',
        ],
      },
    ],
    customerSummary: "Cape Coast Construction, your application is looking positive overall. All your business compliance checks have passed, and your business financials are strong. Your application has been referred to our credit team for a specialist review — this is standard for construction businesses due to the project-based nature of cash flows. A credit analyst who specialises in construction businesses will review your file and be in touch within 3–5 business days. Please prepare 3–6 months of project statements and your current contract pipeline if available.",
    frontlineSummary: "Band C (612) — refer. Three owners; Owner 1 (Pieter) is strong (710), Owner 3 (Gerrit) is good (690). Owner 2 (Thandi) is borderline — 640 score, 1 adverse listing, 45% DTI. Industry risk WARN on construction. Scorecard applies -80 industry penalty, pulling the score below the approve threshold. Manual review by construction specialist likely to result in conditional approval. Asset Finance for equipment is a very common construction deal — high probability of positive outcome after review.",
    conversationStarters: [
      "Frame the referral positively — the business is strong and all compliance checks passed.",
      "Explain that construction is a specialist category at FNB and this referral gets them a dedicated expert.",
      "Ask them to prepare a project pipeline summary and 6 months of bank statements for the credit team.",
      "Address Owner 2 (Thandi) bureau concern gently — the late payment on the personal loan should be brought up to date before the review is completed.",
    ],
  },

  // ── 9. Limpopo Logistics ─ APPROVED (Multi-product, 3 Owners) ───────────────
  'limpopo-logistics': {
    assessmentId: 'CA-2026-0009',
    assessmentDate: '9 April 2026',
    businessName: 'Limpopo Logistics (Pty) Ltd',
    registrationNumber: '2018/678901/07',
    industry: 'Automotive & Transport',
    turnover: 'R25 million p.a.',
    businessAge: '72 months (6 years)',
    overallDecision: 'APPROVE',
    overallScore: 768,
    scoreBand: 'B',
    scoreBandLabel: 'Band B — Good',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',               result: 'PASS', customerMessage: 'Business registration confirmed.',                          frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',                     result: 'PASS', customerMessage: 'No business rescue proceedings.',                          frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators',                 result: 'PASS', customerMessage: 'No fraud indicators on the business or any of its owners.', frontlineNote: 'All 3 owners clean.' },
      { ruleId: 'P04', ruleName: 'No Sequestration or Liquidation',            result: 'PASS', customerMessage: 'No insolvency proceedings.',                               frontlineNote: 'Clear.' },
      { ruleId: 'P05', ruleName: 'Owner 1 — Not Deceased (Solomon Malatji)',  result: 'PASS', customerMessage: 'All owner identity checks passed.',                        frontlineNote: 'Clear.' },
      { ruleId: 'P06', ruleName: 'Owner 2 — Not Deceased (Rejoice Mabunda)',  result: 'PASS', customerMessage: 'All owner identity checks passed.',                        frontlineNote: 'Clear.' },
      { ruleId: 'P07', ruleName: 'Owner 3 — Not Deceased (Vincent Chauke)',   result: 'PASS', customerMessage: 'All owner identity checks passed.',                        frontlineNote: 'Clear.' },
      { ruleId: 'P08', ruleName: 'Identity Verified (FICA)',                   result: 'PASS', customerMessage: 'FICA requirements fully met for all owners.',              frontlineNote: 'All FICA docs on file.' },
    ],
    owners: [
      {
        ownerName: 'Solomon Malatji', ownerRole: 'Director', idNumberMasked: '760420 **** 08 6',
        creditScore: 750, scoreBand: 'Good (750–799)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Excellent', debtToIncomeRatio: 29, monthsInCredit: 156, activeAccounts: 4,
        accounts: [
          { type: 'Home Loan', balance: 1400000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 420000, status: 'Current' },
          { type: 'Business Overdraft', balance: 80000, status: 'Current' },
          { type: 'Credit Card', balance: 30000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Rejoice Mabunda', ownerRole: 'Director', idNumberMasked: '810715 **** 08 3',
        creditScore: 720, scoreBand: 'Good (700–769)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 33, monthsInCredit: 108, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 920000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 250000, status: 'Current' },
          { type: 'Credit Card', balance: 18000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Vincent Chauke', ownerRole: 'Director', idNumberMasked: '790228 **** 08 4',
        creditScore: 690, scoreBand: 'Good (650–699)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 36, monthsInCredit: 120, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 800000, status: 'Current' },
          { type: 'Credit Card', balance: 22000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 310000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Asset Finance', productCode: 'asset-finance',
        requestedAmount: 2000000, decision: 'APPROVE',
        approvedAmount: 2000000, interestRate: 'Prime + 2.0%', term: '72 months', instalment: '~R35,600/mo',
        rateNumeric: 0.1375, termMonths: 72,
        customerFriendlyReasons: [
          '6-year trading history in transport demonstrates strong operational experience.',
          'Business turnover of R25M comfortably supports the asset finance instalment.',
          'All three directors have clean bureau profiles and acceptable debt levels.',
        ],
      },
      {
        productName: 'Business Credit Card', productCode: 'credit-card',
        requestedAmount: 50000, decision: 'APPROVE',
        approvedAmount: 50000, rateNumeric: 0.22, isRevolving: true,
        customerFriendlyReasons: ['Credit card approved as a business expense management tool.', 'Strong owner bureau profiles support the facility.'],
      },
      {
        productName: 'Business Overdraft', productCode: 'overdraft',
        requestedAmount: 300000, decision: 'APPROVE',
        approvedAmount: 300000, interestRate: 'Prime + 3.5%', rateNumeric: 0.1525, isRevolving: true,
        customerFriendlyReasons: ['Overdraft approved to manage seasonal and project-based cash flow fluctuations.', 'Business account conduct on existing FNB accounts is excellent.'],
      },
    ],
    customerSummary: "Limpopo Logistics, we are delighted to share that all three of your credit applications have been approved. Your R2 million Asset Finance, R50,000 Business Credit Card and R300,000 Overdraft are all confirmed. Your 6-year track record in the transport sector, strong business turnover and the excellent credit profiles of all three directors have made this a straightforward approval at very competitive rates.",
    frontlineSummary: "Band B score — 768. Strong 3-director application, all with clean bureaus. Business turnover R25M over 6 years in transport. All three products approved at full amount. This is a flagship client opportunity — FNB should retain and deepen this relationship. Cross-sell: fleet fuel card, FX solutions, business savings, payroll (eWallet for drivers).",
    conversationStarters: [
      "Congratulate all three directors — a full approval on all three facilities.",
      "Walk through the Asset Finance deal — R35,600/mo instalment and confirm it fits the business cash flow.",
      "Introduce the FNB Fleet / Fuel Card — a natural fit for a logistics business to manage fuel costs.",
      "Suggest FNB eWallet for driver daily allowances and cash-free payroll management.",
    ],
  },

  // ── 10. Rainbow Retail Group ─ DECLINE (Fraud Indicator) ────────────────────
  'rainbow-retail': {
    assessmentId: 'CA-2026-0010',
    assessmentDate: '9 April 2026',
    businessName: 'Rainbow Retail Group CC',
    registrationNumber: '2020/789012/23',
    industry: 'Retail & Wholesale',
    turnover: 'R7 million p.a.',
    businessAge: '48 months (4 years)',
    overallDecision: 'DECLINE',
    overallScore: 0,
    scoreBand: 'E',
    scoreBandLabel: 'Band E — Policy Stop (Not Scored)',
    policyRules: [
      { ruleId: 'P01', ruleName: 'Business Registration Active',        result: 'PASS', customerMessage: 'Business registration is active.',                                              frontlineNote: 'CIPC active.' },
      { ruleId: 'P02', ruleName: 'Not in Business Rescue',              result: 'PASS', customerMessage: 'No business rescue proceedings.',                                              frontlineNote: 'Clear.' },
      { ruleId: 'P03', ruleName: 'No Active Fraud Indicators — Business', result: 'PASS', customerMessage: 'No fraud indicators detected on the business itself.',                     frontlineNote: 'Business entity is clean.' },
      { ruleId: 'P04', ruleName: 'No Active Fraud Indicators — Owner 2 (Desmond Khumalo)', result: 'FAIL', customerMessage: 'We are unable to process this application at this time. One of the business owners has a flag on their profile that prevents us from proceeding. Please visit your nearest FNB branch with all relevant documentation for further assistance.', frontlineNote: 'FRAUD INDICATOR ACTIVE — Owner 2 (Desmond Khumalo, ID: 870303 **** 08 9). Flag type: Identity Fraud. Date flagged: Nov 2025. This is a hard-stop policy rule. DO NOT share the specific nature of the flag with the customer — refer to Branch Manager or Fraud team. Escalation required.' },
      { ruleId: 'P05', ruleName: 'Owner 1 — Not Deceased (Lungelo Dube)', result: 'PASS', customerMessage: 'Owner 1 identity check passed.',                                           frontlineNote: 'Clear.' },
    ],
    owners: [
      {
        ownerName: 'Lungelo Dube', ownerRole: 'Managing Member', idNumberMasked: '810605 **** 08 8',
        creditScore: 720, scoreBand: 'Good (700–769)',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Good', debtToIncomeRatio: 31, monthsInCredit: 96, activeAccounts: 3,
        accounts: [
          { type: 'Home Loan', balance: 1100000, status: 'Current' },
          { type: 'Vehicle Finance', balance: 240000, status: 'Current' },
          { type: 'Credit Card', balance: 20000, status: 'Current' },
        ],
        deceasedFlag: false, fraudFlag: false, sequestrationFlag: false,
      },
      {
        ownerName: 'Desmond Khumalo', ownerRole: 'Member', idNumberMasked: '870303 **** 08 9',
        creditScore: 0, scoreBand: 'Not Available',
        adverseListings: 0, judgments: 0,
        paymentHistory: 'Poor', debtToIncomeRatio: 0, monthsInCredit: 0, activeAccounts: 0,
        accounts: [],
        deceasedFlag: false, fraudFlag: true, sequestrationFlag: false,
      },
    ],
    productDecisions: [
      {
        productName: 'Business Term Loan', productCode: 'term-loan',
        requestedAmount: 1000000, decision: 'DECLINE',
        customerFriendlyReasons: ['This application cannot be processed at this time due to a compliance flag on one of the business owners. Please visit your nearest FNB branch for assistance.'],
        whatToImprove: ['Please visit an FNB branch with all documentation for the business and all owners.', 'Our branch team will assist you with the next steps.'],
      },
      {
        productName: 'Merchant Cash Advance', productCode: 'merchant',
        requestedAmount: 200000, decision: 'DECLINE',
        customerFriendlyReasons: ['This facility cannot be processed for the same reason as the term loan.'],
      },
    ],
    customerSummary: "We are unable to process your credit application at this time. There is a compliance matter on one of the owner profiles that prevents us from proceeding through this channel. We would like to assist you — please visit your nearest FNB Business Banking branch with the ID documents and company registration documents for all owners, and our team will guide you through the next steps.",
    frontlineSummary: "FRAUD FLAG — DO NOT PROCEED. Owner 2 (Desmond Khumalo) has an active Identity Fraud indicator flagged November 2025. This is a hard policy stop — no credit assessment was performed. Do NOT disclose the specific nature of the flag to the customer. Refer to Branch Manager. Standard protocol: request customer to come in with full FICA documentation for all owners. Branch Manager to escalate to Fraud team.",
    conversationStarters: [
      "Do NOT mention the word 'fraud' to the customer.",
      "Use neutral, factual language: 'There is a compliance matter on one of the owner profiles that prevents us from continuing digitally.'",
      "Direct the customer to visit a branch with all owner documentation — this gives the fraud team the opportunity to engage appropriately.",
      "If the customer pushes back, involve your Branch Manager immediately.",
    ],
    reapplicationGuidance: "This case must be referred to the Fraud Investigation team via the Branch Manager. Standard digital channel reapplication is not appropriate until the fraud flag is resolved. Owner 1 (Lungelo) should be informed that the business can reapply once all compliance matters are resolved.",
  },
}

// ─── Utility ─────────────────────────────────────────────────────────────────
export function getScoreBandColor(band: ScoreBand | string): string {
  switch (band) {
    case 'A': return '#16a34a'  // green
    case 'B': return '#2563eb'  // blue
    case 'C': return '#d97706'  // amber
    case 'D': return '#ea580c'  // orange
    case 'E': return '#dc2626'  // red
    default:  return '#6b7280'
  }
}

export function getDecisionIcon(decision: Decision): string {
  switch (decision) {
    case 'APPROVE': return '✅'
    case 'REFER':   return '⚠️'
    case 'DECLINE': return '❌'
  }
}


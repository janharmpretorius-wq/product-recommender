/**
 * Competitor Business Banking Product Intelligence
 *
 * Purpose: Helps FNB bankers understand competitor product offerings
 * so they can position FNB products effectively and identify gaps.
 *
 * Scope: Business banking for customers with turnover up to R500 million.
 * Data as of: March 2026 — verify with each bank's current product pages.
 *
 * IMPORTANT: This data is for INTERNAL FNB STAFF REFERENCE ONLY.
 * The AI advisor will NEVER recommend competitor products to customers.
 */

export type CoverageLevel = 'yes' | 'no' | 'partial' | 'premium'
// yes = full product offered | no = not available | partial = limited/developing | premium = only for high-end clients

export interface CompetitorBank {
  id: string
  name: string
  shortCode: string
  brandColor: string
  positioning: string       // How the bank positions itself
  targetMarket: string
  strengths: string[]       // Key competitive strengths vs FNB
  weaknesses: string[]      // Areas where they lag vs FNB
  keyDifferentiators: string[] // Unique products/features FNB doesn't have
  categories: CompetitorCategory[]
  sourceDate: string
}

export interface CompetitorCategory {
  name: string
  icon: string
  products: CompetitorProduct[]
}

export interface CompetitorProduct {
  name: string
  available: CoverageLevel
  fee?: string
  keyFeatures: string[]
  vsfnb: 'stronger' | 'similar' | 'weaker' | 'unique' // How it compares to FNB equivalent
  vsfnbNote: string // Specific comparison note
}

// ─── GAP ANALYSIS MATRIX ────────────────────────────────────────────────────
export interface GapMatrixRow {
  productArea: string
  icon: string
  category: string
  fnb: CoverageLevel
  capitec: CoverageLevel
  absa: CoverageLevel
  nedbank: CoverageLevel
  standardBank: CoverageLevel
  investec: CoverageLevel
  fnbAdvantage?: string     // Where FNB leads
  fnbGap?: string           // Where FNB is weaker
  competitorLead?: string   // Which competitor leads and why
}

export const GAP_MATRIX: GapMatrixRow[] = [
  // ── TRANSACTIONAL ACCOUNTS ──
  { productArea: 'Zero-fee Startup Account', icon: '🌱', category: 'Transaction Accounts', fnb: 'yes', capitec: 'no', absa: 'no', nedbank: 'no', standardBank: 'partial', investec: 'no', fnbAdvantage: 'First Business Zero (R0/month) — only major bank with a truly free business account. Capitec minimum is R150/month.' },
  { productArea: 'Tiered Business Accounts', icon: '🏦', category: 'Transaction Accounts', fnb: 'yes', capitec: 'partial', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'premium', fnbAdvantage: 'Clear 4-tier model (Zero → Gold → Platinum → Enterprise) with strong digital features at each level.' },
  { productArea: 'Dedicated Relationship Banker', icon: '🤝', category: 'Transaction Accounts', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbGap: 'Investec provides a true private banker with a direct mobile number — a higher-touch experience than FNB\'s relationship model.' },
  { productArea: 'Premium/Private Business Banking', icon: '👔', category: 'Transaction Accounts', fnb: 'partial', capitec: 'no', absa: 'partial', nedbank: 'partial', standardBank: 'partial', investec: 'yes', fnbGap: 'Investec\'s Private Business Banking offers a more bespoke, white-glove experience for high-net-worth business owners. FNB Enterprise is less differentiated.' },

  // ── CREDIT CARDS ──
  { productArea: 'Business Credit Card', icon: '💳', category: 'Credit Cards', fnb: 'yes', capitec: 'partial', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbAdvantage: 'eBucks Rewards on business card spend — most rewarding business card in SA. Virtual card and supplementary staff cards included.' },
  { productArea: 'Business Rewards Programme', icon: '⭐', category: 'Credit Cards', fnb: 'yes', capitec: 'no', absa: 'partial', nedbank: 'partial', standardBank: 'partial', investec: 'no', fnbAdvantage: 'eBucks for Business is the most comprehensive business rewards programme in SA — significantly ahead of competitors.' },

  // ── LENDING ──
  { productArea: 'Business Term Loan', icon: '💰', category: 'Lending', fnb: 'yes', capitec: 'partial', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbAdvantage: 'Fast online approval for existing FNB customers. Broad range R15K–R15M.' },
  { productArea: 'Business Overdraft', icon: '🔄', category: 'Lending', fnb: 'yes', capitec: 'partial', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbAdvantage: 'Well-established, attached directly to transaction account with instant access.' },
  { productArea: 'Merchant Cash Advance', icon: '⚡', category: 'Lending', fnb: 'yes', capitec: 'no', absa: 'no', nedbank: 'no', standardBank: 'no', investec: 'no', fnbAdvantage: 'UNIQUE TO FNB — No other major SA bank offers a merchant cash advance tied to card terminal sales. Repayment auto-deducted as % of daily card turnover.' },
  { productArea: 'Debtor Finance / Invoice Discounting', icon: '📄', category: 'Lending', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'partial', fnbAdvantage: 'Confidential invoice discounting option — customers can manage their own collections without debtors knowing.' },
  { productArea: 'Asset Based Finance', icon: '🚛', category: 'Lending', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'partial', fnbAdvantage: 'Up to 100% finance with instalment sale or lease options. Broad asset category coverage.' },
  { productArea: 'Commercial Property Finance', icon: '🏢', category: 'Lending', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbAdvantage: 'Up to 90% LTV with up to 20-year terms. FNB has strong commercial property expertise.' },
  { productArea: 'Trade Finance (Letters of Credit, etc.)', icon: '🌍', category: 'Lending', fnb: 'partial', capitec: 'no', absa: 'yes', nedbank: 'partial', standardBank: 'yes', investec: 'partial', fnbGap: 'ABSA and Standard Bank have deeper trade finance capabilities (documentary credits, guarantees, import/export finance).', competitorLead: 'ABSA and Standard Bank' },

  // ── SAVINGS & INVESTMENTS ──
  { productArea: 'Business Savings Account', icon: '💵', category: 'Savings & Investments', fnb: 'yes', capitec: 'yes', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbAdvantage: 'Tiered rates linked to balance size, integrated with main account.' },
  { productArea: 'Fixed Deposits', icon: '🔒', category: 'Savings & Investments', fnb: 'yes', capitec: 'partial', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'yes', fnbGap: 'Investec consistently offers significantly better rates on business fixed deposits for larger amounts (R500K+).', competitorLead: 'Investec' },
  { productArea: 'Premium Investment Rates', icon: '📊', category: 'Savings & Investments', fnb: 'partial', capitec: 'no', absa: 'partial', nedbank: 'partial', standardBank: 'partial', investec: 'yes', fnbGap: 'Investec\'s investment rates for high-value business deposits are materially better than FNB. Businesses with R500K+ idle cash may find Investec more attractive.', competitorLead: 'Investec' },

  // ── TRANSACTIONAL SERVICES ──
  { productArea: 'Merchant / Card Acceptance Solutions', icon: '📱', category: 'Transactional Services', fnb: 'yes', capitec: 'yes', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'no', fnbAdvantage: 'MyMobi (phone as card machine), same-day settlement, broad POS range. FNB merchant solutions are market-leading.' },
  { productArea: 'eWallet / Unbanked Payments', icon: '👷', category: 'Transactional Services', fnb: 'yes', capitec: 'no', absa: 'no', nedbank: 'no', standardBank: 'no', investec: 'no', fnbAdvantage: 'UNIQUE TO FNB — eWallet Pro for paying unbanked staff/contractors. No other major bank offers this directly. Critical for construction, agriculture, domestic services.' },
  { productArea: 'Cash-in-Transit / Smart Safe', icon: '🏧', category: 'Transactional Services', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'no', fnbAdvantage: 'Smart Safe with same-day cash credit is a strong FNB differentiator.' },
  { productArea: 'Fleet Cards & Vehicle Management', icon: '🚗', category: 'Transactional Services', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'yes', standardBank: 'yes', investec: 'no', fnbAdvantage: 'Integrated fleet reporting and GPS tracking. Strong offering vs peers.' },
  { productArea: 'Digital Business Tools (Invoicing/Accounting)', icon: '💻', category: 'Transactional Services', fnb: 'yes', capitec: 'partial', absa: 'partial', nedbank: 'partial', standardBank: 'partial', investec: 'no', fnbAdvantage: 'FNB Business Hub is the most comprehensive in-app business tool suite — invoicing, Xero/Sage integration, cash flow projections, VAT. Significantly ahead of peers.' },
  { productArea: 'Free SME Business Support Platform', icon: '📚', category: 'Transactional Services', fnb: 'partial', capitec: 'no', absa: 'partial', nedbank: 'yes', standardBank: 'partial', investec: 'no', fnbGap: 'Nedbank\'s SimplyBiz platform offers more comprehensive free business resources, templates, legal advice, and networking tools than FNB\'s equivalent.', competitorLead: 'Nedbank' },
  { productArea: 'Pan-African / Cross-Border Banking', icon: '🌍', category: 'Transactional Services', fnb: 'partial', capitec: 'no', absa: 'partial', nedbank: 'partial', standardBank: 'yes', investec: 'partial', fnbGap: 'Standard Bank has the largest African footprint of any SA bank — physical presence in 20+ African countries. Critical for businesses operating across Africa.', competitorLead: 'Standard Bank' },

  // ── INDUSTRY SOLUTIONS ──
  { productArea: 'Agriculture Banking', icon: '🌾', category: 'Industry Solutions', fnb: 'yes', capitec: 'no', absa: 'yes', nedbank: 'partial', standardBank: 'partial', investec: 'no', fnbAdvantage: 'FNB Agri has dedicated agri bankers, seasonal credit structures, crop finance, and Land Bank partnerships. Strong specialist offering.' },
  { productArea: 'Healthcare Banking', icon: '⚕️', category: 'Industry Solutions', fnb: 'yes', capitec: 'no', absa: 'partial', nedbank: 'partial', standardBank: 'partial', investec: 'no', fnbAdvantage: 'FNB Healthcare has practice setup finance, medical equipment finance, medical aid debtor management — a more complete solution than peers.' },
  { productArea: 'Green / Sustainability Banking', icon: '♻️', category: 'Industry Solutions', fnb: 'partial', capitec: 'no', absa: 'partial', nedbank: 'yes', standardBank: 'partial', investec: 'partial', fnbGap: 'Nedbank has positioned itself as the green bank with dedicated sustainability products, green bonds, and ESG-linked financing. FNB has limited ESG-specific products.', competitorLead: 'Nedbank' },
]

// ─── COMPETITOR PRODUCT PROFILES ────────────────────────────────────────────
export const COMPETITOR_BANKS: CompetitorBank[] = [
  {
    id: 'capitec',
    name: 'Capitec Business',
    shortCode: 'CAPITEC',
    brandColor: '#007ac2',
    positioning: 'Disruptive challenger — simplicity, low fees, digital-first',
    targetMarket: 'Startups, freelancers, small businesses, cost-conscious SMEs up to ~R20M turnover',
    strengths: [
      'Lowest monthly fees in the market (R150 vs FNB R195)',
      'Simple, transparent pricing — no hidden fees',
      'Excellent mobile app experience',
      'No minimum balance requirement',
      'Free SMS notifications (FNB charges R0.50/SMS)',
      'Fastest growing business bank in SA',
    ],
    weaknesses: [
      'Significantly narrower product range vs FNB',
      'No Debtor Finance / Invoice Discounting',
      'No Asset-Based Finance or Commercial Property Finance',
      'No Fleet Cards or Cash Solutions',
      'No eWallet Pro equivalent for unbanked staff',
      'No industry-specific solutions (Agri, Healthcare)',
      'No business rewards programme (no equivalent to eBucks)',
      'Less established business credit products',
      'Limited relationship banking model',
    ],
    keyDifferentiators: [
      'Lowest transactional fees for simple usage profiles',
      'Free notifications — no per-SMS charge',
      'Fastest growing brand — strong customer trust',
    ],
    categories: [
      {
        name: 'Transaction Accounts', icon: '🏦', products: [
          { name: 'Business Account', available: 'yes', fee: 'R150/month', keyFeatures: ['Simple flat fee', 'Free digital banking', 'Card payments', 'EFT payments', 'No minimum balance', 'Free notifications'], vsfnb: 'weaker', vsfnbNote: 'R45/month cheaper than FNB Gold but significantly fewer features — no Business Hub, no eBucks, no free ATMs' },
          { name: 'Business Bundle', available: 'yes', fee: 'R285/month', keyFeatures: ['30 free EFTs/month', '10 free ATM withdrawals', 'Free notifications'], vsfnb: 'weaker', vsfnbNote: 'Bundle pricing competitive but FNB Platinum (R375) offers dedicated banker + more features' },
        ],
      },
      {
        name: 'Credit & Lending', icon: '💰', products: [
          { name: 'Business Credit Card', available: 'partial', fee: 'Limited availability', keyFeatures: ['Basic card functionality', 'No rewards programme'], vsfnb: 'weaker', vsfnbNote: 'FNB Business Credit Card + eBucks Rewards significantly stronger' },
          { name: 'Business Loan', available: 'partial', fee: 'Developing product', keyFeatures: ['Small business loans available', 'Limited to smaller amounts'], vsfnb: 'weaker', vsfnbNote: 'FNB offers R15K–R15M vs Capitec\'s more limited amounts and criteria' },
          { name: 'Business Overdraft', available: 'partial', fee: 'Limited availability', keyFeatures: ['Basic overdraft functionality', 'Being expanded'], vsfnb: 'weaker', vsfnbNote: 'Less established than FNB\'s proven overdraft product' },
        ],
      },
      {
        name: 'Savings', icon: '💵', products: [
          { name: 'Business Savings', available: 'yes', fee: 'Competitive rates', keyFeatures: ['Interest-bearing', 'Linked to main account', 'Instant access'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Savings — competitive rates' },
        ],
      },
      {
        name: 'Digital Services', icon: '📱', products: [
          { name: 'Merchant Card Acceptance', available: 'yes', fee: 'Competitive rates', keyFeatures: ['Card machines available', 'Mobile payments', 'Competitive transaction fees'], vsfnb: 'similar', vsfnbNote: 'Competitive merchant offering but lacks FNB\'s same-day settlement option and Cash Advance integration' },
        ],
      },
    ],
    sourceDate: 'March 2026',
  },

  {
    id: 'absa',
    name: 'ABSA South Africa',
    shortCode: 'ABSA',
    brandColor: '#dc0032',
    positioning: 'Full-service pan-African bank with broad SME and corporate capability',
    targetMarket: 'SMEs and corporates across all sectors; R500K+ turnover',
    strengths: [
      'Strong trade finance capability (letters of credit, documentary collections)',
      'ABSA Merchant Services — competitive card acceptance fees',
      'Broad lending product range comparable to FNB',
      'Good accounting software integrations (Sage, Xero)',
      'BizConnect platform with business management tools',
      'Strong corporate and investment banking for larger businesses',
      'Pan-African banking presence',
    ],
    weaknesses: [
      'No zero-fee startup account (minimum ~R220/month)',
      'No eWallet Pro equivalent for unbanked staff',
      'No Merchant Cash Advance product',
      'eBucks equivalent (ABSA Rewards) less compelling than eBucks for Business',
      'FNB App consistently rated better digital experience',
      'No dedicated Healthcare or Agriculture banking specialists',
      'Cash Solutions less developed than FNB',
    ],
    keyDifferentiators: [
      'Stronger Trade Finance / Letters of Credit (import/export businesses)',
      'Institutional strength — good for businesses needing large structured facilities',
      'Solid corporate banking for businesses growing to R500M+',
    ],
    categories: [
      {
        name: 'Transaction Accounts', icon: '🏦', products: [
          { name: 'Gold Business Account', available: 'yes', fee: 'R220/month', keyFeatures: ['Electronic payments', 'Business internet banking', 'Relationship banker (larger clients)'], vsfnb: 'similar', vsfnbNote: 'R25/month more expensive than FNB Gold with fewer included features' },
          { name: 'Business Evolve Account', available: 'yes', fee: 'R205/month', keyFeatures: ['Unlimited electronic transactions', 'Card payments included', 'Accounting integrations'], vsfnb: 'similar', vsfnbNote: 'Competitive bundle option — comparable to FNB Gold but R10/month more' },
          { name: 'Business Premium Account', available: 'yes', fee: 'R390/month', keyFeatures: ['Higher transaction limits', 'Priority banking', 'Dedicated service'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Platinum at similar price point' },
        ],
      },
      {
        name: 'Credit & Lending', icon: '💰', products: [
          { name: 'Business Credit Card', available: 'yes', fee: 'From R80/month', keyFeatures: ['Up to 55 days interest-free', 'ABSA Rewards', 'Supplementary cards', 'Travel benefits'], vsfnb: 'similar', vsfnbNote: 'Similar product to FNB Business Credit Card but eBucks Rewards for Business is stronger than ABSA Rewards' },
          { name: 'Business Overdraft', available: 'yes', fee: 'Interest on usage', keyFeatures: ['Revolving facility', 'Linked to account', 'Flexible limits'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Overdraft' },
          { name: 'Business Term Loan', available: 'yes', fee: 'Prime-linked rate', keyFeatures: ['Up to R15 million', '12–60 months', 'Fixed repayments'], vsfnb: 'similar', vsfnbNote: 'Similar range and terms to FNB Business Loan' },
          { name: 'Asset Finance', available: 'yes', fee: 'Fixed instalments', keyFeatures: ['Vehicles, equipment, machinery', 'Instalment sale or lease', 'Up to 100% LTV'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Asset Based Finance' },
          { name: 'Commercial Property Finance', available: 'yes', fee: 'Long-term fixed/variable', keyFeatures: ['Up to 85% LTV', 'Up to 20 years', 'Commercial and industrial'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Commercial Property Finance' },
          { name: 'Invoice Discounting / Factoring', available: 'yes', fee: 'Advance rate on invoice', keyFeatures: ['Up to 85% advance', 'Factoring and discounting', 'Credit insurance available'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Debtor Finance' },
          { name: 'Trade Finance', available: 'yes', fee: 'Transaction-based', keyFeatures: ['Letters of Credit', 'Documentary collections', 'Import/export finance', 'Guarantees', 'Supply chain finance'], vsfnb: 'stronger', vsfnbNote: 'ABSA has deeper trade finance capability than FNB — better for import/export businesses' },
        ],
      },
      {
        name: 'Savings & Investments', icon: '💵', products: [
          { name: 'Business Call Deposit', available: 'yes', fee: 'Tiered rates', keyFeatures: ['Instant access', 'Interest daily', 'Tiered by balance'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Savings' },
          { name: 'Business Fixed Deposit', available: 'yes', fee: '30 days–5 years', keyFeatures: ['Locked rate', 'Capital guaranteed', 'Flexible terms'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Fixed Deposit' },
        ],
      },
      {
        name: 'Transactional Services', icon: '⚙️', products: [
          { name: 'ABSA Merchant Services', available: 'yes', fee: 'Per transaction', keyFeatures: ['POS terminals', 'SnapScan (now ABSA Pay)', 'eCommerce gateway', 'Competitive rates'], vsfnb: 'similar', vsfnbNote: 'Strong merchant offering — competitive with FNB Merchant Services' },
          { name: 'ABSA Fleet Card', available: 'yes', fee: 'Per vehicle', keyFeatures: ['Fuel card', 'Fleet reporting', 'Driver management'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Fleet Card' },
          { name: 'BizConnect Business Tools', available: 'yes', fee: 'Included', keyFeatures: ['Online business banking', 'Accounting integrations', 'Business reports'], vsfnb: 'weaker', vsfnbNote: 'FNB Business Hub is more comprehensive — better invoicing, cash flow tools, and App integration' },
        ],
      },
    ],
    sourceDate: 'March 2026',
  },

  {
    id: 'nedbank',
    name: 'Nedbank',
    shortCode: 'NEDBANK',
    brandColor: '#007b40',
    positioning: 'Money experts who do good — sustainability-focused full-service bank',
    targetMarket: 'SMEs and professionals; particularly values-aligned businesses',
    strengths: [
      'SimplyBiz platform — most comprehensive FREE SME support resource in SA',
      'Green/Sustainability banking — strongest ESG credentials in SA banking',
      'MyFinancialLife tools for business financial wellness',
      'Strong relationship banking model for SMEs',
      'Competitive Savvy Bundle pricing',
      'Good accounting software integrations',
    ],
    weaknesses: [
      'No zero-fee startup account',
      'No eWallet Pro for unbanked staff',
      'No Merchant Cash Advance',
      'Digital app experience generally rated below FNB',
      'eBucks equivalent less compelling — weaker rewards programme',
      'Limited industry specialisation vs FNB Agri/Healthcare',
      'Cash Solutions less developed than FNB',
    ],
    keyDifferentiators: [
      'SimplyBiz: free legal, financial, and business development resources for SMEs',
      'Green Affinity Banking — ESG-linked products and sustainability focus',
      'Nedbank Impact Investment for businesses with social/environmental goals',
    ],
    categories: [
      {
        name: 'Transaction Accounts', icon: '🏦', products: [
          { name: 'Business Current Account (PAYT)', available: 'yes', fee: 'R195/month', keyFeatures: ['Pay-as-you-transact', 'Online banking included', 'Relationship banker option'], vsfnb: 'similar', vsfnbNote: 'Same monthly fee as FNB Gold but lacks Business Hub and eBucks strength' },
          { name: 'Savvy Business Bundle', available: 'yes', fee: 'R320/month', keyFeatures: ['50 free electronic transactions/month', '5 free ATM withdrawals', 'Unlimited card swipes'], vsfnb: 'similar', vsfnbNote: '50 free EFTs vs FNB\'s unlimited digital — good for mid-volume users' },
          { name: 'Business Savvy Account', available: 'yes', fee: 'R220/month', keyFeatures: ['Mid-tier account', 'Reduced transaction fees', 'Digital banking'], vsfnb: 'similar', vsfnbNote: 'Mid-tier option comparable to FNB Gold+' },
        ],
      },
      {
        name: 'Credit & Lending', icon: '💰', products: [
          { name: 'Business Credit Card', available: 'yes', fee: 'From R75/month', keyFeatures: ['Up to 55 days interest-free', 'Nedbank Greenbacks', 'Supplementary cards'], vsfnb: 'weaker', vsfnbNote: 'eBucks for Business significantly stronger rewards than Nedbank Greenbacks for business spend' },
          { name: 'Business Overdraft', available: 'yes', fee: 'Interest on usage', keyFeatures: ['Revolving facility', 'Flexible limit', 'Linked to account'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Overdraft' },
          { name: 'Business Loan', available: 'yes', fee: 'Prime-linked', keyFeatures: ['Up to R15 million', 'Flexible terms', 'Fixed repayments'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Loan' },
          { name: 'Asset Finance', available: 'yes', fee: 'Fixed instalments', keyFeatures: ['Vehicles, equipment, machinery', 'Finance lease or instalment sale'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Asset Based Finance' },
          { name: 'Commercial Property Finance', available: 'yes', fee: 'Long-term', keyFeatures: ['Up to 80% LTV', 'Commercial properties', 'Investment properties'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Commercial Property Finance' },
          { name: 'Debtor Finance', available: 'yes', fee: 'Advance rate', keyFeatures: ['Invoice discounting', 'Factoring', 'Up to 80% advance'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Debtor Finance' },
        ],
      },
      {
        name: 'Savings & Investments', icon: '💵', products: [
          { name: 'Business Call Account', available: 'yes', fee: 'Tiered rates', keyFeatures: ['Instant access', 'Daily interest', 'Tiered by balance'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Savings' },
          { name: 'Business Fixed Deposit', available: 'yes', fee: 'Fixed terms', keyFeatures: ['Capital guaranteed', 'Fixed rate', '30 days to 5 years'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Fixed Deposit' },
          { name: 'Green Deposits', available: 'yes', fee: 'Market-linked rates', keyFeatures: ['Funds directed to green projects', 'ESG reporting', 'Unique to Nedbank'], vsfnb: 'unique', vsfnbNote: 'NEDBANK UNIQUE — FNB has no equivalent green deposit product. Relevant for ESG-conscious businesses.' },
        ],
      },
      {
        name: 'Value-Added Services', icon: '⚙️', products: [
          { name: 'SimplyBiz Platform', available: 'yes', fee: 'Free with account', keyFeatures: ['Legal document templates', 'Business plan tools', 'Financial calculators', 'Networking events', 'Business advice articles', 'HR templates'], vsfnb: 'stronger', vsfnbNote: 'SimplyBiz is more comprehensive than any FNB equivalent SME support offering — genuine competitive advantage' },
          { name: 'Merchant Services', available: 'yes', fee: 'Per transaction', keyFeatures: ['POS terminals', 'SnapScan integration', 'eCommerce'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Merchant Services' },
          { name: 'Fleet Card', available: 'yes', fee: 'Per vehicle', keyFeatures: ['Fuel card', 'Fleet management', 'Reporting'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Fleet Card' },
          { name: 'Nedbank Integrated Payments', available: 'yes', fee: 'Included', keyFeatures: ['Bulk payments', 'Payroll', 'Multi-authorisation'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB\'s business payment features' },
        ],
      },
    ],
    sourceDate: 'March 2026',
  },

  {
    id: 'standardBank',
    name: 'Standard Bank',
    shortCode: 'STD BANK',
    brandColor: '#0033a0',
    positioning: 'Africa\'s largest bank — global standard, continental reach',
    targetMarket: 'SMEs to large corporates; especially businesses with pan-African ambitions',
    strengths: [
      'Largest African bank by assets — physical presence in 20+ African countries',
      'Digital Business Banking platform — mature and feature-rich',
      'BizLaunch account for startups (lower entry fees)',
      'Strong corporate and investment banking pipeline',
      'Same-day merchant settlement available',
      'Broad product range comparable to FNB',
      'Strong brand trust and institutional credibility',
    ],
    weaknesses: [
      'No zero-fee startup account (BizLaunch still has fees)',
      'No eWallet Pro for unbanked staff',
      'No Merchant Cash Advance',
      'eBucks equivalent much weaker — lower business rewards value',
      'Digital app experience generally rated below FNB',
      'No dedicated Healthcare Banking',
      'Higher ATM fees than FNB',
      'Bundle pricing (R395 Unlimited) highest among peers',
    ],
    keyDifferentiators: [
      'Pan-African banking: branches in 20+ countries — unmatched for cross-border African business',
      'Standard Bank Group investment banking access for growing businesses',
      'BizLaunch: structured startup banking with mentorship and ecosystem support',
    ],
    categories: [
      {
        name: 'Transaction Accounts', icon: '🏦', products: [
          { name: 'BizLaunch Account', available: 'yes', fee: 'Reduced startup fees', keyFeatures: ['Designed for startups', 'Lower entry fees', 'Mentorship ecosystem access', 'Digital-first'], vsfnb: 'similar', vsfnbNote: 'More structured startup account than FNB Gold but FNB First Business Zero at R0 is still more attractive for truly new businesses' },
          { name: 'Business Current Account', available: 'yes', fee: 'R210/month', keyFeatures: ['Full business banking', 'Online banking', 'Relationship manager option'], vsfnb: 'weaker', vsfnbNote: 'R15 more expensive than FNB Gold with fewer included features and weaker rewards' },
          { name: 'Business Unlimited Plan', available: 'yes', fee: 'R395/month', keyFeatures: ['Unlimited EFTs', '10 free ATM withdrawals', 'Free notifications'], vsfnb: 'weaker', vsfnbNote: 'R20 more expensive than FNB Platinum and no dedicated relationship banker at this tier' },
        ],
      },
      {
        name: 'Credit & Lending', icon: '💰', products: [
          { name: 'Business Credit Card', available: 'yes', fee: 'From R75/month', keyFeatures: ['Interest-free period', 'UCount Rewards', 'Supplementary cards', 'Travel insurance'], vsfnb: 'weaker', vsfnbNote: 'UCount Rewards for business spend is significantly weaker than FNB eBucks for Business' },
          { name: 'Business Overdraft', available: 'yes', fee: 'Interest on usage', keyFeatures: ['Revolving facility', 'Linked to account'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Overdraft' },
          { name: 'Business Loan', available: 'yes', fee: 'Prime-linked', keyFeatures: ['Up to R15 million', '12–60 months'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Loan in terms and amounts' },
          { name: 'Asset Finance', available: 'yes', fee: 'Fixed instalments', keyFeatures: ['Vehicles, equipment', 'Instalment sale or lease'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Asset Based Finance' },
          { name: 'Commercial Property Finance', available: 'yes', fee: 'Long-term', keyFeatures: ['Commercial property', 'Investment property'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Commercial Property Finance' },
          { name: 'Debtor Finance', available: 'yes', fee: 'Advance rate', keyFeatures: ['Invoice factoring and discounting', 'Credit insurance'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Debtor Finance' },
          { name: 'Trade Finance', available: 'yes', fee: 'Transaction-based', keyFeatures: ['Letters of credit', 'Import/export finance', 'Guarantees', 'Supply chain finance'], vsfnb: 'stronger', vsfnbNote: 'Standard Bank has broad trade finance capability — strong for businesses with Africa/international trade' },
        ],
      },
      {
        name: 'Savings & Investments', icon: '💵', products: [
          { name: 'Business Call Account', available: 'yes', fee: 'Tiered rates', keyFeatures: ['Instant access', 'Daily interest'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Business Savings' },
          { name: 'AutoShare', available: 'yes', fee: 'Asset management fee', keyFeatures: ['Unit trust investing', 'Regular investment', 'Online management'], vsfnb: 'similar', vsfnbNote: 'Similar to FNB 3PIM investment offering' },
        ],
      },
      {
        name: 'Transactional Services', icon: '⚙️', products: [
          { name: 'Merchant Services', available: 'yes', fee: 'Per transaction', keyFeatures: ['POS, mobile, online', 'Same-day settlement', 'SnapScan integration'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Merchant Services; same-day settlement available' },
          { name: 'Pan-African Business Banking', available: 'yes', fee: 'Based on usage', keyFeatures: ['Branches in 20+ African countries', 'Cross-border payments', 'African currency management', 'Trade corridors'], vsfnb: 'stronger', vsfnbNote: 'STANDARD BANK UNIQUE ADVANTAGE — unmatched pan-African presence. Critical for businesses operating in Africa beyond SA.' },
          { name: 'Fleet Card', available: 'yes', fee: 'Per vehicle', keyFeatures: ['Fuel card', 'Fleet management', 'GPS tracking'], vsfnb: 'similar', vsfnbNote: 'Comparable to FNB Fleet Card' },
          { name: 'Digital Business Banking', available: 'yes', fee: 'Included', keyFeatures: ['Online and app banking', 'Bulk payments', 'Multi-user access'], vsfnb: 'weaker', vsfnbNote: 'FNB App and Business Hub rated higher for digital experience and business tools' },
        ],
      },
    ],
    sourceDate: 'March 2026',
  },

  {
    id: 'investec',
    name: 'Investec South Africa',
    shortCode: 'INVESTEC',
    brandColor: '#002856',
    positioning: 'Premium private and business banking for high-net-worth clients',
    targetMarket: 'Professional firms, high-net-worth owners, established businesses R5M+ turnover with significant assets',
    strengths: [
      'Dedicated private banker with direct mobile number — true high-touch service',
      'Significantly better interest rates on business deposits (Fixed Deposits, Call)',
      'All-inclusive monthly fee — most transactions included at no extra charge',
      'Access to Investec wealth management, private equity, and investment products',
      'Premium brand and service experience',
      'Sophisticated online banking platform for cash management',
    ],
    weaknesses: [
      'Not suitable for most SMEs — high minimum requirements (typically R500K+ in assets/deposits)',
      'Not accessible without an introduction or referral in many cases',
      'Very limited product range for operational business banking',
      'No eWallet Pro, no Fleet Cards, no Cash Solutions',
      'No industry-specific banking (Agri, Healthcare)',
      'No Merchant Cash Advance',
      'Limited branch network — not a walk-in banking model',
      'Monthly fee (R450+) only cost-effective if transaction volumes are high',
    ],
    keyDifferentiators: [
      'Best deposit/investment rates in SA for business cash — materially better for R500K+ balances',
      'Private banker model — business owner has one direct contact for all needs',
      'Investec wealth management access — unique for business owners wanting integrated wealth and business banking',
    ],
    categories: [
      {
        name: 'Private Business Banking', icon: '👔', products: [
          { name: 'Private Business Account', available: 'premium', fee: 'R450+/month (relationship-based)', keyFeatures: ['All-inclusive monthly fee', 'Most transactions included', 'Private banker assigned', 'Premium online banking', 'Multi-currency capability'], vsfnb: 'stronger', vsfnbNote: 'For high-value clients, all-inclusive pricing and private banker model is superior to FNB\'s per-transaction pricing' },
        ],
      },
      {
        name: 'Lending', icon: '💰', products: [
          { name: 'Business Overdraft', available: 'premium', fee: 'Included in service', keyFeatures: ['High limits', 'Flexible drawdown', 'Private banker managed'], vsfnb: 'similar', vsfnbNote: 'Similar functionality to FNB overdraft but with private banker management' },
          { name: 'Commercial Property Finance', available: 'premium', fee: 'Premium rates', keyFeatures: ['Commercial and residential', 'Development finance', 'Higher loan amounts'], vsfnb: 'similar', vsfnbNote: 'Comparable capability — Investec may offer better rates for premium properties' },
          { name: 'Specialised Finance', available: 'premium', fee: 'Bespoke', keyFeatures: ['Structured deals', 'Leveraged buyouts', 'Management buy-ins', 'Acquisition finance'], vsfnb: 'stronger', vsfnbNote: 'For complex transactions and deal finance, Investec has deeper specialist capability than FNB' },
        ],
      },
      {
        name: 'Savings & Investments', icon: '📊', products: [
          { name: 'Business Fixed Deposit', available: 'yes', fee: 'Premium rates', keyFeatures: ['Best-in-market rates for large amounts', 'Capital guaranteed', 'Flexible terms'], vsfnb: 'stronger', vsfnbNote: 'INVESTEC LEADS — significantly better rates than FNB for amounts R500K+. Key competitive threat for businesses with large cash balances.' },
          { name: 'Business Call Account', available: 'yes', fee: 'Best-in-market rates', keyFeatures: ['Instant access', 'Premium rates vs peers', 'Daily interest'], vsfnb: 'stronger', vsfnbNote: 'INVESTEC LEADS — better call account rates than FNB. Businesses with R1M+ idle cash should be aware of this gap.' },
          { name: 'Wealth Management (via Investec Wealth)', available: 'premium', fee: 'AUM-based', keyFeatures: ['Equities, bonds, alternatives', 'Portfolio management', 'Integrated with banking', 'Estate planning'], vsfnb: 'stronger', vsfnbNote: 'Investec Wealth is significantly more sophisticated than FNB 3PIM for business owners with substantial assets' },
        ],
      },
    ],
    sourceDate: 'March 2026',
  },
]

// ─── SUMMARY INSIGHTS ───────────────────────────────────────────────────────
export const FNB_STRENGTHS_SUMMARY = [
  { title: 'First Business Zero', detail: 'Only major SA bank with a truly free (R0/month) business account — strong for startups and micro-businesses.' },
  { title: 'eWallet Pro', detail: 'Unique product with no direct competitor equivalent — paying unbanked staff via cell phone is a real FNB differentiator.' },
  { title: 'Merchant Cash Advance', detail: 'No other major SA bank offers repayment auto-deducted from daily card sales — removes traditional credit risk barriers.' },
  { title: 'eBucks for Business', detail: 'Strongest business rewards programme in SA — significantly more value than ABSA Rewards, UCount, or Greenbacks.' },
  { title: 'FNB Business Hub', detail: 'Most comprehensive in-app business tools (invoicing, Xero/Sage/QuickBooks, cash flow, VAT) — clear market leader.' },
  { title: 'FNB App Quality', detail: 'Consistently rated SA\'s top banking app — superior digital experience to all major competitors.' },
  { title: 'Agriculture & Healthcare Banking', detail: 'FNB has dedicated specialists for Agri and Healthcare — no competitor matches this depth of industry specialisation for SMEs.' },
  { title: 'Smart Safe / Cash Solutions', detail: 'Same-day credit on cash deposited into smart safe — strong for high-cash businesses vs competitors\' offerings.' },
]

export const FNB_GAPS_SUMMARY = [
  { title: 'Pan-African Banking', bank: 'Standard Bank', detail: 'Standard Bank has branches in 20+ African countries vs FNB\'s limited continental footprint. Critical gap for businesses expanding into Africa.' },
  { title: 'Premium Deposit Rates', bank: 'Investec', detail: 'Investec offers materially better business deposit/savings rates for amounts over R500K. Risk of losing cash-rich business clients.' },
  { title: 'Trade Finance Depth', bank: 'ABSA / Standard Bank', detail: 'Letters of credit, documentary collections, and import/export finance are more developed at ABSA and Standard Bank.' },
  { title: 'Fee Competitiveness (Simple Usage)', bank: 'Capitec', detail: 'For businesses with simple, low-volume needs, Capitec is R45/month cheaper than FNB Gold with no complex features needed.' },
  { title: 'SME Business Support Resources', bank: 'Nedbank', detail: 'Nedbank\'s SimplyBiz platform offers more free business development tools than FNB\'s equivalent — templates, legal, HR, mentoring.' },
  { title: 'Green / ESG Banking Products', bank: 'Nedbank', detail: 'Nedbank has a structured green banking offering including green deposits and ESG-linked finance. FNB has limited ESG-specific products.' },
  { title: 'Private Banking Experience', bank: 'Investec', detail: 'Investec\'s white-glove, single-point-of-contact model for high-net-worth business owners is a stronger premium proposition than FNB Enterprise.' },
  { title: 'Specialised / Deal Finance', bank: 'Investec', detail: 'For complex transactions (MBOs, acquisitions, structured deals), Investec has deeper specialist finance capability than FNB.' },
]

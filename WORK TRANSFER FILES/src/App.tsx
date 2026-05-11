import { useState, useRef, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage, QuickPrompt, IntakeData, ProductDetail } from './types'
import { BANK_DATA, calculateMonthlyCost, calculateBundleCost, DEFAULT_INPUTS } from './data/bankPricing'
import type { TransactionInput } from './data/bankPricing'
import {
  COMPETITOR_BANKS, GAP_MATRIX, FNB_STRENGTHS_SUMMARY, FNB_GAPS_SUMMARY,
} from './data/competitorProducts'
import type { CoverageLevel } from './data/competitorProducts'
import {
  SCENARIO_LIST, MOCK_ASSESSMENTS,
  getDecisionIcon, getScoreBandColor,
} from './data/creditScorecard'
import type { CreditAssessmentResult, Decision, PolicyResult } from './data/creditScorecard'
import { getMockPresence } from './data/businessPresence'
import type { BusinessPresenceResult, Sentiment } from './data/businessPresence'

// ─── Quick Prompt Suggestions ───────────────────────────────────────────────
const QUICK_PROMPTS: QuickPrompt[] = [
  { label: 'New business, zero fees', icon: '🌱', prompt: 'I have a customer starting a new small business who wants a bank account with zero monthly fees. What should I recommend?' },
  { label: 'Cash flow problems', icon: '💸', prompt: 'My customer runs a successful business but struggles with cash flow because clients pay on 60-day terms. What products can help?' },
  { label: 'Buy equipment / vehicles', icon: '🏗️', prompt: 'A customer wants to buy new machinery worth about R500,000 but doesn\'t want to drain working capital. What financing options are available?' },
  { label: 'Accept card payments', icon: '💳', prompt: 'I have a customer who runs a busy restaurant and only accepts cash. They want to start accepting card payments. What merchant solutions does FNB offer?' },
  { label: 'Buy business premises', icon: '🏢', prompt: 'My customer has been renting their factory for 10 years and wants to buy it. They need R4 million in financing. What property finance options are available?' },
  { label: 'Growing SME upgrade', icon: '📈', prompt: 'A customer runs a 5-year-old business with annual turnover of R8 million. They\'re looking to upgrade their banking. What account and products would you recommend?' },
  { label: 'Pay unbanked staff', icon: '👷', prompt: 'A construction company has 50 casual workers without bank accounts. How can they pay wages easily and securely?' },
  { label: 'Invest surplus cash', icon: '🏦', prompt: 'A customer has R800,000 sitting in their business current account they won\'t need for 6 months. What investment options does FNB offer?' },
]

// ─── Screen / Intake Types & Constants ───────────────────────────────────────
type Screen = 'home' | 'prompts' | 'chat' | 'applications' | 'credit'

const BANKS = ['FNB (First National Bank)', 'ABSA', 'Nedbank', 'Standard Bank', 'Capitec Business', 'Investec', 'African Bank', 'Multiple banks', 'Currently unbanked', 'Other']

const INDUSTRIES = [
  'Agriculture & Farming', 'Automotive & Transport', 'Business Services & Consulting',
  'Construction & Civil Engineering', 'Education & Training', 'Energy & Mining',
  'Financial Services', 'Food & Beverage', 'Healthcare & Medical', 'Hospitality & Tourism',
  'Import & Export / Trade', 'IT & Technology', 'Legal & Compliance', 'Manufacturing',
  'Media & Marketing', 'Non-profit & NGO', 'Property & Real Estate', 'Retail & Wholesale',
  'Security Services', 'Staffing & Recruitment', 'Telecommunications', 'Other',
]

const NON_TERM_PRODUCTS = ['cheque', 'credit-card', 'overdraft']

const START_PROMPT = `Based on the customer profile provided, recommend the most suitable FNB Business Banking products for this customer.

Start with a concise executive summary (2-3 sentences covering top 2-3 recommendations and why). Then provide detailed analysis for each recommended product including: why it fits, key benefits for this customer, fees/eligibility to note, and any cross-sell opportunities.`

const PRODUCT_OPTIONS = [
  { id: 'cheque', label: 'Cheque / current account' },
  { id: 'credit-card', label: 'Business credit card' },
  { id: 'overdraft', label: 'Overdraft facility' },
  { id: 'term-loan', label: 'Business loan / term loan' },
  { id: 'asset-finance', label: 'Asset finance (vehicles / equipment)' },
  { id: 'merchant', label: 'Merchant / card machine' },
  { id: 'property-finance', label: 'Commercial property finance' },
  { id: 'ewallet', label: 'eWallet / payroll solution' },
  { id: 'savings', label: 'Business savings / investment' },
  { id: 'fleet', label: 'Fleet / fuel card' },
]

// ─── Full FNB Product Set (Applications Screen) ───────────────────────────────
const APPLICATION_CATEGORIES = ['All', 'Transact', 'Lend', 'Save', 'Payments', 'Specialist']

const FNB_APPLICATIONS = [
  { id: 'fnb-zero',           label: 'First Business Zero Account',         category: 'Transact',   icon: '🌱' },
  { id: 'fnb-gold',           label: 'Gold Business Account',               category: 'Transact',   icon: '🏦' },
  { id: 'fnb-platinum',       label: 'Platinum Business Account',           category: 'Transact',   icon: '💎' },
  { id: 'fnb-enterprise',     label: 'Enterprise Business Account',         category: 'Transact',   icon: '🏢' },
  { id: 'overdraft',          label: 'Business Overdraft',                  category: 'Lend',       icon: '🔄' },
  { id: 'term-loan',          label: 'Business Term Loan',                  category: 'Lend',       icon: '💰' },
  { id: 'asset-finance',      label: 'Asset Based Finance',                 category: 'Lend',       icon: '🚛' },
  { id: 'property-finance',   label: 'Commercial Property Finance',         category: 'Lend',       icon: '🏗️' },
  { id: 'debtor-finance',     label: 'Debtor Finance / Invoice Discounting',category: 'Lend',       icon: '📄' },
  { id: 'merchant-advance',   label: 'Merchant Cash Advance',               category: 'Lend',       icon: '⚡' },
  { id: 'credit-card',        label: 'Business Credit Card',                category: 'Lend',       icon: '💳' },
  { id: 'savings',            label: 'Business Savings Account',            category: 'Save',       icon: '💵' },
  { id: 'fixed-deposit',      label: 'Fixed Deposit',                       category: 'Save',       icon: '🔒' },
  { id: 'merchant',           label: 'Merchant Services / Card Machine',    category: 'Payments',   icon: '🔧' },
  { id: 'ewallet',            label: 'eWallet Pro',                         category: 'Payments',   icon: '📱' },
  { id: 'fleet',              label: 'Fleet / Fuel Card',                   category: 'Payments',   icon: '⛽' },
  { id: 'smart-safe',         label: 'Smart Safe / Cash Solutions',         category: 'Payments',   icon: '🏧' },
  { id: 'business-hub',       label: 'FNB Business Hub',                    category: 'Payments',   icon: '💻' },
  { id: 'agri-banking',       label: 'Agriculture Banking',                 category: 'Specialist', icon: '🌾' },
  { id: 'healthcare-banking', label: 'Healthcare Banking',                  category: 'Specialist', icon: '🏥' },
  { id: 'forex-trade',        label: 'Forex / Trade Finance',               category: 'Specialist', icon: '🌍' },
  { id: 'insurance',          label: 'Business Insurance',                  category: 'Specialist', icon: '🛡️' },
  { id: 'ebucks',             label: 'eBucks for Business',                 category: 'Specialist', icon: '⭐' },
]

const OBJECTIVE_OPTIONS = [
  { id: 'buy-asset', label: '🏗️ Buy an asset' },
  { id: 'buy-stock', label: '📦 Buy stock / inventory' },
  { id: 'day-to-day', label: '💸 Day-to-day expenses' },
  { id: 'other', label: '💡 Other financial need' },
]

const ASSET_TYPE_OPTIONS = [
  { id: 'machines-vehicles', label: '🚚 Machines or vehicles' },
  { id: 'property', label: '🏢 Property' },
]

const CREDIT_PRODUCTS = ['overdraft', 'term-loan', 'asset-finance', 'property-finance', 'debtor-finance', 'merchant-advance', 'credit-card']

const OBJECTIVE_TO_PRODUCT: Record<string, string> = {
  'buy-asset-vehicles': 'asset-finance',
  'buy-asset-property': 'property-finance',
  'buy-stock': 'term-loan',
  'day-to-day': 'overdraft',
  'debtor-finance': 'debtor-finance',
  'merchant-advance': 'merchant-advance',
}

function deriveApplicationDetails(
  intakeData: IntakeData,
  existing: Record<string, { amount: string; term: string }>,
): Record<string, { amount: string; term: string }> {
  const result = { ...existing }
  const amounts = intakeData.desiredAmounts ?? {}
  const add = (productId: string, amount: string) => {
    if (!CREDIT_PRODUCTS.includes(productId)) return
    if (!result[productId] || (!result[productId].amount && !result[productId].term)) {
      result[productId] = { amount: amount.replace(/[^0-9.]/g, ''), term: result[productId]?.term ?? '' }
    }
  }
  Object.entries(amounts).forEach(([key, val]) => {
    if (!val) return
    const pid = OBJECTIVE_TO_PRODUCT[key]
    if (pid) add(pid, String(val))
  })
  if (intakeData.objectives.includes('buy-asset')) {
    if (amounts['buy-asset-vehicles']) add('asset-finance', String(amounts['buy-asset-vehicles']))
    if (amounts['buy-asset-property']) add('property-finance', String(amounts['buy-asset-property']))
  }
  return result
}

// ─── Affordability Calculator Config ─────────────────────────────────────────
interface CalcProductConfig {
  id: string
  label: string
  defaultRate: number
  minAmount: number
  maxAmount: number
  defaultAmount: number
  minTerm: number
  maxTerm: number
  defaultTerm: number
  type: 'instalment' | 'revolving'
}

const CALC_PRODUCT_CONFIGS: CalcProductConfig[] = [
  { id: 'term-loan',        label: 'Business Term Loan',            defaultRate: 14.75, minAmount: 50_000,   maxAmount: 15_000_000, defaultAmount: 500_000,   minTerm: 12,  maxTerm: 60,  defaultTerm: 36,  type: 'instalment' },
  { id: 'overdraft',        label: 'Business Overdraft',            defaultRate: 14.75, minAmount: 10_000,   maxAmount: 5_000_000,  defaultAmount: 500_000,   minTerm: 12,  maxTerm: 12,  defaultTerm: 12,  type: 'revolving'  },
  { id: 'asset-finance',    label: 'Asset Based Finance',           defaultRate: 13.75, minAmount: 50_000,   maxAmount: 20_000_000, defaultAmount: 500_000,   minTerm: 12,  maxTerm: 84,  defaultTerm: 60,  type: 'instalment' },
  { id: 'property-finance', label: 'Commercial Property Finance',   defaultRate: 13.25, minAmount: 500_000,  maxAmount: 50_000_000, defaultAmount: 2_000_000, minTerm: 60,  maxTerm: 240, defaultTerm: 240, type: 'instalment' },
  { id: 'credit-card',      label: 'Business Credit Card',          defaultRate: 18.00, minAmount: 5_000,    maxAmount: 500_000,    defaultAmount: 50_000,    minTerm: 12,  maxTerm: 12,  defaultTerm: 12,  type: 'revolving'  },
]

const PRODUCT_LABELS: Record<string, string> = {
  'cheque': 'Cheque / current account',
  'credit-card': 'Business credit card',
  'overdraft': 'Overdraft facility',
  'term-loan': 'Business loan / term loan',
  'asset-finance': 'Asset finance',
  'merchant': 'Merchant / card machine',
  'property-finance': 'Commercial property finance',
  'ewallet': 'eWallet / payroll solution',
  'savings': 'Business savings / investment',
  'fleet': 'Fleet / fuel card',
}

const OBJECTIVE_LABELS: Record<string, string> = {
  'buy-asset': 'Buy an asset',
  'buy-stock': 'Buy stock / inventory',
  'day-to-day': 'Fund day-to-day expenses',
  'other': 'Other',
}

const ASSET_LABELS: Record<string, string> = {
  'machines-vehicles': 'Machines or vehicles',
  'property': 'Commercial property',
}

// ─── Slider & Formatting Helpers ──────────────────────────────────────────────
// Turnover: piecewise linear 4-segment — aligns labels to slider positions
// Segment 0 (0–250):   R0 → R1M
// Segment 1 (250–500): R1M → R10M
// Segment 2 (500–750): R10M → R60M
// Segment 3 (750–1000): R60M → R150M
const TURNOVER_BREAKS = [0, 1_000_000, 10_000_000, 60_000_000, 150_000_000]
function sliderToTurnover(pos: number): number {
  if (pos <= 0) return 0
  const seg = Math.min(3, Math.floor(pos / 250))
  const t = (pos - seg * 250) / 250
  return Math.round(TURNOVER_BREAKS[seg] + t * (TURNOVER_BREAKS[seg + 1] - TURNOVER_BREAKS[seg]))
}
function turnoverToSlider(val: number): number {
  if (val <= 0) return 0
  for (let i = 0; i < 4; i++) {
    if (val <= TURNOVER_BREAKS[i + 1]) {
      const t = (val - TURNOVER_BREAKS[i]) / (TURNOVER_BREAKS[i + 1] - TURNOVER_BREAKS[i])
      return Math.round(i * 250 + t * 250)
    }
  }
  return 1000
}
function formatTurnover(val: number): string {
  if (val === 0) return 'R0'
  if (val >= 150_000_000) return 'R150M+'
  if (val >= 1_000_000) return `R${(val / 1_000_000).toFixed(val >= 10_000_000 ? 0 : 1)}M`
  if (val >= 1_000) return `R${(val / 1_000).toFixed(val >= 10_000 ? 0 : 1)}K`
  return `R${val}`
}

// Business age: linear 0–72 months
function formatAgeMonths(months: number): string {
  if (months === 0) return 'New business'
  if (months >= 72) return '72+ months'
  if (months < 12) return `${months} month${months !== 1 ? 's' : ''}`
  const y = Math.floor(months / 12)
  const m = months % 12
  if (m === 0) return `${y} year${y !== 1 ? 's' : ''}`
  return `${y}yr ${m}mo`
}

// Loan amount: logarithmic slider within product range
function sliderToAmount(pos: number, min: number, max: number): number {
  if (max <= min) return min
  const lMin = Math.log(Math.max(min, 1))
  const lMax = Math.log(max)
  return Math.round(Math.exp(lMin + (pos / 100) * (lMax - lMin)))
}
function amountToSlider(val: number, min: number, max: number): number {
  if (val <= min) return 0
  if (val >= max) return 100
  const lMin = Math.log(Math.max(min, 1))
  const lMax = Math.log(max)
  return Math.round(((Math.log(val) - lMin) / (lMax - lMin)) * 100)
}
function formatAmount(val: number): string {
  if (val >= 1_000_000) return `R${(val / 1_000_000).toFixed(val >= 10_000_000 ? 1 : 2)}M`
  if (val >= 1_000) return `R${(val / 1_000).toFixed(0)}K`
  return `R${val}`
}

// Monthly instalment calculation
// Standard NACM (Nominal Annual Compounded Monthly) PMT formula used by SA banks.
// Monthly rate r = annualRate / 12 / 100.
// All products (instalment and revolving) use full PMT — revolving facilities
// (overdraft, credit card) have a fixed 12-month term so capital + interest is included.
function calcInstalment(amount: number, annualRate: number, termMonths: number, _type: 'instalment' | 'revolving'): number {
  if (amount <= 0) return 0
  const r = annualRate / 100 / 12
  if (r === 0) return termMonths > 0 ? Math.round(amount / termMonths) : 0
  const factor = Math.pow(1 + r, termMonths)
  return Math.round((amount * r * factor) / (factor - 1))
}

// Inverse PMT — max loan amount a given monthly budget can service (NACM).
function maxLoanForBudget(budget: number, annualRate: number, termMonths: number, _type: 'instalment' | 'revolving'): number {
  if (budget <= 0) return 0
  const r = annualRate / 100 / 12
  if (r === 0) return Math.round(budget * termMonths)
  const factor = Math.pow(1 + r, termMonths)
  return Math.round(budget * (factor - 1) / (r * factor))
}

function fmtRand(n: number): string {
  return 'R' + n.toLocaleString('en-ZA')
}

function buildCustomerContext(data: IntakeData, presence?: BusinessPresenceResult | null): string {
  const parts: string[] = []
  if (data.businessName) parts.push(`Business Name: ${data.businessName}`)
  if (data.registeredName && data.registeredName !== data.businessName) parts.push(`Registered Name: ${data.registeredName}`)
  if (data.industry) parts.push(`Industry: ${data.industry}`)
  if (data.turnover) parts.push(`Annual Turnover: ${data.turnover}`)
  if (data.businessAge) parts.push(`Business Age: ${data.businessAge}`)
  if (data.currentBank) parts.push(`Current Bank: ${data.currentBank}`)
  if (data.currentProducts.length > 0) {
    const productLines = data.currentProducts.map(pid => {
      const label = PRODUCT_LABELS[pid] ?? pid
      const detail = data.productDetails?.[pid]
      if (!detail) return label
      const parts: string[] = []
      if (detail.initialLimit) parts.push(`limit: ${detail.initialLimit}`)
      if (detail.currentBalance) parts.push(`balance: ${detail.currentBalance}`)
      if (detail.startDate) parts.push(`started: ${detail.startDate}`)
      if (detail.originalTerm) parts.push(`term: ${detail.originalTerm} months`)
      if (detail.remainingTerm) parts.push(`remaining: ${detail.remainingTerm} months`)
      return parts.length > 0 ? `${label} (${parts.join(', ')})` : label
    })
    parts.push(`Current Products:\n${productLines.map(l => `  - ${l}`).join('\n')}`)
  }
  if (data.objectives.length > 0) {
    const objLines = data.objectives.map(oid => {
      const label = OBJECTIVE_LABELS[oid] ?? oid
      if (oid === 'buy-asset') {
        const vehAmt = data.desiredAmounts?.['buy-asset-vehicles']
        const propAmt = data.desiredAmounts?.['buy-asset-property']
        const details: string[] = []
        if (vehAmt) details.push(`vehicles/machines: R${vehAmt}`)
        if (propAmt) details.push(`property: R${propAmt}`)
        return details.length > 0 ? `${label} (${details.join(', ')})` : label
      }
      const amount = data.desiredAmounts?.[oid]
      return amount ? `${label} – desired amount: ${amount}` : label
    })
    parts.push(`Financial Objectives:\n${objLines.map(l => `  - ${l}`).join('\n')}`)
  }
  if (data.objectives.includes('day-to-day') && data.dayToDayDetail) {
    parts.push(`Day-to-day Details: ${data.dayToDayDetail}`)
  }
  if (data.objectives.includes('other') && data.otherObjective) {
    parts.push(`Other Need: ${data.otherObjective}`)
  }
  if (presence && presence.source !== 'mock') {
    const p = presence as any
    const platforms: string[] = []
    if (p.website?.found) platforms.push(`Website: ${p.website.url}`)
    if (p.googleBusiness?.found) platforms.push(`Google Business: ${p.googleBusiness.rating}★ (${p.googleBusiness.reviews} reviews, category: ${p.googleBusiness.category})`)
    if (p.facebook?.found) platforms.push(`Facebook: ${p.facebook.url}`)
    if (p.linkedin?.found) platforms.push(`LinkedIn: ${p.linkedin.url}`)
    if (p.instagram?.found) platforms.push(`Instagram: ${p.instagram.url}`)
    const mediaLines: string[] = p.mediaReports?.length
      ? p.mediaReports.map((r: any) => `  - [${r.sentiment}] ${r.title} (${r.source}, ${r.date})`)
      : []
    const sourceLabel = p.source === 'ai' ? 'Claude AI' : p.source === 'gemini' ? 'Gemini AI' : 'Company Info API'
    if (platforms.length || mediaLines.length) {
      const block = [`Online Presence (via ${sourceLabel}):`]
      platforms.forEach(pl => block.push(`  ${pl}`))
      if (mediaLines.length) { block.push('  News / Media:'); mediaLines.forEach(ml => block.push(ml)) }
      parts.push(block.join('\n'))
    }
  }
  return parts.join('\n')
}

interface LeadData { name: string; phone: string; email: string; products: string }

function exportToHtml(msgs: ChatMessage[], intakeData: IntakeData | null, leadData?: LeadData | null, presenceResult?: BusinessPresenceResult | null) {
  const date = new Date().toLocaleString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const leadHtml = leadData ? `<div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:8px;padding:14px 16px;margin-bottom:16px"><h3 style="font-size:13px;font-weight:700;color:#1e40af;margin:0 0 8px">📋 Lead / Referral Capture</h3><table style="width:100%;border-collapse:collapse"><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af;width:160px">Customer Name</td><td style="padding:3px 6px;font-size:12px">${leadData.name}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Phone</td><td style="padding:3px 6px;font-size:12px">${leadData.phone}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Email</td><td style="padding:3px 6px;font-size:12px">${leadData.email}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Recommended Products</td><td style="padding:3px 6px;font-size:12px">${leadData.products}</td></tr></table></div>` : ''
  const profileHtml = intakeData ? (() => {
    const lines = buildCustomerContext(intakeData).split('\n')
    const rows = lines.map(l => {
      const idx = l.indexOf(': ')
      if (idx === -1) return `<tr><td colspan="2" style="padding:3px 6px;font-size:12px">${l}</td></tr>`
      return `<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#166534;width:180px">${l.slice(0, idx)}</td><td style="padding:3px 6px;font-size:12px">${l.slice(idx + 2)}</td></tr>`
    }).join('')
    return `<div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:8px;padding:14px 16px;margin-bottom:20px"><h3 style="font-size:13px;font-weight:700;color:#15803d;margin:0 0 10px">👤 Customer Profile</h3><table style="width:100%;border-collapse:collapse">${rows}</table></div>`
  })() : ''
  const presenceHtml = (() => {
    if (!presenceResult || presenceResult.source === 'mock') return ''
    const p = presenceResult as any
    const rows: string[] = []
    if (p.website?.found) rows.push(`<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af;width:160px">Website</td><td style="padding:3px 6px;font-size:12px">${p.website.url}</td></tr>`)
    if (p.googleBusiness?.found) rows.push(`<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Google Business</td><td style="padding:3px 6px;font-size:12px">${p.googleBusiness.rating}★ · ${p.googleBusiness.reviews} reviews · ${p.googleBusiness.category}</td></tr>`)
    if (p.facebook?.found) rows.push(`<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Facebook</td><td style="padding:3px 6px;font-size:12px">${p.facebook.url}</td></tr>`)
    if (p.linkedin?.found) rows.push(`<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">LinkedIn</td><td style="padding:3px 6px;font-size:12px">${p.linkedin.url}</td></tr>`)
    if (p.instagram?.found) rows.push(`<tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Instagram</td><td style="padding:3px 6px;font-size:12px">${p.instagram.url}</td></tr>`)
    const newsRows = (p.mediaReports ?? []).map((r: any) => `<tr><td colspan="2" style="padding:3px 6px;font-size:12px"><span style="background:${r.sentiment === 'Positive' ? '#dcfce7' : r.sentiment === 'Negative' ? '#fee2e2' : '#fef9c3'};border-radius:3px;padding:1px 5px;font-size:10px;font-weight:700">${r.sentiment}</span> ${r.title} <span style="color:#6b7280">(${r.source}, ${r.date})</span></td></tr>`).join('')
    if (!rows.length && !newsRows) return ''
    const sourceLabel = p.source === 'ai' ? 'Claude AI' : p.source === 'gemini' ? 'Gemini AI' : 'Company Info API'
    return `<div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:8px;padding:14px 16px;margin-bottom:16px"><h3 style="font-size:13px;font-weight:700;color:#1e40af;margin:0 0 10px">🌐 Online Presence (via ${sourceLabel})</h3><table style="width:100%;border-collapse:collapse">${rows.join('')}${newsRows ? `<tr><td style="padding:6px 6px 3px;font-size:11px;font-weight:700;color:#1e40af;text-transform:uppercase;letter-spacing:.3px" colspan="2">News / Media</td></tr>${newsRows}` : ''}</table></div>`
  })()
  const messagesHtml = msgs.map(m => {
    const time = m.timestamp.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })
    const role = m.role === 'user' ? 'Sales Advisor' : 'FNB AI Advisor'
    const body = m.content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')
    const bg = m.role === 'user' ? '#e8f5ee' : '#f8f9fa'
    const border = m.role === 'user' ? '#009a44' : '#d1d5db'
    return `<div style="margin-bottom:14px"><div style="font-size:10px;color:#777;margin-bottom:3px"><strong style="font-size:11px;color:#333">${role}</strong> ${time}</div><div style="padding:10px 14px;border-radius:6px;font-size:12.5px;line-height:1.6;background:${bg};border-left:3px solid ${border}">${body}</div></div>`
  }).join('')
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>FNB Advisory Chat – ${date}</title></head><body style="font-family:Arial,sans-serif;font-size:13px;color:#111;background:#fff;margin:0;padding:0"><div style="max-width:760px;margin:0 auto;padding:24px"><div style="background:#009a44;color:white;padding:16px 20px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:17px;font-weight:700">FNB Business Banking — Advisory Chat</div><div style="font-size:11px;opacity:.85;margin-top:3px">Frontline Sales Support Tool · Confidential</div></div><div style="text-align:right;font-size:11px"><div>${date}</div><div>${msgs.length} message${msgs.length !== 1 ? 's' : ''}</div></div></div>${leadHtml}${profileHtml}${presenceHtml}${messagesHtml}<div style="text-align:center;font-size:10px;color:#aaa;margin-top:24px;padding-top:12px;border-top:1px solid #eee">For internal use only · FNB Business Banking · © ${new Date().getFullYear()} First National Bank</div></div></body></html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `FNB-Chat-${new Date().toISOString().slice(0, 10)}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportCreditChatHtml(msgs: { id: string; role: string; content: string }[], scenarioName: string) {
  const date = new Date().toLocaleString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const messagesHtml = msgs.map(m => {
    const role = m.role === 'user' ? 'Sales Advisor' : 'FNB AI Advisor'
    const body = m.content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')
    const bg = m.role === 'user' ? '#e8f5ee' : '#f8f9fa'
    const border = m.role === 'user' ? '#009a44' : '#d1d5db'
    return `<div style="margin-bottom:14px"><div style="font-size:11px;font-weight:600;color:#333;margin-bottom:3px">${role}</div><div style="padding:10px 14px;border-radius:6px;font-size:12.5px;line-height:1.6;background:${bg};border-left:3px solid ${border}">${body}</div></div>`
  }).join('')
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Credit Assessment Chat – ${scenarioName}</title></head><body style="font-family:Arial,sans-serif;font-size:13px;color:#111;background:#fff;margin:0;padding:0"><div style="max-width:720px;margin:0 auto;padding:24px"><div style="background:#f59e0b;color:white;padding:16px 20px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:17px;font-weight:700">FNB Credit Assessment — Advisory Chat</div><div style="font-size:11px;opacity:.9;margin-top:3px">${scenarioName}</div></div><div style="text-align:right;font-size:11px">${date}</div></div>${messagesHtml}<div style="text-align:center;font-size:10px;color:#aaa;margin-top:24px;padding-top:12px;border-top:1px solid #eee">For internal use only · FNB Credit · © ${new Date().getFullYear()} First National Bank</div></div></body></html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `FNB-Credit-Chat-${new Date().toISOString().slice(0, 10)}.html`
  document.body.appendChild(a); a.click(); document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportJudgementalProposal(
  a: CreditAssessmentResult,
  allocations: Record<string, number>,
  monthlyBudget: number,
  motivation?: string,
  intakeData?: IntakeData | null,
  presenceResult?: BusinessPresenceResult | null,
  appDetails?: Record<string, { amount: string; term: string }>,
) {
  const date = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })
  const fmt = (n: number) => 'R ' + n.toLocaleString('en-ZA')

  const ownerRows = a.owners.map(o => `
    <div class="owner-card">
      <h4>${o.ownerName} &mdash; ${o.ownerRole}</h4>
      <table>
        <tr><td>ID Number</td><td>${o.idNumberMasked}</td><td>Credit Score</td><td><strong>${o.creditScore > 0 ? o.creditScore + ' / 999' : 'N/A'}</strong> &mdash; ${o.scoreBand}</td></tr>
        <tr><td>Payment History</td><td>${o.paymentHistory}</td><td>Debt-to-Income</td><td style="color:${o.debtToIncomeRatio > 50 ? '#dc2626' : o.debtToIncomeRatio > 35 ? '#d97706' : '#16a34a'}">${o.debtToIncomeRatio > 0 ? o.debtToIncomeRatio + '%' : 'N/A'}</td></tr>
        <tr><td>Adverse Listings</td><td style="color:${o.adverseListings > 0 ? '#dc2626' : '#16a34a'}">${o.adverseListings}</td><td>Judgments</td><td style="color:${o.judgments > 0 ? '#dc2626' : '#16a34a'}">${o.judgments}</td></tr>
        <tr><td>Months in Credit</td><td>${o.monthsInCredit}</td><td>Active Accounts</td><td>${o.activeAccounts}</td></tr>
        <tr><td>Deceased</td><td>${o.deceasedFlag ? '<span style="color:#dc2626">YES ❌</span>' : 'No ✅'}</td><td>Fraud Flag</td><td>${o.fraudFlag ? '<span style="color:#dc2626">ACTIVE ❌</span>' : 'None ✅'}</td></tr>
      </table>
      ${o.accounts.length ? `<table class="mt"><tr><th>Account</th><th>Balance</th><th>Status</th></tr>${o.accounts.map(ac => `<tr><td>${ac.type}</td><td>${fmt(ac.balance)}</td><td style="color:${ac.status === 'Current' ? '#16a34a' : ac.status === 'Default' ? '#dc2626' : '#d97706'}">${ac.status}${ac.lateMonths ? ` (${ac.lateMonths}mo late)` : ''}</td></tr>`).join('')}</table>` : ''}
    </div>`).join('')

  const policyRows = a.policyRules.map(r => `
    <tr class="policy-${r.result.toLowerCase()}">
      <td>${r.result === 'PASS' ? '✅' : r.result === 'FAIL' ? '❌' : '⚠️'}</td>
      <td>${r.ruleName}</td>
      <td>${r.result !== 'PASS' ? r.customerMessage : '&mdash;'}</td>
    </tr>`).join('')

  const productRows = a.productDecisions.map(pd => `
    <tr>
      <td>${pd.productName}</td>
      <td>${pd.requestedAmount > 0 ? fmt(pd.requestedAmount) : '&mdash;'}</td>
      <td><strong style="color:${pd.decision === 'APPROVE' ? '#16a34a' : pd.decision === 'REFER' ? '#d97706' : '#dc2626'}">${pd.decision === 'APPROVE' ? '✅' : pd.decision === 'REFER' ? '⚠️' : '❌'} ${pd.decision}</strong></td>
      <td>${pd.approvedAmount ? fmt(pd.approvedAmount) : '&mdash;'}</td>
      <td>${pd.interestRate ?? '&mdash;'}</td>
      <td>${pd.instalment ?? '&mdash;'}</td>
    </tr>`).join('')

  const referReasons = a.productDecisions.flatMap(pd =>
    pd.customerFriendlyReasons.map(r => `<li><em>${pd.productName}:</em> ${r}</li>`)
  ).join('')

  const warnFail = a.policyRules.filter(r => r.result !== 'PASS').map(r =>
    `<li><strong>${r.ruleName}:</strong> ${r.customerMessage}</li>`
  ).join('')

  const approvedAllocRows = a.productDecisions.filter(pd => pd.decision === 'APPROVE' && pd.rateNumeric != null).map(pd => {
    const alloc = allocations[pd.productCode] ?? (pd.approvedAmount ?? 0)
    return `<tr><td>${pd.productName}</td><td>${fmt(pd.approvedAmount ?? 0)}</td><td>${fmt(alloc)}</td><td>${pd.interestRate ?? '&mdash;'}</td><td>${pd.instalment ?? '&mdash;'}</td></tr>`
  }).join('')

  const intakeProfileSection = (() => {
    if (!intakeData) return ''
    const fields: [string, string][] = []
    if (intakeData.registeredName && intakeData.registeredName !== intakeData.businessName) fields.push(['Registered Name', intakeData.registeredName])
    if (intakeData.currentBank) fields.push(['Current Bank', intakeData.currentBank])
    const objLabels: Record<string, string> = { 'buy-asset': 'Buy Asset', 'buy-stock': 'Buy Stock', 'day-to-day': 'Day-to-day expenses', 'other': 'Other' }
    if (intakeData.objectives?.length) fields.push(['Financial Objectives', intakeData.objectives.map(o => objLabels[o] ?? o).join(', ')])
    if (intakeData.currentProducts?.length) {
      const pl: Record<string, string> = { cheque: 'Cheque Account', 'credit-card': 'Credit Card', overdraft: 'Overdraft', 'term-loan': 'Term Loan', 'asset-finance': 'Asset Finance', merchant: 'Merchant', 'property-finance': 'Property Finance', ewallet: 'eWallet', savings: 'Savings', fleet: 'Fleet Card' }
      fields.push(['Current Products', intakeData.currentProducts.map(p => pl[p] ?? p).join(', ')])
    }
    if (!fields.length) return ''
    const rows = fields.map(([k, v]) => `<tr><td style="padding:6px 8px;font-size:12px;font-weight:600;color:#007a35;width:200px">${k}</td><td style="padding:6px 8px;font-size:12px">${v}</td></tr>`).join('')
    return `<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#007a35;border-bottom:2px solid #007a35;padding-bottom:5px;margin:24px 0 12px">1b. Additional Customer Information</h3><table style="width:100%;border-collapse:collapse">${rows}</table>`
  })()

  const presenceSection = (() => {
    if (!presenceResult || (presenceResult as any).source === 'mock') return ''
    const p = presenceResult as any
    const rows: string[] = []
    if (p.website?.found) rows.push(`<tr><td style="padding:6px 8px;font-size:12px;font-weight:600;color:#1e40af;width:200px">Website</td><td style="padding:6px 8px;font-size:12px">${p.website.url}</td></tr>`)
    if (p.googleBusiness?.found) rows.push(`<tr><td style="padding:6px 8px;font-size:12px;font-weight:600;color:#1e40af">Google Business</td><td style="padding:6px 8px;font-size:12px">${p.googleBusiness.rating}★ &mdash; ${p.googleBusiness.reviews} reviews &mdash; ${p.googleBusiness.category}</td></tr>`)
    if (p.facebook?.found) rows.push(`<tr><td style="padding:6px 8px;font-size:12px;font-weight:600;color:#1e40af">Facebook</td><td style="padding:6px 8px;font-size:12px">${p.facebook.url}</td></tr>`)
    if (p.linkedin?.found) rows.push(`<tr><td style="padding:6px 8px;font-size:12px;font-weight:600;color:#1e40af">LinkedIn</td><td style="padding:6px 8px;font-size:12px">${p.linkedin.url}</td></tr>`)
    const newsRows = (p.mediaReports ?? []).map((r: any) => `<tr><td colspan="2" style="padding:5px 8px;font-size:12px"><span style="background:${r.sentiment === 'Positive' ? '#dcfce7' : r.sentiment === 'Negative' ? '#fee2e2' : '#fef9c3'};border-radius:3px;padding:1px 5px;font-size:10px;font-weight:700">${r.sentiment}</span> ${r.title} <em style="color:#6b7280">(${r.source}, ${r.date})</em></td></tr>`).join('')
    if (!rows.length && !newsRows) return ''
    const sourceLabel = p.source === 'ai' ? 'Claude AI' : p.source === 'gemini' ? 'Gemini AI' : 'Company Info API'
    return `<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#1e40af;border-bottom:2px solid #1e40af;padding-bottom:5px;margin:24px 0 12px">1c. Online Presence &amp; News (via ${sourceLabel})</h3><table style="width:100%;border-collapse:collapse">${rows.join('')}${newsRows ? `<tr><td colspan="2" style="padding:8px 8px 3px;font-size:11px;font-weight:700;text-transform:uppercase;color:#1e40af;letter-spacing:.3px">News / Media</td></tr>${newsRows}` : ''}</table>`
  })()

  const requestedLimitsSection = (() => {
    if (!appDetails) return ''
    const rows = Object.entries(appDetails).filter(([, d]) => d.amount).map(([id, d]) => {
      const app = [
        { id: 'overdraft', label: 'Business Overdraft' }, { id: 'term-loan', label: 'Business Term Loan' },
        { id: 'asset-finance', label: 'Asset Based Finance' }, { id: 'property-finance', label: 'Commercial Property Finance' },
        { id: 'debtor-finance', label: 'Debtor Finance' }, { id: 'merchant-advance', label: 'Merchant Cash Advance' },
        { id: 'credit-card', label: 'Business Credit Card' },
      ].find(a => a.id === id)
      const label = app?.label ?? id
      return `<tr><td style="padding:6px 8px;font-size:12px">${label}</td><td style="padding:6px 8px;font-size:12px;font-weight:600">${fmt(parseInt(d.amount.replace(/\D/g, '')) || 0)}</td><td style="padding:6px 8px;font-size:12px">${d.term ? d.term + ' months' : '&mdash;'}</td></tr>`
    }).join('')
    if (!rows) return ''
    return `<h3 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#007a35;border-bottom:2px solid #007a35;padding-bottom:5px;margin:24px 0 12px">3b. Requested Credit Limits (from Application)</h3><table style="width:100%;border-collapse:collapse"><tr style="background:#007a35"><th style="padding:7px 8px;font-size:11px;color:white;text-align:left">Product</th><th style="padding:7px 8px;font-size:11px;color:white;text-align:left">Requested Amount</th><th style="padding:7px 8px;font-size:11px;color:white;text-align:left">Term</th></tr>${rows}</table>`
  })()

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Judgemental Credit Proposal &mdash; ${a.businessName}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 13px; color: #111; background: #f5f5f5; }
  .page { max-width: 900px; margin: 32px auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 16px rgba(0,0,0,0.1); }
  .header { background: #007a35; color: white; padding: 24px 28px; border-radius: 6px 6px 0 0; margin: -40px -40px 28px; display: flex; justify-content: space-between; align-items: flex-start; }
  .header h1 { font-size: 20px; font-weight: 800; }
  .header p { font-size: 12px; opacity: 0.85; margin-top: 4px; }
  .header-right { text-align: right; font-size: 12px; opacity: 0.9; }
  .refer-banner { background: #fffbeb; border: 2px solid #d97706; border-radius: 6px; padding: 14px 18px; margin-bottom: 24px; display: flex; align-items: center; gap: 12px; }
  .refer-banner .icon { font-size: 28px; }
  .refer-banner h2 { font-size: 16px; color: #92400e; }
  .refer-banner p { font-size: 12px; color: #78350f; margin-top: 3px; }
  h3 { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; color: #007a35; border-bottom: 2px solid #007a35; padding-bottom: 5px; margin: 24px 0 12px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  th { background: #007a35; color: white; padding: 7px 10px; font-size: 11px; text-align: left; }
  td { padding: 7px 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) td { background: #f9fafb; }
  .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
  .detail-item { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 5px; padding: 10px 12px; }
  .detail-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6b7280; letter-spacing: 0.3px; }
  .detail-value { font-size: 14px; font-weight: 600; color: #111; margin-top: 2px; }
  .owner-card { border: 1.5px solid #e5e7eb; border-radius: 6px; padding: 14px; margin-bottom: 12px; }
  .owner-card h4 { font-size: 13px; font-weight: 700; color: #007a35; margin-bottom: 10px; }
  .policy-pass td { background: #f0fdf4; }
  .policy-fail td { background: #fef2f2; }
  .policy-warn td { background: #fffbeb; }
  .mt { margin-top: 10px; }
  ul { padding-left: 20px; }
  li { margin-bottom: 5px; line-height: 1.5; }
  .summary-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 14px 16px; line-height: 1.7; margin-bottom: 8px; }
  .notes-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 14px 16px; margin-top: 16px; }
  .notes-box h3 { color: #92400e; border-color: #d97706; }
  .score-info { font-size: 13px; margin-bottom: 12px; }
  .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; }
  @media print { body { background: white; } .page { box-shadow: none; margin: 0; } }
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div>
      <h1>Judgemental Credit Assessment Proposal</h1>
      <p>FNB Business Banking &mdash; Frontline to Credit Referral</p>
    </div>
    <div class="header-right">
      <div>Ref: ${a.assessmentId}</div>
      <div>Date: ${date}</div>
      <div>Score: ${a.overallScore > 0 ? a.overallScore + ' / 1000 (' + a.scoreBandLabel + ')' : 'Policy Stop — Not Scored'}</div>
    </div>
  </div>

  <div class="refer-banner">
    <div class="icon">⚠️</div>
    <div>
      <h2>REFERRED FOR JUDGEMENTAL ASSESSMENT</h2>
      <p>This application has been referred by the automated scorecard and requires a credit analyst to review and make a final decision.</p>
    </div>
  </div>

  <h3>1. Business Details</h3>
  <div class="detail-grid">
    <div class="detail-item"><div class="detail-label">Business Name</div><div class="detail-value">${a.businessName}</div></div>
    <div class="detail-item"><div class="detail-label">Registration Number</div><div class="detail-value">${a.registrationNumber}</div></div>
    <div class="detail-item"><div class="detail-label">Industry</div><div class="detail-value">${a.industry}</div></div>
    <div class="detail-item"><div class="detail-label">Annual Turnover</div><div class="detail-value">${a.turnover}</div></div>
    <div class="detail-item"><div class="detail-label">Time in Business</div><div class="detail-value">${a.businessAge}</div></div>
    <div class="detail-item"><div class="detail-label">Assessment Date</div><div class="detail-value">${a.assessmentDate}</div></div>
  </div>
  ${intakeProfileSection}
  ${presenceSection}

  <h3>2. Owner Bureau Profiles</h3>
  ${ownerRows}

  <h3>3. Policy Rule Results</h3>
  <table>
    <tr><th width="40">Result</th><th>Rule</th><th>Note</th></tr>
    ${policyRows}
  </table>
  ${requestedLimitsSection}

  <h3>4. Products Applied For &amp; Scorecard Decision</h3>
  ${a.overallScore > 0 ? `<p class="score-info">Overall Score: <strong>${a.overallScore} / 1000</strong> &mdash; ${a.scoreBandLabel}</p>` : ''}
  <table>
    <tr><th>Product</th><th>Requested</th><th>Decision</th><th>Approved Amount</th><th>Rate</th><th>Instalment</th></tr>
    ${productRows}
  </table>

  <h3>5. Refer Reasons</h3>
  ${warnFail ? `<p style="font-weight:700;margin-bottom:8px">Policy Warnings / Fails:</p><ul>${warnFail}</ul>` : ''}
  <p style="font-weight:700;margin:12px 0 8px">Product-level refer reasons:</p>
  <ul>${referReasons}</ul>

  ${approvedAllocRows ? `
  <h3>6. Affordability Snapshot</h3>
  <p style="margin-bottom:8px">Monthly budget used for assessment: <strong>${fmt(monthlyBudget)}/mo</strong></p>
  <table>
    <tr><th>Product</th><th>Approved Limit</th><th>Allocated Limit</th><th>Rate</th><th>Est. Instalment</th></tr>
    ${approvedAllocRows}
  </table>` : ''}

  <h3>${approvedAllocRows ? '7' : '6'}. Frontline Summary &amp; Recommendation</h3>
  <div class="summary-box">${a.frontlineSummary}</div>

  ${motivation?.trim() ? `
  <div class="summary-box" style="background:#eff6ff;border-color:#bfdbfe;margin-top:10px">
    <strong style="display:block;margin-bottom:6px;color:#1d4ed8">📝 Frontline Advisor Motivation</strong>
    ${motivation.trim().replace(/\n/g, '<br/>')}
  </div>` : ''}

  <div class="notes-box">
    <h3>Frontline Proposal Notes</h3>
    <p style="margin-bottom:10px">The following information is submitted by the frontline advisor in support of this referral:</p>
    <ul>
      ${a.conversationStarters.map(s => `<li>${s}</li>`).join('')}
    </ul>
    ${a.reapplicationGuidance ? `<p style="margin-top:12px"><strong>Re-application guidance on file:</strong> ${a.reapplicationGuidance}</p>` : ''}
  </div>

  <div class="footer">
    <span>Generated by FNB Business Product Advisor &mdash; For internal use only</span>
    <span>Printed: ${date}</span>
  </div>
</div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a2 = document.createElement('a')
  a2.href = url
  a2.download = `FNB-Judgemental-Proposal-${a.assessmentId}-${new Date().toISOString().slice(0,10)}.html`
  document.body.appendChild(a2)
  a2.click()
  document.body.removeChild(a2)
  URL.revokeObjectURL(url)
}

function exportPricingHtml(
  results: { bank: import('./data/bankPricing').BankData; breakdown: import('./data/bankPricing').FeeBreakdown }[],
  inputs: TransactionInput,
  useBundle: boolean,
  parsedBank: string | null,
  leadData?: LeadData | null
) {
  const date = new Date().toLocaleString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const fmt = (n: number) => `R${n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const feeRows = useBundle
    ? '<tr><td colspan="2" style="padding:4px 8px;font-size:11px;color:#777">Flat bundle fee — per-transaction breakdown not applicable</td></tr>'
    : `<tr><td style="padding:4px 8px;font-size:11px">Cash deposited/month</td><td style="padding:4px 8px;font-size:11px;text-align:right">${fmt(inputs.cashDepositMonthly)}</td></tr>
       <tr><td style="padding:4px 8px;font-size:11px">EFT payments</td><td style="padding:4px 8px;font-size:11px;text-align:right">${inputs.eftPayments}</td></tr>
       <tr><td style="padding:4px 8px;font-size:11px">ATM withdrawals</td><td style="padding:4px 8px;font-size:11px;text-align:right">${inputs.atmWithdrawals} × avg ${fmt(inputs.avgAtmAmount)}</td></tr>
       <tr><td style="padding:4px 8px;font-size:11px">Debit orders</td><td style="padding:4px 8px;font-size:11px;text-align:right">${inputs.debitOrders}</td></tr>`
  const bankRows = results.map(({ bank, breakdown }, idx) =>
    `<tr style="background:${idx % 2 === 0 ? '#f9fafb' : '#fff'}">
      <td style="padding:8px 12px;font-size:12px;font-weight:600">#${idx + 1} ${bank.bankName}</td>
      <td style="padding:8px 12px;font-size:11px;color:#555">${bank.accountName}</td>
      <td style="padding:8px 12px;font-size:13px;font-weight:700;text-align:right;color:${idx === 0 ? '#009a44' : '#111'}">${fmt(breakdown.total)}</td>
      <td style="padding:8px 12px;font-size:11px;text-align:right;color:#555">${idx > 0 ? `+${fmt(breakdown.total - results[0].breakdown.total)}/mo more` : '✓ Lowest'}</td>
    </tr>`
  ).join('')
  const leadHtmlSection = leadData ? `<div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:8px;padding:14px 16px;margin-bottom:16px"><h3 style="font-size:13px;font-weight:700;color:#1e40af;margin:0 0 8px">📋 Lead / Referral</h3><table style="width:100%;border-collapse:collapse"><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af;width:140px">Customer</td><td style="padding:3px 6px;font-size:12px">${leadData.name}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Phone</td><td style="padding:3px 6px;font-size:12px">${leadData.phone}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Email</td><td style="padding:3px 6px;font-size:12px">${leadData.email}</td></tr><tr><td style="padding:3px 6px;font-size:12px;font-weight:600;color:#1e40af">Products</td><td style="padding:3px 6px;font-size:12px">${leadData.products}</td></tr></table></div>` : ''
  const contextNote = parsedBank ? `<p style="font-size:12px;color:#555;margin:0 0 16px">Based on ${parsedBank} statement · ${useBundle ? 'Bundle pricing' : 'Pay-per-use pricing'}</p>` : ''
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>FNB Banking Cost Comparison – ${date}</title></head><body style="font-family:Arial,sans-serif;font-size:13px;color:#111;background:#fff;margin:0;padding:0"><div style="max-width:720px;margin:0 auto;padding:24px"><div style="background:#009a44;color:white;padding:16px 20px;margin-bottom:20px"><div style="font-size:17px;font-weight:700">Business Banking Cost Comparison</div><div style="font-size:11px;opacity:.85;margin-top:3px">FNB Business Banking · ${date}</div></div>${leadHtmlSection}${contextNote}<h3 style="font-size:14px;font-weight:700;margin:0 0 8px">Transaction Profile</h3><table style="width:100%;border-collapse:collapse;margin-bottom:20px;border:1px solid #e5e7eb">${feeRows}</table><h3 style="font-size:14px;font-weight:700;margin:0 0 8px">Estimated Monthly Banking Cost — All Banks</h3><table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb"><thead><tr style="background:#009a44;color:white"><th style="padding:8px 12px;text-align:left;font-size:12px">Bank</th><th style="padding:8px 12px;text-align:left;font-size:12px">Account</th><th style="padding:8px 12px;text-align:right;font-size:12px">Est. Monthly Cost</th><th style="padding:8px 12px;text-align:right;font-size:12px">vs Lowest</th></tr></thead><tbody>${bankRows}</tbody></table><p style="font-size:10px;color:#aaa;margin-top:20px;padding-top:12px;border-top:1px solid #eee">Fees are approximate estimates based on publicly available pricing guides. Always verify current rates with each bank. Excludes VAT. For internal use only · FNB Business Banking · © ${new Date().getFullYear()} First National Bank</p></div></body></html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `FNB-Cost-Comparison-${new Date().toISOString().slice(0, 10)}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ─── FNB Product Knowledge Base Data ────────────────────────────────────────
const KB_CATEGORIES = [
  {
    id: 'accounts',
    name: 'Transaction Accounts',
    icon: '🏦',
    products: [
      { name: 'First Business Zero', fee: 'R0/month', target: 'Startups & sole proprietors up to R1M turnover', features: ['Zero monthly fee', 'Free FNB App transactions', 'Free digital banking', '1 free branch cash deposit/month', 'FNB Connect SIM', 'eBucks Rewards'], recommend: 'New businesses, freelancers, side hustles, very low transaction volumes' },
      { name: 'Gold Business Account', fee: 'R195/month', target: 'Growing SMEs up to R5M turnover', features: ['Unlimited digital transactions', '3 free ATM withdrawals/month', 'Business Hub (invoicing + accounting)', 'Business credit card eligibility', 'FNB Connect SIM', 'eBucks Rewards'], recommend: 'Small businesses needing transactional flexibility, businesses ready for credit products' },
      { name: 'Platinum Business Account', fee: 'R375/month', target: 'Established SMEs R5M–R60M turnover', features: ['All Gold features', '5 free ATM withdrawals/month', 'Dedicated Relationship Banker', 'Priority service channels', 'Advanced cash management', 'Preferential lending rates'], recommend: 'High-volume businesses, businesses needing a dedicated banker, multiple credit facilities' },
      { name: 'Enterprise (Black) Account', fee: 'Negotiated', target: 'Large businesses R60M+ turnover', features: ['Fully bespoke banking', 'Corporate/Private Banker', 'Treasury & cash management', 'International banking', 'Structured finance', 'Dedicated service team'], recommend: 'Large businesses, holding companies, complex banking needs' },
    ],
  },
  {
    id: 'credit',
    name: 'Credit Cards',
    icon: '💳',
    products: [
      { name: 'Business Credit Card', fee: 'From R65/month', target: 'Business owners managing expenses', features: ['Up to 55 days interest-free', 'Separate business from personal spend', 'Supplementary cards for staff', 'eBucks Rewards on spend', 'Virtual card for online', 'Travel insurance & lounge access (premium)', 'Accounting integration'], recommend: 'Any business owner making regular purchases, businesses needing employee expense management' },
    ],
  },
  {
    id: 'lending',
    name: 'Lending Products',
    icon: '💰',
    products: [
      { name: 'Business Term Loan', fee: 'Fixed/variable rate (linked to prime)', target: 'Established businesses for growth capital', features: ['R15,000 – R15 million', '12–60 month terms', 'Equipment, expansion, stock, vehicles', 'Fixed monthly repayments', 'Minimal collateral under R500K', 'Fast approval for FNB customers'], recommend: 'Buying equipment, expanding premises, purchasing stock, growing fleet' },
      { name: 'Business Overdraft', fee: 'Interest on amount used only', target: 'Businesses needing a cash flow buffer', features: ['Revolving — use and repay', 'No fee when not in use', 'Instantly accessible (pre-approved)', 'Attached to current account', 'Reviewed and increased as business grows'], recommend: 'Seasonal businesses, waiting on debtor payments, uneven cash flow' },
      { name: 'Merchant Cash Advance', fee: '% of daily card sales (auto-deduct)', target: 'Businesses with FNB card machines', features: ['Up to 100% of monthly card turnover', 'No fixed monthly repayment', 'Same-day approval possible', 'No collateral required', 'Repayments flex with sales'], recommend: 'Retail, restaurants, service businesses needing quick working capital' },
      { name: 'Debtor Finance', fee: 'Advance up to 80% of invoice', target: 'B2B businesses with outstanding invoices', features: ['Factoring or invoice discounting', 'Release cash from unpaid invoices', 'Facility grows with debtors book', 'Credit insurance available', 'Confidential option available'], recommend: 'Staffing, construction, professional services, wholesale with 30–90 day payment terms' },
      { name: 'Asset Based Finance', fee: 'Fixed monthly instalments', target: 'Businesses acquiring productive assets', features: ['Finance up to 100% of asset value', 'Vehicles, machinery, equipment, tech', 'Asset as primary security', 'Instalment Sale (own at end)', 'Financial Lease (lower payments)', 'VAT reclaimable'], recommend: 'Any business buying capital assets — keeps cash free for operations' },
      { name: 'Commercial Property Finance', fee: 'Variable/fixed rate, up to 20 years', target: 'Businesses buying commercial property', features: ['Up to 80–90% LTV (10% deposit)', 'Offices, warehouses, retail, farms', 'Investment properties too', 'Balloon payment options', 'Build equity vs. paying rent'], recommend: 'Profitable businesses wanting to own premises, property investors' },
    ],
  },
  {
    id: 'savings',
    name: 'Savings & Investments',
    icon: '📈',
    products: [
      { name: 'Business Savings Account', fee: 'Tiered interest rates', target: 'Businesses with surplus cash', features: ['Instant access — withdraw anytime', 'Interest daily, paid monthly', 'No minimum balance', 'Linked to main account'], recommend: 'Any business with surplus in current account earning no interest' },
      { name: 'Notice Deposit', fee: '7, 32, 60 or 90-day notice', target: 'Businesses that can give advance notice', features: ['Higher interest than savings', 'Longer notice = better rate', 'Capital guaranteed', 'Emergency reserves'], recommend: 'Businesses with predictable cash flow, building a reserve fund' },
      { name: 'Fixed Deposit', fee: '30 days – 5 years', target: 'Businesses parking capital', features: ['Highest guaranteed rate', 'Capital guaranteed', 'Monthly, quarterly or maturity payout', 'Tax reserves, VAT savings, sinking funds'], recommend: 'Businesses saving for future capex, tax payments, year-end bonuses' },
      { name: '3PIM (Third Party Investment)', fee: 'Portfolio management fees apply', target: 'Larger businesses with significant reserves', features: ['Professional portfolio management', 'Equities, bonds, money market', 'Regular performance reporting', 'Customised to risk appetite'], recommend: 'Businesses with R1M+ surplus seeking better than deposit returns' },
    ],
  },
  {
    id: 'services',
    name: 'Transactional Services',
    icon: '⚙️',
    products: [
      { name: 'Merchant Services', fee: 'Per-transaction rate (competitive)', target: 'Any business accepting card payments', features: ['POS, mobile, online, QR code', 'Visa, Mastercard, contactless, tap', 'Same-day settlement option', 'Real-time reconciliation', 'MyMobi (phone as card machine)'], recommend: 'Any business not yet accepting cards — retail, restaurants, markets, e-commerce' },
      { name: 'eWallet Pro', fee: 'Per payment sent', target: 'Businesses paying unbanked staff/suppliers', features: ['Send to any SA cell number', 'Recipient has no bank account needed', 'Cash at any FNB ATM', 'Bulk payment / payroll', 'Full audit trail'], recommend: 'Businesses with casual staff, domestic workers, farm labourers, unbanked contractors' },
      { name: 'Cash Solutions', fee: 'Based on volumes', target: 'High-volume cash businesses', features: ['Cash-in-transit (CIT)', 'Smart safe — same-day credit', 'Bulk cash counting', 'Change supply management'], recommend: 'Supermarkets, petrol stations, restaurants, nightclubs, high-volume cash handlers' },
      { name: 'Fleet Card & Services', fee: 'Monthly per vehicle + transaction fees', target: 'Businesses with company vehicles', features: ['Fuel card at all major stations', 'Control by vehicle, driver, fuel type', 'GPS tracking integration', 'SARS-compliant reporting', 'Bulk fuel discounts'], recommend: 'Any business with 2+ vehicles, delivery, logistics, transport, sales teams' },
      { name: 'Business Hub', fee: 'Free with qualifying accounts', target: 'SMEs needing digital business tools', features: ['Professional invoicing', 'Xero, Sage, QuickBooks integration', 'Cash flow projections', 'VAT calculation', 'Business health score', 'Payroll integration'], recommend: 'Business owners doing own bookkeeping, wanting financial visibility' },
      { name: 'FNB Connect Business', fee: 'Competitive monthly bundles', target: 'Businesses wanting consolidated comms', features: ['Business SIM cards', 'Data and voice bundles', 'Multi-line management', 'International roaming', 'Integrated billing with bank account'], recommend: 'Businesses wanting to simplify suppliers, data for payment devices' },
    ],
  },
  {
    id: 'industry',
    name: 'Industry Solutions',
    icon: '🏭',
    products: [
      { name: 'Agriculture Banking', fee: 'Product-specific', target: 'Farmers, agri-businesses, co-operatives', features: ['Seasonal credit facilities', 'Crop and input finance', 'Agri machinery & equipment finance', 'Farm property finance', 'Specialised agri bankers', 'Land Bank partnerships'], recommend: 'Crop farming, livestock, horticulture, wine estates, agri-processing' },
      { name: 'Healthcare Banking', fee: 'Product-specific', target: 'Medical practitioners and clinics', features: ['Practice setup finance', 'Medical equipment finance', 'Consulting rooms / clinic property', 'Medical aid debtor management', 'Practice management integrations'], recommend: 'Doctors, dentists, vets, pharmacies, physios, optometrists, private clinics' },
    ],
  },
]

// ─── Lifecycle Step Indicator ─────────────────────────────────────────────────
const LIFECYCLE_STEPS = [
  { n: 1, label: 'Customer ID' },
  { n: 2, label: 'Needs' },
  { n: 3, label: 'AI Chat' },
  { n: 4, label: 'Applications' },
  { n: 5, label: 'Credit' },
]

function LifecycleStepIndicator({ currentStep, onStepClick, onNavBack, onNavForward }: {
  currentStep: number
  onStepClick: (step: number) => void
  onNavBack?: () => void
  onNavForward?: () => void
}) {
  return (
    <div className="lsi-strip">
      <button
        className={`lsi-nav-btn ${currentStep <= 1 ? 'lsi-nav-btn-disabled' : ''}`}
        onClick={onNavBack}
        disabled={currentStep <= 1}
        title="Previous step"
        aria-label="Go to previous step"
      >‹</button>
      {LIFECYCLE_STEPS.map((step, idx) => {
        const done = step.n < currentStep
        const active = step.n === currentStep
        return (
          <div key={step.n} className="lsi-step-wrap">
            <button
              className={`lsi-step lsi-step-btn ${active ? 'lsi-step-active' : done ? 'lsi-step-done' : 'lsi-step-future'}`}
              onClick={() => onStepClick(step.n)}
              title={`Go to Step ${step.n}: ${step.label}`}
            >
              <div className="lsi-circle">
                {done ? '✓' : step.n}
              </div>
              <span className="lsi-label">{step.label}</span>
            </button>
            {idx < LIFECYCLE_STEPS.length - 1 && (
              <div className={`lsi-connector ${done ? 'lsi-connector-done' : ''}`} />
            )}
          </div>
        )
      })}
      <button
        className={`lsi-nav-btn ${currentStep >= 5 ? 'lsi-nav-btn-disabled' : ''}`}
        onClick={onNavForward}
        disabled={currentStep >= 5}
        title="Next step"
        aria-label="Go to next step"
      >›</button>
    </div>
  )
}

// ─── Header Component ────────────────────────────────────────────────────────
interface HeaderProps {
  onOpenKB: () => void
  onOpenPricing: () => void
  onOpenProfile: () => void
  applicationStep: number
  onStepClick: (step: number) => void
  onNavBack?: () => void
  onNavForward?: () => void
  onBrowseScenarios?: () => void
  onNewApplication: () => void
}

function Header({ onOpenKB, onOpenPricing, onOpenProfile, applicationStep, onStepClick, onNavBack, onNavForward, onBrowseScenarios, onNewApplication }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="fnb-logo">
            <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="FNB Logo">
              <rect width="48" height="48" rx="8" fill="#009a44"/>
              <text x="24" y="33" textAnchor="middle" fill="white" fontSize="18" fontWeight="800" fontFamily="Inter, sans-serif">FNB</text>
            </svg>
          </div>
          <div className="header-title">
            <h1>Business Product Advisor</h1>
            <p>AI-powered recommendations · Turnover up to R150m</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn header-btn-profile" onClick={onOpenProfile} title="Customer profile completeness">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            <span>Customer</span>
          </button>
          <button className="header-btn" onClick={onOpenKB} title="View knowledge base">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            </svg>
            <span>KB</span>
          </button>
          <button className="header-btn header-btn-pricing" onClick={onOpenPricing} title="Compare bank pricing">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            <span>Pricing</span>
          </button>
          {onBrowseScenarios && (
            <button className="header-btn header-btn-scenarios" onClick={onBrowseScenarios} title="Browse sales scenarios">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span>Scenarios</span>
            </button>
          )}
          <button className="header-btn header-btn-new-app" onClick={onNewApplication} title="Export and start new application">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            <span>New App</span>
          </button>
          <div className="header-badge">
            <span className="status-dot"></span>
            <span>Claude AI</span>
          </div>
        </div>
      </div>
      <LifecycleStepIndicator
        currentStep={applicationStep}
        onStepClick={onStepClick}
        onNavBack={onNavBack}
        onNavForward={onNavForward}
      />
    </header>
  )
}

// ─── Message Component ────────────────────────────────────────────────────────
interface MessageProps {
  message: ChatMessage
  isStreaming?: boolean
}

function Message({ message, isStreaming }: MessageProps) {
  const isUser = message.role === 'user'
  return (
    <div className={`message-wrapper ${isUser ? 'message-user' : 'message-assistant'}`}>
      <div className="message-avatar">
        {isUser ? (
          <div className="avatar avatar-user">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
            </svg>
          </div>
        ) : (
          <div className="avatar avatar-bot">
            <svg viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="8" fill="#009a44"/>
              <text x="24" y="33" textAnchor="middle" fill="white" fontSize="14" fontWeight="800" fontFamily="Inter, sans-serif">FNB</text>
            </svg>
          </div>
        )}
      </div>
      <div className="message-content-wrapper">
        <div className={`message-bubble ${isUser ? 'bubble-user' : 'bubble-assistant'}`}>
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => <h2 className="md-h1">{children}</h2>,
                h2: ({ children }) => <h2 className="md-h2">{children}</h2>,
                h3: ({ children }) => <h3 className="md-h3">{children}</h3>,
                strong: ({ children }) => <strong className="md-strong">{children}</strong>,
                ul: ({ children }) => <ul className="md-ul">{children}</ul>,
                ol: ({ children }) => <ol className="md-ol">{children}</ol>,
                li: ({ children }) => <li className="md-li">{children}</li>,
                p: ({ children }) => <p className="md-p">{children}</p>,
                hr: () => <hr className="md-hr" />,
                code: ({ children, className }) => {
                  const isBlock = className?.includes('language-')
                  return isBlock
                    ? <code className="md-code-block">{children}</code>
                    : <code className="md-code-inline">{children}</code>
                },
                blockquote: ({ children }) => <blockquote className="md-blockquote">{children}</blockquote>,
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
          {isStreaming && <span className="streaming-cursor" />}
        </div>
        <span className="message-time">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  )
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="message-wrapper message-assistant">
      <div className="message-avatar">
        <div className="avatar avatar-bot">
          <svg viewBox="0 0 48 48" fill="none">
            <rect width="48" height="48" rx="8" fill="#009a44"/>
            <text x="24" y="33" textAnchor="middle" fill="white" fontSize="14" fontWeight="800" fontFamily="Inter, sans-serif">FNB</text>
          </svg>
        </div>
      </div>
      <div className="message-content-wrapper">
        <div className="message-bubble bubble-assistant typing-bubble">
          <div className="typing-indicator">
            <span></span><span></span><span></span>
          </div>
          <span className="typing-label">Thinking…</span>
        </div>
      </div>
    </div>
  )
}

// ─── Suggestion Chips ─────────────────────────────────────────────────────────
interface SuggestionChipsProps {
  suggestions: string[]
  onSelect: (prompt: string) => void
  loading: boolean
}

function SuggestionChips({ suggestions, onSelect, loading }: SuggestionChipsProps) {
  if (loading) {
    return (
      <div className="suggestions-row">
        <div className="suggestion-loading">
          <span></span><span></span><span></span>
        </div>
      </div>
    )
  }
  if (!suggestions.length) return null
  return (
    <div className="suggestions-row">
      <span className="suggestions-label">Follow-up:</span>
      {suggestions.map((s, i) => (
        <button key={i} className="suggestion-chip" onClick={() => onSelect(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}

// ─── Quick Prompts Component ──────────────────────────────────────────────────
interface QuickPromptsProps {
  onSelect: (prompt: string) => void
}

function QuickPrompts({ onSelect }: QuickPromptsProps) {
  return (
    <div className="quick-prompts-section">
      <p className="quick-prompts-label">Common scenarios — click to get started:</p>
      <div className="quick-prompts-grid">
        {QUICK_PROMPTS.map((qp) => (
          <button key={qp.label} className="quick-prompt-btn" onClick={() => onSelect(qp.prompt)}>
            <span className="quick-prompt-icon">{qp.icon}</span>
            <span className="quick-prompt-label">{qp.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Chat Input Component ─────────────────────────────────────────────────────
interface ChatInputProps {
  onSend: (text: string) => void
  disabled: boolean
  onStop?: () => void
  onClear: () => void
  hasMessages: boolean
  onExport?: () => void
  replyLength: 'short' | 'detailed'
  onReplyLengthChange: (v: 'short' | 'detailed') => void
}

function ChatInput({ onSend, disabled, onStop, onClear, hasMessages, onExport, replyLength, onReplyLengthChange }: ChatInputProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() }
  }

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value)
    const ta = textareaRef.current
    if (ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 160) + 'px' }
  }

  return (
    <div className="chat-input-area">
      <div className="chat-input-container">
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Describe the customer's situation or ask about a product…"
          disabled={disabled}
          rows={1}
        />
        <div className="chat-input-actions">
          {hasMessages && onExport && (
            <button className="btn-export" onClick={onExport} title="Export conversation" disabled={disabled}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"/>
              </svg>
            </button>
          )}
          {hasMessages && (
            <button className="btn-clear" onClick={onClear} title="Clear conversation" disabled={disabled}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
              </svg>
            </button>
          )}
          {disabled && onStop ? (
            <button className="btn-stop" onClick={onStop} title="Stop generation">
              <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                <rect x="6" y="6" width="12" height="12" rx="2"/>
              </svg>
              <span>Stop</span>
            </button>
          ) : (
            <button
              className={`btn-send ${(!value.trim() || disabled) ? 'btn-send-disabled' : ''}`}
              onClick={handleSubmit}
              disabled={!value.trim() || disabled}
              title="Send (Enter)"
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          )}
        </div>
      </div>
      <div className="chat-input-footer">
        <p className="chat-input-hint">Press <kbd>Enter</kbd> to send · <kbd>Shift+Enter</kbd> for new line</p>
        <div className="reply-length-toggle">
          <span className="rlt-label">Reply:</span>
          <button className={`rlt-btn ${replyLength === 'short' ? 'active' : ''}`} onClick={() => onReplyLengthChange('short')}>⚡ Short</button>
          <button className={`rlt-btn ${replyLength === 'detailed' ? 'active' : ''}`} onClick={() => onReplyLengthChange('detailed')}>📋 Detailed</button>
        </div>
      </div>
    </div>
  )
}

// ─── Prompts Screen ───────────────────────────────────────────────────────────
interface PromptsScreenProps {
  onSelectPrompt: (prompt: string) => void
  onCustomChat: () => void
  onBack: () => void
  customPrompts: QuickPrompt[]
  onAddPrompt: (p: QuickPrompt) => void
  onRemovePrompt: (label: string) => void
}
function PromptsScreen({ onSelectPrompt, onCustomChat, onBack, customPrompts, onAddPrompt, onRemovePrompt }: PromptsScreenProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newIcon, setNewIcon] = useState('💬')
  const [newPrompt, setNewPrompt] = useState('')

  const handleAdd = () => {
    if (!newLabel.trim() || !newPrompt.trim()) return
    onAddPrompt({ label: newLabel.trim(), icon: newIcon || '💬', prompt: newPrompt.trim() })
    setNewLabel(''); setNewIcon('💬'); setNewPrompt(''); setShowAddForm(false)
  }

  const allPrompts = [...QUICK_PROMPTS, ...customPrompts]

  return (
    <div className="prompts-screen">
      <div className="prompts-topbar">
        <button className="ps-back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          Back to Home
        </button>
        <div className="ps-title-area">
          <h2>Start a Customer Chat</h2>
          <p>Select a common scenario, or start a custom chat to describe the customer's specific situation</p>
        </div>
        <button className="ps-custom-btn" onClick={onCustomChat}>
          ✏️ Custom Chat
        </button>
      </div>
      <div className="ps-grid">
        {allPrompts.map(qp => {
          const isCustom = customPrompts.includes(qp)
          return (
            <div key={qp.label} className={`ps-card-wrapper ${isCustom ? 'ps-card-wrapper-custom' : ''}`}>
              <button className="ps-card" onClick={() => onSelectPrompt(qp.prompt)}>
                <span className="ps-card-icon">{qp.icon}</span>
                <span className="ps-card-label">{qp.label}</span>
                <span className="ps-card-preview">{qp.prompt.slice(0, 90)}…</span>
              </button>
              {isCustom && (
                <button className="ps-delete-btn" onClick={() => onRemovePrompt(qp.label)} title="Remove scenario">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
          )
        })}
        <button className="ps-add-card" onClick={() => setShowAddForm(true)}>
          <span className="ps-card-icon">＋</span>
          <span className="ps-card-label">Add Scenario</span>
          <span className="ps-card-preview">Create a custom prompt card for your team</span>
        </button>
      </div>
      {showAddForm && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowAddForm(false) }}>
          <div className="modal-panel ps-add-form">
            <div className="modal-header">
              <div className="modal-header-title">
                <span className="modal-header-icon">✏️</span>
                <div><h2>Add Custom Scenario</h2><p>Saved to this browser — available for your whole session</p></div>
              </div>
              <button className="modal-close" onClick={() => setShowAddForm(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="ps-add-row">
                <label className="ps-add-label">Emoji Icon</label>
                <input className="ps-add-input ps-add-icon-input" value={newIcon} onChange={e => setNewIcon(e.target.value)} maxLength={2} placeholder="💬" />
              </div>
              <div className="ps-add-row">
                <label className="ps-add-label">Scenario Name <span style={{color:'#ef4444'}}>*</span></label>
                <input className="ps-add-input" value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="e.g. Fleet business customer" maxLength={50} />
              </div>
              <div className="ps-add-row">
                <label className="ps-add-label">Prompt <span style={{color:'#ef4444'}}>*</span></label>
                <textarea className="ps-add-input ps-add-textarea" value={newPrompt} onChange={e => setNewPrompt(e.target.value)} placeholder="Describe the customer scenario in full…" rows={4} />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="ps-add-cancel" onClick={() => setShowAddForm(false)}>Cancel</button>
                <button className="ps-add-submit" onClick={handleAdd} disabled={!newLabel.trim() || !newPrompt.trim()}>Add Scenario</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Affordability Calculator ─────────────────────────────────────────────────
// Module-level types so state can be lifted to IntakeScreen
interface AffordabilityItem {
  enabled: boolean
  loanAmount: number
  termMonths: number
  annualRate: number
}

interface AffordabilityState {
  [productId: string]: AffordabilityItem
}

interface AffordabilityProps {
  budgetRaw: number
  setBudgetRaw: (v: number) => void
  items: AffordabilityState
  setItems: React.Dispatch<React.SetStateAction<AffordabilityState>>
  onReset: () => void
}

function AffordabilityCalculator({ budgetRaw, setBudgetRaw, items, setItems, onReset }: AffordabilityProps) {
  const updateItem = (id: string, field: keyof AffordabilityItem, value: number | boolean) => {
    setItems(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }))
  }

  const totalInstalment = CALC_PRODUCT_CONFIGS.reduce((sum, cfg) => {
    const item = items[cfg.id]
    if (!item.enabled) return sum
    return sum + calcInstalment(item.loanAmount, item.annualRate, item.termMonths, cfg.type)
  }, 0)
  const totalLoanAmount = CALC_PRODUCT_CONFIGS.reduce((sum, cfg) => {
    const item = items[cfg.id]
    if (!item.enabled) return sum
    return sum + item.loanAmount
  }, 0)
  const totalRevolvingAmount = CALC_PRODUCT_CONFIGS.reduce((sum, cfg) => {
    const item = items[cfg.id]
    if (cfg.type !== 'revolving' || !item.enabled) return sum
    return sum + item.loanAmount
  }, 0)
  const totalTermAmount = CALC_PRODUCT_CONFIGS.reduce((sum, cfg) => {
    const item = items[cfg.id]
    if (cfg.type !== 'instalment' || !item.enabled) return sum
    return sum + item.loanAmount
  }, 0)
  const remaining = budgetRaw - totalInstalment
  const usagePct = budgetRaw > 0 ? Math.min(100, Math.round((totalInstalment / budgetRaw) * 100)) : 0
  const overBudget = budgetRaw > 0 && totalInstalment > budgetRaw

  return (
    <div className="affordability-calc">
      <div className="ac-intro">
        <div className="ac-intro-header">
          <h4>💡 Credit Affordability Calculator</h4>
          <button className="ac-reset-btn" onClick={onReset} title="Reset all values to defaults">↺ Reset</button>
        </div>
        <p>Set the customer's available monthly instalment budget, then configure each credit product to see how much they can afford.</p>
      </div>

      {/* Summary bar — sticky at top */}
      {budgetRaw > 0 && (
        <div className={`ac-summary ${overBudget ? 'ac-summary-over' : 'ac-summary-ok'}`}>
          <div className="ac-summary-row">
            <div className="ac-summary-col">
              <span className="ac-summary-label">Total monthly instalments</span>
              <span className="ac-summary-amount">{fmtRand(totalInstalment)}</span>
            </div>
            <div className="ac-summary-col">
              <span className="ac-summary-label">Available budget</span>
              <span className="ac-summary-amount">{fmtRand(budgetRaw)}</span>
            </div>
            <div className={`ac-summary-col ${overBudget ? 'ac-over' : 'ac-under'}`}>
              <span className="ac-summary-label">{overBudget ? 'Over budget by' : 'Remaining'}</span>
              <span className="ac-summary-amount">{fmtRand(Math.abs(remaining))}</span>
            </div>
            <div className="ac-summary-col">
              <span className="ac-summary-label">Total loan amount</span>
              <span className="ac-summary-amount">{totalLoanAmount > 0 ? fmtRand(totalLoanAmount) : '—'}</span>
              {totalLoanAmount > 0 && (
                <div className="ac-loan-breakdown">
                  <span>Revolving: {fmtRand(totalRevolvingAmount)} ({totalRevolvingAmount > 0 ? Math.round((totalRevolvingAmount / totalLoanAmount) * 100) : 0}%)</span>
                  <span>Term: {fmtRand(totalTermAmount)} ({totalTermAmount > 0 ? Math.round((totalTermAmount / totalLoanAmount) * 100) : 0}%)</span>
                </div>
              )}
            </div>
          </div>
          <div className="ac-progress-bar">
            <div
              className={`ac-progress-fill ${overBudget ? 'ac-progress-over' : 'ac-progress-ok'}`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
          <div className="ac-progress-labels">
            <span>{usagePct}% of budget used</span>
            {!overBudget && <span className="ac-ok-text">✓ Within budget</span>}
            {overBudget && <span className="ac-over-text">⚠ Exceeds budget by {fmtRand(Math.abs(remaining))}</span>}
          </div>
        </div>
      )}

      {/* Budget slider + input */}
      <div className="ac-budget-row">
        <div className="ac-budget-header">
          <label className="ac-budget-label">Monthly instalment budget</label>
          <span className="ac-budget-display">{budgetRaw > 0 ? fmtRand(budgetRaw) : 'Not set'} /month</span>
        </div>
        <div className="ac-budget-slider-wrap">
          {budgetRaw > 0 && (
            <div
              className="ac-budget-bubble"
              style={{ left: `calc(${(budgetRaw / 200000) * 100}% + ${10 - (budgetRaw / 200000) * 20}px)` }}
            >
              {fmtRand(budgetRaw)}
            </div>
          )}
          <input
            type="range" min={0} max={200000} step={1000}
            value={budgetRaw}
            className="intake-slider"
            onChange={e => setBudgetRaw(parseInt(e.target.value))}
          />
        </div>
        <div className="slider-range-labels">
          <span>R0</span><span>R50K</span><span>R100K</span><span>R150K</span><span>R200K</span>
        </div>
        <div className="intake-manual-row">
          <span className="intake-manual-or">or enter manually:</span>
          <div className="intake-manual-input-wrap">
            <span className="intake-manual-prefix">R</span>
            <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 25 000"
              onBlur={e => {
                const v = parseFloat(e.target.value.replace(/[^0-9.]/g, ''))
                if (!isNaN(v)) setBudgetRaw(Math.min(200000, Math.max(0, v)))
                e.target.value = ''
              }}
            />
            <span className="intake-manual-suffix">/month</span>
          </div>
        </div>
      </div>

      {/* Product rows */}
      <div className="ac-products">
        {CALC_PRODUCT_CONFIGS.map(cfg => {
          const item = items[cfg.id]
          const inst = calcInstalment(item.loanAmount, item.annualRate, item.termMonths, cfg.type)

          // Compute max loan this product can afford given remaining budget
          const otherInstalments = CALC_PRODUCT_CONFIGS.reduce((sum, c) => {
            if (c.id === cfg.id || !items[c.id].enabled) return sum
            return sum + calcInstalment(items[c.id].loanAmount, items[c.id].annualRate, items[c.id].termMonths, c.type)
          }, 0)
          const remainingBudget = Math.max(0, budgetRaw - otherInstalments)
          const affordableMax = budgetRaw > 0 ? Math.min(cfg.maxAmount, maxLoanForBudget(remainingBudget, item.annualRate, item.termMonths, cfg.type)) : cfg.maxAmount
          const effectiveMax = Math.max(cfg.minAmount, affordableMax)

          const amtSlider = amountToSlider(Math.min(item.loanAmount, effectiveMax), cfg.minAmount, effectiveMax)
          const termRange = cfg.maxTerm - cfg.minTerm
          const termSlider = termRange > 0 ? Math.round(((item.termMonths - cfg.minTerm) / termRange) * 100) : 100
          const rateSlider = Math.round(((item.annualRate - 5) / 20) * 100) // 5%–25%

          return (
            <div key={cfg.id} className={`ac-product-row ${item.enabled ? 'ac-product-row-active' : ''}`}>
              {/* Header with enable toggle — always visible */}
              <div className="ac-product-header">
                <label className="ac-product-toggle">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={e => updateItem(cfg.id, 'enabled', e.target.checked)}
                  />
                  <span className="ac-product-name">{cfg.label}</span>
                  {cfg.type === 'revolving' && <span className="ac-revolving-badge">Revolving</span>}
                </label>
                <div className="ac-product-instalment">
                  <span className="ac-inst-label">Monthly instalment</span>
                  <span className="ac-inst-value">{item.enabled ? fmtRand(inst) : '—'}</span>
                </div>
              </div>

              {item.enabled && (
                <div className="ac-product-sliders">
                  {/* Loan Amount */}
                  <div className="ac-slider-row">
                    <div className="ac-slider-labels">
                      <span>Loan Amount</span>
                      <span className="ac-slider-val">{formatAmount(item.loanAmount)}</span>
                    </div>
                    <input
                      type="range" min={0} max={100} value={amtSlider}
                      className="ac-slider"
                      onChange={e => {
                        const v = sliderToAmount(parseInt(e.target.value), cfg.minAmount, effectiveMax)
                        updateItem(cfg.id, 'loanAmount', v)
                      }}
                    />
                    <div className="ac-slider-range-labels">
                      <span>{formatAmount(cfg.minAmount)}</span>
                      <span className={affordableMax < cfg.maxAmount ? 'ac-capped-label' : ''}>{formatAmount(effectiveMax)}{affordableMax < cfg.maxAmount ? ' (budget)' : ''}</span>
                    </div>
                    <input
                      type="text"
                      className="ac-manual-input"
                      placeholder="or type amount…"
                      onBlur={e => {
                        const v = parseFloat(e.target.value.replace(/[^0-9]/g, ''))
                        if (!isNaN(v)) updateItem(cfg.id, 'loanAmount', Math.min(effectiveMax, Math.max(cfg.minAmount, v)))
                        e.target.value = ''
                      }}
                    />
                  </div>

                  {/* Term */}
                  {cfg.minTerm === cfg.maxTerm && (
                    <div className="ac-slider-row">
                      <div className="ac-slider-labels">
                        <span>Repayment Term</span>
                        <span className="ac-slider-val ac-fixed-term-label">Fixed: {cfg.minTerm} months</span>
                      </div>
                    </div>
                  )}
                  {cfg.minTerm !== cfg.maxTerm && (
                    <div className="ac-slider-row">
                      <div className="ac-slider-labels">
                        <span>Repayment Term</span>
                        <span className="ac-slider-val">{item.termMonths} months</span>
                      </div>
                      <input
                        type="range" min={0} max={100} value={termSlider}
                        className="ac-slider"
                        onChange={e => {
                          const v = Math.round(cfg.minTerm + (parseInt(e.target.value) / 100) * (cfg.maxTerm - cfg.minTerm))
                          if (budgetRaw > 0 && item.enabled) {
                            const newInst = calcInstalment(item.loanAmount, item.annualRate, v, cfg.type)
                            if (newInst > remainingBudget) return
                          }
                          updateItem(cfg.id, 'termMonths', v)
                        }}
                      />
                      <div className="ac-slider-range-labels">
                        <span>{cfg.minTerm}mo</span>
                        <span>{cfg.maxTerm}mo</span>
                      </div>
                    </div>
                  )}

                  {/* Interest Rate */}
                  <div className="ac-slider-row">
                    <div className="ac-slider-labels">
                      <span>Annual Interest Rate</span>
                      <span className="ac-slider-val">{item.annualRate.toFixed(2)}%</span>
                    </div>
                    <input
                      type="range" min={0} max={100} value={rateSlider}
                      className="ac-slider"
                      onChange={e => {
                        const v = parseFloat((5 + (parseInt(e.target.value) / 100) * 20).toFixed(2))
                        if (budgetRaw > 0 && item.enabled) {
                          const newInst = calcInstalment(item.loanAmount, v, item.termMonths, cfg.type)
                          if (newInst > remainingBudget) return
                        }
                        updateItem(cfg.id, 'annualRate', v)
                      }}
                    />
                    <div className="ac-slider-range-labels">
                      <span>5%</span>
                      <span>25%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

    </div>
  )
}

// ─── Business Online Presence Panel ──────────────────────────────────────────
function SentimentBadge({ s }: { s: Sentiment }) {
  const map = { positive: { cls: 'biz-sent-pos', label: '+ Positive' }, negative: { cls: 'biz-sent-neg', label: '− Negative' }, neutral: { cls: 'biz-sent-neu', label: '● Neutral' } }
  const { cls, label } = map[s]
  return <span className={`biz-sent-badge ${cls}`}>{label}</span>
}

function PresenceCheck({ found, label, url, handle }: { found: boolean; label: string; url?: string; handle?: string }) {
  return (
    <div className={`biz-check-row ${found ? 'biz-check-found' : 'biz-check-missing'}`}>
      <span className="biz-check-icon">{found ? '✅' : '☐'}</span>
      <span className="biz-check-label">{label}</span>
      {found && url && <a href={url} target="_blank" rel="noreferrer" className="biz-check-link" onClick={e => e.stopPropagation()}>{handle ?? url}</a>}
      {found && !url && handle && <span className="biz-check-handle">{handle}</span>}
      {!found && <span className="biz-check-none">Not found</span>}
    </div>
  )
}

function detectIndustryFromCategory(category: string): string {
  if (!category) return ''
  const c = category.toLowerCase()
  return INDUSTRIES.find(ind => {
    const words = ind.toLowerCase().split(/[\s&\/,]+/).filter(w => w.length > 3)
    return words.some(w => c.includes(w))
  }) ?? ''
}

function BusinessPresencePanel({ businessName, onResultChange, onIndustryDetected, onCompanyInfoFetched, initialResult }: {
  businessName: string
  onResultChange?: (r: BusinessPresenceResult | null) => void
  onIndustryDetected?: (industry: string) => void
  onCompanyInfoFetched?: (info: {registeredName?: string; industry?: string; turnoverMin?: number; turnoverMax?: number; businessAgeMonths?: number; currentBank?: string; aiSuggestedFields?: string[]; overview?: string}) => void
  initialResult?: BusinessPresenceResult | null
}) {
  const [result, setResult] = useState<BusinessPresenceResult | null>(initialResult ?? null)
  const [loading, setLoading] = useState<'mock' | 'ai' | 'gemini' | null>(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [searchModel, setSearchModel] = useState<'claude-ai' | 'gemini-2.5-flash' | 'gemini-2.5-flash-lite'>('claude-ai')
  const [responseDetail, setResponseDetail] = useState<'short' | 'detailed'>('detailed')
  const [showSearchMenu, setShowSearchMenu] = useState(false)
  const [companySuggestion, setCompanySuggestion] = useState<{registeredName?: string; industry?: string; turnoverMin?: number; turnoverMax?: number; businessAgeMonths?: number; currentBank?: string; aiSuggestedFields?: string[]; overview?: string} | null>(null)

  function applyResult(r: BusinessPresenceResult) {
    setResult(r)
    onResultChange?.(r)
    if (r.source !== 'mock') {
      const detected = detectIndustryFromCategory((r as any).googleBusiness?.category ?? '')
      if (detected) onIndustryDetected?.(detected)
    }
  }

  async function runMock() {
    setLoading('mock'); setError(''); setExpanded(true)
    await new Promise(r => setTimeout(r, 400))
    applyResult(getMockPresence(businessName))
    setLoading(null)
  }

  async function runCombinedSearch() {
    if (!businessName.trim()) { setError('Enter a business name first.'); setExpanded(true); return }
    const isGemini = searchModel !== 'claude-ai'
    setLoading(isGemini ? 'gemini' : 'ai'); setError(''); setExpanded(true)
    setCompanySuggestion(null)
    try {
      const resp = await fetch('/api/business-search-combined', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          model: isGemini ? 'gemini' : 'claude',
          geminiModel: searchModel,
          responseDetail,
        }),
      })
      const data = await resp.json()
      if (!resp.ok) { setError(data.error ?? 'Search failed.'); setLoading(null); return }
      // Apply presence result
      applyResult(data as BusinessPresenceResult)
      // Apply company info if registration fields returned
      const hasInfo = data.registeredName || data.industry || data.turnoverMin || data.businessAgeMonths || data.overview
      if (hasInfo) {
        const info = {
          registeredName: data.registeredName,
          industry: data.industry,
          turnoverMin: data.turnoverMin,
          turnoverMax: data.turnoverMax,
          businessAgeMonths: data.businessAgeMonths,
          currentBank: data.currentBank,
          aiSuggestedFields: data.aiSuggestedFields ?? [],
          overview: data.overview,
        }
        setCompanySuggestion(info)
        onCompanyInfoFetched?.(info)
      }
    } catch {
      setError('Unable to connect to server. Run npm run dev to start the backend.')
    }
    setLoading(null)
  }

  const r = result
  const posCount = r?.mediaReports.filter(m => m.sentiment === 'positive').length ?? 0
  const negCount = r?.mediaReports.filter(m => m.sentiment === 'negative').length ?? 0

  return (
    <div className="biz-presence-wrap">
      {/* Model + detail selectors */}
      <div className="biz-options-row">
        <div className="biz-options-group">
          <span className="biz-options-label">Model</span>
          <div className="biz-options-chips">
            <button className={`biz-chip ${searchModel === 'claude-ai' ? 'biz-chip-active' : ''}`}
              onClick={() => setSearchModel('claude-ai')} disabled={!!loading}>
              🤖 Claude (Haiku)
            </button>
            <button className={`biz-chip ${searchModel === 'gemini-2.5-flash' ? 'biz-chip-active' : ''}`}
              onClick={() => setSearchModel('gemini-2.5-flash')} disabled={!!loading}>
              ✨ Gemini 2.5 Flash
            </button>
            <button className={`biz-chip ${searchModel === 'gemini-2.5-flash-lite' ? 'biz-chip-active' : ''}`}
              onClick={() => setSearchModel('gemini-2.5-flash-lite')} disabled={!!loading}>
              ✨ Gemini 2.5 Flash-Lite
            </button>
          </div>
        </div>
        <div className="biz-options-group">
          <span className="biz-options-label">Response</span>
          <div className="biz-options-chips">
            <button className={`biz-chip ${responseDetail === 'short' ? 'biz-chip-active' : ''}`}
              onClick={() => setResponseDetail('short')} disabled={!!loading}>
              Short
            </button>
            <button className={`biz-chip ${responseDetail === 'detailed' ? 'biz-chip-active' : ''}`}
              onClick={() => setResponseDetail('detailed')} disabled={!!loading}>
              Detailed
            </button>
          </div>
        </div>
      </div>

      {/* Always-visible button row */}
      <div className="biz-btn-row">
        <button className="biz-btn biz-btn-mock" onClick={runMock} disabled={!!loading}>
          {loading === 'mock'
            ? <><span className="biz-spinner" /> Searching…</>
            : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> Mock Data</>}
        </button>

        <div className="biz-search-group">
          <button
            className={`biz-btn biz-btn-search ${loading === 'ai' || loading === 'gemini' ? 'biz-btn-loading' : ''}`}
            onClick={runCombinedSearch}
            disabled={!!loading}
          >
            {(loading === 'ai' || loading === 'gemini')
              ? <><span className="biz-spinner" /> Searching…</>
              : <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  {searchModel === 'claude-ai' ? 'Search via Claude' : 'Search via Gemini'}
                </>}
          </button>
        </div>

        {r && (
          <button className="biz-toggle-btn" onClick={() => setExpanded(x => !x)}>
            {expanded ? '▲ Hide' : '▼ Show'} results
            {!expanded && r.mediaReports.length > 0 && (
              <span className="biz-toggle-chips">
                {posCount > 0 && <span className="biz-chip-pos">+{posCount}</span>}
                {negCount > 0 && <span className="biz-chip-neg">−{negCount}</span>}
              </span>
            )}
          </button>
        )}
      </div>

      {error && <p className="biz-error">{error}</p>}

      {companySuggestion && (
        <div className="biz-company-suggestion">
          <div className="biz-company-suggestion-header">
            <span>🏢 Company Profile Auto-Filled</span>
            <button className="biz-company-dismiss" onClick={() => setCompanySuggestion(null)}>×</button>
          </div>
          {companySuggestion.overview && (
            <p className="biz-company-overview">{companySuggestion.overview}</p>
          )}
          <div className="biz-company-fields">
            {companySuggestion.registeredName && <span className="biz-company-field"><strong>Registered Name:</strong> {companySuggestion.registeredName}</span>}
            {companySuggestion.industry && <span className="biz-company-field"><strong>Industry:</strong> {companySuggestion.industry} <span className="ai-badge">AI</span></span>}
            {companySuggestion.turnoverMin && <span className="biz-company-field"><strong>Est. Turnover:</strong> R{(companySuggestion.turnoverMin/1e6).toFixed(1)}M – R{((companySuggestion.turnoverMax??0)/1e6).toFixed(1)}M <span className="ai-badge">AI</span></span>}
            {companySuggestion.businessAgeMonths && <span className="biz-company-field"><strong>Business Age:</strong> ~{Math.floor(companySuggestion.businessAgeMonths/12)}yr {companySuggestion.businessAgeMonths%12}mo <span className="ai-badge">AI</span></span>}
            {companySuggestion.currentBank && <span className="biz-company-field"><strong>Current Bank:</strong> {companySuggestion.currentBank} <span className="ai-badge">AI</span></span>}
          </div>
          <p className="biz-company-note">Profile fields auto-filled above. Verify with the customer before proceeding.</p>
        </div>
      )}

      {/* Collapsible results panel */}
      {r && expanded && (
        <div className="biz-panel">
          <div className="biz-panel-header">
            <span className="biz-panel-title">Online Presence — {r.businessName}</span>
            <span className="biz-panel-source">{r.source === 'ai' ? '🤖 Claude AI' : r.source === 'gemini' ? '✨ Gemini AI' : '🗂 Mock Data'} · {r.searchedAt}</span>
          </div>

          {/* Social / Platform Checks */}
          <div className="biz-section">
            <h4 className="biz-section-title">Digital Footprint</h4>
            <div className="biz-checks-grid">
              <div>
                {r.googleBusiness.found
                  ? <div className={`biz-check-row biz-check-found`}>
                      <span className="biz-check-icon">✅</span>
                      <span className="biz-check-label">Google Business</span>
                      <div className="biz-google-detail">
                        {r.googleBusiness.rating && <span className="biz-rating">⭐ {r.googleBusiness.rating} ({r.googleBusiness.reviews} reviews)</span>}
                        {r.googleBusiness.category && <span className="biz-category">{r.googleBusiness.category}</span>}
                        {r.googleBusiness.url && <a href={r.googleBusiness.url} target="_blank" rel="noreferrer" className="biz-check-link" onClick={e => e.stopPropagation()}>View listing</a>}
                      </div>
                    </div>
                  : <PresenceCheck found={false} label="Google Business" />}
                <PresenceCheck found={r.website.found} label="Website" url={r.website.url} handle={r.website.url} />
                <PresenceCheck found={r.linkedin.found} label="LinkedIn" url={r.linkedin.url} handle={r.linkedin.handle} />
              </div>
              <div>
                <PresenceCheck found={r.facebook.found} label="Facebook" url={r.facebook.url} handle={r.facebook.handle} />
                <PresenceCheck found={r.twitter.found} label="X / Twitter" url={r.twitter.url} handle={r.twitter.handle} />
                <PresenceCheck found={r.instagram.found} label="Instagram" url={r.instagram.url} handle={r.instagram.handle} />
              </div>
            </div>
          </div>

          {/* Media Reports */}
          <div className="biz-section">
            <h4 className="biz-section-title">
              Media Reports (Last 5 Years)
              {r.mediaReports.length > 0 && (
                <span className="biz-media-chips">
                  {posCount > 0 && <span className="biz-chip-pos">+{posCount} positive</span>}
                  {negCount > 0 && <span className="biz-chip-neg">−{negCount} negative</span>}
                  {r.mediaReports.filter(m => m.sentiment === 'neutral').length > 0 && <span className="biz-chip-neu">● neutral</span>}
                </span>
              )}
            </h4>
            {r.mediaReports.length === 0
              ? <p className="biz-no-media">No media reports found for this business.</p>
              : <div className="biz-media-list">
                  {r.mediaReports.map((m, i) => (
                    <div key={i} className={`biz-media-item biz-media-${m.sentiment}`}>
                      <div className="biz-media-header">
                        <span className="biz-media-title">{m.title}</span>
                        <SentimentBadge s={m.sentiment} />
                      </div>
                      <div className="biz-media-meta">{m.source} · {m.date}</div>
                      <p className="biz-media-summary">{m.summary}</p>
                    </div>
                  ))}
                </div>}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Intake Screen ────────────────────────────────────────────────────────────
interface IntakeScreenProps {
  onSubmit: (data: IntakeData) => void
  onPresenceResult?: (r: BusinessPresenceResult | null) => void
  onSubStepChange?: (s: 1|2) => void
  initialData?: IntakeData | null
  initialSubStep?: 1|2
  onDataChange?: (data: IntakeData) => void
  presenceResult?: BusinessPresenceResult | null
}
function IntakeScreen({ onSubmit, onPresenceResult, onSubStepChange, initialData, initialSubStep, onDataChange, presenceResult: presenceResultProp }: IntakeScreenProps) {
  const [data, setDataRaw] = useState<IntakeData>(initialData ?? {
    businessName: '',
    industry: '',
    turnoverRaw: 0,
    turnover: '',
    businessAgeMonths: 0,
    businessAge: '',
    currentBank: '',
    currentProducts: [],
    productDetails: {},
    objectives: [],
    buyAssetTypes: [],
    desiredAmounts: {},
    dayToDayDetail: '',
    otherObjective: '',
    creditLines: '',
  })

  // Wrapper: persists every update to App-level state so data survives navigation
  const setData = useCallback((updater: IntakeData | ((prev: IntakeData) => IntakeData)) => {
    setDataRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      onDataChange?.(next)
      return next
    })
  }, [onDataChange])

  const [showCalc, setShowCalc] = useState(false)
  const [manualTurnover, setManualTurnover] = useState(initialData?.turnoverRaw ? String(initialData.turnoverRaw) : '')
  const [manualAge, setManualAge] = useState(initialData?.businessAgeMonths ? String(initialData.businessAgeMonths) : '')
  const [intakeSubStep, setIntakeSubStep] = useState<1 | 2>(initialSubStep ?? 1)
  useEffect(() => { if (initialSubStep !== undefined) setIntakeSubStep(initialSubStep) }, [initialSubStep])

  // Affordability calculator state lifted here so it persists when panel is toggled
  const [budgetRaw, setBudgetRaw] = useState(0)
  const [calcItems, setCalcItems] = useState<AffordabilityState>(() => {
    const state: AffordabilityState = {}
    CALC_PRODUCT_CONFIGS.forEach(cfg => {
      state[cfg.id] = { enabled: false, loanAmount: cfg.defaultAmount, termMonths: cfg.defaultTerm, annualRate: cfg.defaultRate }
    })
    return state
  })

  const resetCalc = () => {
    setBudgetRaw(0)
    const state: AffordabilityState = {}
    CALC_PRODUCT_CONFIGS.forEach(cfg => {
      state[cfg.id] = { enabled: false, loanAmount: cfg.defaultAmount, termMonths: cfg.defaultTerm, annualRate: cfg.defaultRate }
    })
    setCalcItems(state)
  }

  const toggle = (field: 'currentProducts' | 'objectives' | 'buyAssetTypes', val: string) => {
    setData(prev => {
      const arr = prev[field] as string[]
      return { ...prev, [field]: arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val] }
    })
  }

  const setTurnoverFromSlider = (pos: number) => {
    const val = sliderToTurnover(pos)
    setData(p => ({ ...p, turnoverRaw: val, turnover: formatTurnover(val) }))
    setManualTurnover('')
  }

  const setTurnoverManual = (raw: string) => {
    setManualTurnover(raw)
    const num = parseFloat(raw.replace(/[^0-9.]/g, ''))
    if (!isNaN(num) && num >= 0) {
      setData(p => ({ ...p, turnoverRaw: num, turnover: formatTurnover(num) }))
    }
  }

  const setAgeFromSlider = (months: number) => {
    setData(p => ({ ...p, businessAgeMonths: months, businessAge: formatAgeMonths(months) }))
    setManualAge('')
  }

  const setAgeManual = (raw: string) => {
    setManualAge(raw)
    const num = parseInt(raw.replace(/[^0-9]/g, ''))
    if (!isNaN(num) && num >= 0) {
      setData(p => ({ ...p, businessAgeMonths: num, businessAge: formatAgeMonths(num) }))
    }
  }

  const updateProductDetail = (productId: string, field: keyof ProductDetail, value: string) => {
    setData(prev => {
      const existing = prev.productDetails[productId] || { initialLimit: '', currentBalance: '', startDate: '', originalTerm: '', remainingTerm: '' }
      const updated = { ...existing, [field]: value }
      // Auto-calculate remaining term when start date + original term are both set
      if (!NON_TERM_PRODUCTS.includes(productId) && updated.startDate && updated.originalTerm) {
        const start = new Date(updated.startDate)
        const now = new Date()
        const monthsElapsed = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth())
        const remaining = Math.max(0, parseInt(updated.originalTerm) - monthsElapsed)
        if (!isNaN(remaining)) updated.remainingTerm = String(remaining)
      }
      return { ...prev, productDetails: { ...prev.productDetails, [productId]: updated } }
    })
  }

  const setDesiredAmount = (objectiveId: string, value: string) => {
    setData(prev => ({
      ...prev,
      desiredAmounts: { ...prev.desiredAmounts, [objectiveId]: value }
    }))
  }

  const canSubmit = data.turnover.trim().length > 0 || data.turnoverRaw > 0

  const turnoverSliderPos = turnoverToSlider(data.turnoverRaw)

  return (
    <div className="intake-screen">
      <div className="intake-topbar">
        <div className="intake-title-area">
          <h2>Customer Profile</h2>
          <p>Complete the customer's profile to personalise the AI's recommendations</p>
        </div>
        <div className="intake-step-pills">
          <div className={`intake-step-pill ${intakeSubStep === 1 ? 'intake-step-pill-active' : 'intake-step-pill-done'}`}>
            {intakeSubStep > 1 ? '✓' : '1'} Business Overview
          </div>
          <div className="intake-step-pill-connector" />
          <div className={`intake-step-pill ${intakeSubStep === 2 ? 'intake-step-pill-active' : 'intake-step-pill-future'}`}>
            2 Products &amp; Needs
          </div>
        </div>
      </div>

      <div className="intake-body">

        {intakeSubStep === 1 && (
        <>{/* ── Section 1: Business Overview ── */}
        <div className="intake-section">
          <h3 className="intake-sec-title">📊 Business Overview</h3>

          {/* Business Name */}
          <div className="intake-field">
            <label className="intake-label">Business name</label>
            <input type="text" className="intake-input" placeholder="e.g. Acme Engineering (Pty) Ltd"
              value={data.businessName} onChange={e => setData(p => ({ ...p, businessName: e.target.value }))} />
          </div>

          {/* Online Presence Search */}
          <BusinessPresencePanel
            businessName={data.businessName}
            onResultChange={onPresenceResult}
            initialResult={presenceResultProp}
            onIndustryDetected={(ind) => setData(p => ({ ...p, industry: ind }))}
            onCompanyInfoFetched={(info) => {
              setData(prev => ({
                ...prev,
                ...(info.registeredName ? { businessName: info.registeredName } : {}),
                ...(info.industry ? { industry: info.industry } : {}),
                ...(info.businessAgeMonths ? { businessAgeMonths: info.businessAgeMonths, businessAge: formatAgeMonths(info.businessAgeMonths) } : {}),
                ...(info.currentBank ? { currentBank: info.currentBank } : {}),
                ...(info.turnoverMin ? { turnoverRaw: Math.round((info.turnoverMin + (info.turnoverMax ?? info.turnoverMin)) / 2), turnover: formatTurnover(Math.round((info.turnoverMin + (info.turnoverMax ?? info.turnoverMin)) / 2)) } : {}),
                aiSuggestedFields: info.aiSuggestedFields ?? [],
              }))
            }}
          />

          {/* Turnover slider */}
          <div className="intake-field">
            <label className="intake-label">
              Current annual turnover <span className="intake-required">*</span>
            </label>
            <div className="slider-value-display">
              <span className="slider-main-val">{data.turnoverRaw > 0 ? formatTurnover(data.turnoverRaw) : 'Not set'}</span>
            </div>
            <input
              type="range" min={0} max={1000}
              value={turnoverSliderPos}
              className="intake-slider"
              onChange={e => setTurnoverFromSlider(parseInt(e.target.value))}
            />
            <div className="slider-range-labels">
              <span>R0</span>
              <span>R1M</span>
              <span>R10M</span>
              <span>R60M</span>
              <span>R150M+</span>
            </div>
            <div className="intake-manual-row">
              <span className="intake-manual-or">or enter manually:</span>
              <div className="intake-manual-input-wrap">
                <span className="intake-manual-prefix">R</span>
                <input
                  type="text"
                  className="intake-input intake-manual-num"
                  placeholder="e.g. 5 000 000"
                  value={manualTurnover}
                  onChange={e => setTurnoverManual(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Business Age slider */}
          <div className="intake-field">
            <label className="intake-label">Business age</label>
            <div className="slider-value-display">
              <span className="slider-main-val">{data.businessAgeMonths > 0 ? formatAgeMonths(data.businessAgeMonths) : 'New business'}</span>
            </div>
            <input
              type="range" min={0} max={72}
              value={Math.min(data.businessAgeMonths, 72)}
              className="intake-slider"
              onChange={e => setAgeFromSlider(parseInt(e.target.value))}
            />
            <div className="slider-range-labels">
              <span>New</span>
              <span>1yr</span>
              <span>2yr</span>
              <span>3yr</span>
              <span>4yr</span>
              <span>5yr</span>
              <span>6yr+</span>
            </div>
            <div className="intake-manual-row">
              <span className="intake-manual-or">or enter in months:</span>
              <div className="intake-manual-input-wrap">
                <input
                  type="text"
                  className="intake-input intake-manual-num"
                  placeholder="e.g. 42"
                  value={manualAge}
                  onChange={e => setAgeManual(e.target.value)}
                />
                <span className="intake-manual-suffix">months</span>
              </div>
            </div>
          </div>

          {/* Bank */}
          <div className="intake-field">
            <label className="intake-label">Who do you currently bank with?</label>
            <select className="intake-select" value={data.currentBank} onChange={e => setData(p => ({ ...p, currentBank: e.target.value }))}>
              <option value="">Select a bank…</option>
              {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          {/* Industry */}
          <div className="intake-field">
            <label className="intake-label">Business industry</label>
            <select className="intake-select" value={data.industry} onChange={e => setData(p => ({ ...p, industry: e.target.value }))}>
              <option value="">Select an industry…</option>
              {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
            </select>
          </div>
        </div>
        </>)}

        {intakeSubStep === 2 && (
        <>
        {/* ── Step 2: Online Presence Summary (cached from Step 1 search) ── */}
        {presenceResultProp && (presenceResultProp as any).source !== 'mock' && (() => {
          const p = presenceResultProp as any
          const sourceLabel = p.source === 'ai' ? 'Claude AI' : p.source === 'gemini' ? 'Gemini AI' : 'Company Info'
          const platforms: string[] = []
          if (p.website?.found) platforms.push(`🌐 ${p.website.url}`)
          if (p.googleBusiness?.found) platforms.push(`📍 ${p.googleBusiness.rating}★ Google (${p.googleBusiness.reviews} reviews)`)
          if (p.facebook?.found) platforms.push(`📘 Facebook`)
          if (p.linkedin?.found) platforms.push(`💼 LinkedIn`)
          const posNews = (p.mediaReports ?? []).filter((r: any) => r.sentiment === 'positive' || r.sentiment === 'Positive').length
          const negNews = (p.mediaReports ?? []).filter((r: any) => r.sentiment === 'negative' || r.sentiment === 'Negative').length
          if (!platforms.length && !posNews && !negNews) return null
          return (
            <div className="intake-section" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 16px' }}>
              <h3 className="intake-sec-title" style={{ color: '#1e40af' }}>🔍 Online Presence — from {sourceLabel}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: platforms.length ? 6 : 0 }}>
                {platforms.map((pl, i) => (
                  <span key={i} style={{ background: '#dbeafe', color: '#1e40af', borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 500 }}>{pl}</span>
                ))}
              </div>
              {(posNews > 0 || negNews > 0) && (
                <div style={{ fontSize: 11, color: '#374151', marginTop: 4 }}>
                  News: {posNews > 0 && <span style={{ color: '#16a34a', fontWeight: 600 }}>+{posNews} positive</span>}
                  {posNews > 0 && negNews > 0 && ' · '}
                  {negNews > 0 && <span style={{ color: '#dc2626', fontWeight: 600 }}>{negNews} negative</span>}
                </div>
              )}
            </div>
          )
        })()}

        {/* ── Section 2: Current Products ── */}
        <div className="intake-section">
          <h3 className="intake-sec-title">🏦 Current Products Held</h3>
          <p className="intake-sec-sub">Select all products the customer currently holds (at any bank):</p>
          <div className="intake-checkbox-grid">
            {PRODUCT_OPTIONS.map(opt => (
              <label key={opt.id} className="intake-cb-item">
                <input type="checkbox" checked={data.currentProducts.includes(opt.id)}
                  onChange={() => toggle('currentProducts', opt.id)} />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          {/* Per-product detail cards */}
          {data.currentProducts.length > 0 && (
            <div className="product-detail-cards">
              {data.currentProducts.map(pid => {
                const detail = data.productDetails[pid] || {}
                return (
                  <div key={pid} className="product-detail-card">
                    <div className="pdc-title">
                      <span className="pdc-dot" />
                      <strong>{PRODUCT_LABELS[pid] ?? pid}</strong>
                      <span className="pdc-subtitle">— current facility details</span>
                    </div>
                    <div className="pdc-fields">
                      <div className="pdc-field">
                        <label>Initial limit</label>
                        <div className="pdc-input-wrap">
                          <span className="pdc-prefix">R</span>
                          <input type="text" placeholder="e.g. 500 000"
                            value={detail.initialLimit || ''}
                            onChange={e => updateProductDetail(pid, 'initialLimit', e.target.value)} />
                        </div>
                      </div>
                      <div className="pdc-field">
                        <label>{NON_TERM_PRODUCTS.includes(pid) ? 'Current balance' : 'Current outstanding balance'}</label>
                        <div className="pdc-input-wrap">
                          <span className="pdc-prefix">R</span>
                          <input type="text" placeholder={NON_TERM_PRODUCTS.includes(pid) ? 'e.g. 42 500' : 'e.g. 200 000'}
                            value={detail.currentBalance || ''}
                            onChange={e => updateProductDetail(pid, 'currentBalance', e.target.value)} />
                        </div>
                      </div>
                      {!NON_TERM_PRODUCTS.includes(pid) && (
                        <>
                          <div className="pdc-field">
                            <label>Start date</label>
                            <input type="date"
                              value={detail.startDate || ''}
                              onChange={e => updateProductDetail(pid, 'startDate', e.target.value)} />
                          </div>
                          <div className="pdc-field">
                            <label>Original term (months)</label>
                            <input type="number" min={1} placeholder="e.g. 60"
                              value={detail.originalTerm || ''}
                              onChange={e => updateProductDetail(pid, 'originalTerm', e.target.value)} />
                          </div>
                          <div className="pdc-field">
                            <label>Remaining term (months) {detail.startDate && detail.originalTerm ? <span className="pdc-auto-badge">auto</span> : null}</label>
                            <input type="number" min={0} placeholder="e.g. 36"
                              value={detail.remainingTerm || ''}
                              onChange={e => updateProductDetail(pid, 'remainingTerm', e.target.value)} />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Section 3: Objectives ── */}
        <div className="intake-section">
          <h3 className="intake-sec-title">🎯 What does the customer want to do with the money?</h3>
          <p className="intake-sec-sub">Select all that apply:</p>
          <div className="intake-objectives-grid">
            {OBJECTIVE_OPTIONS.map(opt => (
              <label key={opt.id} className={`intake-obj-item ${data.objectives.includes(opt.id) ? 'intake-obj-selected' : ''}`}>
                <input type="checkbox" checked={data.objectives.includes(opt.id)}
                  onChange={() => toggle('objectives', opt.id)} />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          {/* Per-objective amount + details */}
          {data.objectives.map(oid => {
            const label = OBJECTIVE_LABELS[oid] ?? oid

            if (oid === 'buy-asset') return (
              <div key={oid} className="intake-sub-section">
                <p className="intake-sub-label" style={{marginBottom: 8}}>🚚 Vehicles / Machines — desired amount</p>
                <div className="intake-manual-input-wrap" style={{marginBottom: 12}}>
                  <span className="intake-manual-prefix">R</span>
                  <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 800 000"
                    value={data.desiredAmounts['buy-asset-vehicles'] || ''}
                    onChange={e => setDesiredAmount('buy-asset-vehicles', e.target.value)} />
                </div>
                <p className="intake-sub-label" style={{marginBottom: 8}}>🏢 Property — desired amount</p>
                <div className="intake-manual-input-wrap">
                  <span className="intake-manual-prefix">R</span>
                  <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 3 500 000"
                    value={data.desiredAmounts['buy-asset-property'] || ''}
                    onChange={e => setDesiredAmount('buy-asset-property', e.target.value)} />
                </div>
              </div>
            )

            if (oid === 'buy-stock') return (
              <div key={oid} className="intake-sub-section">
                <div className="intake-obj-amount-row">
                  <label className="intake-sub-label">{label} — desired amount</label>
                  <div className="intake-manual-input-wrap">
                    <span className="intake-manual-prefix">R</span>
                    <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 250 000"
                      value={data.desiredAmounts[oid] || ''}
                      onChange={e => setDesiredAmount(oid, e.target.value)} />
                  </div>
                </div>
              </div>
            )

            if (oid === 'day-to-day') return (
              <div key={oid} className="intake-sub-section">
                <div className="intake-obj-amount-row">
                  <label className="intake-sub-label">{label} — desired facility amount</label>
                  <div className="intake-manual-input-wrap">
                    <span className="intake-manual-prefix">R</span>
                    <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 500 000"
                      value={data.desiredAmounts[oid] || ''}
                      onChange={e => setDesiredAmount(oid, e.target.value)} />
                  </div>
                </div>
                <label className="intake-sub-label">Day-to-day expense details</label>
                <textarea className="intake-textarea" rows={3}
                  placeholder="e.g. Paying salaries while waiting for debtor payments. Covering monthly rent during slow season."
                  value={data.dayToDayDetail} onChange={e => setData(p => ({ ...p, dayToDayDetail: e.target.value }))} />
              </div>
            )

            if (oid === 'other') return (
              <div key={oid} className="intake-sub-section">
                <div className="intake-obj-amount-row">
                  <label className="intake-sub-label">{label} — desired amount</label>
                  <div className="intake-manual-input-wrap">
                    <span className="intake-manual-prefix">R</span>
                    <input type="text" className="intake-input intake-manual-num" placeholder="e.g. 300 000"
                      value={data.desiredAmounts[oid] || ''}
                      onChange={e => setDesiredAmount(oid, e.target.value)} />
                  </div>
                </div>
                <label className="intake-sub-label">Please describe the customer's financial need:</label>
                <textarea className="intake-textarea" rows={3} placeholder="Describe the specific financial need…"
                  value={data.otherObjective} onChange={e => setData(p => ({ ...p, otherObjective: e.target.value }))} />
              </div>
            )

            return null
          })}
        </div>

        {/* ── Affordability Calculator (always mounted, hidden with CSS) ── */}
        <div className="intake-section intake-section-calc" style={{ display: showCalc ? 'block' : 'none' }}>
          <AffordabilityCalculator
            budgetRaw={budgetRaw}
            setBudgetRaw={setBudgetRaw}
            items={calcItems}
            setItems={setCalcItems}
            onReset={resetCalc}
          />
        </div>
        </>)}
      </div>

      {/* Footer */}
      <div className="intake-footer">
        {intakeSubStep === 1 ? (
          <>
            <p className="intake-req-note"><span className="intake-required">*</span> Annual turnover is required to recommend the correct account tier</p>
            <div className="intake-footer-btns">
              <button
                className="intake-calc-btn"
                onClick={() => setShowCalc(v => !v)}
                title="Calculate credit affordability"
              >
                📊 {showCalc ? 'Hide' : 'Calculate'} Affordability
              </button>
              <button
                className="intake-submit-btn"
                onClick={() => { setIntakeSubStep(2); onSubStepChange?.(2) }}
              >
                Next: Products &amp; Needs
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="intake-req-note"><span className="intake-required">*</span> Annual turnover is required to recommend the correct account tier</p>
            <div className="intake-footer-btns">
              <button
                className="intake-calc-btn intake-back-btn"
                onClick={() => { setIntakeSubStep(1); onSubStepChange?.(1) }}
              >
                ← Back to Business Overview
              </button>
              <button
                className="intake-calc-btn"
                onClick={() => setShowCalc(v => !v)}
                title="Calculate credit affordability"
              >
                📊 {showCalc ? 'Hide' : 'Calculate'} Affordability
              </button>
              <button
                className={`intake-submit-btn ${!canSubmit ? 'intake-submit-disabled' : ''}`}
                onClick={() => canSubmit && onSubmit(data)}
                disabled={!canSubmit}
              >
                Start Customer Chat
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ─── Extract Recommended Products ────────────────────────────────────────────
function extractRecommendedProducts(messages: { role: string; content: string }[]): string[] {
  const assistantText = messages
    .filter(m => m.role === 'assistant')
    .map(m => m.content.toLowerCase())
    .join(' ')

  const recommended: string[] = []
  FNB_APPLICATIONS.forEach(app => {
    const searchTerms = [app.label.toLowerCase(), app.id.replace(/-/g, ' ')]
    if (searchTerms.some(term => assistantText.includes(term))) {
      recommended.push(app.id)
    }
  })
  return recommended
}

// ─── Applications Screen ─────────────────────────────────────────────────────
interface ApplicationsScreenProps {
  messages: { role: string; content: string }[]
  selectedApplications: string[]
  applicationDetails: Record<string, {amount: string; term: string}>
  onChange: (ids: string[]) => void
  onDetailsChange: (details: Record<string, {amount: string; term: string}>) => void
  onProceedToCredit: () => void
  onBackToChat: () => void
}

function ApplicationsScreen({ messages, selectedApplications, applicationDetails, onChange, onDetailsChange, onProceedToCredit, onBackToChat }: ApplicationsScreenProps) {
  const [activeCategory, setActiveCategory] = useState('All')
  const recommended = extractRecommendedProducts(messages)

  const baseList = activeCategory === 'All'
    ? FNB_APPLICATIONS
    : FNB_APPLICATIONS.filter(a => a.category === activeCategory)
  const filtered = [...baseList].sort((a, b) => {
    const aR = recommended.includes(a.id) ? 0 : 1
    const bR = recommended.includes(b.id) ? 0 : 1
    return aR - bR
  })

  const toggle = (id: string) => {
    onChange(selectedApplications.includes(id)
      ? selectedApplications.filter(x => x !== id)
      : [...selectedApplications, id]
    )
  }

  const setDetail = (id: string, field: 'amount' | 'term', value: string) => {
    onDetailsChange({ ...applicationDetails, [id]: { ...(applicationDetails[id] ?? { amount: '', term: '' }), [field]: value } })
  }

  const selectedCount = selectedApplications.length

  return (
    <div className="apps-screen">
      <div className="apps-topbar">
        <button className="apps-back-btn" onClick={onBackToChat}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          Back to Chat
        </button>
        <div className="apps-title-area">
          <h2 className="apps-title">Application Selection</h2>
          <p className="apps-subtitle">Select the FNB products the customer agrees to apply for</p>
        </div>
        <div className="apps-count-badge">{selectedCount} selected</div>
      </div>

      <div className="apps-category-tabs">
        {APPLICATION_CATEGORIES.map(cat => (
          <button
            key={cat}
            className={`apps-cat-tab ${activeCategory === cat ? 'apps-cat-tab-active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
            {cat !== 'All' && (
              <span className="apps-cat-count">
                {FNB_APPLICATIONS.filter(a => a.category === cat && selectedApplications.includes(a.id)).length > 0
                  ? ` (${FNB_APPLICATIONS.filter(a => a.category === cat && selectedApplications.includes(a.id)).length})`
                  : ''}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="apps-body">
        {recommended.length > 0 && activeCategory === 'All' && (
          <div className="apps-ai-notice">
            <span>🤖 {recommended.length} product{recommended.length !== 1 ? 's' : ''} detected as recommended by the AI chat — pre-checked below</span>
          </div>
        )}
        <div className="apps-list">
          {filtered.map((app, idx) => {
            const isSelected = selectedApplications.includes(app.id)
            const isRecommended = recommended.includes(app.id)
            const showDivider = recommended.length > 0 && idx > 0 && !isRecommended && recommended.includes(filtered[idx - 1]?.id)
            const isCredit = CREDIT_PRODUCTS.includes(app.id)
            const detail = applicationDetails[app.id] ?? { amount: '', term: '' }
            return (
              <div key={app.id}>
              {showDivider && (
                <div className="apps-section-divider">
                  <span>Other Products</span>
                </div>
              )}
              <div className={`apps-item-wrap ${isSelected && isCredit ? 'apps-item-wrap-expanded' : ''}`}>
                <label className={`apps-item ${isSelected ? 'apps-item-selected' : ''}`}>
                  <input
                    type="checkbox"
                    className="apps-checkbox"
                    checked={isSelected}
                    onChange={() => toggle(app.id)}
                  />
                  <span className="apps-item-icon">{app.icon}</span>
                  <div className="apps-item-info">
                    <span className="apps-item-label">{app.label}</span>
                    <span className="apps-item-cat">{app.category}</span>
                  </div>
                  {isRecommended && <span className="apps-ai-badge">🤖 AI recommended</span>}
                </label>
                {isSelected && isCredit && (
                  <div className="apps-credit-fields">
                    <div className="apps-credit-field">
                      <label className="apps-credit-label">Amount (R)</label>
                      <input
                        type="text"
                        className="apps-credit-input"
                        placeholder="e.g. 500 000"
                        value={detail.amount}
                        onChange={e => setDetail(app.id, 'amount', e.target.value)}
                        onClick={e => e.preventDefault()}
                      />
                    </div>
                    {!NON_TERM_PRODUCTS.includes(app.id) && (
                      <div className="apps-credit-field">
                        <label className="apps-credit-label">Term (months)</label>
                        <input
                          type="text"
                          className="apps-credit-input"
                          placeholder="e.g. 60"
                          value={detail.term}
                          onChange={e => setDetail(app.id, 'term', e.target.value)}
                          onClick={e => e.preventDefault()}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="apps-footer">
        <div className="apps-footer-left">
          {selectedCount > 0 && (
            <button className="apps-clear-btn" onClick={() => onChange([])}>
              Clear all
            </button>
          )}
        </div>
        <button
          className={`apps-proceed-btn ${selectedCount === 0 ? 'apps-proceed-disabled' : ''}`}
          onClick={onProceedToCredit}
          disabled={selectedCount === 0}
        >
          Proceed to Credit Assessment ({selectedCount} product{selectedCount !== 1 ? 's' : ''})
          <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
        </button>
      </div>
    </div>
  )
}

// ─── Customer Profile Card ────────────────────────────────────────────────────
function CustomerProfileCard({ data }: { data: IntakeData }) {
  const [expanded, setExpanded] = useState(false)
  const context = buildCustomerContext(data)
  if (!context) return null
  const lines = context.split('\n')
  const preview = lines.slice(0, 2).join(' · ')
  return (
    <div className="cpc-card">
      <button className="cpc-header" onClick={() => setExpanded(e => !e)}>
        <div className="cpc-title-row">
          <span className="cpc-icon">👤</span>
          <span className="cpc-title">Customer Profile</span>
          {lines.length > 2 && !expanded && <span className="cpc-more-badge">+{lines.length - 2} more</span>}
        </div>
        {!expanded && <p className="cpc-preview">{preview}</p>}
        <svg className={`cpc-chevron ${expanded ? 'cpc-chevron-open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      {expanded && (
        <div className="cpc-body">
          {lines.map((line, i) => {
            const idx = line.indexOf(': ')
            if (idx === -1) return <div key={i} className="cpc-row"><span className="cpc-value">{line}</span></div>
            return (
              <div key={i} className="cpc-row">
                <span className="cpc-label">{line.slice(0, idx)}</span>
                <span className="cpc-value">{line.slice(idx + 2)}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Coverage Badge ───────────────────────────────────────────────────────────
function CoverageBadge({ level }: { level: CoverageLevel }) {
  const config = {
    yes:     { label: '✓ Yes',     cls: 'cov-yes' },
    partial: { label: '~ Partial', cls: 'cov-partial' },
    no:      { label: '✗ No',      cls: 'cov-no' },
    premium: { label: '★ Premium', cls: 'cov-premium' },
  }
  const c = config[level]
  return <span className={`cov-badge ${c.cls}`}>{c.label}</span>
}

// ─── Product Eligibility Panel ────────────────────────────────────────────────
const ELIGIBILITY_RULES: {
  product: string
  check: (d: IntakeData) => 'ok' | 'warn' | 'no'
  note: (d: IntakeData) => string
}[] = [
  { product: 'First Business Zero',      check: d => d.turnoverRaw <= 1_000_000 ? 'ok' : d.turnoverRaw <= 5_000_000 ? 'warn' : 'no',   note: d => d.turnoverRaw <= 1_000_000 ? 'Ideal — turnover within R1M threshold' : d.turnoverRaw <= 5_000_000 ? 'Turnover exceeds R1M ideal — consider Gold Account' : 'Turnover above R5M threshold' },
  { product: 'Gold Business Account',    check: d => d.turnoverRaw <= 5_000_000 ? 'ok' : d.turnoverRaw <= 60_000_000 ? 'warn' : 'no',  note: d => d.turnoverRaw <= 5_000_000 ? 'Eligible — turnover within R5M' : d.turnoverRaw <= 60_000_000 ? 'Turnover above R5M — consider Platinum' : 'Turnover above R60M — consider Enterprise' },
  { product: 'Platinum Business Account',check: d => d.turnoverRaw >= 5_000_000 && d.turnoverRaw <= 60_000_000 ? 'ok' : d.turnoverRaw < 5_000_000 ? 'warn' : 'no', note: d => d.turnoverRaw >= 5_000_000 && d.turnoverRaw <= 60_000_000 ? 'Ideal — turnover in R5M–R60M range' : d.turnoverRaw < 5_000_000 ? 'Turnover below R5M threshold — Gold may suit better' : 'Turnover above R60M — consider Enterprise Account' },
  { product: 'Business Term Loan',       check: d => d.businessAgeMonths >= 12 ? 'ok' : d.businessAgeMonths >= 6 ? 'warn' : 'no',     note: d => d.businessAgeMonths >= 12 ? 'Meets 12-month trading requirement' : d.businessAgeMonths >= 6 ? 'Under 12 months — approval possible but harder' : 'Business too new — minimum 12 months required' },
  { product: 'Business Overdraft',       check: d => d.businessAgeMonths >= 6 ? 'ok' : d.businessAgeMonths >= 3 ? 'warn' : 'no',      note: d => d.businessAgeMonths >= 6 ? 'Meets 6-month account history requirement' : d.businessAgeMonths >= 3 ? 'Under 6 months — may qualify for limited facility' : 'Insufficient account history' },
  { product: 'Debtor Finance',           check: d => d.turnoverRaw >= 6_000_000 ? 'ok' : d.turnoverRaw >= 3_000_000 ? 'warn' : 'no', note: d => d.turnoverRaw >= 6_000_000 ? 'Turnover suggests qualifying invoicing volume' : d.turnoverRaw >= 3_000_000 ? 'Borderline — monthly invoicing near R500K minimum' : 'Turnover likely below R500K/month minimum' },
  { product: 'Asset Based Finance',      check: d => d.businessAgeMonths >= 6 ? 'ok' : 'warn',                                         note: d => d.businessAgeMonths >= 6 ? 'Eligible — asset serves as primary security' : 'New business — may require additional security' },
  { product: 'Commercial Property Finance', check: d => d.businessAgeMonths >= 24 && d.turnoverRaw >= 1_000_000 ? 'ok' : d.businessAgeMonths >= 12 ? 'warn' : 'no', note: d => d.businessAgeMonths >= 24 ? 'Meets 2-year trading history requirement' : d.businessAgeMonths >= 12 ? 'Under 2 years — borderline eligibility' : 'Insufficient trading history — minimum 2 years' },
  { product: 'Merchant Cash Advance',    check: d => d.currentProducts.includes('merchant') ? 'ok' : 'warn',                           note: d => d.currentProducts.includes('merchant') ? 'Has card machine — qualifies for cash advance' : 'No merchant device on record — device required first' },
]

function ProductEligibilityPanel({ intakeData }: { intakeData: IntakeData }) {
  const [expanded, setExpanded] = useState(false)
  const okCount = ELIGIBILITY_RULES.filter(r => r.check(intakeData) === 'ok').length
  const warnCount = ELIGIBILITY_RULES.filter(r => r.check(intakeData) === 'warn').length

  return (
    <div className="elig-panel">
      <button className="elig-header" onClick={() => setExpanded(v => !v)}>
        <div className="elig-header-left">
          <span className="elig-title">Product Eligibility</span>
          <span className="elig-summary">
            <span className="elig-chip elig-chip-ok">✅ {okCount} eligible</span>
            <span className="elig-chip elig-chip-warn">⚠️ {warnCount} borderline</span>
          </span>
        </div>
        <svg className={`elig-chevron ${expanded ? 'elig-chevron-open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      {expanded && (
        <div className="elig-grid">
          {ELIGIBILITY_RULES.map(rule => {
            const status = rule.check(intakeData)
            const note = rule.note(intakeData)
            return (
              <div key={rule.product} className={`elig-row elig-row-${status}`}>
                <span className="elig-status">{status === 'ok' ? '✅' : status === 'warn' ? '⚠️' : '❌'}</span>
                <div className="elig-detail">
                  <span className="elig-product">{rule.product}</span>
                  <span className="elig-note">{note}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Lead Capture Modal ───────────────────────────────────────────────────────
interface LeadCaptureModalProps {
  onClose: () => void
  onSave: (data: LeadData) => void   // persists to App state (chat export)
  onExport?: (data: LeadData) => void // triggers immediate HTML download (pricing export)
  suggestedProducts?: string[]
}
function LeadCaptureModal({ onClose, onSave, onExport, suggestedProducts }: LeadCaptureModalProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [products, setProducts] = useState(suggestedProducts?.join(', ') ?? '')

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-panel lead-modal">
        <div className="modal-header">
          <div className="modal-header-title">
            <span className="modal-header-icon">📋</span>
            <div><h2>Capture Lead / Referral</h2><p>Saved to the session export — not stored on any server</p></div>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="lead-field"><label className="lead-label">Customer Name</label><input className="lead-input" value={name} onChange={e => setName(e.target.value)} placeholder="Full name" /></div>
          <div className="lead-field"><label className="lead-label">Phone Number</label><input className="lead-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+27 xx xxx xxxx" /></div>
          <div className="lead-field"><label className="lead-label">Email Address</label><input className="lead-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="customer@example.com" /></div>
          <div className="lead-field"><label className="lead-label">Recommended Products</label><textarea className="lead-input lead-textarea" value={products} onChange={e => setProducts(e.target.value)} rows={3} placeholder="e.g. Gold Business Account, Business Overdraft" /></div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 4 }}>
            <button className="ps-add-cancel" onClick={onClose}>Cancel</button>
            {onExport ? (
              <button className="lead-save-btn" onClick={() => { onExport({ name, phone, email, products }); onClose() }} disabled={!name.trim()}>
                ⬇ Download &amp; Save
              </button>
            ) : (
              <button className="lead-save-btn" onClick={() => { onSave({ name, phone, email, products }); onClose() }} disabled={!name.trim()}>Save Lead</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Knowledge Base Modal ─────────────────────────────────────────────────────
interface KBModalProps { onClose: () => void; highlightIndustry?: string }

function KnowledgeBaseModal({ onClose, highlightIndustry }: KBModalProps) {
  const [section, setSection] = useState<'fnb' | 'competitive'>('fnb')
  const [activeTab, setActiveTab] = useState(() => {
    if (highlightIndustry?.toLowerCase().includes('agriculture') || highlightIndustry?.toLowerCase().includes('health')) return 'industry'
    return 'accounts'
  })
  const [competitorTab, setCompetitorTab] = useState<'gap' | string>('gap')

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const activeCategory = KB_CATEGORIES.find(c => c.id === activeTab)
  const activeCompetitor = COMPETITOR_BANKS.find(b => b.id === competitorTab)
  const gapCategories = [...new Set(GAP_MATRIX.map(r => r.category))]

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-panel modal-large">

        {/* ── Header ── */}
        <div className="modal-header">
          <div className="modal-header-title">
            <span className="modal-header-icon">{section === 'fnb' ? '📚' : '🔍'}</span>
            <div>
              <h2>{section === 'fnb' ? 'FNB Business Banking Knowledge Base' : 'Competitive Intelligence'}</h2>
              <p>
                {section === 'fnb'
                  ? `FNB products only · Turnover up to R500m · ${KB_CATEGORIES.reduce((a, c) => a + c.products.length, 0)} products across ${KB_CATEGORIES.length} categories`
                  : 'Competitor product analysis · FNB gap assessment · For internal staff use only'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="kb-section-toggle">
              <button className={`kb-section-btn ${section === 'fnb' ? 'kb-section-btn-active' : ''}`} onClick={() => setSection('fnb')}>
                🏦 FNB Products
              </button>
              <button className={`kb-section-btn ${section === 'competitive' ? 'kb-section-btn-active' : ''}`} onClick={() => setSection('competitive')}>
                🔍 Competitive Intel
              </button>
            </div>
            <button className="modal-close" onClick={onClose}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── FNB Products Section ── */}
        {section === 'fnb' && (
          <>
            <div className="kb-tabs">
              {KB_CATEGORIES.map(cat => (
                <button key={cat.id} className={`kb-tab ${activeTab === cat.id ? 'kb-tab-active' : ''}`} onClick={() => setActiveTab(cat.id)}>
                  <span>{cat.icon}</span><span>{cat.name}</span>
                  <span className="kb-tab-count">{cat.products.length}</span>
                </button>
              ))}
            </div>
            <div className="modal-body">
              {activeCategory && (
                <div className="kb-products-grid">
                  {activeCategory.products.map(product => {
                    const hl = highlightIndustry && activeCategory.id === 'industry' && (
                      (highlightIndustry.toLowerCase().includes('agriculture') && product.name.toLowerCase().includes('agri')) ||
                      (highlightIndustry.toLowerCase().includes('health') && product.name.toLowerCase().includes('health'))
                    )
                    return (
                    <div key={product.name} className={`kb-product-card${hl ? ' kb-product-card-highlighted' : ''}`}>
                      <div className="kb-product-header">
                        <h3>{product.name}</h3>
                        <span className="kb-fee-badge">{product.fee}</span>
                      </div>
                      <p className="kb-target"><strong>For:</strong> {product.target}</p>
                      <div className="kb-features">
                        <p className="kb-section-label">Key Features</p>
                        <ul>{product.features.map((f, i) => <li key={i}>{f}</li>)}</ul>
                      </div>
                      <div className="kb-recommend">
                        <p className="kb-section-label">When to Recommend</p>
                        <p>{product.recommend}</p>
                      </div>
                    </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ── Competitive Intelligence Section ── */}
        {section === 'competitive' && (
          <>
            <div className="kb-tabs">
              <button className={`kb-tab ${competitorTab === 'gap' ? 'kb-tab-active' : ''}`} onClick={() => setCompetitorTab('gap')}>
                <span>⚖️</span><span>Gap Analysis</span>
              </button>
              {COMPETITOR_BANKS.map(bank => (
                <button key={bank.id} className={`kb-tab ${competitorTab === bank.id ? 'kb-tab-active' : ''}`} onClick={() => setCompetitorTab(bank.id)}>
                  <span className="kb-bank-dot" style={{ background: bank.brandColor }}></span>
                  <span>{bank.shortCode}</span>
                </button>
              ))}
            </div>

            <div className="modal-body">

              {/* GAP ANALYSIS TAB */}
              {competitorTab === 'gap' && (
                <div className="gap-analysis">

                  {/* FNB Strengths */}
                  <div className="gap-summary-grid">
                    <div className="gap-summary-panel gap-panel-strengths">
                      <h3>✅ FNB Competitive Advantages</h3>
                      <p className="gap-panel-sub">Where FNB leads — use these to win vs competitors</p>
                      {FNB_STRENGTHS_SUMMARY.map((s, i) => (
                        <div key={i} className="gap-summary-item gap-item-strength">
                          <strong>{s.title}</strong>
                          <p>{s.detail}</p>
                        </div>
                      ))}
                    </div>
                    <div className="gap-summary-panel gap-panel-gaps">
                      <h3>⚠️ FNB Product Gaps</h3>
                      <p className="gap-panel-sub">Where competitors have an edge — be aware when pitching</p>
                      {FNB_GAPS_SUMMARY.map((g, i) => (
                        <div key={i} className="gap-summary-item gap-item-gap">
                          <div className="gap-item-header">
                            <strong>{g.title}</strong>
                            <span className="gap-competitor-badge">{g.bank}</span>
                          </div>
                          <p>{g.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Product Coverage Matrix — compact flat grid */}
                  <h3 className="gap-matrix-title">Product Coverage Matrix</h3>
                  <p className="gap-matrix-sub">Detailed product-by-product coverage across all 6 banks</p>

                  <div className="gap-matrix-compact">
                    <div className="gmc-header">
                      <div className="gmc-product-col">Product Area</div>
                      {['FNB', 'Capitec', 'ABSA', 'Nedbank', 'Std Bank', 'Investec'].map(b => (
                        <div key={b} className="gmc-bank-col">{b}</div>
                      ))}
                      <div className="gmc-note-col">Notes</div>
                    </div>
                    {gapCategories.map(cat => (
                      <div key={cat} className="gmc-category-group">
                        <div className="gmc-category-divider" style={{gridColumn: '1 / -1'}}>
                          <span>{cat}</span>
                        </div>
                        {GAP_MATRIX.filter(r => r.category === cat).map((row, i) => (
                          <div key={i} className={`gmc-row ${i % 2 === 0 ? 'gmc-row-even' : ''}`}>
                            <div className="gmc-product-col">
                              <span className="gmc-row-icon">{row.icon}</span>
                              <span className="gmc-product-name">{row.productArea}</span>
                            </div>
                            {([row.fnb, row.capitec, row.absa, row.nedbank, row.standardBank, row.investec] as CoverageLevel[]).map((lvl, j) => (
                              <div key={j} className={`gmc-bank-col gmc-cov-cell gmc-cov-${lvl} ${j === 0 ? 'gmc-fnb-col' : ''}`} title={lvl}>
                                <span className="gmc-dot" />
                              </div>
                            ))}
                            <div className="gmc-note-col gmc-note-text">
                              {row.fnbAdvantage && <span className="gmc-advantage">✅ {row.fnbAdvantage}</span>}
                              {row.fnbGap && <span className="gmc-gap">⚠ {row.fnbGap}{row.competitorLead ? ` (${row.competitorLead})` : ''}</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                    {/* Legend */}
                    <div className="gmc-legend">
                      <span className="gmc-leg-item"><span className="gmc-dot gmc-cov-yes-dot" /> Full coverage</span>
                      <span className="gmc-leg-item"><span className="gmc-dot gmc-cov-partial-dot" /> Partial</span>
                      <span className="gmc-leg-item"><span className="gmc-dot gmc-cov-no-dot" /> Not available</span>
                      <span className="gmc-leg-item"><span className="gmc-dot gmc-cov-premium-dot" /> Premium only</span>
                    </div>
                  </div>
                </div>
              )}

              {/* COMPETITOR BANK TABS */}
              {activeCompetitor && (
                <div className="competitor-profile">
                  <div className="competitor-header" style={{ borderColor: activeCompetitor.brandColor }}>
                    <div className="competitor-title">
                      <span className="competitor-dot" style={{ background: activeCompetitor.brandColor }}></span>
                      <div>
                        <h3>{activeCompetitor.name}</h3>
                        <p className="competitor-positioning">{activeCompetitor.positioning}</p>
                        <p className="competitor-target"><strong>Target market:</strong> {activeCompetitor.targetMarket}</p>
                      </div>
                    </div>
                    <div className="competitor-meta">
                      <span className="competitor-date">Data: {activeCompetitor.sourceDate}</span>
                    </div>
                  </div>

                  <div className="competitor-swot">
                    <div className="competitor-swot-panel competitor-strengths">
                      <h4>💪 Strengths vs FNB</h4>
                      <ul>{activeCompetitor.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    </div>
                    <div className="competitor-swot-panel competitor-weaknesses">
                      <h4>📉 Weaknesses vs FNB</h4>
                      <ul>{activeCompetitor.weaknesses.map((w, i) => <li key={i}>{w}</li>)}</ul>
                    </div>
                  </div>

                  {activeCompetitor.keyDifferentiators.length > 0 && (
                    <div className="competitor-differentiators">
                      <h4>🎯 Key Differentiators (unique to {activeCompetitor.shortCode})</h4>
                      <div className="competitor-diff-list">
                        {activeCompetitor.keyDifferentiators.map((d, i) => (
                          <div key={i} className="competitor-diff-item" style={{ borderColor: activeCompetitor.brandColor }}>
                            {d}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeCompetitor.categories.map(cat => (
                    <div key={cat.name} className="competitor-category">
                      <h4 className="competitor-cat-title">{cat.icon} {cat.name}</h4>
                      <div className="competitor-products-grid">
                        {cat.products.map((p: any, i: number) => {
                          const vsfnb = p.vsfnb || 'similar'
                          const note = p.vsfnbNote || ''
                          return (
                            <div key={i} className={`competitor-product-card cmp-${vsfnb}`}>
                              <div className="competitor-product-header">
                                <strong>{p.name}</strong>
                                <div className="competitor-product-badges">
                                  {p.fee && <span className="kb-fee-badge">{p.fee}</span>}
                                  <span className={`vsfnb-badge vsfnb-${vsfnb}`}>
                                    {vsfnb === 'stronger' ? '↑ Stronger' : vsfnb === 'weaker' ? '↓ Weaker' : vsfnb === 'unique' ? '★ Unique' : '= Similar'}
                                  </span>
                                </div>
                              </div>
                              <ul className="competitor-features">
                                {(p.keyFeatures || []).map((f: string, j: number) => <li key={j}>{f}</li>)}
                              </ul>
                              {note && (
                                <div className={`competitor-vsnote ${vsfnb === 'stronger' || vsfnb === 'unique' ? 'note-warning' : 'note-info'}`}>
                                  <strong>vs FNB:</strong> {note}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ─── Pricing Comparison Modal ──────────────────────────────────────────────────
interface PricingModalProps {
  onClose: () => void
  onInsertToChat?: (text: string) => void
}

function PricingComparisonModal({ onClose, onInsertToChat }: PricingModalProps) {
  const [inputs, setInputs] = useState<TransactionInput>(DEFAULT_INPUTS)
  const [expandedBank, setExpandedBank] = useState<string | null>(null)
  const [parsedBank, setParsedBank] = useState<string | null>(null)
  const [parseStatus, setParseStatus] = useState<'idle' | 'parsing' | 'done' | 'error'>('idle')
  const [parsedFields, setParsedFields] = useState<Set<string>>(new Set())
  const [parseNotes, setParseNotes] = useState<string[]>([])
  const [useBundle, setUseBundle] = useState(false)
  const [statementCount, setStatementCount] = useState(0)
  const [showLeadModal, setShowLeadModal] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const results = BANK_DATA
    .map(bank => ({ bank, breakdown: useBundle ? calculateBundleCost(bank, inputs) : calculateMonthlyCost(bank, inputs) }))
    .sort((a, b) => a.breakdown.total - b.breakdown.total)

  const cheapest = results[0]?.breakdown.total ?? 0

  // Savings vs parsed bank (Feature 1)
  const savingsData = (() => {
    if (!parsedBank || parseStatus !== 'done') return null
    const currentEntry = results.find(r => r.bank.bankName.toLowerCase().includes(parsedBank.toLowerCase().split(' ')[0]))
    const fnbEntry = results.find(r => r.bank.shortCode === 'FNB')
    if (!currentEntry || !fnbEntry) return null
    const saving = currentEntry.breakdown.total - fnbEntry.breakdown.total
    return { saving, fnbTotal: fnbEntry.breakdown.total, currentTotal: currentEntry.breakdown.total, fnbBank: fnbEntry.bank }
  })()

  const updateInput = (key: keyof TransactionInput, val: string) => {
    const num = parseFloat(val) || 0
    setInputs(prev => ({ ...prev, [key]: num }))
    setParsedFields(prev => { const next = new Set(prev); next.delete(key); return next })
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3)
    if (files.length === 0) return
    setParseStatus('parsing')
    setParsedBank(null)
    setParsedFields(new Set())
    setParseNotes([])
    setStatementCount(0)
    try {
      const responses = await Promise.all(files.map(file => {
        const fd = new FormData(); fd.append('file', file)
        return fetch('/api/parse-statement', { method: 'POST', body: fd })
          .then(r => r.ok ? r.json() : Promise.reject())
      }))
      const validInputs = responses.filter(d => d.inputs && typeof d.inputs === 'object').map(d => d.inputs as TransactionInput)
      if (validInputs.length === 0) throw new Error('No valid data')
      // Average all parsed inputs
      const avg: TransactionInput = {
        cashDepositMonthly: Math.round(validInputs.reduce((s, i) => s + i.cashDepositMonthly, 0) / validInputs.length),
        eftPayments: Math.round(validInputs.reduce((s, i) => s + i.eftPayments, 0) / validInputs.length),
        atmWithdrawals: Math.round(validInputs.reduce((s, i) => s + i.atmWithdrawals, 0) / validInputs.length),
        avgAtmAmount: Math.round(validInputs.reduce((s, i) => s + i.avgAtmAmount, 0) / validInputs.length),
        debitOrders: Math.round(validInputs.reduce((s, i) => s + i.debitOrders, 0) / validInputs.length),
      }
      setInputs(avg)
      setParsedFields(new Set(Object.keys(avg) as (keyof TransactionInput)[]))
      setStatementCount(validInputs.length)
      const firstWithBank = responses.find(d => d.detectedBank)
      if (firstWithBank?.detectedBank) setParsedBank(firstWithBank.detectedBank)
      const allNotes = responses.flatMap(d => Array.isArray(d.notes) ? d.notes : []).slice(0, 3)
      if (allNotes.length) setParseNotes(allNotes)
      setParseStatus('done')
    } catch (err) {
      console.error('Statement upload error:', err)
      setParseStatus('error')
    }
    e.target.value = ''
  }

  const fmt = (n: number) => `R${n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <>
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-panel modal-large">
        <div className="modal-header">
          <div className="modal-header-title">
            <span className="modal-header-icon">📊</span>
            <div>
              <h2>Business Banking Cost Comparison</h2>
              <p>Estimate your monthly banking cost across 6 major South African banks</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="modal-body pricing-body">
          {/* Inputs Panel */}
          <div className="pricing-inputs">
            <h3 className="pricing-inputs-title">Your Monthly Transaction Profile</h3>
            <p className="pricing-inputs-sub">Upload a statement to auto-populate, or adjust fields manually</p>

            {/* Statement Upload */}
            <div className="upload-section">
              <label className={`upload-zone ${parseStatus === 'parsing' ? 'upload-zone-loading' : ''}`}>
                <input type="file" accept=".pdf,.txt" multiple onChange={handleFileUpload} style={{ display: 'none' }} disabled={parseStatus === 'parsing'} />
                {parseStatus === 'idle' && (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    <span>Upload bank statement <span className="upload-hint">PDF or TXT · up to 3 months</span></span>
                  </>
                )}
                {parseStatus === 'parsing' && (
                  <>
                    <svg className="upload-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                    </svg>
                    <span>Analysing statement…</span>
                  </>
                )}
                {parseStatus === 'done' && (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    <span className="upload-done-text">
                      {parsedBank ? <><strong>{parsedBank}</strong> statement parsed</> : 'Statement parsed'}
                      {statementCount > 1 && <span className="averaging-badge">{statementCount}-month average</span>}
                      <span className="upload-reupload">Upload different file</span>
                    </span>
                  </>
                )}
                {parseStatus === 'error' && (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <span className="upload-error-text">Could not parse statement — fill fields manually <span className="upload-reupload">Try again</span></span>
                  </>
                )}
              </label>
              {parseStatus === 'done' && parsedBank && (
                <div className="upload-bank-banner">
                  <span className="upload-bank-label">Comparing against:</span>
                  <strong>{parsedBank}</strong>
                  <span className="upload-bank-sub">— showing what this customer would pay at all 6 banks</span>
                </div>
              )}
              {savingsData && savingsData.saving > 0 && (
                <div className="savings-banner">
                  <div className="savings-headline">
                    Switching to FNB could save <strong>{fmt(savingsData.saving)}/month</strong> <span className="savings-annual">({fmt(savingsData.saving * 12)}/year)</span>
                  </div>
                  <ul className="savings-points">
                    {savingsData.fnbBank.highlights.slice(0, 3).map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                </div>
              )}
              {parseStatus === 'done' && parseNotes.length > 0 && (
                <div className="upload-notes">
                  {parseNotes.map((note, i) => <span key={i} className="upload-note-item">{note}</span>)}
                </div>
              )}
            </div>

            <div className="pricing-field">
              <label>Cash deposited per month (R){parsedFields.has('cashDepositMonthly') && <span className="parsed-badge">From statement</span>}</label>
              <div className="pricing-input-row">
                <input type="number" min="0" value={inputs.cashDepositMonthly} onChange={e => updateInput('cashDepositMonthly', e.target.value)} className={parsedFields.has('cashDepositMonthly') ? 'input-parsed' : ''} />
                <span className="pricing-input-unit">ZAR</span>
              </div>
            </div>
            <div className="pricing-field">
              <label>EFT payments made per month{parsedFields.has('eftPayments') && <span className="parsed-badge">From statement</span>}</label>
              <div className="pricing-input-row">
                <input type="number" min="0" value={inputs.eftPayments} onChange={e => updateInput('eftPayments', e.target.value)} className={parsedFields.has('eftPayments') ? 'input-parsed' : ''} />
                <span className="pricing-input-unit">payments</span>
              </div>
            </div>
            <div className="pricing-field">
              <label>ATM cash withdrawals per month{parsedFields.has('atmWithdrawals') && <span className="parsed-badge">From statement</span>}</label>
              <div className="pricing-input-row">
                <input type="number" min="0" value={inputs.atmWithdrawals} onChange={e => updateInput('atmWithdrawals', e.target.value)} className={parsedFields.has('atmWithdrawals') ? 'input-parsed' : ''} />
                <span className="pricing-input-unit">visits</span>
              </div>
            </div>
            <div className="pricing-field">
              <label>Average ATM withdrawal amount (R){parsedFields.has('avgAtmAmount') && <span className="parsed-badge">From statement</span>}</label>
              <div className="pricing-input-row">
                <input type="number" min="0" value={inputs.avgAtmAmount} onChange={e => updateInput('avgAtmAmount', e.target.value)} className={parsedFields.has('avgAtmAmount') ? 'input-parsed' : ''} />
                <span className="pricing-input-unit">ZAR</span>
              </div>
            </div>
            <div className="pricing-field">
              <label>Debit orders / stop orders per month{parsedFields.has('debitOrders') && <span className="parsed-badge">From statement</span>}</label>
              <div className="pricing-input-row">
                <input type="number" min="0" value={inputs.debitOrders} onChange={e => updateInput('debitOrders', e.target.value)} className={parsedFields.has('debitOrders') ? 'input-parsed' : ''} />
                <span className="pricing-input-unit">orders</span>
              </div>
            </div>

            <div className="pricing-note">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              Calculation excludes card payment acceptance fees (merchant acquiring), international payments, and premium services. Fees exclude VAT.
            </div>
          </div>

          {/* Results Panel */}
          <div className="pricing-results">
            <div className="bundle-toggle-row">
              <span className={`bundle-toggle-label ${!useBundle ? 'bundle-toggle-label-active' : ''}`}>Pay-per-use</span>
              <button
                className={`bundle-toggle ${useBundle ? 'bundle-toggle-on' : ''}`}
                onClick={() => setUseBundle(v => !v)}
                title="Switch between pay-per-use and flat bundle pricing"
              >
                <span className="bundle-toggle-thumb" />
              </button>
              <span className={`bundle-toggle-label ${useBundle ? 'bundle-toggle-label-active' : ''}`}>Bundle</span>
              {useBundle && <span className="bundle-toggle-note">Flat monthly fee where bundle is available</span>}
            </div>
            <h3 className="pricing-results-title">Estimated Monthly Banking Cost</h3>
            <p className="pricing-results-sub">Ranked lowest to highest — click a bank for full breakdown</p>

            <div className="pricing-table">
              {results.map(({ bank, breakdown }, idx) => {
                const saving = breakdown.total - cheapest
                const isExpanded = expandedBank === bank.shortCode
                const isCheapest = idx === 0

                return (
                  <div
                    key={bank.shortCode}
                    className={`pricing-row ${isCheapest ? 'pricing-row-best' : ''} ${isExpanded ? 'pricing-row-expanded' : ''}`}
                  >
                    <button className="pricing-row-header" onClick={() => setExpandedBank(isExpanded ? null : bank.shortCode)}>
                      <div className="pricing-bank-info">
                        <span className="pricing-rank">#{idx + 1}</span>
                        <span className="pricing-bank-dot" style={{ background: bank.brandColor }}></span>
                        <div className="pricing-bank-name">
                          <strong>{bank.bankName}</strong>
                          <span>{bank.accountName}</span>
                        </div>
                      </div>
                      <div className="pricing-bank-cost">
                        {isCheapest && <span className="pricing-best-badge">Lowest</span>}
                        {saving > 0 && <span className="pricing-saving">+{fmt(saving)}/mo</span>}
                        <span className="pricing-total">{fmt(breakdown.total)}</span>
                        <svg className={`pricing-chevron ${isExpanded ? 'pricing-chevron-open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                          <polyline points="6 9 12 15 18 9"/>
                        </svg>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="pricing-breakdown">
                        <div className="pricing-breakdown-grid">
                          {useBundle && bank.bundleOption ? (
                            <>
                              <div className="pricing-breakdown-row"><span>Bundle plan</span><span style={{fontWeight:600}}>{bank.bundleOption.name}</span></div>
                              {bank.bundleOption.includes.map((inc, i) => (
                                <div key={i} className="pricing-breakdown-row"><span style={{paddingLeft:8}}>✓ {inc}</span><span>Included</span></div>
                              ))}
                              <div className="pricing-breakdown-row pricing-breakdown-total"><span>Flat Monthly Bundle Fee</span><span>{fmt(breakdown.total)}</span></div>
                            </>
                          ) : (
                            <>
                              <div className="pricing-breakdown-row"><span>Monthly account fee</span><span>{fmt(breakdown.monthlyFee)}</span></div>
                              <div className="pricing-breakdown-row"><span>Cash deposit fees</span><span>{fmt(breakdown.cashDepositFee)}</span></div>
                              <div className="pricing-breakdown-row"><span>EFT payment fees ({inputs.eftPayments} × {fmt(bank.fees.eftOutPerPayment)})</span><span>{fmt(breakdown.eftFee)}</span></div>
                              <div className="pricing-breakdown-row"><span>ATM withdrawal fees ({inputs.atmWithdrawals} withdrawals)</span><span>{fmt(breakdown.atmFee)}</span></div>
                              <div className="pricing-breakdown-row"><span>Debit order fees ({inputs.debitOrders} × {fmt(bank.fees.debitOrderOut)})</span><span>{fmt(breakdown.debitOrderFee)}</span></div>
                              <div className="pricing-breakdown-row pricing-breakdown-total"><span>Estimated Monthly Total</span><span>{fmt(breakdown.total)}</span></div>
                            </>
                          )}
                        </div>
                        <div className="pricing-highlights">
                          {bank.highlights.slice(0, 3).map((h, i) => (
                            <div key={i} className="pricing-highlight-item">
                              <span className="pricing-highlight-dot" style={{ background: bank.brandColor }}></span>
                              {h}
                            </div>
                          ))}
                        </div>
                        {bank.limitations.length > 0 && (
                          <div className="pricing-limitations">
                            {bank.limitations.slice(0, 2).map((l, i) => (
                              <div key={i} className="pricing-limit-item">⚠ {l}</div>
                            ))}
                          </div>
                        )}
                        <div className="pricing-source">
                          Source: <a href={bank.sourceUrl} target="_blank" rel="noopener noreferrer">{bank.sourceUrl}</a> · Data as of: <strong>{bank.dataAsOf}</strong>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="pricing-disclaimer">
              <strong>Disclaimer:</strong> Fees shown are approximate estimates based on publicly available pricing guides and are subject to change. Always verify current rates directly with each bank. Prices exclude VAT. Comparison covers business transactional accounts for customers with turnover up to R500 million.
            </div>

            <div className="pricing-data-dates">
              <strong>Data last retrieved:</strong>
              {BANK_DATA.map(b => (
                <span key={b.shortCode} className="data-date-badge" style={{ borderColor: b.brandColor }}>
                  <span className="data-date-dot" style={{ background: b.brandColor }}></span>
                  {b.shortCode}: {b.dataAsOf}
                </span>
              ))}
            </div>
            <div className="modal-footer">
              {onInsertToChat && (
                <button className="modal-footer-btn modal-footer-btn-secondary" onClick={() => {
                  const lines = results.map(({ bank, breakdown }, i) => `${i === 0 ? '✅' : `#${i + 1}`} **${bank.bankName}**: ${fmt(breakdown.total)}/month`)
                  const mode = useBundle ? ' (bundle pricing)' : ' (pay-per-use)'
                  onInsertToChat(`## Banking Cost Comparison${mode}\n\n${lines.join('\n')}${parsedBank ? `\n\n*Based on ${parsedBank} statement*` : ''}`)
                }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  Insert into Chat
                </button>
              )}
              <button className="modal-footer-btn modal-footer-btn-primary" onClick={() => setShowLeadModal(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Capture Lead
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    {showLeadModal && (
      <LeadCaptureModal
        onClose={() => setShowLeadModal(false)}
        onSave={() => {}}
        onExport={(data) => {
          exportPricingHtml(results, inputs, useBundle, parsedBank, data)
          setShowLeadModal(false)
        }}
      />
    )}
    </>
  )
}

// ─── Credit Assessment Helpers ───────────────────────────────────────────────
function calcCreditInstalment(amount: number, rate: number, termMonths: number, _revolving: boolean): number {
  if (amount <= 0) return 0
  const r = rate / 12
  if (r === 0) return termMonths > 0 ? amount / termMonths : 0
  const factor = Math.pow(1 + r, termMonths)
  return (amount * r * factor) / (factor - 1)
}

// Inverse of calcCreditInstalment — max loan a given monthly budget can service.
function maxLoanForCapacity(budget: number, rateDecimal: number, termMonths: number, _revolving: boolean): number {
  if (budget <= 0 || rateDecimal <= 0) return 0
  const r = rateDecimal / 12
  if (r === 0) return Math.round(budget * termMonths)
  const factor = Math.pow(1 + r, termMonths)
  return Math.round(budget * (factor - 1) / (r * factor))
}

function getAllocTermRange(productCode: string): [number, number] {
  switch (productCode) {
    case 'property-finance': return [60, 240]
    case 'asset-finance':    return [12, 84]
    case 'term-loan':        return [12, 60]
    case 'merchant':         return [6, 24]
    default:                 return [12, 120]
  }
}

// ─── Credit Assessment Modal ──────────────────────────────────────────────────
interface CreditAssessmentModalProps {
  onClose: () => void
  intakeData: IntakeData | null
  selectedApplications?: string[]
  applicationDetails?: Record<string, { amount: string; term: string }>
  presenceResult?: BusinessPresenceResult | null
  messages?: { role: string; content: string }[]
}

function PolicyBadge({ result }: { result: PolicyResult }) {
  const map = { PASS: { icon: '✅', cls: 'ca-policy-pass' }, FAIL: { icon: '❌', cls: 'ca-policy-fail' }, WARN: { icon: '⚠️', cls: 'ca-policy-warn' } }
  const { icon, cls } = map[result]
  return <span className={`ca-policy-badge ${cls}`}>{icon}</span>
}

function ScoreBar({ score, band }: { score: number; band: string }) {
  const pct = Math.min(100, (score / 1000) * 100)
  const color = score >= 800 ? '#16a34a' : score >= 650 ? '#2563eb' : score >= 500 ? '#d97706' : '#dc2626'
  return (
    <div className="ca-score-bar-wrap">
      <div className="ca-score-bar-track">
        <div className="ca-score-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="ca-score-labels">
        <span className="ca-score-num" style={{ color }}>{score > 0 ? `${score} / 1000` : 'N/A'}</span>
        <span className="ca-score-band">{band}</span>
      </div>
    </div>
  )
}

function CreditAssessmentModal({ onClose, intakeData, selectedApplications, applicationDetails: appDetails, presenceResult, messages: chatHistory }: CreditAssessmentModalProps) {
  const [activeTab, setActiveTab] = useState<'application' | 'decision' | 'bureau' | 'summary'>('application')
  const [summaryMotivation, setSummaryMotivation] = useState('')
  const [selectedScenarioId, setSelectedScenarioId] = useState('')
  const [assessment, setAssessment] = useState<CreditAssessmentResult | null>(null)
  const [showChatPanel, setShowChatPanel] = useState(false)
  const [showCaReplyModal, setShowCaReplyModal] = useState(false)
  const [caReplyLength, setCaReplyLength] = useState<'short' | 'detailed'>('detailed')
  const [chatMessages, setChatMessages] = useState<{ id: string; role: string; content: string }[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [chatStreamingId, setChatStreamingId] = useState<string | null>(null)
  const [expandedOwner, setExpandedOwner] = useState<number | null>(0)
  const [allocations, setAllocations] = useState<Record<string, number>>({})
  const [allocTerms, setAllocTerms] = useState<Record<string, number>>({})
  const [monthlyBudget, setMonthlyBudget] = useState(0)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const creditChatAbortRef = useRef<AbortController | null>(null)
  const [generatedScenarios, setGeneratedScenarios] = useState<Partial<Record<'approve' | 'refer' | 'decline', CreditAssessmentResult>>>({})
  const [scenariosToGenerate, setScenariosToGenerate] = useState<Set<'approve' | 'refer' | 'decline'>>(new Set(['approve', 'refer', 'decline']))
  const [scenarioProgress, setScenarioProgress] = useState<Record<string, 'idle' | 'generating' | 'done' | 'error'>>({})
  const [generatingAssessment, setGeneratingAssessment] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [activeScenarioTab, setActiveScenarioTab] = useState<'approve' | 'refer' | 'decline'>('approve')
  const [generateModel, setGenerateModel] = useState('claude-opus-4-6')
  type SavedScenarioSession = { businessName: string; date: string; scenarios: Partial<Record<'approve' | 'refer' | 'decline', CreditAssessmentResult>> }
  const [savedSessions, setSavedSessions] = useState<SavedScenarioSession[]>(() => {
    try {
      const raw = localStorage.getItem('fnb_scenarios')
      if (!raw) return []
      const map: Record<string, SavedScenarioSession> = JSON.parse(raw)
      return Object.values(map).sort((a, b) => b.date.localeCompare(a.date))
    } catch { return [] }
  })

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  useEffect(() => {
    if (!assessment) return
    const alloc: Record<string, number> = {}
    const terms: Record<string, number> = {}
    let total = 0
    assessment.productDecisions.forEach(pd => {
      if (pd.decision === 'APPROVE' && pd.rateNumeric != null && pd.approvedAmount) {
        alloc[pd.productCode] = pd.approvedAmount
        terms[pd.productCode] = pd.termMonths ?? 12
        total += calcCreditInstalment(pd.approvedAmount, pd.rateNumeric, pd.termMonths ?? 12, pd.isRevolving ?? false)
      }
    })
    setAllocations(alloc)
    setAllocTerms(terms)
    setMonthlyBudget(Math.ceil(total))
  }, [assessment])

  useEffect(() => {
    const s = generatedScenarios[activeScenarioTab]
    if (s) setAssessment(s)
  }, [activeScenarioTab, generatedScenarios])

  useEffect(() => {
    if (!intakeData?.businessName) return
    const loadSession = (session: SavedScenarioSession) => {
      if (!session || !Object.keys(session.scenarios).length) return
      setGeneratedScenarios(session.scenarios)
      const first = (['approve', 'refer', 'decline'] as const).find(k => session.scenarios[k])
      if (first) { setActiveScenarioTab(first); setAssessment(session.scenarios[first]!); setActiveTab('decision') }
    }
    let localSession: SavedScenarioSession | null = null
    try {
      const raw = localStorage.getItem('fnb_scenarios')
      if (raw) {
        const map: Record<string, SavedScenarioSession> = JSON.parse(raw)
        localSession = map[intakeData.businessName] ?? null
        if (localSession) loadSession(localSession)
      }
    } catch {}
    fetch(`/api/scenarios/${encodeURIComponent(intakeData.businessName)}`)
      .then(r => r.ok ? r.json() : null)
      .then(serverSession => {
        if (!serverSession) return
        const serverDate = serverSession.date ?? ''
        const localDate = localSession?.date ?? ''
        if (serverDate > localDate) {
          try {
            const raw = localStorage.getItem('fnb_scenarios')
            const map: Record<string, SavedScenarioSession> = raw ? JSON.parse(raw) : {}
            map[intakeData.businessName!] = serverSession
            localStorage.setItem('fnb_scenarios', JSON.stringify(map))
            setSavedSessions(Object.values(map).sort((a, b) => b.date.localeCompare(a.date)))
          } catch {}
          loadSession(serverSession)
        }
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function persistScenarios(scenarios: Partial<Record<'approve' | 'refer' | 'decline', CreditAssessmentResult>>) {
    if (!intakeData?.businessName) return
    try {
      const raw = localStorage.getItem('fnb_scenarios')
      const map: Record<string, SavedScenarioSession> = raw ? JSON.parse(raw) : {}
      const session: SavedScenarioSession = { businessName: intakeData.businessName, date: new Date().toISOString(), scenarios }
      map[intakeData.businessName] = session
      localStorage.setItem('fnb_scenarios', JSON.stringify(map))
      setSavedSessions(Object.values(map).sort((a, b) => b.date.localeCompare(a.date)))
      fetch('/api/scenarios', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(session) }).catch(() => {})
    } catch {}
  }

  function runAssessment() {
    if (!selectedScenarioId) return
    const mock = MOCK_ASSESSMENTS[selectedScenarioId]
    if (mock) { setAssessment(mock); setActiveTab('decision') }
  }

  async function generateAssessment() {
    if (!intakeData) { setGenerateError('Complete the customer profile first.'); return }
    if (scenariosToGenerate.size === 0) { setGenerateError('Select at least one scenario to generate.'); return }
    setGeneratingAssessment(true)
    setGenerateError('')
    setAssessment(null)
    setShowChatPanel(false)
    setChatMessages([])
    setGeneratedScenarios({})
    const initialProgress: Record<string, 'idle' | 'generating' | 'done' | 'error'> = {}
    const order: ('approve' | 'refer' | 'decline')[] = ['approve', 'refer', 'decline']
    for (const s of order) { initialProgress[s] = 'idle' }
    setScenarioProgress(initialProgress)

    const recentChat = (chatHistory ?? []).filter(m => m.role === 'assistant').slice(-3).map(m => m.content.slice(0, 500))

    let firstDone: 'approve' | 'refer' | 'decline' | null = null
    let accumulated: Partial<Record<'approve' | 'refer' | 'decline', CreditAssessmentResult>> = {}
    for (const scenario of order) {
      if (!scenariosToGenerate.has(scenario)) continue
      setScenarioProgress(prev => ({ ...prev, [scenario]: 'generating' }))
      try {
        const resp = await fetch('/api/generate-assessment-scenario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerProfile: intakeData,
            selectedApplications: selectedApplications ?? [],
            applicationDetails: appDetails ?? {},
            presenceResult: presenceResult ?? null,
            recentChat,
            scenario,
            model: generateModel,
          }),
        })
        const data = await resp.json()
        if (!resp.ok) {
          setScenarioProgress(prev => ({ ...prev, [scenario]: 'error' }))
          setGenerateError(`${scenario} scenario failed: ${data.error ?? 'Unknown error'}`)
          continue
        }
        accumulated = { ...accumulated, [scenario]: data[scenario] }
        setGeneratedScenarios(prev => ({ ...prev, [scenario]: data[scenario] }))
        setScenarioProgress(prev => ({ ...prev, [scenario]: 'done' }))
        if (!firstDone) {
          firstDone = scenario
          setActiveScenarioTab(scenario)
          setAssessment(data[scenario])
          setActiveTab('decision')
        }
      } catch {
        setScenarioProgress(prev => ({ ...prev, [scenario]: 'error' }))
        setGenerateError(`${scenario} scenario: unable to connect to server.`)
      }
    }
    if (Object.keys(accumulated).length > 0) persistScenarios(accumulated)
    setGeneratingAssessment(false)
  }

  function buildCreditPrompt(a: CreditAssessmentResult): string {
    const icon = getDecisionIcon(a.overallDecision)
    const products = a.productDecisions.map(p =>
      `${getDecisionIcon(p.decision)} ${p.productName} ${p.requestedAmount > 0 ? `(R${p.requestedAmount.toLocaleString()})` : ''} → ${p.decision}${p.approvedAmount ? ` — Approved R${p.approvedAmount.toLocaleString()}` : ''}`
    ).join('\n')
    const failedPolicies = a.policyRules.filter(r => r.result === 'FAIL').map(r => r.ruleName).join(', ')
    const warnPolicies = a.policyRules.filter(r => r.result === 'WARN').map(r => r.ruleName).join(', ')

    return `I am a frontline FNB Business Banking advisor. I need help having a constructive conversation with a customer about the following credit assessment outcome.

**Business:** ${a.businessName}
**Overall Decision:** ${icon} ${a.overallDecision}
**Score:** ${a.overallScore > 0 ? `${a.overallScore}/1000 (${a.scoreBandLabel})` : 'Not scored — Policy Stop'}

**Products Applied For:**
${products}

${failedPolicies ? `**Policy Failures (Hard Stops):** ${failedPolicies}` : ''}
${warnPolicies ? `**Policy Warnings:** ${warnPolicies}` : ''}

**Context for you:**
${a.frontlineSummary}

Please help me:
1. Explain this outcome to the customer in simple, empathetic, customer-friendly language
2. Suggest how to handle the conversation — especially for any declines or refers
3. Recommend what the customer can do next to improve their chances if not approved
4. Identify any FNB products or services that could still help this customer right now

Keep your response practical and conversational — I may read parts of this directly to the customer.`
  }

  function stopCreditChat() {
    creditChatAbortRef.current?.abort()
  }

  async function sendChatMessage(text: string) {
    const userMsg = { id: crypto.randomUUID(), role: 'user', content: text }
    const newMsgs = [...chatMessages, userMsg]
    setChatMessages(newMsgs)
    setChatInput('')
    setChatLoading(true)

    const assistantId = crypto.randomUUID()
    setChatStreamingId(assistantId)

    const abort = new AbortController()
    creditChatAbortRef.current = abort

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs.map(m => ({ role: m.role, content: m.content })), replyLength: caReplyLength }),
        signal: abort.signal,
      })
      if (!response.ok || !response.body) throw new Error('No response')

      setChatMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }])

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.text) {
              setChatMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: m.content + parsed.text } : m))
            }
          } catch { /* ignore */ }
        }
      }
    } catch (err: unknown) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setChatMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: '⚠️ Unable to connect to server. Please ensure `npm run dev` is running.' } : m))
      }
    } finally {
      setChatLoading(false)
      setChatStreamingId(null)
      creditChatAbortRef.current = null
    }
  }

  function handleDiscussInChat() {
    if (!assessment) return
    if (chatMessages.length === 0) {
      setShowCaReplyModal(true)
    } else {
      setShowChatPanel(true)
    }
  }

  function confirmCaReplyModal() {
    setShowCaReplyModal(false)
    setShowChatPanel(true)
    sendChatMessage(buildCreditPrompt(assessment!))
  }

  function handleChatSend() {
    if (!chatInput.trim() || chatLoading) return
    sendChatMessage(chatInput.trim())
  }

  const decisionColors: Record<Decision, string> = { APPROVE: '#dcfce7', REFER: '#fef3c7', DECLINE: '#fee2e2' }
  const decisionBorders: Record<Decision, string> = { APPROVE: '#16a34a', REFER: '#d97706', DECLINE: '#dc2626' }

  return (
    <>
      <div className={`ca-container ${showChatPanel ? 'ca-container-wide' : ''}`}>

        {/* Header */}
        <div className="ca-header">
          <div className="ca-header-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22" style={{ color: '#d97706' }}>
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/><path d="M8 12h1M15 12h1"/>
            </svg>
            <div>
              <h2 className="ca-title-text">Credit Assessment</h2>
              {assessment && <p className="ca-title-sub">{assessment.businessName} · {assessment.assessmentId}</p>}
            </div>
          </div>
          <button className="ca-back-btn" onClick={onClose} title="Back to Applications">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            Applications
          </button>
        </div>

        {/* Tabs */}
        {assessment && (
          <div className="ca-tabs">
            {Object.keys(generatedScenarios).length > 0 && (
              <>
                {generatedScenarios.approve && (
                  <button className={`ca-tab ca-tab-approve ${activeScenarioTab === 'approve' ? 'ca-tab-active' : ''}`}
                    onClick={() => { setActiveScenarioTab('approve'); setActiveTab('decision') }}>✅ Approve</button>
                )}
                {generatedScenarios.refer && (
                  <button className={`ca-tab ca-tab-refer ${activeScenarioTab === 'refer' ? 'ca-tab-active' : ''}`}
                    onClick={() => { setActiveScenarioTab('refer'); setActiveTab('decision') }}>⚠️ Refer</button>
                )}
                {generatedScenarios.decline && (
                  <button className={`ca-tab ca-tab-decline ${activeScenarioTab === 'decline' ? 'ca-tab-active' : ''}`}
                    onClick={() => { setActiveScenarioTab('decline'); setActiveTab('decision') }}>❌ Decline</button>
                )}
                <div className="ca-tab-divider" />
              </>
            )}
            <button className={`ca-tab ${activeTab === 'application' ? 'ca-tab-active' : ''}`} onClick={() => setActiveTab('application')}>Application</button>
            <button className={`ca-tab ${activeTab === 'decision' ? 'ca-tab-active' : ''}`} onClick={() => setActiveTab('decision')}>
              {getDecisionIcon(assessment.overallDecision)} Decision Results
            </button>
            <button className={`ca-tab ${activeTab === 'bureau' ? 'ca-tab-active' : ''}`} onClick={() => setActiveTab('bureau')}>
              Bureau Detail ({assessment.owners.length} owner{assessment.owners.length !== 1 ? 's' : ''})
            </button>
            <button className={`ca-tab ca-tab-summary ${activeTab === 'summary' ? 'ca-tab-active' : ''}`} onClick={() => setActiveTab('summary')}>
              📋 Executive Summary
            </button>
          </div>
        )}

        {/* Body */}
        <div className={`ca-body ${showChatPanel ? 'ca-body-split' : ''}`}>

          {/* ─── Left: Assessment Content ─── */}
          <div className="ca-content">

            {/* Application Tab */}
            {activeTab === 'application' && (
              <div className="ca-tab-pane">

                {/* ── Generate from Customer Profile ── */}
                {intakeData && (
                  <div className="ca-generate-section">
                    <div className="ca-generate-header">
                      <h3 className="ca-section-title">🤖 Generate from Customer Profile</h3>
                      <p className="ca-section-hint">Select which scenarios to generate. Each uses a separate AI call for best quality.</p>
                    </div>
                    {selectedApplications && selectedApplications.length > 0 && (
                      <div className="ca-applied-products">
                        <span className="ca-applied-label">Products applied for:</span>
                        <div className="ca-applied-chips">
                          {selectedApplications.map(id => {
                            const app = FNB_APPLICATIONS.find(a => a.id === id)
                            return app ? <span key={id} className="ca-applied-chip">{app.icon} {app.label}</span> : null
                          })}
                        </div>
                      </div>
                    )}
                    <div className="ca-generate-model-row">
                      <span className="biz-options-label">AI Model</span>
                      <div className="biz-options-chips">
                        {[
                          { id: 'claude-opus-4-6',       label: '🧠 Opus 4.6',        desc: 'Most detailed' },
                          { id: 'claude-sonnet-4-6',     label: '⚡ Sonnet 4.6',      desc: 'Faster Claude' },
                          { id: 'gemini-2.5-flash',      label: '✨ Gemini 2.5 Flash', desc: 'Google — fast' },
                          { id: 'gemini-2.5-flash-lite', label: '✨ Gemini 2.5 Flash-Lite',  desc: 'Google — lightest' },
                        ].map(m => (
                          <button
                            key={m.id}
                            className={`biz-chip ${generateModel === m.id ? 'biz-chip-active' : ''}`}
                            onClick={() => setGenerateModel(m.id)}
                            disabled={generatingAssessment}
                            title={m.desc}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ca-scenario-checkboxes">
                      {([['approve', '✅ Approve'], ['refer', '⚠️ Refer'], ['decline', '❌ Decline']] as const).map(([key, label]) => {
                        const prog = scenarioProgress[key]
                        return (
                          <label key={key} className={`ca-scenario-cb ${generatingAssessment ? 'ca-scenario-cb-disabled' : ''}`}>
                            <input
                              type="checkbox"
                              checked={scenariosToGenerate.has(key)}
                              disabled={generatingAssessment}
                              onChange={() => {
                                setScenariosToGenerate(prev => {
                                  const next = new Set(prev)
                                  next.has(key) ? next.delete(key) : next.add(key)
                                  return next
                                })
                              }}
                            />
                            <span className="ca-scenario-cb-label">{label}</span>
                            {prog === 'generating' && <span className="ca-scenario-cb-status ca-scenario-status-gen"><span className="biz-spinner" />generating…</span>}
                            {prog === 'done' && <span className="ca-scenario-cb-status ca-scenario-status-done">✓ done</span>}
                            {prog === 'error' && <span className="ca-scenario-cb-status ca-scenario-status-err">✗ error</span>}
                          </label>
                        )
                      })}
                    </div>
                    {generateError && <p className="ca-generate-error">{generateError}</p>}
                    <button
                      className={`ca-generate-btn ${generatingAssessment ? 'ca-generate-btn-loading' : ''}`}
                      onClick={generateAssessment}
                      disabled={generatingAssessment || scenariosToGenerate.size === 0}
                    >
                      {generatingAssessment
                        ? <><span className="biz-spinner" /> Generating…</>
                        : <>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><polygon points="5,3 19,12 5,21"/></svg>
                            Generate {scenariosToGenerate.size} Scenario{scenariosToGenerate.size !== 1 ? 's' : ''}
                          </>
                      }
                    </button>
                    {savedSessions.length > 0 && (
                      <div className="ca-saved-sessions">
                        <label className="ca-saved-sessions-label">📂 Previously generated:</label>
                        <select
                          className="ca-scenario-select"
                          defaultValue=""
                          onChange={e => {
                            const session = savedSessions.find(s => s.businessName === e.target.value)
                            if (!session) return
                            setGeneratedScenarios(session.scenarios)
                            const first = (['approve', 'refer', 'decline'] as const).find(k => session.scenarios[k])
                            if (first) { setActiveScenarioTab(first); setAssessment(session.scenarios[first]!); setActiveTab('decision') }
                          }}
                        >
                          <option value="">— Load a saved session —</option>
                          {savedSessions.map(s => (
                            <option key={s.businessName} value={s.businessName}>
                              {s.businessName} — {new Date(s.date).toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div className="ca-divider-or"><span>or use a demo scenario</span></div>

                <div className="ca-section">
                  <h3 className="ca-section-title">Select Test Scenario</h3>
                  <p className="ca-section-hint">Choose a mock customer profile to demonstrate the credit decision tool.</p>
                  <select
                    className="ca-scenario-select"
                    value={selectedScenarioId}
                    onChange={e => { setSelectedScenarioId(e.target.value); setAssessment(null); setShowChatPanel(false); setChatMessages([]) }}
                  >
                    <option value="">— Select a scenario —</option>
                    {SCENARIO_LIST.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>

                  {selectedScenarioId && (() => {
                    const a = MOCK_ASSESSMENTS[selectedScenarioId]
                    return (
                      <div className="ca-cust-detail">
                        <div className="ca-cust-section">
                          <h4 className="ca-cust-section-title">Business Details</h4>
                          <div className="ca-cust-grid">
                            {([
                              ['Business Name', a.businessName],
                              ['Reg Number', a.registrationNumber],
                              ['Industry', a.industry],
                              ['Annual Turnover', a.turnover],
                              ['Time in Business', a.businessAge],
                            ] as [string, string][]).map(([label, val]) => (
                              <div key={label} className="ca-cust-grid-item">
                                <span className="ca-cust-label">{label}</span>
                                <span className="ca-cust-value">{val}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="ca-cust-section">
                          <h4 className="ca-cust-section-title">Owner(s)</h4>
                          <div className="ca-cust-owner-list">
                            {a.owners.map((o, i) => (
                              <div key={i} className="ca-cust-owner-row">
                                <span className="ca-cust-owner-name">👤 {o.ownerName}</span>
                                <span className="ca-cust-owner-role">{o.ownerRole}</span>
                                <span className="ca-cust-owner-id">{o.idNumberMasked}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="ca-cust-section">
                          <h4 className="ca-cust-section-title">Products Applied For</h4>
                          <div className="ca-cust-product-list">
                            {a.productDecisions.map((p, i) => (
                              <div key={i} className="ca-cust-product-row">
                                <span className="ca-cust-product-name">{p.productName}</span>
                                {p.requestedAmount > 0 && (
                                  <span className="ca-cust-product-amount">R {p.requestedAmount.toLocaleString()}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {!selectedScenarioId && (
                  <div className="ca-section">
                    <h3 className="ca-section-title">About This Tool</h3>
                    <p className="ca-section-hint">Select a scenario above to load the customer profile, run the credit assessment, and explore the decision results.</p>
                    <ul className="ca-feature-list">
                      <li>✅ 10 mock scenarios across all decision types</li>
                      <li>⚖️ Policy rule checks (business rescue, fraud, deceased, etc.)</li>
                      <li>👤 Owner bureau profiles (up to 3 owners)</li>
                      <li>📋 Product-level decisions with customer explanations</li>
                      <li>💬 Chat panel to help discuss decisions with customers</li>
                    </ul>
                  </div>
                )}

                <div className="ca-app-footer">
                  <button
                    className="ca-run-btn"
                    onClick={runAssessment}
                    disabled={!selectedScenarioId}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><polygon points="5,3 19,12 5,21"/></svg>
                    Run Credit Assessment
                  </button>
                </div>
              </div>
            )}

            {/* Decision Results Tab */}
            {activeTab === 'decision' && assessment && (
              <div className="ca-tab-pane">

                {/* Decision Banner */}
                <div className="ca-decision-banner" style={{ background: decisionColors[assessment.overallDecision], borderColor: decisionBorders[assessment.overallDecision] }}>
                  <div className="ca-decision-top">
                    <span className="ca-decision-icon">{getDecisionIcon(assessment.overallDecision)}</span>
                    <span className="ca-decision-word" style={{ color: decisionBorders[assessment.overallDecision] }}>{assessment.overallDecision}</span>
                    <span className="ca-decision-ref">Ref: {assessment.assessmentId} · {assessment.assessmentDate}</span>
                  </div>
                  {assessment.overallScore > 0 && <ScoreBar score={assessment.overallScore} band={assessment.scoreBandLabel} />}
                  {assessment.overallScore === 0 && <p className="ca-policy-stop-note">Application stopped at policy check — scoring not performed.</p>}
                </div>

                {/* Policy Checks */}
                <div className="ca-section">
                  <div className="ca-section-header">
                    <h3 className="ca-section-title">Policy Checks</h3>
                    <div className="ca-policy-chips">
                      <span className="ca-chip ca-chip-pass">✅ {assessment.policyRules.filter(r => r.result === 'PASS').length} Pass</span>
                      {assessment.policyRules.some(r => r.result === 'WARN') && <span className="ca-chip ca-chip-warn">⚠️ {assessment.policyRules.filter(r => r.result === 'WARN').length} Warn</span>}
                      {assessment.policyRules.some(r => r.result === 'FAIL') && <span className="ca-chip ca-chip-fail">❌ {assessment.policyRules.filter(r => r.result === 'FAIL').length} Fail</span>}
                    </div>
                  </div>
                  <div className="ca-policy-grid">
                    {assessment.policyRules.map(rule => (
                      <div key={rule.ruleId} className={`ca-policy-row ca-policy-row-${rule.result.toLowerCase()}`}>
                        <PolicyBadge result={rule.result} />
                        <div className="ca-policy-text">
                          <span className="ca-policy-name">{rule.ruleName}</span>
                          {rule.result !== 'PASS' && <span className="ca-policy-msg">{rule.customerMessage}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Owner Bureau Summary */}
                <div className="ca-section">
                  <h3 className="ca-section-title">Owner Bureau Summary</h3>
                  <div className="ca-owner-summary-grid">
                    {assessment.owners.map((owner, i) => (
                      <div key={i} className="ca-owner-summary-card">
                        <div className="ca-owner-summary-name">
                          <span className="ca-owner-avatar">👤</span>
                          <div>
                            <span className="ca-owner-name">{owner.ownerName}</span>
                            <span className="ca-owner-role">{owner.ownerRole}</span>
                          </div>
                        </div>
                        {owner.fraudFlag ? (
                          <span className="ca-owner-flag">⚠️ Flag on file — see bureau detail</span>
                        ) : (
                          <div className="ca-owner-summary-scores">
                            <div className="ca-owner-score-pill" style={{ background: owner.creditScore >= 700 ? '#dcfce7' : owner.creditScore >= 600 ? '#fef3c7' : '#fee2e2', color: getScoreBandColor(owner.creditScore >= 800 ? 'A' : owner.creditScore >= 650 ? 'B' : owner.creditScore >= 500 ? 'C' : 'D') }}>
                              Score: {owner.creditScore}
                            </div>
                            {owner.adverseListings > 0 && <span className="ca-owner-adverse">{owner.adverseListings} adverse listing{owner.adverseListings !== 1 ? 's' : ''}</span>}
                            {owner.adverseListings === 0 && <span className="ca-owner-clean">Clean bureau</span>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Product Decisions */}
                <div className="ca-section">
                  <h3 className="ca-section-title">Product Decisions</h3>
                  <div className="ca-product-grid">
                    {assessment.productDecisions.map((pd, i) => (
                      <div key={i} className={`ca-product-card ca-product-card-${pd.decision.toLowerCase()}`}>
                        <div className="ca-product-card-header">
                          <span className="ca-product-decision-icon">{getDecisionIcon(pd.decision)}</span>
                          <div className="ca-product-card-title">
                            <span className="ca-product-name">{pd.productName}</span>
                            {pd.requestedAmount > 0 && <span className="ca-product-requested">Requested: R {pd.requestedAmount.toLocaleString()}</span>}
                          </div>
                          <span className={`ca-product-badge ca-product-badge-${pd.decision.toLowerCase()}`}>{pd.decision}</span>
                        </div>
                        {pd.decision === 'APPROVE' && pd.approvedAmount && (
                          <div className="ca-product-approved-details">
                            <span>✅ Approved: <strong>R {pd.approvedAmount.toLocaleString()}</strong></span>
                            {pd.interestRate && <span>Rate: {pd.interestRate}</span>}
                            {pd.term && <span>Term: {pd.term}</span>}
                            {pd.instalment && <span>Instalment: {pd.instalment}</span>}
                          </div>
                        )}
                        {pd.customerFriendlyReasons.length > 0 && (
                          <ul className="ca-product-reasons">
                            {pd.customerFriendlyReasons.map((r, j) => <li key={j}>{r}</li>)}
                          </ul>
                        )}
                        {pd.whatToImprove && pd.whatToImprove.length > 0 && (
                          <div className="ca-improve-box">
                            <span className="ca-improve-label">What to work on:</span>
                            <ul>{pd.whatToImprove.map((w, j) => <li key={j}>{w}</li>)}</ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Capacity Hero */}
                {assessment.productDecisions.some(pd => pd.decision === 'APPROVE' && pd.rateNumeric != null) && (() => {
                  const approvedProducts = assessment.productDecisions.filter(pd => pd.decision === 'APPROVE' && pd.rateNumeric != null)
                  const liveTotal = approvedProducts.reduce((sum, pd) => {
                    const amt = allocations[pd.productCode] ?? (pd.approvedAmount ?? 0)
                    const term = allocTerms[pd.productCode] ?? (pd.termMonths ?? 12)
                    return sum + calcCreditInstalment(amt, pd.rateNumeric!, term, pd.isRevolving ?? false)
                  }, 0)
                  const remaining = monthlyBudget - liveTotal
                  return (
                    <div className="ca-capacity-hero">
                      <div className="ca-capacity-label">Monthly instalment budget</div>
                      <div className="ca-capacity-amount">R {Math.round(monthlyBudget).toLocaleString()}<span className="ca-capacity-per-month">/mo</span></div>
                      <div className="ca-capacity-sub">
                        {approvedProducts.length} approved product{approvedProducts.length !== 1 ? 's' : ''} · allocated R {Math.round(liveTotal).toLocaleString()}/mo
                        {remaining >= 0
                          ? <span style={{ color: '#16a34a' }}> · R {Math.round(remaining).toLocaleString()} remaining</span>
                          : <span style={{ color: '#dc2626' }}> · R {Math.round(-remaining).toLocaleString()} over budget</span>}
                      </div>
                    </div>
                  )
                })()}

                {/* Customer Summary */}
                <div className="ca-section">
                  <h3 className="ca-section-title">What to Tell the Customer</h3>
                  <div className="ca-summary-box">
                    <p>{assessment.customerSummary}</p>
                  </div>
                </div>

                {/* Talking Points */}
                <div className="ca-section">
                  <h3 className="ca-section-title">Suggested Talking Points for Frontline</h3>
                  <ul className="ca-talking-points">
                    {assessment.conversationStarters.map((pt, i) => <li key={i}>{pt}</li>)}
                  </ul>
                </div>

                {assessment.reapplicationGuidance && (
                  <div className="ca-section">
                    <h3 className="ca-section-title">Re-application Guidance</h3>
                    <div className="ca-reapply-box">
                      <p>{assessment.reapplicationGuidance}</p>
                    </div>
                  </div>
                )}

                {/* Affordability Reallocation */}
                {assessment.productDecisions.some(pd => pd.decision === 'APPROVE' && pd.rateNumeric != null) && (() => {
                  const approvedProducts = assessment.productDecisions.filter(pd => pd.decision === 'APPROVE' && pd.rateNumeric != null)
                  const totalInst = approvedProducts.reduce((sum, pd) => {
                    const amt = allocations[pd.productCode] ?? (pd.approvedAmount ?? 0)
                    const term = allocTerms[pd.productCode] ?? (pd.termMonths ?? 12)
                    return sum + calcCreditInstalment(amt, pd.rateNumeric!, term, pd.isRevolving ?? false)
                  }, 0)
                  const pct = monthlyBudget > 0 ? Math.min(100, (totalInst / monthlyBudget) * 100) : 0
                  const over = totalInst > monthlyBudget
                  return (
                    <div className="ca-section">
                      <h3 className="ca-section-title">Affordability Reallocation</h3>
                      <p className="ca-section-hint">Adjust amounts and terms freely — the only constraint is the total monthly instalment budget.</p>
                      <div className="ca-alloc-budget-row">
                        <label className="ca-alloc-budget-label">Monthly Budget</label>
                        <div className="ca-alloc-budget-input-wrap">
                          <span className="ca-alloc-budget-prefix">R</span>
                          <input
                            type="number"
                            className="ca-alloc-budget-input"
                            value={monthlyBudget}
                            min={0}
                            step={500}
                            onChange={e => setMonthlyBudget(Math.max(0, +e.target.value))}
                          />
                        </div>
                      </div>
                      {approvedProducts.map(pd => {
                        const revolving = pd.isRevolving ?? false
                        const term = allocTerms[pd.productCode] ?? (pd.termMonths ?? 12)
                        const curAmt = allocations[pd.productCode] ?? (pd.approvedAmount ?? 0)
                        const inst = calcCreditInstalment(curAmt, pd.rateNumeric!, term, revolving)
                        const otherInst = approvedProducts
                          .filter(p => p.productCode !== pd.productCode)
                          .reduce((s, p) => {
                            const a = allocations[p.productCode] ?? (p.approvedAmount ?? 0)
                            const t = allocTerms[p.productCode] ?? (p.termMonths ?? 12)
                            return s + calcCreditInstalment(a, p.rateNumeric!, t, p.isRevolving ?? false)
                          }, 0)
                        const remainingBudget = Math.max(0, monthlyBudget - otherInst)
                        const maxByBudget = monthlyBudget > 0
                          ? maxLoanForCapacity(remainingBudget, pd.rateNumeric!, term, revolving)
                          : (pd.approvedAmount ?? 0) * 2
                        const sliderMax = Math.max(maxByBudget, curAmt)
                        const [minTerm, maxTerm] = getAllocTermRange(pd.productCode)
                        return (
                          <div key={pd.productCode} className="ca-alloc-product-row">
                            <div className="ca-alloc-product-header">
                              <span className="ca-alloc-product-name">{pd.productName}</span>
                              <div className="ca-alloc-product-vals">
                                <span className="ca-alloc-amount">R {Math.round(curAmt).toLocaleString()}</span>
                                <span className="ca-alloc-instalment">R {Math.round(inst).toLocaleString()}/mo</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              className="ca-alloc-slider"
                              min={0}
                              max={sliderMax}
                              step={1000}
                              value={curAmt}
                              onChange={e => setAllocations(prev => ({ ...prev, [pd.productCode]: +e.target.value }))}
                            />
                            <div className="ca-alloc-slider-labels">
                              <span>R 0</span>
                              <span style={{ color: '#6b7280', fontSize: '11px' }}>
                                Approved: R {(pd.approvedAmount ?? 0).toLocaleString()}
                                {(pd.interestRate || pd.rateNumeric != null) && (
                                  <span style={{ marginLeft: '6px', color: '#009a44', fontWeight: 600 }}>
                                    @ {pd.interestRate ?? `${((pd.rateNumeric ?? 0) * 100).toFixed(2)}%`}
                                  </span>
                                )}
                              </span>
                              <span>Max: R {Math.round(sliderMax).toLocaleString()}</span>
                            </div>
                            {!revolving && minTerm < maxTerm && (
                              <>
                                <div className="ca-alloc-product-header" style={{ marginTop: '10px' }}>
                                  <span className="ca-alloc-product-name" style={{ fontSize: '12px', color: '#6b7280' }}>Term</span>
                                  <span className="ca-alloc-instalment">{term} months</span>
                                </div>
                                <input
                                  type="range"
                                  className="ca-alloc-slider"
                                  min={minTerm}
                                  max={maxTerm}
                                  step={1}
                                  value={term}
                                  onChange={e => setAllocTerms(prev => ({ ...prev, [pd.productCode]: +e.target.value }))}
                                />
                                <div className="ca-alloc-slider-labels">
                                  <span>{minTerm} mo</span>
                                  <span>{maxTerm} mo</span>
                                </div>
                              </>
                            )}
                          </div>
                        )
                      })}
                      <div className="ca-alloc-total">
                        <div className="ca-alloc-total-bar-track">
                          <div className="ca-alloc-total-bar-fill" style={{ width: `${pct}%`, background: over ? '#dc2626' : '#16a34a' }} />
                        </div>
                        <div className="ca-alloc-total-labels">
                          <span>Total instalment: <strong>R {Math.round(totalInst).toLocaleString()}/mo</strong></span>
                          <span style={{ color: over ? '#dc2626' : '#16a34a', fontWeight: 600 }}>
                            {over
                              ? `R ${Math.round(totalInst - monthlyBudget).toLocaleString()} over budget`
                              : `R ${Math.round(monthlyBudget - totalInst).toLocaleString()} remaining`}
                          </span>
                        </div>
                        <div className="ca-alloc-total-labels" style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #e5e7eb' }}>
                          <span style={{ color: '#6b7280' }}>Total limit across all products:</span>
                          <span style={{ fontWeight: 600, color: '#111827' }}>
                            R {approvedProducts.reduce((s, p) => s + (allocations[p.productCode] ?? (p.approvedAmount ?? 0)), 0).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                <div className="ca-decision-footer">
                  <button className="ca-chat-btn" onClick={handleDiscussInChat}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    {showChatPanel ? 'Chat Panel Open' : 'Discuss in Chat'}
                  </button>
                </div>
              </div>
            )}

            {/* Bureau Detail Tab */}
            {activeTab === 'bureau' && assessment && (
              <div className="ca-tab-pane">
                {assessment.owners.map((owner, i) => (
                  <div key={i} className="ca-bureau-card">
                    <button className="ca-bureau-header" onClick={() => setExpandedOwner(expandedOwner === i ? null : i)}>
                      <div className="ca-bureau-header-left">
                        <span className="ca-owner-avatar">👤</span>
                        <div>
                          <span className="ca-bureau-owner-name">{owner.ownerName}</span>
                          <span className="ca-bureau-owner-role">{owner.ownerRole}</span>
                        </div>
                      </div>
                      <div className="ca-bureau-header-right">
                        {owner.fraudFlag
                          ? <span className="ca-fraud-badge">⚠️ Flag on file</span>
                          : <span className="ca-bureau-score-pill" style={{ background: owner.creditScore >= 700 ? '#dcfce7' : owner.creditScore >= 600 ? '#fef3c7' : '#fee2e2' }}>
                              Score: {owner.creditScore}
                            </span>
                        }
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" style={{ transform: expandedOwner === i ? 'rotate(180deg)' : undefined, transition: '0.2s' }}><polyline points="6,9 12,15 18,9"/></svg>
                      </div>
                    </button>

                    {expandedOwner === i && (
                      <div className="ca-bureau-body">
                        <div className="ca-bureau-grid">
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">ID Number</span><span>{owner.idNumberMasked}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Credit Score</span><span style={{ fontWeight: 700, color: getScoreBandColor(owner.creditScore >= 800 ? 'A' : owner.creditScore >= 650 ? 'B' : owner.creditScore >= 500 ? 'C' : 'D') }}>{owner.creditScore > 0 ? `${owner.creditScore} / 999` : 'Not available'}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Score Band</span><span>{owner.scoreBand}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Payment History</span><span>{owner.paymentHistory}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Debt-to-Income</span><span style={{ color: owner.debtToIncomeRatio > 50 ? '#dc2626' : owner.debtToIncomeRatio > 35 ? '#d97706' : '#16a34a' }}>{owner.debtToIncomeRatio > 0 ? `${owner.debtToIncomeRatio}%` : 'N/A'}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Months in Credit</span><span>{owner.monthsInCredit > 0 ? `${owner.monthsInCredit} months` : 'N/A'}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Adverse Listings</span><span style={{ color: owner.adverseListings > 0 ? '#dc2626' : '#16a34a' }}>{owner.adverseListings}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Judgments</span><span style={{ color: owner.judgments > 0 ? '#dc2626' : '#16a34a' }}>{owner.judgments}</span></div>
                          <div className="ca-bureau-stat"><span className="ca-bureau-stat-label">Active Accounts</span><span>{owner.activeAccounts}</span></div>
                        </div>

                        <div className="ca-bureau-flags">
                          <span className={`ca-flag-pill ${owner.deceasedFlag ? 'ca-flag-bad' : 'ca-flag-ok'}`}>Deceased: {owner.deceasedFlag ? 'YES ❌' : 'No ✅'}</span>
                          <span className={`ca-flag-pill ${owner.fraudFlag ? 'ca-flag-bad' : 'ca-flag-ok'}`}>Fraud Flag: {owner.fraudFlag ? 'ACTIVE ❌' : 'None ✅'}</span>
                          <span className={`ca-flag-pill ${owner.sequestrationFlag ? 'ca-flag-bad' : 'ca-flag-ok'}`}>Sequestration: {owner.sequestrationFlag ? 'YES ❌' : 'None ✅'}</span>
                        </div>

                        {owner.accounts.length > 0 && (
                          <div className="ca-accounts-table-wrap">
                            <table className="ca-accounts-table">
                              <thead>
                                <tr><th>Account Type</th><th>Balance</th><th>Status</th></tr>
                              </thead>
                              <tbody>
                                {owner.accounts.map((acc, j) => (
                                  <tr key={j}>
                                    <td>{acc.type}</td>
                                    <td>R {acc.balance.toLocaleString()}</td>
                                    <td>
                                      <span className={`ca-acc-status ca-acc-status-${acc.status.toLowerCase().replace(' ', '-')}`}>
                                        {acc.status === 'Current' ? '✅' : acc.status === 'Default' ? '❌' : '⚠️'} {acc.status}
                                        {acc.lateMonths ? ` (${acc.lateMonths}mo late)` : ''}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Executive Summary Tab */}
            {activeTab === 'summary' && (
              <div className="ca-tab-pane ca-summary-pane">
                <div className="ca-summary-motivation">
                  <label className="ca-section-title" style={{display:'block',marginBottom:6}}>📝 Frontline Recommendation / Motivation</label>
                  <p className="ca-section-hint" style={{marginBottom:8}}>Add your recommendation, context, or motivation for the credit committee.</p>
                  <textarea
                    className="ca-summary-textarea"
                    rows={5}
                    placeholder="e.g. Customer has been banking with FNB for 3 years. Strong seasonal turnover. Recommend approval with enhanced monitoring..."
                    value={summaryMotivation}
                    onChange={e => setSummaryMotivation(e.target.value)}
                  />
                </div>

                {intakeData && (
                  <div className="ca-summary-section">
                    <h3 className="ca-summary-section-title">👤 Customer Profile</h3>
                    <div className="ca-summary-grid">
                      {buildCustomerContext(intakeData, presenceResult).split('\n').filter(Boolean).map((line, i) => {
                        const idx = line.indexOf(': ')
                        if (idx === -1) return <div key={i} className="ca-summary-row-full">{line}</div>
                        return (
                          <div key={i} className="ca-summary-row">
                            <span className="ca-summary-key">{line.slice(0, idx)}</span>
                            <span className="ca-summary-val">{line.slice(idx + 2)}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {selectedApplications && selectedApplications.length > 0 && (
                  <div className="ca-summary-section">
                    <h3 className="ca-summary-section-title">📋 Products Applied For</h3>
                    <div className="ca-summary-chips">
                      {selectedApplications.map(id => {
                        const app = FNB_APPLICATIONS.find(a => a.id === id)
                        const detail = appDetails?.[id]
                        return app ? (
                          <span key={id} className="ca-applied-chip">
                            {app.icon} {app.label}
                            {detail?.amount ? <span className="ca-applied-chip-amount"> — R{detail.amount}{detail.term ? `, ${detail.term}mo` : ''}</span> : null}
                          </span>
                        ) : null
                      })}
                    </div>
                  </div>
                )}

                {assessment && (
                  <div className="ca-summary-section">
                    <h3 className="ca-summary-section-title">{getDecisionIcon(assessment.overallDecision)} Credit Decision — {assessment.overallDecision}</h3>
                    <div className="ca-summary-grid">
                      <div className="ca-summary-row"><span className="ca-summary-key">Business</span><span className="ca-summary-val">{assessment.businessName}</span></div>
                      <div className="ca-summary-row"><span className="ca-summary-key">Score</span><span className="ca-summary-val">{assessment.overallScore > 0 ? `${assessment.overallScore}/1000 (${assessment.scoreBandLabel})` : 'Policy Stop'}</span></div>
                    </div>
                    <div className="ca-summary-products">
                      {assessment.productDecisions.map((pd, i) => (
                        <div key={i} className={`ca-summary-product ca-summary-product-${pd.decision.toLowerCase()}`}>
                          <span className="ca-summary-product-name">{pd.productName}</span>
                          <span className="ca-summary-product-decision">{getDecisionIcon(pd.decision)} {pd.decision}</span>
                          {pd.approvedAmount ? <span className="ca-summary-product-amount">R{pd.approvedAmount.toLocaleString()}</span> : null}
                        </div>
                      ))}
                    </div>
                    <p className="ca-summary-narrative">{assessment.customerSummary}</p>
                  </div>
                )}

                <button
                  className="ca-summary-export-btn"
                  onClick={() => assessment && exportJudgementalProposal(assessment, allocations, monthlyBudget, summaryMotivation, intakeData, presenceResult, appDetails)}
                  disabled={!assessment}
                  style={{
                    background: assessment?.overallDecision === 'APPROVE' ? '#009a44'
                      : assessment?.overallDecision === 'DECLINE' ? '#dc2626'
                      : '#d97706',
                    color: '#fff',
                    border: 'none',
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Export Customer Profile and Application for Review
                  {assessment && ` — ${assessment.overallDecision}`}
                </button>
              </div>
            )}
          </div>

          {/* ─── Right: Chat Panel ─── */}
          {showChatPanel && (
            <div className="ca-chat-panel">
              <div className="ca-chat-panel-header">
                <div className="ca-chat-panel-title">
                  <div className="avatar avatar-bot" style={{ width: 24, height: 24, flexShrink: 0 }} />
                  <span>Discuss with Claude</span>
                </div>
                {chatMessages.length > 0 && (
                  <button className="ca-chat-panel-export" onClick={() => exportCreditChatHtml(chatMessages, assessment?.businessName ?? 'Credit Assessment')} title="Export chat to HTML">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Export
                  </button>
                )}
                <button className="ca-chat-panel-close" onClick={() => setShowChatPanel(false)} title="Close chat panel">×</button>
              </div>
              <div className="ca-chat-panel-messages">
                {chatMessages.map(msg => (
                  <div key={msg.id} className={`ca-chat-msg ca-chat-msg-${msg.role}`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content || (msg.id === chatStreamingId ? '▋' : '')}</ReactMarkdown>
                  </div>
                ))}
                {chatLoading && chatMessages.length === 0 && (
                  <div className="ca-chat-typing"><span>●</span><span>●</span><span>●</span></div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="ca-chat-panel-input">
                <textarea
                  className="ca-chat-panel-textarea"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Ask a follow-up question..."
                  rows={2}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend() } }}
                />
                {chatLoading ? (
                  <button className="ca-chat-stop-btn" onClick={stopCreditChat} title="Stop generation">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                  </button>
                ) : (
                  <button className="ca-chat-panel-send" onClick={handleChatSend} disabled={!chatInput.trim() || chatLoading}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22,2 15,22 11,13 2,9"/></svg>
                  </button>
                )}
              </div>
              <div className="ca-chat-panel-toggle">
                <span className="rlt-label">Reply:</span>
                <button className={`rlt-btn ${caReplyLength === 'short' ? 'active' : ''}`} onClick={() => setCaReplyLength('short')}>⚡ Short</button>
                <button className={`rlt-btn ${caReplyLength === 'detailed' ? 'active' : ''}`} onClick={() => setCaReplyLength('detailed')}>📋 Detailed</button>
              </div>
            </div>
          )}
        </div>
      </div>
    {showCaReplyModal && (
      <ReplyStyleModal selected={caReplyLength} onChange={setCaReplyLength} onConfirm={confirmCaReplyModal} />
    )}
    </>
  )
}

// ─── Reply Style Modal ────────────────────────────────────────────────────────
const CHAT_MODELS = [
  { id: 'claude-opus-4-6',           label: '🧠 Opus 4.6',          desc: 'Most capable — adaptive thinking' },
  { id: 'claude-sonnet-4-6',         label: '⚡ Sonnet 4.6',        desc: 'Balanced speed & quality' },
  { id: 'claude-haiku-4-5-20251001', label: '🐇 Haiku 4.5',         desc: 'Fastest Claude responses' },
  { id: 'gemini-2.5-flash',          label: '✨ Gemini 2.5 Flash',   desc: 'Google — fast with search' },
  { id: 'gemini-2.5-flash-lite',     label: '✨ Gemini 2.5 Flash-Lite',    desc: 'Google — lightest & quickest' },
] as const

function ReplyStyleModal({ selected, onChange, chatModel, onChatModelChange, onConfirm, confirmLabel = 'Start Chat →' }: {
  selected: 'short' | 'detailed'
  onChange: (v: 'short' | 'detailed') => void
  chatModel?: string
  onChatModelChange?: (m: string) => void
  onConfirm: () => void
  confirmLabel?: string
}) {
  return (
    <div className="modal-overlay" onClick={onConfirm}>
      <div className="rsl-modal" onClick={e => e.stopPropagation()}>
        <h3 className="rsl-title">Configure AI Response</h3>

        {onChatModelChange && (
          <div className="rsl-section">
            <p className="rsl-section-label">AI Model</p>
            <div className="rsl-model-chips">
              {CHAT_MODELS.map(m => (
                <button
                  key={m.id}
                  className={`rsl-model-chip ${chatModel === m.id ? 'rsl-model-chip-active' : ''}`}
                  onClick={() => onChatModelChange(m.id)}
                >
                  <span className="rsl-model-label">{m.label}</span>
                  <span className="rsl-model-desc">{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rsl-section">
          <p className="rsl-section-label">Response Style</p>
          <div className="rsl-options">
            <button className={`rsl-option ${selected === 'short' ? 'active' : ''}`} onClick={() => onChange('short')}>
              <span className="rsl-icon">⚡</span>
              <span className="rsl-opt-label">Short &amp; to the point</span>
              <span className="rsl-opt-desc">Bullet points, key insights only</span>
            </button>
            <button className={`rsl-option ${selected === 'detailed' ? 'active' : ''}`} onClick={() => onChange('detailed')}>
              <span className="rsl-icon">📋</span>
              <span className="rsl-opt-label">Detailed analysis</span>
              <span className="rsl-opt-desc">Full breakdown with reasoning</span>
            </button>
          </div>
        </div>

        <button className="rsl-confirm" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  )
}

// ─── Customer Profile Panel ───────────────────────────────────────────────────
interface CustomerProfilePanelProps {
  intakeData: IntakeData | null
  messages: { role: string; content: string }[]
  selectedApplications: string[]
  onClose: () => void
  onNavigate: (step: number) => void
  presenceResult?: BusinessPresenceResult | null
}

function CustomerProfilePanel({ intakeData, messages, selectedApplications, onClose, onNavigate, presenceResult }: CustomerProfilePanelProps) {
  const d = intakeData

  const fields = [
    {
      section: 'Business Identity',
      items: [
        { label: 'Business Name', value: d?.businessName, step: 1 },
        { label: 'Industry', value: d?.industry, step: 1 },
        { label: 'Registered Name', value: d?.registeredName, step: 1, hint: 'Use "Get Company Info" search' },
        { label: 'Business Age', value: d?.businessAge, step: 1 },
      ],
    },
    {
      section: 'Financial Profile',
      items: [
        { label: 'Annual Turnover', value: d?.turnover, step: 1 },
        { label: 'Current Bank', value: d?.currentBank, step: 1 },
      ],
    },
    {
      section: 'Products Held',
      items: [
        { label: 'Current Products', value: d?.currentProducts?.length ? `${d.currentProducts.length} product${d.currentProducts.length !== 1 ? 's' : ''} listed` : undefined, step: 2 },
      ],
    },
    {
      section: 'Objectives & Needs',
      items: [
        { label: 'Objectives', value: d?.objectives?.length ? d.objectives.join(', ') : undefined, step: 2 },
      ],
    },
    {
      section: 'AI Chat',
      items: [
        { label: 'Chat Messages', value: messages.length > 0 ? `${messages.length} message${messages.length !== 1 ? 's' : ''}` : undefined, step: 3 },
      ],
    },
    {
      section: 'Applications Selected',
      items: [
        { label: 'Products to Apply', value: selectedApplications.length > 0 ? `${selectedApplications.length} product${selectedApplications.length !== 1 ? 's' : ''}` : undefined, step: 4, hint: 'Go to Application Selection' },
      ],
    },
  ]

  const allItems = fields.flatMap(s => s.items)
  const totalFields = allItems.length
  const filledFields = allItems.filter(f => f.value).length
  const missingFields = totalFields - filledFields
  const pct = Math.round((filledFields / totalFields) * 100)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="cpp-panel" onClick={e => e.stopPropagation()}>
        <div className="cpp-header">
          <div className="cpp-header-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>Customer Profile</span>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="cpp-progress-row">
          <div className="cpp-progress-bar-wrap">
            <div className="cpp-progress-bar-fill" style={{ width: `${pct}%`, background: pct >= 80 ? '#009a44' : pct >= 50 ? '#d97706' : '#dc2626' }} />
          </div>
          <span className="cpp-progress-pct">{pct}% complete</span>
        </div>

        {missingFields > 0 && (
          <div className="cpp-missing-banner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span><strong>{missingFields} required field{missingFields !== 1 ? 's' : ''} missing</strong> — complete to get the best AI recommendations</span>
          </div>
        )}

        <div className="cpp-body">
          {fields.map(section => (
            <div key={section.section} className="cpp-section">
              <div className="cpp-section-title">{section.section}</div>
              {section.items.map(item => {
                const isFilled = !!item.value
                return (
                  <div key={item.label} className={`cpp-row ${isFilled ? 'cpp-row-filled' : 'cpp-row-missing'}`}>
                    <span className="cpp-row-icon">{isFilled ? '✅' : '❌'}</span>
                    <div className="cpp-row-content">
                      <span className="cpp-row-label">{item.label}</span>
                      {isFilled
                        ? <span className="cpp-row-value">{item.value}</span>
                        : <span className="cpp-row-hint">{(item as any).hint ?? 'Not provided'}</span>
                      }
                    </div>
                    {!isFilled && (
                      <button className="cpp-row-go" onClick={() => { onClose(); onNavigate(item.step) }}>
                        Go →
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          ))}

          {presenceResult && (presenceResult as any).source !== 'mock' && (() => {
            const p = presenceResult as any
            const sourceLabel = p.source === 'ai' ? 'Claude AI' : p.source === 'gemini' ? 'Gemini AI' : 'Company Info'
            const lines: string[] = []
            if (p.website?.found) lines.push(`🌐 ${p.website.url}`)
            if (p.googleBusiness?.found) lines.push(`📍 ${p.googleBusiness.rating}★ Google (${p.googleBusiness.reviews} reviews)`)
            if (p.facebook?.found) lines.push(`📘 Facebook`)
            if (p.linkedin?.found) lines.push(`💼 LinkedIn`)
            const posNews = (p.mediaReports ?? []).filter((r: any) => r.sentiment === 'positive' || r.sentiment === 'Positive').length
            const negNews = (p.mediaReports ?? []).filter((r: any) => r.sentiment === 'negative' || r.sentiment === 'Negative').length
            if (!lines.length && !posNews && !negNews) return null
            return (
              <div className="cpp-section">
                <div className="cpp-section-title">Online Presence — {sourceLabel}</div>
                {lines.map((l, i) => (
                  <div key={i} className="cpp-row cpp-row-filled">
                    <span className="cpp-row-icon">🔍</span>
                    <div className="cpp-row-content"><span className="cpp-row-value">{l}</span></div>
                  </div>
                ))}
                {(posNews > 0 || negNews > 0) && (
                  <div className="cpp-row cpp-row-filled">
                    <span className="cpp-row-icon">📰</span>
                    <div className="cpp-row-content">
                      <span className="cpp-row-label">News / Media</span>
                      <span className="cpp-row-value">
                        {posNews > 0 && <span style={{ color: '#16a34a', marginRight: 8 }}>+{posNews} positive</span>}
                        {negNews > 0 && <span style={{ color: '#dc2626' }}>{negNews} negative</span>}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )
          })()}
        </div>

        <div className="cpp-footer">
          <button className="cpp-close-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try { const s = localStorage.getItem('fnb_messages'); return s ? (JSON.parse(s) as any[]).map(m => ({ ...m, timestamp: new Date(m.timestamp) })) : [] } catch { return [] }
  })
  const [isLoading, setIsLoading] = useState(false)
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [activeModal, setActiveModal] = useState<'kb' | 'pricing' | null>(null)
  const [screen, setScreen] = useState<Screen>(() => {
    try { return (localStorage.getItem('fnb_screen') as Screen) || 'home' } catch { return 'home' }
  })
  const [pendingPrompt, setPendingPrompt] = useState('')
  const [showReplyModal, setShowReplyModal] = useState(false)
  const [pendingLaunchPrompt, setPendingLaunchPrompt] = useState('')
  const [intakeData, setIntakeData] = useState<IntakeData | null>(() => {
    try { const s = localStorage.getItem('fnb_intake'); return s ? JSON.parse(s) : null } catch { return null }
  })
  const [leadData, setLeadData] = useState<LeadData | null>(null)
  const [presenceResult, setPresenceResult] = useState<BusinessPresenceResult | null>(() => {
    try { const s = localStorage.getItem('fnb_presence'); return s ? JSON.parse(s) : null } catch { return null }
  })
  const [replyLength, setReplyLength] = useState<'short' | 'detailed'>('detailed')
  const [chatModel, setChatModel] = useState('claude-opus-4-6')
  const [customPrompts, setCustomPrompts] = useState<QuickPrompt[]>(() => {
    try { const s = localStorage.getItem('fnb_custom_prompts'); return s ? JSON.parse(s) : [] } catch { return [] }
  })
  const [applicationStep, setApplicationStep] = useState<number>(() => {
    try { return parseInt(localStorage.getItem('fnb_app_step') ?? '1') || 1 } catch { return 1 }
  })
  const [selectedApplications, setSelectedApplications] = useState<string[]>(() => {
    try { const s = localStorage.getItem('fnb_applications'); return s ? JSON.parse(s) : [] } catch { return [] }
  })
  const [applicationDetails, setApplicationDetails] = useState<Record<string, {amount: string; term: string}>>({})
  const [showProfilePanel, setShowProfilePanel] = useState(false)
  const [intakeSubStep, setIntakeSubStep] = useState<1|2>(1)
  const chatAbortRef = useRef<AbortController | null>(null)
  useEffect(() => { try { localStorage.setItem('fnb_messages', JSON.stringify(messages)) } catch {} }, [messages])
  useEffect(() => { try { localStorage.setItem('fnb_screen', screen) } catch {} }, [screen])
  useEffect(() => { try { if (intakeData) localStorage.setItem('fnb_intake', JSON.stringify(intakeData)); else localStorage.removeItem('fnb_intake') } catch {} }, [intakeData])
  useEffect(() => { try { localStorage.setItem('fnb_custom_prompts', JSON.stringify(customPrompts)) } catch {} }, [customPrompts])
  useEffect(() => { try { localStorage.setItem('fnb_app_step', String(applicationStep)) } catch {} }, [applicationStep])
  useEffect(() => { try { localStorage.setItem('fnb_applications', JSON.stringify(selectedApplications)) } catch {} }, [selectedApplications])
  useEffect(() => { try { if (presenceResult) localStorage.setItem('fnb_presence', JSON.stringify(presenceResult)); else localStorage.removeItem('fnb_presence') } catch {} }, [presenceResult])
  useEffect(() => {
    if (screen === 'home') setApplicationStep(intakeSubStep === 2 ? 2 : 1)
    else if (screen === 'prompts') setApplicationStep(1)
    else if (screen === 'chat') setApplicationStep(3)
    else if (screen === 'applications') {
      setApplicationStep(4)
      if (intakeData) setApplicationDetails(prev => deriveApplicationDetails(intakeData, prev))
    }
    else if (screen === 'credit') setApplicationStep(5)
  }, [screen, intakeSubStep, intakeData])

  const customerContext = intakeData ? buildCustomerContext(intakeData, presenceResult) : ''

  const buildStartPrompt = useCallback(() => START_PROMPT, [])

  // launchChat: show reply style modal, then navigate to chat on confirm
  const launchChat = useCallback((prompt: string) => {
    setPendingLaunchPrompt(prompt)
    setShowReplyModal(true)
  }, [])

  const confirmLaunch = useCallback(() => {
    setShowReplyModal(false)
    setPendingPrompt(pendingLaunchPrompt)
    setScreen('chat')
  }, [pendingLaunchPrompt])

  // goProfile: go home preserving chat history
  const goProfile = useCallback(() => {
    setScreen('home')
    setSuggestions([])
    setPendingPrompt('')
  }, [])

  // Step navigation (progress bar + back/forward buttons)
  const handleStepClick = useCallback((step: number) => {
    if (step === 1) { setActiveModal(null); setScreen('home'); setIntakeSubStep(1) }
    else if (step === 2) { setActiveModal(null); setScreen('home'); setIntakeSubStep(2) }
    else if (step === 3) { setActiveModal(null); setScreen('chat') }
    else if (step === 4) { setActiveModal(null); setScreen('applications') }
    else if (step === 5) { setScreen('credit') }
  }, [])

  const handleNavBack = useCallback(() => {
    if (applicationStep === 2) { setScreen('home'); setIntakeSubStep(1) }
    else if (applicationStep === 3) { setScreen('home'); setIntakeSubStep(2) }
    else if (applicationStep === 4) setScreen('chat')
    else if (applicationStep === 5) setScreen('applications')
  }, [applicationStep])

  const handleNavForward = useCallback(() => {
    if (applicationStep === 1) { setActiveModal(null); setScreen('home'); setIntakeSubStep(2) }
    else if (applicationStep === 2) { setActiveModal(null); setScreen('chat') }
    else if (applicationStep === 3) { setActiveModal(null); setScreen('applications') }
    else if (applicationStep === 4) setScreen('credit')
  }, [applicationStep])

  // New Application: export if chat exists, then full reset
  const handleNewApplication = useCallback(() => {
    if (messages.length > 0) exportToHtml(messages, intakeData, leadData, presenceResult)
    setScreen('home')
    setMessages([])
    setSuggestions([])
    setIntakeData(null)
    setPendingPrompt('')
    setPresenceResult(null)
    setReplyLength('detailed')
    setSelectedApplications([])
    setApplicationDetails({})
    setApplicationStep(1)
    setIntakeSubStep(1)
    setActiveModal(null)
    try { localStorage.removeItem('fnb_messages'); localStorage.removeItem('fnb_screen'); localStorage.removeItem('fnb_intake'); localStorage.removeItem('fnb_applications'); localStorage.removeItem('fnb_app_step'); localStorage.removeItem('fnb_presence') } catch {}
  }, [messages, intakeData, leadData])

  // goHome: full reset (start fresh)
  const goHome = useCallback(() => {
    setScreen('home')
    setMessages([])
    setSuggestions([])
    setIntakeData(null)
    setPendingPrompt('')
    setPresenceResult(null)
    setReplyLength('detailed')
    setSelectedApplications([])
    setApplicationDetails({})
    setApplicationStep(1)
    setIntakeSubStep(1)
    try { localStorage.removeItem('fnb_messages'); localStorage.removeItem('fnb_screen'); localStorage.removeItem('fnb_intake'); localStorage.removeItem('fnb_applications'); localStorage.removeItem('fnb_app_step'); localStorage.removeItem('fnb_presence') } catch {}
  }, [])

  // Close modal on Escape is handled inside each modal component

  // Derived: show typing indicator while loading but before any content arrives
  const streamingMsg = messages.find(m => m.id === streamingId)
  const showTypingIndicator = isLoading && (!streamingMsg || streamingMsg.content === '')

  const fetchSuggestions = useCallback(async (msgs: ChatMessage[]) => {
    setLoadingSuggestions(true)
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: msgs.map(m => ({ role: m.role, content: m.content })) }),
      })
      const data = await res.json()
      setSuggestions(data.suggestions || [])
    } catch {
      setSuggestions([])
    } finally {
      setLoadingSuggestions(false)
    }
  }, [])

  const stopMessage = useCallback(() => {
    chatAbortRef.current?.abort()
  }, [])

  const sendMessage = useCallback(async (content: string) => {
    if (isLoading) return

    setSuggestions([])
    setLoadingSuggestions(false)

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    }

    const assistantId = crypto.randomUUID()

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)
    setStreamingId(assistantId)

    const abort = new AbortController()
    chatAbortRef.current = abort
    const history = [...messages, userMessage].map(m => ({ role: m.role, content: m.content }))

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, customerContext, replyLength, chatModel }),
        signal: abort.signal,
      })

      if (!response.ok) throw new Error('Network response was not ok')
      if (!response.body) throw new Error('No response body')

      // Add empty assistant message — typing indicator will hide once content arrives
      setMessages(prev => [...prev, {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }])

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullResponse = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.error) {
              setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, content: `⚠️ ${parsed.error}` } : m)
              )
            } else if (parsed.text) {
              fullResponse += parsed.text
              setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, content: m.content + parsed.text } : m)
              )
            }
          } catch { /* ignore */ }
        }
      }

      // Fetch follow-up suggestions after response completes
      if (fullResponse) {
        const updatedMessages = [
          ...messages,
          userMessage,
          { id: assistantId, role: 'assistant' as const, content: fullResponse, timestamp: new Date() },
        ]
        fetchSuggestions(updatedMessages)
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        // User stopped the stream — leave partial content as-is
      } else {
        console.error('Error:', error)
        setMessages(prev => {
          const hasAssistant = prev.some(m => m.id === assistantId)
          const errMsg: ChatMessage = {
            id: assistantId,
            role: 'assistant',
            content: '⚠️ Unable to connect to the server. Please ensure the backend is running (`npm run dev`) and your API key is configured in `.env`.',
            timestamp: new Date(),
          }
          return hasAssistant ? prev.map(m => m.id === assistantId ? errMsg : m) : [...prev, errMsg]
        })
      }
    } finally {
      setIsLoading(false)
      setStreamingId(null)
      chatAbortRef.current = null
    }
  }, [isLoading, messages, fetchSuggestions, customerContext, replyLength])

  // Auto-send pending prompt when entering chat
  useEffect(() => {
    if (screen === 'chat' && pendingPrompt && messages.length === 0 && !isLoading) {
      const prompt = pendingPrompt
      setPendingPrompt('')
      sendMessage(prompt)
    }
  }, [screen, pendingPrompt, messages.length, isLoading, sendMessage])

  const clearConversation = useCallback(() => {
    setMessages([])
    setSuggestions([])
  }, [])

  const lastAssistantMsg = [...messages].reverse().find(m => m.role === 'assistant')
  const showSuggestions = !isLoading && (suggestions.length > 0 || loadingSuggestions) && lastAssistantMsg

  return (
    <div className="app-layout">
      <Header
        onOpenKB={() => setActiveModal('kb')}
        onOpenPricing={() => setActiveModal('pricing')}
        onOpenProfile={() => setShowProfilePanel(true)}
        applicationStep={applicationStep}
        onStepClick={handleStepClick}
        onNavBack={applicationStep > 1 ? handleNavBack : undefined}
        onNavForward={applicationStep < 5 ? handleNavForward : undefined}
        onBrowseScenarios={screen === 'home' ? () => setScreen('prompts') : undefined}
        onNewApplication={handleNewApplication}
      />

      <main className="chat-main">
        {screen === 'home' && (
          <div className="home-with-profile">
            <IntakeScreen
              onPresenceResult={setPresenceResult}
              onSubStepChange={setIntakeSubStep}
              initialData={intakeData}
              initialSubStep={intakeSubStep}
              onDataChange={setIntakeData}
              presenceResult={presenceResult}
              onSubmit={(data) => {
                setMessages([])
                setIntakeData(data)
                launchChat(buildStartPrompt())
              }}
            />
          </div>
        )}

        {screen === 'prompts' && (
          <PromptsScreen
            onSelectPrompt={(prompt) => launchChat(prompt)}
            onCustomChat={() => launchChat(buildStartPrompt())}
            onBack={() => setScreen('home')}
            customPrompts={customPrompts}
            onAddPrompt={(p) => setCustomPrompts(prev => [...prev, p])}
            onRemovePrompt={(label) => setCustomPrompts(prev => prev.filter(p => p.label !== label))}
          />
        )}

        {screen === 'chat' && (
          <div className="chat-body">
            {intakeData && <CustomerProfileCard data={intakeData} />}
            {intakeData && <ProductEligibilityPanel intakeData={intakeData} />}
            {messages.map((msg) => (
              <Message key={msg.id} message={msg} isStreaming={msg.id === streamingId} />
            ))}
            {showTypingIndicator && <TypingIndicator />}
            {showSuggestions && (
              <SuggestionChips
                suggestions={suggestions}
                onSelect={sendMessage}
                loading={loadingSuggestions}
              />
            )}
          </div>
        )}

        {screen === 'applications' && (
          <ApplicationsScreen
            messages={messages}
            selectedApplications={selectedApplications}
            applicationDetails={applicationDetails}
            onChange={setSelectedApplications}
            onDetailsChange={setApplicationDetails}
            onProceedToCredit={() => setScreen('credit')}
            onBackToChat={() => setScreen('chat')}
          />
        )}

        {screen === 'credit' && (
          <CreditAssessmentModal
            onClose={() => setScreen('applications')}
            intakeData={intakeData}
            selectedApplications={selectedApplications}
            applicationDetails={applicationDetails}
            presenceResult={presenceResult}
            messages={messages}
          />
        )}
      </main>

      {screen === 'chat' && messages.length > 0 && (
        <div className="chat-action-bar">
          <button className="chat-capture-btn" onClick={() => setScreen('applications')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            Capture Applications
          </button>
        </div>
      )}

      {screen === 'chat' && (
        <ChatInput
          onSend={sendMessage}
          disabled={isLoading}
          onStop={stopMessage}
          onClear={clearConversation}
          hasMessages={messages.length > 0}
          onExport={() => exportToHtml(messages, intakeData, leadData, presenceResult)}
          replyLength={replyLength}
          onReplyLengthChange={setReplyLength}
        />
      )}

      {showReplyModal && (
        <ReplyStyleModal
          selected={replyLength}
          onChange={setReplyLength}
          chatModel={chatModel}
          onChatModelChange={setChatModel}
          onConfirm={confirmLaunch}
        />
      )}

      {activeModal === 'kb' && <KnowledgeBaseModal onClose={() => setActiveModal(null)} highlightIndustry={intakeData?.industry} />}
      {activeModal === 'pricing' && (
        <PricingComparisonModal
          onClose={() => setActiveModal(null)}
          onInsertToChat={(text) => { setActiveModal(null); sendMessage(text) }}
        />
      )}
      {showProfilePanel && (
        <CustomerProfilePanel
          intakeData={intakeData}
          messages={messages}
          selectedApplications={selectedApplications}
          presenceResult={presenceResult}
          onClose={() => setShowProfilePanel(false)}
          onNavigate={(step) => {
            if (step <= 2) setScreen('home')
            else if (step === 3) setScreen('chat')
            else if (step === 4) setScreen('applications')
            else if (step === 5) setScreen('credit')
          }}
        />
      )}
    </div>
  )
}

export default App

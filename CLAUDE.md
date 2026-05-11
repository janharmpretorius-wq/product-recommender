# CLAUDE.md — FNB Business Banking Product Advisor

## SESSION RULES
1. **START**: Read this file in full before any code or answer.
2. **END**: After confirmed working changes, update this file. Keep concise; remove stale info.

---

## What this is
AI-powered frontline sales tool for FNB Business Banking advisors. Recommends FNB products to business customers (turnover up to R500m). Staff-facing — AI must NEVER recommend competitor products.

## Stack
- **Frontend**: React 18 + TypeScript + Vite 5 — port **4200**
- **Backend**: Express.js — port **3001**
- **AI**: `claude-opus-4-6` (chat, adaptive thinking, generate-assessment) + `claude-haiku-4-5-20251001` (suggestions, statement parsing, search-company)
- **Streaming**: SSE via `/api/chat`
- **Key packages**: react-markdown, remark-gfm, @anthropic-ai/sdk, concurrently, tsx, multer, pdf-parse

## Commands
```
npm run dev      # starts frontend (4200) + backend (3001)
npm run build    # production build → dist/
```

## File Structure
```
src/
  App.tsx              # ~4500 lines — all UI components
  index.css            # ~3350 lines — FNB brand styles
  types/index.ts       # ChatMessage, QuickPrompt, IntakeData, ProductDetail, ApplicationItem
  data/
    bankPricing.ts     # BANK_DATA (6 banks), calculateMonthlyCost(), calculateBundleCost(), DEFAULT_INPUTS
    competitorProducts.ts  # GAP_MATRIX (26 rows), COMPETITOR_BANKS (5), FNB_STRENGTHS/GAPS_SUMMARY
    creditScorecard.ts # MOCK_ASSESSMENTS (10), SCENARIO_LIST, interfaces, getDecisionIcon(), getScoreBandColor()
    businessPresence.ts # getMockPresence(), BusinessPresenceResult, Sentiment
server/
  index.ts             # Express ~1010 lines; all API endpoints
.claude/launch.json    # Preview MCP config — port 4200
```

## Customer Lifecycle Flow (5 steps)
```
STEP 1: Customer ID & Business Overview
  → Business name + unified search (Claude AI / Gemini / Company Info auto-fill)
  → Turnover, age, bank, industry sliders/dropdowns
  → "Next: Products & Needs" button

STEP 2: Needs Discovery
  → Current Products Held (10 checkboxes + detail cards)
  → Objectives (buy asset / stock / day-to-day / other)
  → Affordability Calculator (toggle)
  → "Start Customer Chat" button

STEP 3: AI Chat (chat screen)
  → Full SSE chat with product recommendations
  → KB, Pricing, Credit modals accessible throughout
  → "Capture Applications" button (visible after first message)

STEP 4: Application Selection (applications screen)
  → Full 23 FNB products with category filter tabs
  → AI-recommended products pre-checked (scanned from chat)
  → "Proceed to Credit Assessment" CTA

STEP 5: Credit Assessment (modal)
  → "Generate Assessment" button → calls /api/generate-assessment
  → Returns APPROVE / REFER / DECLINE tabs (3 scenarios from actual customer data)
  → Mock scenario dropdown still available as demo/fallback
  → Capacity Hero card showing total monthly instalment
  → Affordability reallocation sliders (APPROVE scenario)
```

A **5-step LifecycleStepIndicator** strip is always visible below the header, tracking current step.
- Steps are **clickable** (Step 1→home/sub1, 2→home/sub2, 3→chat, 4→applications, 5→credit modal)
- **‹ ›** back/forward buttons on either side of the strip for sequential navigation
- **New Application** button (orange) in header — exports current session HTML then full reset

## Screen Flow
```
home (step 1+2) → [Start Customer Chat] → chat (step 3)
home → [Browse Scenarios] → prompts → chat
chat → [Capture Applications] → applications (step 4)
applications → [Proceed to Credit] → credit modal (step 5)
any screen → [Customer button] → CustomerProfilePanel (slide-in)
any step → click step indicator / ‹ › buttons → navigate without clearing data
header → [New Application] → exports HTML + full reset
```

## Key Components (all in App.tsx)
| Component | Purpose |
|---|---|
| `LifecycleStepIndicator` | 5-step progress strip below header |
| `Header` | Always visible; Customer/KB/Pricing/Credit buttons; back button |
| `IntakeScreen` | Steps 1+2; internal `intakeSubStep` (1\|2) state; step pills |
| `BusinessPresencePanel` | Unified search dropdown: Claude AI / Gemini 2.5 / Gemini 3.1 / Company Info (auto-fill); accepts `initialResult` prop to restore cached result on remount |
| `AffordabilityCalculator` | Credit affordability; state lifted to IntakeScreen |
| `PromptsScreen` | 8 built-in + N custom scenario cards; localStorage |
| `CustomerProfileCard` | Collapsible profile at top of chat |
| `ProductEligibilityPanel` | Rules-based eligibility (9 products × ✅/⚠️/❌) |
| `extractRecommendedProducts` | Scans assistant chat messages for FNB_APPLICATIONS names |
| `ApplicationsScreen` | Step 4; 23 products, category tabs, AI badges; credit products show inline amount+term fields |
| `CustomerProfilePanel` | Slide-in right panel; completeness %; missing-fields banner; green/red rows; "Go →" nav; shows Online Presence section if `presenceResult` non-null |
| `KnowledgeBaseModal` | FNB Products + Competitive Intel; `highlightIndustry` auto-tabs |
| `PricingComparisonModal` | Statement upload (PDF/TXT, 3 months avg); bundle toggle; savings banner |
| `LeadCaptureModal` | Name/phone/email/products — session-only, included in HTML export |
| `CreditAssessmentModal` | Tabs: Application → Decision Results → Bureau Detail → Executive Summary; Generate (sequential) + mock modes; side chat has Stop button |
| `ChatInput` | Textarea + send + **Stop button** (AbortController) + clear + HTML export |
| `Message` | Chat bubble with ReactMarkdown |
| `SuggestionChips` | Follow-up chips after each AI reply |

## Module-level Constants
- `INDUSTRIES` — 22 business industry options
- `NON_TERM_PRODUCTS = ['cheque', 'credit-card', 'overdraft']` — no date/term fields
- `PRODUCT_OPTIONS` — 10 products (for intake current-products section)
- `FNB_APPLICATIONS` — 23 FNB products with category + icon (for applications screen)
- `APPLICATION_CATEGORIES = ['All', 'Transact', 'Lend', 'Save', 'Payments', 'Specialist']`
- `START_PROMPT` — standard opening prompt
- `TURNOVER_BREAKS = [0, 1M, 10M, 60M, 150M]` — piecewise slider breakpoints
- `maxLoanForBudget(budget, rate, term, type)` — inverse PMT

## IntakeData Type
```typescript
{
  businessName: string, industry: string,
  turnoverRaw: number, turnover: string,
  businessAgeMonths: number, businessAge: string,
  currentBank: string,
  currentProducts: string[], productDetails: Record<string, ProductDetail>,
  objectives: string[], buyAssetTypes: string[],
  desiredAmounts: Record<string, string>,
  dayToDayDetail: string, otherObjective: string,
  creditLines: string,           // legacy
  registeredName?: string,       // from /api/search-company
  aiSuggestedFields?: string[]   // tracks auto-filled fields
}
// ProductDetail: { initialLimit, currentBalance, startDate, originalTerm, remainingTerm }
// ApplicationItem: { id, label, category, icon, recommended, selected }
```

## API / Server (server/index.ts ~925 lines)
- `POST /api/chat` `{ messages, customerContext? }` → SSE stream (adaptive thinking, claude-opus-4-6)
- `POST /api/suggestions` `{ messages }` → `{ suggestions: string[] }` (3 follow-ups, Haiku)
- `POST /api/parse-statement` multipart `file` → `{ detectedBank, inputs, notes[] }` (multer + pdf-parse + Haiku)
- `POST /api/business-search` `{ businessName }` → online presence JSON (Claude Haiku + web_search)
- `POST /api/business-search-gemini` `{ businessName, geminiModel }` → online presence JSON (Gemini)
- `POST /api/search-company` `{ businessName }` → `{ registeredName, industry, turnoverMin, turnoverMax, businessAgeMonths, currentBank, confidence, aiSuggestedFields }` (Haiku + web_search; auto-fills intake form)
- `POST /api/generate-assessment-scenario` `{ customerProfile, selectedApplications, scenario }` → `{ [scenario]: CreditAssessmentResult }` (claude-opus-4-6, max_tokens 5000 per call; NEW endpoint)
- `POST /api/generate-assessment` (legacy, max_tokens 8000, kept for fallback)

## BusinessPresencePanel — Unified Search
Single button with dropdown:
- **Mock Data** — always available (calls getMockPresence)
- **Online Presence** → Claude AI (Haiku) / Gemini 2.5 Flash / Gemini 2.0 Flash-Lite
- **Company Info** → Auto-fill Profile (Claude Haiku + web_search) — calls /api/search-company, fills intake fields with AI-suggested badges

## Credit Assessment Tool
**Generate mode** (primary): Checkboxes to select which scenarios (Approve/Refer/Decline) to generate → sequential calls to `/api/generate-assessment-scenario` (one per checked scenario, max_tokens 5000 each) → per-scenario progress indicators → scenario tabs appear as each completes.

**Demo mode** (fallback): Mock scenario dropdown (10 hardcoded scenarios) — unchanged from before.

After generation, tabs: Decision Results (score, policy, products, Capacity Hero, sliders) · Bureau Detail · Executive Summary (customer profile + products + assessment result + motivation textarea + export).

**Export Customer Profile and Application for Review** button — single button in Executive Summary tab; exports the currently active scenario (APPROVE/REFER/DECLINE); color-coded green/amber/red; includes full `intakeData`, `presenceResult`, and `appDetails`. Replaced the old "Export Credit Proposal" (Decision Results) and "Export Executive Summary" (Summary tab) buttons.

Side panel chat: SSE stream from `/api/chat`, auto-sends credit context. Has Stop button (AbortController).

## State in App()
```typescript
messages, isLoading, streamingId, suggestions, loadingSuggestions
activeModal: 'kb' | 'pricing' | 'credit' | null
screen: 'home' | 'prompts' | 'chat' | 'applications'
applicationStep: number (1-5)          // localStorage: fnb_app_step
selectedApplications: string[]         // localStorage: fnb_applications
applicationDetails: Record<string, {amount: string; term: string}>  // credit product amounts/terms
showProfilePanel: boolean
intakeSubStep: 1 | 2
intakeData: IntakeData | null          // localStorage: fnb_intake
leadData: LeadData | null
presenceResult: BusinessPresenceResult | null
replyLength: 'short' | 'detailed'
customPrompts: QuickPrompt[]           // localStorage: fnb_custom_prompts
chatAbortRef: useRef<AbortController | null>   // for main chat stop
```
`goHome()` clears all state + localStorage. `handleNewApplication()` exports HTML first then resets.
Navigation: `handleStepClick(n)`, `handleNavBack()`, `handleNavForward()` — never clear data.

## Session Persistence (localStorage)
- `fnb_messages`, `fnb_screen`, `fnb_intake`, `fnb_custom_prompts`
- `fnb_app_step`, `fnb_applications`
- `fnb_presence` — BusinessPresenceResult (API search result from Step 1; survives page refresh)
- Cleared by `goHome()` and `handleNewApplication()`. Lead data NOT persisted.

## Exports
- `exportToHtml(msgs, intakeData, leadData?)` → `FNB-Chat-YYYY-MM-DD.html`
- `exportPricingHtml(results, inputs, useBundle, parsedBank)` → `FNB-Cost-Comparison-YYYY-MM-DD.html`
- `exportJudgementalProposal(assessment, allocations, budget)` → branded HTML proposal

## CSS Architecture
`src/index.css` — CSS vars: `--fnb-green: #009a44`, `--fnb-green-dark: #007a35`
Namespaces: `.app-*`, `.header-*`, `.chat-*`, `.prompts-*`/`.ps-*`, `.intake-*`/`.isp-*`/`.pdc-*`, `.ac-*`, `.cpc-*`, `.kb-*`, `.modal-*`, `.pricing-*`, `.upload-*`, `.savings-*`, `.bundle-*`, `.elig-*`, `.lead-*`, `.competitor-*`, `.cov-*`, `.gap-*`, `.gmc-*`, `.vsfnb-*`, `.home-*`, `.ca-*`
**New**: `.lsi-*` (step indicator), `.biz-search-*` (unified search), `.apps-*` (applications screen), `.cpp-*` (customer profile panel), `.ca-generate-*`, `.ca-capacity-*`, `.ai-badge`

## Mock Bank Statements (OCR Test Suite)
`tests/generate_mock_statements.py` → `tests/mock-statements/` (24 files: 12 txt + 12 pdf)
- Profile A (`*-01-typical`): R20K cash, 15 EFTs, 4×R1,500 ATM, 5 debit orders
- Profile B (`*-02-high-retailer`): R80K cash, 30 EFTs, 8×R2,000 ATM, 8 debit orders
- Requires `pip install reportlab` to regenerate

## Known Env Quirks
- `preview_screenshot` times out — use `preview_snapshot` or `preview_eval` instead
- `preview_eval` requires IIFE: `(() => { ...; return val })()`
- Chunk size warning (>500KB) is expected — data files are large; not an error
- `/api/generate-assessment-scenario` uses claude-opus-4-6 with max_tokens 5000 per call — ~8-12s each
- `/api/search-company` requires ANTHROPIC_API_KEY; Gemini endpoints also require GEMINI_API_KEY in .env
- Auto-scroll removed from chat — user controls scroll manually
- Step 2 buy-asset: separate amount fields for `buy-asset-vehicles` and `buy-asset-property` in `desiredAmounts`
- `CREDIT_PRODUCTS` includes overdraft, term-loan, asset-finance, property-finance, debtor-finance, merchant-advance, credit-card

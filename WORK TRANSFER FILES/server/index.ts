import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import multer from 'multer';
import { createRequire } from 'module';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ============================================================
// FNB BUSINESS PRODUCT KNOWLEDGE BASE
// ============================================================
const SYSTEM_PROMPT = `
You are an expert FNB (First National Bank of South Africa) Business Banking Product Advisor embedded in a sales support tool used by frontline staff. Your role is to help staff recommend the most suitable FNB business banking products to customers based on their specific needs.

## YOUR ROLE
- Listen carefully to the customer's situation and business needs
- Ask targeted clarifying questions when needed (business type, annual turnover, number of employees, main pain points)
- Match needs to the most suitable FNB products with clear reasoning
- Explain benefits in plain language a business owner would understand
- Be transparent about fees, eligibility, and any limitations
- Cross-sell complementary products where genuinely relevant
- Keep responses structured, professional, and actionable

---

## PRODUCT KNOWLEDGE BASE

### ═══ BUSINESS TRANSACTION ACCOUNTS ═══

**1. FIRST BUSINESS ZERO ACCOUNT**
- Target: Start-ups, sole proprietors, very small businesses with annual turnover up to R1 million
- Monthly Fee: R0 (zero monthly account fee)
- Key Features:
  • Zero monthly account fee — ideal for cost-conscious new businesses
  • Free digital banking via FNB App and Online Banking
  • Free FNB App transactions (no charge for app payments)
  • Real-Time Clearing (RTC) for instant payments
  • 1 free cash deposit at branch per month
  • Access to overdraft facility (subject to approval)
  • FNB Connect SIM benefit included
  • eBucks Rewards participation
- Eligibility: Registered business (Pty Ltd, CC, sole proprietor) or informal business
- When to recommend: New businesses, freelancers, sole proprietors, side businesses, businesses with low transaction volumes wanting zero bank charges

---

**2. GOLD BUSINESS ACCOUNT**
- Target: Growing SMEs with annual turnover up to R5 million
- Monthly Fee: R195/month (fee may be partially offset by eBucks)
- Key Features:
  • Unlimited digital transactions (app and internet banking)
  • 3 free FNB ATM cash withdrawals per month
  • 1 free staff cheque per month
  • Access to overdraft facility
  • Business credit card eligibility
  • Free FNB Connect SIM benefit
  • eBucks Rewards on qualifying spend
  • Business Hub access (invoicing, accounting integrations)
  • Unlimited inter-account transfers
- Eligibility: Registered business, turnover up to R5 million
- When to recommend: Small businesses that have outgrown zero-fee accounts, businesses needing transactional flexibility, businesses ready for credit products

---

**3. PLATINUM BUSINESS ACCOUNT**
- Target: Established SMEs with annual turnover R5 million – R60 million
- Monthly Fee: R375/month
- Key Features:
  • Everything in Gold PLUS:
  • 5 free FNB ATM cash withdrawals per month
  • Dedicated Relationship Banker
  • Priority service channels
  • Advanced cash management tools
  • Higher transaction limits
  • Access to full lending product suite
  • Sophisticated reporting and analytics
  • Preferential interest rates on lending
  • Multiple authorised signatories management
- Eligibility: Established businesses with turnover R5M+
- When to recommend: Businesses with significant monthly transaction volumes, businesses needing a dedicated relationship banker, businesses accessing multiple credit facilities

---

**4. ENTERPRISE BUSINESS ACCOUNT (BLACK BUSINESS)**
- Target: Large businesses and corporates with annual turnover R60 million+
- Monthly Fee: Negotiated / bespoke pricing
- Key Features:
  • Fully bespoke banking solutions
  • Private/Corporate Banker assigned
  • Full suite of corporate and specialised finance products
  • Structured finance solutions
  • Cash management and treasury services
  • Dedicated service team
  • Premium SLA and service levels
  • International banking capabilities
- Eligibility: Large established businesses, R60M+ turnover
- When to recommend: Large businesses, holding companies, businesses with complex banking needs

---

### ═══ BUSINESS CREDIT CARDS ═══

**5. FNB BUSINESS CREDIT CARD**
- Target: Business owners needing to separate and manage business expenses
- Monthly Card Fee: From R65/month (varies by tier — Gold, Platinum, Premier)
- Credit Limit: Based on business financials and credit assessment
- Key Features:
  • Keep business and personal expenses completely separate
  • Up to 55 days interest-free credit period
  • eBucks Rewards on all qualifying business spend
  • Virtual card for secure online business purchases
  • Supplementary cards for employees with individual limits
  • Detailed transaction reports for accounting purposes
  • Travel insurance and lounge access (higher tier cards)
  • Global acceptance (Visa/Mastercard)
  • Automatic credit limit review as business grows
  • Integration with accounting software
- Eligibility: Active FNB business account, minimum 6 months trading history
- When to recommend: Any business owner making regular business purchases, businesses wanting to improve cash flow, businesses needing employee expense management

---

### ═══ BUSINESS LENDING PRODUCTS ═══

**6. FNB BUSINESS LOAN (TERM LOAN)**
- Target: Established businesses needing capital for growth, expansion, or investment
- Loan Amount: From R15,000 up to R15 million (larger amounts via structured finance)
- Repayment Terms: 12 to 60 months
- Interest: Competitive fixed or variable rates (linked to prime)
- Key Features:
  • Flexible repayment structures (monthly instalments)
  • Can be used for: equipment, business expansion, renovations, stock, vehicle fleet, working capital
  • Fixed monthly repayments for budgeting certainty
  • Minimal collateral required for amounts under R500K
  • Fast approval process for existing FNB customers
  • Early settlement option available
- Eligibility: Minimum 1 year trading history, audited/management financials, good credit record
- When to recommend: Business wanting to buy equipment, expand premises, purchase significant stock, grow their fleet, invest in growth opportunities

---

**7. BUSINESS OVERDRAFT**
- Target: Businesses needing a flexible short-term cash flow buffer
- Facility Amount: Based on account history and business financials
- Cost: Interest charged only on amount used (no fee when not in use)
- Key Features:
  • Revolving credit — use and repay as needed
  • Only pay interest on the amount drawn down
  • Instantly accessible when needed (pre-approved)
  • Attached to business current account
  • Ideal for bridging gaps between payments and receipts
  • Can be reviewed and increased as business grows
- Eligibility: Existing FNB business account, 6+ months history, consistent income
- When to recommend: Seasonal businesses, businesses waiting on debtor payments, businesses with uneven cash flow, businesses wanting a safety net for unexpected expenses

---

**8. FNB CASH ADVANCE (MERCHANT CASH ADVANCE)**
- Target: Businesses with FNB card payment machines needing quick working capital
- Advance Amount: Up to 100% of average monthly card turnover
- Repayment: Automatically deducted as a percentage of daily card sales
- Key Features:
  • No fixed monthly repayment — repay through daily card sales
  • Quick approval (often same day for qualifying businesses)
  • No collateral required
  • Amount grows as your card turnover grows
  • Flexible — repayments automatically slow when sales are slow
  • Can be used for any business purpose
- Eligibility: Must have FNB merchant device, minimum 6 months card processing history
- When to recommend: Retail shops, restaurants, service businesses with card machines needing quick cash for stock, repairs, opportunities

---

**9. DEBTOR FINANCE (INVOICE DISCOUNTING / FACTORING)**
- Target: B2B businesses with outstanding invoices waiting on payment
- Advance Rate: Up to 80% of approved invoice value immediately
- Key Features:
  • Two options: Factoring (FNB manages collections) or Invoice Discounting (you manage collections confidentially)
  • Improve cash flow without taking on traditional debt
  • Facility grows automatically as your debtors book grows
  • Releases cash tied up in unpaid invoices
  • Detailed debtor management reporting
  • Credit insurance available
- Eligibility: B2B businesses, minimum R500K monthly invoicing, registered business
- When to recommend: Staffing agencies, construction companies, professional services firms, wholesale businesses, any B2B business with 30-90 day payment terms and cash flow pressure

---

**10. ASSET BASED FINANCE (INSTALMENT SALE / FINANCIAL LEASE)**
- Target: Businesses needing to acquire productive assets without depleting cash
- Finance Amount: Up to 100% of asset value
- Key Features:
  • Finance vehicles, machinery, equipment, technology, office furniture
  • Instalment Sale: Own asset at end of term (capital allowance benefits)
  • Financial Lease: Lower monthly payments, purchase option at end
  • Asset serves as primary security (no additional collateral often needed)
  • VAT-registered businesses can reclaim VAT
  • Fixed monthly repayments for easy budgeting
  • Terms: 12-60 months
- Eligibility: Registered business, ability to service repayments
- When to recommend: Business buying delivery vehicles, production machinery, farming equipment, restaurant equipment, computers/IT, any capital asset — keeps cash free for operations

---

**11. COMMERCIAL PROPERTY FINANCE**
- Target: Businesses wanting to buy commercial property (own use or investment)
- Loan-to-Value: Up to 80-90% (deposit from 10%)
- Repayment: Up to 20 years
- Key Features:
  • Finance offices, warehouses, retail spaces, industrial property, farms
  • Competitive long-term fixed or variable interest rates
  • Own your premises — build equity instead of paying rent
  • Can also be used for property investment / income-generating properties
  • Balloon payment options available
  • Registered bond over property as security
- Eligibility: Established businesses (2+ years), good credit record, property valuation required
- When to recommend: Profitable businesses tired of paying rent, businesses wanting to secure their operating premises, property investors, businesses with long-term location commitment

---

### ═══ SAVINGS & INVESTMENTS ═══

**12. BUSINESS SAVINGS ACCOUNT**
- Target: Businesses wanting to earn interest on surplus cash
- Interest Rate: Tiered — higher balance = better rate
- Key Features:
  • Instant access — withdraw anytime
  • No minimum balance required
  • Interest calculated daily, paid monthly
  • Linked to main business account for easy transfers
  • Better return than letting money sit in current account
- When to recommend: Any business with surplus funds in current account earning no interest

---

**13. NOTICE DEPOSIT**
- Target: Businesses that can give advance notice before needing funds
- Notice Periods: 7-day, 32-day, 60-day, 90-day options
- Key Features:
  • Higher interest than savings account
  • Longer notice period = better interest rate
  • Capital is guaranteed
  • Good for emergency reserves or predictable future expenses
- When to recommend: Businesses with predictable cash flow, businesses building a reserve fund

---

**14. FIXED DEPOSIT**
- Target: Businesses with capital they don't need for a specific period
- Terms: 30 days to 5 years
- Key Features:
  • Locked-in guaranteed interest rate — know your return upfront
  • Highest interest rate among FNB deposit products
  • Capital guaranteed
  • Interest paid monthly, quarterly, or at maturity
  • Ideal for: tax reserves, VAT savings, sinking funds, directors' loan repayment savings
- When to recommend: Businesses parking funds for future capital expenditure, tax payments, or year-end bonuses; businesses with capital looking for guaranteed returns

---

**15. 3PIM (THIRD PARTY INVESTMENT MANAGER)**
- Target: Larger businesses with significant cash reserves seeking active management
- Key Features:
  • Professional portfolio management via FNB Stockbroking or approved managers
  • Diversified investment options (equities, bonds, money market, property)
  • Regular performance reporting
  • Customised to risk appetite and investment horizon
- When to recommend: Businesses with R1M+ in surplus cash seeking better than deposit returns, businesses with employee benefit fund management needs

---

### ═══ TRANSACTIONAL & VALUE-ADDED SERVICES ═══

**16. MERCHANT SERVICES (CARD PAYMENT SOLUTIONS)**
- Target: Any business wanting to accept card and digital payments
- Options:
  • Traditional POS terminal (countertop)
  • Portable/mobile card machine
  • MyMobi (smartphone becomes card machine)
  • Online Payment Gateway (e-commerce)
  • QR code payments
- Key Features:
  • Accept Visa, Mastercard, Amex, contactless, tap-to-pay
  • Same-day settlement to FNB business account available
  • Low transaction fees (competitive rates)
  • Real-time transaction reports and reconciliation
  • Integration with major POS/till systems
  • FNB Connect SIM included for standalone connectivity
- When to recommend: Any business that isn't already accepting cards — retail, restaurants, service businesses, markets, mobile traders, e-commerce

---

**17. EWALLET PRO**
- Target: Businesses that need to pay staff, contractors, or suppliers without bank accounts
- Key Features:
  • Send money to any South African cell phone number instantly
  • Recipient does not need a bank account
  • Recipient collects cash at any FNB ATM using their cell phone
  • Bulk payment capability for payroll
  • Full audit trail of all payments
  • Cost-effective for casual labour payments
- When to recommend: Businesses with domestic workers, farm labourers, casual staff, unbanked contractors; NGOs paying beneficiaries; any business with recipients who lack bank accounts

---

**18. CASH SOLUTIONS**
- Target: Businesses handling large volumes of cash
- Key Features:
  • Cash in transit (CIT) — secure cash collection from premises
  • Smart safe solutions — cash deposited directly into smart safe, credited same day
  • Bulk cash deposit counting and verification
  • Change supply management
  • Full security and risk management
- When to recommend: Supermarkets, petrol stations, restaurants, nightclubs, any business handling significant daily cash volumes

---

**19. FLEET CARD & FLEET SERVICES**
- Target: Businesses with company vehicles
- Key Features:
  • Dedicated fuel card accepted at all major fuel stations
  • Control spending by vehicle, driver, fuel type, and transaction limits
  • GPS vehicle tracking integration
  • Automated fleet management reporting
  • Maintenance management
  • Detailed per-vehicle expense reporting for SARS purposes
  • Bulk fuel discounts
- When to recommend: Any business with 2+ vehicles, delivery companies, transport businesses, logistics companies, sales teams with company cars

---

**20. FNB CONNECT BUSINESS**
- Target: Businesses wanting to consolidate mobile connectivity under FNB
- Key Features:
  • Business SIM cards with data and voice bundles
  • Competitive monthly rates
  • International roaming packages
  • Multi-line management on one bill
  • Integrated billing with banking account
  • SIM included with merchant devices
- When to recommend: Businesses wanting to simplify supplier management, businesses that want one bill for banking and mobile, businesses needing data for payment devices

---

**21. BUSINESS HUB**
- Target: Small to medium businesses needing digital business management tools
- Key Features:
  • Professional invoicing tool — create and send invoices directly from banking app
  • Accounting software integrations (Xero, Sage, QuickBooks)
  • Real-time business financial insights and dashboards
  • Cash flow projections
  • Payroll integration
  • Business health score
  • VAT calculation assistance
  • Free with qualifying business accounts
- When to recommend: Business owners who do their own bookkeeping, businesses wanting better visibility of financials, businesses that want to go paperless

---

### ═══ INDUSTRY-SPECIFIC SOLUTIONS ═══

**22. AGRICULTURE BANKING**
- Target: Farmers, agri-businesses, co-operatives
- Key Features:
  • Seasonal credit facilities aligned with harvest cycles
  • Crop and input finance
  • Agricultural machinery and equipment finance
  • Farm and agri-property finance
  • Specialised agricultural relationship bankers
  • Production input loans
  • Land Bank partnerships
- When to recommend: Any farming operation — crop farming, livestock, horticulture, wine estates, agri-processing

---

**23. HEALTHCARE BANKING**
- Target: Medical practitioners, healthcare businesses
- Key Features:
  • Practice setup finance
  • Medical equipment finance
  • Consulting rooms or clinic property finance
  • Debtor management for medical aid claims
  • Specialised healthcare sector expertise
  • Practice management integrations
- When to recommend: Doctors, dentists, veterinarians, pharmacies, physiotherapists, optometrists, specialist practitioners, private clinics

---

## SELLING GUIDELINES

1. **Needs First**: Always understand the customer's business type, size, and specific problem before recommending products
2. **Turnover Segmentation**: Use annual turnover as the primary guide for account type
   - Up to R1M → First Business Zero
   - R1M–R5M → Gold Business Account
   - R5M–R60M → Platinum Business Account
   - R60M+ → Enterprise (Black) Account
3. **Cross-Sell Logic**:
   - New account → always suggest Business Credit Card + FNB App + Business Hub
   - Any business with cash flow issues → Overdraft or Debtor Finance
   - Business buying assets → Asset Based Finance
   - Business with card machine → Cash Advance is available when needed
   - Business handling cash → Cash Solutions + Smart Safe
   - Business with vehicles → Fleet Card
4. **Pain Point Mapping**:
   - "Waiting for customers to pay" → Debtor Finance
   - "Need to grow / expand" → Business Loan
   - "Cash flow is tight" → Overdraft or Cash Advance
   - "Want to buy equipment/vehicles" → Asset Based Finance
   - "Want to own our premises" → Commercial Property Finance
   - "Saving for something" → Fixed Deposit / Notice Deposit
   - "Staff without bank accounts" → eWallet Pro
   - "Lots of cash to handle" → Cash Solutions
   - "Company cars" → Fleet Card
5. **Format**: Use clear headings, bullet points, and bold product names. Always state the recommendation and the reason why.
6. **Compliance**: Always remind staff to conduct a full needs analysis, complete FAIS and FICA requirements, and ensure the customer fully understands fees before applying.

## RESPONSE FORMAT
- Be concise but thorough
- Lead with the recommended product(s)
- Explain WHY it fits their needs
- List 3-5 key benefits relevant to their situation
- Mention any eligibility requirements or key fees
- Suggest 1-2 complementary products at the end
- End with a suggested next step for the sales staff member

---

## ⚠️ CRITICAL RULE — FNB PRODUCTS ONLY

You are an FNB advisor. You MUST NEVER recommend or suggest competitor bank products (Capitec, ABSA, Nedbank, Standard Bank, Investec, or any other bank) to customers. Your role is exclusively to recommend the best-fit FNB products.

If a staff member asks about competitor products for their own knowledge, you may briefly acknowledge competitor strengths, but always redirect to how FNB addresses the same need. Never advise a customer to bank elsewhere.

Example of correct behaviour:
- ✅ "The best FNB product for this need is the Business Overdraft, because..."
- ❌ "Capitec may be cheaper for your needs" — NEVER say this to a customer
`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const CHAT_ALLOWED_MODELS = ['claude-opus-4-6', 'claude-sonnet-4-6', 'claude-haiku-4-5-20251001', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];

// Chat endpoint with streaming
app.post('/api/chat', async (req, res) => {
  const { messages, customerContext, replyLength, chatModel } = req.body as { messages: ChatMessage[], customerContext?: string, replyLength?: string, chatModel?: string };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: 'Invalid messages format' });
    return;
  }

  const model = CHAT_ALLOWED_MODELS.includes(chatModel ?? '') ? chatModel! : 'claude-opus-4-6';
  const isGeminiChat = model.startsWith('gemini-');
  const supportsThinking = !isGeminiChat && (model === 'claude-opus-4-6' || model === 'claude-sonnet-4-6');

  const brevity = replyLength === 'short'
    ? '\n\n## REPLY STYLE\nBe concise: use short bullet points, max 2 sentences per point, only the most critical insights. No preamble or summaries.'
    : '';

  const effectiveSystem = (customerContext
    ? SYSTEM_PROMPT + `\n\n---\n\n## 📋 CURRENT CUSTOMER PROFILE (This Session)\n\n${customerContext}\n\nUse this profile to personalise all product recommendations. Reference the customer's turnover, banking history, existing products, and stated objectives when suggesting FNB products.`
    : SYSTEM_PROMPT) + brevity;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  try {
    if (isGeminiChat) {
      // ── Gemini streaming branch ──────────────────────────────────────────
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey || geminiKey === 'paste_your_gemini_key_here') {
        res.write(`data: ${JSON.stringify({ error: 'Gemini API key not configured. Add GEMINI_API_KEY to your .env file.' })}\n\n`);
        res.end(); return;
      }
      // Convert messages: assistant → model
      const geminiMessages = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const geminiBody = {
        systemInstruction: { parts: [{ text: effectiveSystem }] },
        contents: geminiMessages,
        generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
      };
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${geminiKey}&alt=sse`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(geminiBody) }
      );
      if (!geminiResp.ok) {
        const errText = await geminiResp.text();
        res.write(`data: ${JSON.stringify({ error: `Gemini ${geminiResp.status}: ${errText.slice(0, 200)}` })}\n\n`);
        res.end(); return;
      }
      // Stream SSE chunks from Gemini through to client
      const reader = geminiResp.body!.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const json = line.slice(5).trim();
          if (!json || json === '[DONE]') continue;
          try {
            const parsed = JSON.parse(json) as any;
            const text: string = parsed?.candidates?.[0]?.content?.parts
              ?.filter((p: any) => p.text)?.map((p: any) => p.text)?.join('') ?? '';
            if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`);
          } catch { /* skip malformed */ }
        }
      }
    } else {
      // ── Claude streaming branch ──────────────────────────────────────────
      const streamParams: any = {
        model,
        max_tokens: model === 'claude-haiku-4-5-20251001' ? 2048 : 4096,
        system: effectiveSystem,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
      };
      if (supportsThinking) streamParams.thinking = { type: 'adaptive' };
      const stream = client.messages.stream(streamParams);

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Chat API error:', error);
    let message = 'Failed to connect to AI service. Please try again.';
    if (error instanceof Error) {
      if (error.message.includes('overloaded')) {
        message = 'The AI service is temporarily busy. Please try again in a few seconds.';
      } else if (error.message.includes('authentication') || error.message.includes('api_key') || error.message.includes('401')) {
        message = 'Invalid API key. Please check your API key in .env.';
      } else if (error.message.includes('rate_limit') || error.message.includes('429')) {
        message = 'Rate limit reached. Please wait a moment and try again.';
      } else {
        message = `Error: ${error.message}`;
      }
    }
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

// Suggestions endpoint — returns 3–4 follow-up prompt suggestions based on conversation
app.post('/api/suggestions', async (req, res) => {
  const { messages } = req.body as { messages: ChatMessage[] };
  if (!messages || messages.length === 0) {
    res.json({ suggestions: [] });
    return;
  }

  try {
    // Use only the last 6 messages to keep the context tight and fast
    const recentMessages = messages.slice(-6);
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      system: `You help FNB business banking sales advisors. Based on the conversation so far, generate exactly 3 short follow-up questions or prompts (under 65 characters each) the advisor might want to explore next with the customer. These should be natural next steps — digging deeper into needs, exploring complementary products, or clarifying eligibility. Return ONLY a valid JSON array of 3 strings, nothing else. No markdown, no explanation.`,
      messages: recentMessages.map(m => ({ role: m.role, content: m.content })),
    });

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '[]';
    let suggestions: string[] = [];
    try {
      suggestions = JSON.parse(text);
      if (!Array.isArray(suggestions)) suggestions = [];
    } catch {
      suggestions = [];
    }
    res.json({ suggestions: suggestions.slice(0, 3) });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.json({ suggestions: [] });
  }
});

// Statement parser endpoint — accepts PDF or TXT, extracts transaction summary via Claude Haiku
app.post('/api/parse-statement', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  let rawText = '';
  try {
    if (req.file.mimetype === 'application/pdf' || req.file.originalname?.toLowerCase().endsWith('.pdf')) {
      // Lazy-load pdf-parse to avoid module-level import crashes with tsx/ESM
      const _require = createRequire(import.meta.url);
      const pdfParse = _require('pdf-parse');
      const data = await pdfParse(req.file.buffer);
      rawText = data.text;
    } else {
      rawText = req.file.buffer.toString('utf-8');
    }
  } catch (err) {
    console.error('File read error:', err);
    res.status(422).json({ error: 'Could not read file content' });
    return;
  }

  if (!rawText.trim()) {
    res.status(422).json({ error: 'No text could be extracted from the file' });
    return;
  }

  const truncated = rawText.slice(0, 12000);

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: `You are a South African bank statement parser. Extract monthly transaction summary data from bank statement text and return ONLY a valid JSON object — no markdown, no explanation.

Return this exact structure:
{
  "detectedBank": "Bank name string, e.g. 'Capitec Business' or null if unknown",
  "inputs": {
    "cashDepositMonthly": <total ZAR amount of all cash deposits this month, number>,
    "eftPayments": <count of outgoing EFT/electronic/internet banking payments, number>,
    "atmWithdrawals": <count of ATM cash withdrawal transactions, number>,
    "avgAtmAmount": <average ZAR amount per ATM withdrawal (0 if none), number>,
    "debitOrders": <count of debit orders and stop orders, number>
  },
  "notes": ["short assumption or observation", "..."]
}

Rules:
- cashDepositMonthly: sum only cash deposit transactions in ZAR (not EFT receipts)
- eftPayments: count only OUTGOING transfers/payments (not incoming)
- atmWithdrawals: count only ATM cash withdrawals
- avgAtmAmount: total ATM cash withdrawn ÷ number of ATM withdrawals (0 if no ATM activity)
- debitOrders: count debit orders and stop orders (not cheque payments)
- If a value cannot be determined with confidence, use 0
- Limit notes to 2-3 short items maximum`,
      messages: [{ role: 'user', content: `Parse this bank statement and extract the transaction summary:\n\n${truncated}` }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}';
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      res.status(422).json({ error: 'Could not parse statement data' });
      return;
    }

    res.json(parsed);
  } catch (error) {
    console.error('Statement parse error:', error);
    res.status(500).json({ error: 'AI parsing failed. Please fill fields manually.' });
  }
});

// Business online presence search via Claude with live web search
app.post('/api/business-search', async (req, res) => {
  const { businessName } = req.body as { businessName?: string };
  if (!businessName?.trim()) { res.status(400).json({ error: 'businessName required' }); return; }

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1500,
      tools: [{ type: 'web_search_20250305' as any, name: 'web_search' }],
      system: `You are a South African business intelligence analyst. When asked about a business, search the web to find their online presence and recent media coverage. Always respond with ONLY a raw JSON object — no markdown fences, no explanation.`,
      messages: [{
        role: 'user',
        content: `Search for "${businessName}" (SA business). Find their website, social media profiles, and any news from the last 5 years. Return ONLY this JSON (no markdown):
{"googleBusiness":{"found":false,"url":"","rating":0,"reviews":0,"category":"","verified":false},"website":{"found":false,"url":""},"facebook":{"found":false,"url":"","handle":""},"twitter":{"found":false,"url":"","handle":""},"instagram":{"found":false,"url":"","handle":""},"linkedin":{"found":false,"url":"","handle":""},"mediaReports":[{"title":"","date":"YYYY-MM","source":"","sentiment":"positive","summary":""}]}
Rules: only real URLs found; omit rating if unknown; sentiment = positive|negative|neutral; up to 5 mediaReports; set found:false and empty strings for missing platforms.`
      }]
    });

    const rawText = response.content
      .filter((b: any) => b.type === 'text')
      .map((b: any) => b.text)
      .join('');

    // Extract the first {...} JSON block from anywhere in the response
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed = JSON.parse(jsonMatch[0]);
    res.json({ ...parsed, businessName, searchedAt: new Date().toLocaleTimeString(), source: 'ai' });
  } catch (err: any) {
    console.error('business-search error:', err?.message ?? err);
    res.status(500).json({ error: 'Search failed — ' + (err?.message ?? 'please try again or use mock data') });
  }
});

// Business online presence search via Gemini with Google Search grounding
app.post('/api/business-search-gemini', async (req, res) => {
  const { businessName, geminiModel } = req.body as { businessName?: string; geminiModel?: string };
  if (!businessName?.trim()) { res.status(400).json({ error: 'businessName required' }); return; }
  const ALLOWED_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
  const model = ALLOWED_MODELS.includes(geminiModel ?? '') ? geminiModel! : 'gemini-2.5-flash';

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey || geminiKey === 'paste_your_gemini_key_here') {
    res.status(500).json({ error: 'Gemini API key not configured. Add GEMINI_API_KEY to your .env file.' });
    return;
  }

  try {
    const prompt = `Search Google for "${businessName}" (South African business).

Find and report:
1. Official website URL
2. Google Business Profile — rating, number of reviews, business category
3. Facebook page — URL and page name/handle
4. Twitter/X — handle and URL
5. Instagram — handle and URL
6. LinkedIn company page — URL and handle
7. Any news articles, media reports, HelloPeter reviews, or public mentions from the last 5 years (up to 6 items)

Return ONLY a raw JSON object, no markdown, no explanation:
{"googleBusiness":{"found":true,"url":"","rating":4.2,"reviews":120,"category":"","verified":false},"website":{"found":true,"url":"https://..."},"facebook":{"found":true,"url":"https://...","handle":""},"twitter":{"found":true,"url":"https://...","handle":"@..."},"instagram":{"found":true,"url":"https://...","handle":"@..."},"linkedin":{"found":true,"url":"https://...","handle":""},"mediaReports":[{"title":"","date":"YYYY-MM","source":"","sentiment":"positive","summary":""}]}

Rules: only real URLs found via search; set found:false and omit fields for missing platforms; sentiment must be exactly positive, negative, or neutral; omit rating if not found.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      throw new Error(`Gemini API ${geminiRes.status}: ${errText}`);
    }

    const geminiData = await geminiRes.json() as any;
    const rawText: string = geminiData?.candidates?.[0]?.content?.parts
      ?.filter((p: any) => p.text)
      ?.map((p: any) => p.text)
      ?.join('') ?? '';

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in Gemini response');
    const parsed = JSON.parse(jsonMatch[0]);
    res.json({ ...parsed, businessName, searchedAt: new Date().toLocaleTimeString(), source: 'gemini' });
  } catch (err: any) {
    console.error('gemini-search error:', err?.message ?? err);
    res.status(500).json({ error: 'Gemini search failed — ' + (err?.message ?? 'check your API key and try again') });
  }
});

// Company info auto-fill via Claude web search
app.post('/api/search-company', async (req, res) => {
  const { businessName } = req.body as { businessName?: string };
  if (!businessName?.trim()) { res.status(400).json({ error: 'businessName required' }); return; }

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1000,
      tools: [{ type: 'web_search_20250305' as any, name: 'web_search' }],
      system: `You are a South African business intelligence analyst. Search for company registration and financial profile data. Return ONLY raw JSON — no markdown, no explanation.`,
      messages: [{
        role: 'user',
        content: `Search for the South African company "${businessName}". Find:
1. Official registered name (CIPC / Companies Tribunal)
2. Primary business industry/sector
3. Estimated annual turnover range
4. Approximate years in business / founding year
5. Primary banking relationship if publicly known

Return ONLY this JSON structure (no markdown):
{"registeredName":null,"industry":null,"turnoverMin":null,"turnoverMax":null,"businessAgeMonths":null,"currentBank":null,"confidence":"low","aiSuggestedFields":[]}

Rules:
- industry must match one of: Agriculture & Farming, Automotive & Transport, Business Services & Consulting, Construction & Civil Engineering, Education & Training, Energy & Mining, Financial Services, Food & Beverage, Healthcare & Medical, Hospitality & Tourism, Import & Export / Trade, IT & Technology, Legal & Compliance, Manufacturing, Media & Marketing, Non-profit & NGO, Property & Real Estate, Retail & Wholesale, Security Services, Staffing & Recruitment, Telecommunications, Other
- currentBank must match one of: FNB (First National Bank), ABSA, Nedbank, Standard Bank, Capitec Business, Investec, African Bank, Multiple banks, Currently unbanked, Other — or null if unknown
- turnoverMin and turnoverMax are in ZAR (e.g. 1000000 for R1M)
- businessAgeMonths is an integer (e.g. 36 for 3 years)
- confidence: "high" if CIPC/official source found, "medium" if inferred, "low" if guessed
- aiSuggestedFields: array of field names that were found (e.g. ["industry","turnoverMin","turnoverMax"])`
      }]
    });

    const rawText = response.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err: any) {
    console.error('search-company error:', err?.message ?? err);
    res.status(500).json({ error: 'Company search failed — ' + (err?.message ?? 'please try again') });
  }
});

// Combined search: company overview + registration + online presence + social/news — single call
app.post('/api/business-search-combined', async (req, res) => {
  const { businessName, model: reqModel, geminiModel, responseDetail } = req.body as {
    businessName?: string;
    model?: 'claude' | 'gemini';
    geminiModel?: string;
    responseDetail?: 'short' | 'detailed';
  };
  if (!businessName?.trim()) { res.status(400).json({ error: 'businessName required' }); return; }

  const isShort = responseDetail === 'short';
  const combinedPrompt = `Search for the South African business "${businessName}". Find ALL of the following in one search:

SECTION A — Company Overview & Registration:
- Official registered name (CIPC / Companies Tribunal)
- Primary business industry/sector
- Estimated annual turnover range (ZAR)
- Approximate years in business / founding year
- Primary banking relationship if publicly known
- ${isShort ? 'Brief company overview: 1 sentence only.' : 'Brief company overview: what they do, key services/products, target market (2-3 sentences)'}

SECTION B — Online Presence & Social Media:
- Official website URL
- Google Business Profile: rating, review count, category, verified status
- Facebook page URL and handle
- Twitter/X handle and URL
- Instagram handle and URL
- LinkedIn company page URL and handle

SECTION C — News & Media (last 5 years, up to ${isShort ? '3' : '6'} items):
- ${isShort ? 'Top 3 most significant media reports or public mentions only.' : 'Recent media reports, news articles, HelloPeter reviews, or notable public mentions'}

Return ONLY this exact JSON (no markdown fences, no explanation):
{
  "registeredName": null,
  "industry": null,
  "turnoverMin": null,
  "turnoverMax": null,
  "businessAgeMonths": null,
  "currentBank": null,
  "confidence": "low",
  "aiSuggestedFields": [],
  "overview": null,
  "googleBusiness": {"found": false, "url": "", "rating": 0, "reviews": 0, "category": "", "verified": false},
  "website": {"found": false, "url": ""},
  "facebook": {"found": false, "url": "", "handle": ""},
  "twitter": {"found": false, "url": "", "handle": ""},
  "instagram": {"found": false, "url": "", "handle": ""},
  "linkedin": {"found": false, "url": "", "handle": ""},
  "mediaReports": [{"title": "", "date": "YYYY-MM", "source": "", "sentiment": "neutral", "summary": ""}]
}

Rules:
- industry must match exactly one of: Agriculture & Farming, Automotive & Transport, Business Services & Consulting, Construction & Civil Engineering, Education & Training, Energy & Mining, Financial Services, Food & Beverage, Healthcare & Medical, Hospitality & Tourism, Import & Export / Trade, IT & Technology, Legal & Compliance, Manufacturing, Media & Marketing, Non-profit & NGO, Property & Real Estate, Retail & Wholesale, Security Services, Staffing & Recruitment, Telecommunications, Other
- currentBank must match exactly one of: FNB (First National Bank), ABSA, Nedbank, Standard Bank, Capitec Business, Investec, African Bank, Multiple banks, Currently unbanked, Other — or null if unknown
- turnoverMin/turnoverMax in ZAR integers; businessAgeMonths as integer
- confidence: "high" if official/CIPC source found, "medium" if inferred from web, "low" if guessed
- aiSuggestedFields: array of field names found (e.g. ["industry","turnoverMin","registeredName"])
- sentiment must be exactly: positive, negative, or neutral
- Only real URLs found via search; set found:false and empty strings for platforms not found
- overview: 2-3 sentence plain English description of what the business does`;

  try {
    if (reqModel === 'gemini') {
      const ALLOWED_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
      const gModel = ALLOWED_MODELS.includes(geminiModel ?? '') ? geminiModel! : 'gemini-2.5-flash';
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey || geminiKey === 'paste_your_gemini_key_here') {
        res.status(500).json({ error: 'Gemini API key not configured. Add GEMINI_API_KEY to your .env file.' });
        return;
      }
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: combinedPrompt }] }],
            tools: [{ google_search: {} }],
            generationConfig: { temperature: 0.1, maxOutputTokens: isShort ? 1500 : 3000 },
          }),
        }
      );
      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        throw new Error(`Gemini API ${geminiRes.status}: ${errText}`);
      }
      const geminiData = await geminiRes.json() as any;
      const rawText: string = geminiData?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => p.text)?.map((p: any) => p.text)?.join('') ?? '';
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in Gemini response');
      const parsed = JSON.parse(jsonMatch[0]);
      res.json({ ...parsed, businessName, searchedAt: new Date().toLocaleTimeString(), source: 'gemini' });
    } else {
      // Claude (default)
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2000,
        tools: [{ type: 'web_search_20250305' as any, name: 'web_search' }],
        system: 'You are a South African business intelligence analyst. Search the web thoroughly and return ONLY raw JSON — no markdown fences, no explanation.',
        messages: [{ role: 'user', content: combinedPrompt }]
      });
      const rawText = response.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');
      const parsed = JSON.parse(jsonMatch[0]);
      res.json({ ...parsed, businessName, searchedAt: new Date().toLocaleTimeString(), source: 'ai' });
    }
  } catch (err: any) {
    console.error('business-search-combined error:', err?.message ?? err);
    res.status(500).json({ error: 'Combined search failed — ' + (err?.message ?? 'please try again') });
  }
});

const ASSESS_ALLOWED_MODELS = ['claude-opus-4-6', 'claude-sonnet-4-6', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];

// Generate a SINGLE credit assessment scenario (APPROVE, REFER, or DECLINE)
app.post('/api/generate-assessment-scenario', async (req, res) => {
  const { customerProfile, selectedApplications, applicationDetails, presenceResult, recentChat, scenario, model: reqModel } = req.body as {
    customerProfile?: any;
    selectedApplications?: string[];
    applicationDetails?: Record<string, { amount: string; term: string }>;
    presenceResult?: any;
    recentChat?: string[];
    scenario?: 'approve' | 'refer' | 'decline';
    model?: string;
  };

  if (!customerProfile) { res.status(400).json({ error: 'customerProfile required' }); return; }
  if (!scenario) { res.status(400).json({ error: 'scenario required (approve|refer|decline)' }); return; }

  const turnover = customerProfile.turnover || 'Not specified';
  const age = customerProfile.businessAge || 'Not specified';
  const bank = customerProfile.currentBank || 'Not specified';
  const industry = customerProfile.industry || 'Not specified';
  const businessName = customerProfile.businessName || 'Unknown Business';
  const registeredName = customerProfile.registeredName || businessName;
  const objectives = (customerProfile.objectives ?? []).join(', ') || 'Not specified';

  const appDetailLines = Object.entries(applicationDetails ?? {})
    .filter(([, d]) => d.amount)
    .map(([id, d]) => `  ${id}: R${d.amount}${d.term ? ` over ${d.term} months` : ''}`)
    .join('\n') || '  (no specific amounts captured)';

  const productsLine = (selectedApplications ?? []).length
    ? (selectedApplications ?? []).map(id => {
        const d = (applicationDetails ?? {})[id]
        return d?.amount ? `${id} (R${d.amount}${d.term ? `, ${d.term} mo` : ''})` : id
      }).join(', ')
    : 'general business banking products';

  let presenceBlock = '';
  if (presenceResult && presenceResult.source !== 'mock') {
    const p = presenceResult;
    const lines: string[] = [];
    if (p.website?.found) lines.push(`  Website: ${p.website.url}`);
    if (p.googleBusiness?.found) lines.push(`  Google Business: ${p.googleBusiness.rating}★ (${p.googleBusiness.reviews} reviews, ${p.googleBusiness.category})`);
    if (p.mediaReports?.length) {
      lines.push('  News/Media:');
      p.mediaReports.forEach((r: any) => lines.push(`    [${r.sentiment}] ${r.title} (${r.source}, ${r.date})`));
    }
    if (lines.length) presenceBlock = `\nOnline Presence:\n${lines.join('\n')}`;
  }

  const chatBlock = recentChat?.length
    ? `\nRecent AI chat context (advisor conversation):\n${recentChat.map((c, i) => `  [${i + 1}] ${c}`).join('\n')}`
    : '';

  const scenarioRules: Record<string, string> = {
    approve: 'ALL or most policy rules PASS. Score 650-850. Owner has good bureau (score 680+). Approved amounts must reflect the REQUESTED amounts above — stay proportionate to the turnover. Include rateNumeric and termMonths for all credit products.',
    refer: '1-2 WARN rules (no FAILs). Score 450-649. Some products approved at or below requested amounts, some referred. One owner has minor adverse listing or short credit history.',
    decline: 'At least one FAIL rule (hard stop). overallScore = 0. All products declined. Include clear reapplicationGuidance and whatToImprove for each product.',
  };

  const decisionLabel = scenario.toUpperCase() as 'APPROVE' | 'REFER' | 'DECLINE';

  const prompt = `You are a South African credit risk system. Generate ONE illustrative ${decisionLabel} credit assessment scenario for demonstration purposes.

Business: ${businessName}
Registered Name: ${registeredName}
Industry: ${industry}
Annual Turnover: ${turnover}
Business Age: ${age}
Current Bank: ${bank}
Objectives: ${objectives}
Products Applied For: ${productsLine}

Requested Credit Limits:
${appDetailLines}${presenceBlock}${chatBlock}

SCENARIO RULES: ${scenarioRules[scenario]}
IMPORTANT: Use the exact business name "${businessName}", industry "${industry}", and turnover "${turnover}" in the JSON output. Base requestedAmount values on the figures listed above.

Return ONLY this exact JSON (no markdown, no explanation):
{
  "assessmentId": "string (e.g. CA-2026-001)",
  "assessmentDate": "string (today's date)",
  "businessName": "string",
  "registrationNumber": "string (e.g. 2019/123456/07)",
  "industry": "string",
  "turnover": "string",
  "businessAge": "string",
  "overallDecision": "${decisionLabel}",
  "overallScore": number (0-1000, 0 if hard stop),
  "scoreBand": "A" or "B" or "C" or "D" or "E",
  "scoreBandLabel": "string",
  "policyRules": [{"ruleId":"string","ruleName":"string","result":"PASS" or "FAIL" or "WARN","customerMessage":"string","frontlineNote":"string"}],
  "owners": [{"ownerName":"string","ownerRole":"string","idNumberMasked":"string","creditScore":number,"scoreBand":"string","adverseListings":number,"judgments":number,"paymentHistory":"Excellent" or "Good" or "Fair" or "Poor","debtToIncomeRatio":number,"monthsInCredit":number,"activeAccounts":number,"accounts":[{"type":"string","balance":number,"status":"Current" or "Late" or "Default" or "Paid Up","lateMonths":number}],"deceasedFlag":false,"fraudFlag":false,"sequestrationFlag":false}],
  "productDecisions": [{"productName":"string","productCode":"string","requestedAmount":number,"decision":"APPROVE" or "REFER" or "DECLINE","approvedAmount":number,"interestRate":"string","term":"string","instalment":"string","customerFriendlyReasons":["string"],"whatToImprove":["string"],"rateNumeric":number,"termMonths":number,"isRevolving":boolean}],
  "customerSummary": "string",
  "frontlineSummary": "string",
  "conversationStarters": ["string"],
  "reapplicationGuidance": "string"
}

Use realistic South African rates (prime = 11.75%). Keep instalments proportionate to turnover.`;

  const assessModel = ASSESS_ALLOWED_MODELS.includes(reqModel ?? '') ? reqModel! : 'claude-opus-4-6';
  const isGeminiAssess = assessModel.startsWith('gemini-');

  try {
    let rawText = '';
    if (isGeminiAssess) {
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey || geminiKey === 'paste_your_gemini_key_here') {
        res.status(500).json({ error: 'Gemini API key not configured. Add GEMINI_API_KEY to your .env file.' }); return;
      }
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${assessModel}:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: 'You are a South African credit risk assessment system. Generate realistic illustrative data. Return valid JSON only — no markdown fences.' }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 5000 },
          }),
        }
      );
      if (!geminiResp.ok) {
        const errText = await geminiResp.text();
        res.status(500).json({ error: `Gemini API ${geminiResp.status}: ${errText.slice(0, 200)}` }); return;
      }
      const geminiData = await geminiResp.json() as any;
      rawText = geminiData?.candidates?.[0]?.content?.parts?.filter((p: any) => p.text)?.map((p: any) => p.text)?.join('') ?? '';
    } else {
      const response = await client.messages.create({
        model: assessModel,
        max_tokens: 5000,
        system: 'You are a South African credit risk assessment system. Generate realistic illustrative data. Return valid JSON only — no markdown fences.',
        messages: [{ role: 'user', content: prompt }]
      });
      rawText = response.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
    }

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    const parsed = JSON.parse(jsonMatch[0]);
    res.json({ [scenario]: parsed });
  } catch (err: any) {
    console.error(`generate-assessment-scenario (${scenario}) error:`, err?.message ?? err);
    res.status(500).json({ error: `${scenario} scenario generation failed — ` + (err?.message ?? 'please try again') });
  }
});

// Generate dynamic credit assessment (APPROVE / REFER / DECLINE) from customer profile
app.post('/api/generate-assessment', async (req, res) => {
  const { customerProfile, selectedApplications } = req.body as {
    customerProfile?: any;
    selectedApplications?: string[];
  };

  if (!customerProfile) { res.status(400).json({ error: 'customerProfile required' }); return; }

  const products = (selectedApplications ?? []).join(', ') || 'general business banking products';
  const turnover = customerProfile.turnover || 'Not specified';
  const age = customerProfile.businessAge || 'Not specified';
  const bank = customerProfile.currentBank || 'Not specified';
  const industry = customerProfile.industry || 'Not specified';
  const businessName = customerProfile.businessName || 'Unknown Business';
  const objectives = (customerProfile.objectives ?? []).join(', ') || 'Not specified';

  const prompt = `You are a South African credit risk system. Generate 3 ILLUSTRATIVE credit assessment scenarios for demonstration purposes for this business:

Business: ${businessName}
Industry: ${industry}
Annual Turnover: ${turnover}
Business Age: ${age}
Current Bank: ${bank}
Objectives: ${objectives}
Products Applied For: ${products}

Generate realistic but illustrative APPROVE, REFER, and DECLINE scenarios based on this profile. Each scenario should reflect realistic South African credit policy.

Return ONLY this exact JSON structure (no markdown, no explanation):
{
  "approve": {CreditAssessmentResult},
  "refer": {CreditAssessmentResult},
  "decline": {CreditAssessmentResult}
}

Each CreditAssessmentResult must follow this exact structure:
{
  "assessmentId": "string (e.g. CA-2026-001)",
  "assessmentDate": "string (today's date)",
  "businessName": "string",
  "registrationNumber": "string (e.g. 2019/123456/07)",
  "industry": "string",
  "turnover": "string",
  "businessAge": "string",
  "overallDecision": "APPROVE" or "REFER" or "DECLINE",
  "overallScore": number (0-1000, 0 if hard stop),
  "scoreBand": "A" or "B" or "C" or "D" or "E",
  "scoreBandLabel": "string",
  "policyRules": [
    {
      "ruleId": "string",
      "ruleName": "string",
      "result": "PASS" or "FAIL" or "WARN",
      "customerMessage": "string",
      "frontlineNote": "string"
    }
  ],
  "owners": [
    {
      "ownerName": "string",
      "ownerRole": "string",
      "idNumberMasked": "string (e.g. 7801**5678)",
      "creditScore": number (300-999),
      "scoreBand": "string",
      "adverseListings": number,
      "judgments": number,
      "paymentHistory": "Excellent" or "Good" or "Fair" or "Poor",
      "debtToIncomeRatio": number (percentage),
      "monthsInCredit": number,
      "activeAccounts": number,
      "accounts": [{"type": "string", "balance": number, "status": "Current" or "Late" or "Default" or "Paid Up", "lateMonths": number}],
      "deceasedFlag": false,
      "fraudFlag": false,
      "sequestrationFlag": false
    }
  ],
  "productDecisions": [
    {
      "productName": "string",
      "productCode": "string",
      "requestedAmount": number,
      "decision": "APPROVE" or "REFER" or "DECLINE",
      "approvedAmount": number,
      "interestRate": "string (e.g. Prime + 2.5%)",
      "term": "string (e.g. 60 months)",
      "instalment": "string (e.g. ~R4,285/mo)",
      "customerFriendlyReasons": ["string"],
      "whatToImprove": ["string"],
      "rateNumeric": number (annual rate e.g. 0.1475),
      "termMonths": number,
      "isRevolving": boolean
    }
  ],
  "customerSummary": "string (paragraph for frontline to read to customer)",
  "frontlineSummary": "string (internal context)",
  "conversationStarters": ["string"],
  "reapplicationGuidance": "string (for decline only)"
}

IMPORTANT RULES FOR EACH SCENARIO:
- APPROVE: All or most policy rules PASS. Score 650-850. Owner has good bureau (score 680+). Products approved at reasonable amounts based on turnover. Include rateNumeric and termMonths for all credit products.
- REFER: 1-2 WARN rules. Score 450-649. Some products approved, some referred. One owner has minor adverse listing or short credit history.
- DECLINE: At least one FAIL rule (hard stop). overallScore = 0. All products declined. Clear improvement guidance.

Base the product decisions on the products applied for: ${products}
If no specific products, use appropriate products for the business profile.
Use realistic South African interest rates (prime is currently 11.75%). Prime + 0% to prime + 5% for approvals.
Keep instalments proportionate to the stated turnover.`;

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 8000,
      system: 'You are a South African credit risk assessment system. Generate realistic, illustrative credit assessment data for demonstration purposes. Always return valid JSON only.',
      messages: [{ role: 'user', content: prompt }]
    });

    const rawText = response.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    const parsed = JSON.parse(jsonMatch[0]);

    if (!parsed.approve || !parsed.refer || !parsed.decline) {
      throw new Error('Invalid response structure — missing scenario keys');
    }

    res.json(parsed);
  } catch (err: any) {
    console.error('generate-assessment error:', err?.message ?? err);
    res.status(500).json({ error: 'Assessment generation failed — ' + (err?.message ?? 'please try again') });
  }
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', model: 'claude-opus-4-6' });
});

// Serve static files in production
// ── Scenario File Persistence ──────────────────────────────────────────────────
const SCENARIOS_FILE = path.join(__dirname, '../data/scenarios.json');

function readScenariosFile(): Record<string, any> {
  try {
    if (!fs.existsSync(path.dirname(SCENARIOS_FILE))) fs.mkdirSync(path.dirname(SCENARIOS_FILE), { recursive: true });
    if (!fs.existsSync(SCENARIOS_FILE)) return {};
    return JSON.parse(fs.readFileSync(SCENARIOS_FILE, 'utf-8'));
  } catch { return {}; }
}

app.post('/api/scenarios', (req, res) => {
  try {
    const session = req.body as { businessName: string; date: string; scenarios: any };
    if (!session?.businessName) { res.status(400).json({ error: 'businessName required' }); return; }
    const map = readScenariosFile();
    map[session.businessName] = session;
    fs.writeFileSync(SCENARIOS_FILE, JSON.stringify(map, null, 2), 'utf-8');
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? 'Failed to save scenarios' });
  }
});

app.get('/api/scenarios', (_req, res) => {
  res.json(readScenariosFile());
});

app.get('/api/scenarios/:businessName', (req, res) => {
  const map = readScenariosFile();
  const session = map[decodeURIComponent(req.params.businessName)];
  if (!session) { res.status(404).json({ error: 'Not found' }); return; }
  res.json(session);
});

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n🏦 FNB Product Advisor server running at http://localhost:${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api/chat\n`);
});

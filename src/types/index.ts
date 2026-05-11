export interface ProductDetail {
  initialLimit: string
  currentBalance: string
  startDate: string
  originalTerm: string
  remainingTerm: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface QuickPrompt {
  label: string
  icon: string
  prompt: string
}

export interface IntakeData {
  // Business overview
  businessName: string           // new field — business name input
  industry: string               // new field — selected industry
  turnoverRaw: number            // numeric value in rands (from slider)
  turnover: string               // display string e.g. "R5.2M"
  businessAgeMonths: number      // numeric months (from slider)
  businessAge: string            // display string e.g. "36 months (3 years)"
  currentBank: string

  // Current products
  currentProducts: string[]
  productDetails: Record<string, ProductDetail>  // key = product id

  // Objectives
  objectives: string[]
  buyAssetTypes: string[]
  desiredAmounts: Record<string, string>  // key = objective id, value = desired amount string
  dayToDayDetail: string
  otherObjective: string

  // Legacy (keep for backward compat, no longer used in form)
  creditLines: string

  // New optional fields for company info auto-fill
  registeredName?: string
  aiSuggestedFields?: string[]
}

export interface ApplicationItem {
  id: string
  label: string
  category: string
  icon: string
  recommended: boolean
  selected: boolean
}

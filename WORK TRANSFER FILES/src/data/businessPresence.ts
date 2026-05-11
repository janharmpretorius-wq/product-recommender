// ─── Business Online Presence — Mock Data ────────────────────────────────────
// Used by the "Mock Data" button on the intake form.
// The "Search via Claude AI" button calls /api/business-search instead.

export type Sentiment = 'positive' | 'negative' | 'neutral'

export interface SocialProfile {
  found: boolean
  url?: string
  handle?: string
  verified?: boolean
}

export interface GoogleProfile extends SocialProfile {
  rating?: number      // 1.0–5.0
  reviews?: number
  category?: string
}

export interface MediaReport {
  title: string
  date: string         // 'YYYY-MM'
  source: string
  sentiment: Sentiment
  summary: string
}

export interface BusinessPresenceResult {
  businessName: string
  googleBusiness: GoogleProfile
  website: SocialProfile
  facebook: SocialProfile
  twitter: SocialProfile
  instagram: SocialProfile
  linkedin: SocialProfile
  mediaReports: MediaReport[]
  searchedAt: string
  source: 'mock' | 'ai' | 'gemini'
}

// ─── Mock entries — keyed by business name ────────────────────────────────────
const MOCK_PRESENCE: Record<string, Omit<BusinessPresenceResult, 'businessName' | 'searchedAt' | 'source'>> = {

  "Thabo's Hardware & Tools CC": {
    googleBusiness: { found: true, url: 'https://g.co/thaboshardware', rating: 4.3, reviews: 87, category: 'Hardware Store', verified: true },
    website:   { found: true,  url: 'https://thaboshardware.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/thaboshardware', handle: 'thaboshardware', verified: false },
    twitter:   { found: false },
    instagram: { found: true,  handle: 'thabos_hardware', url: 'https://instagram.com/thabos_hardware', verified: false },
    linkedin:  { found: false },
    mediaReports: [
      { title: "Soweto hardware store wins SMME Excellence Award", date: '2024-09', source: 'Soweto Urban', sentiment: 'positive', summary: "Thabo's Hardware & Tools CC was recognised at the 2024 Soweto SMME Awards for outstanding contribution to the local construction sector." },
      { title: "Local hardware suppliers see 20% growth amid housing boom", date: '2023-06', source: 'BusinessDay', sentiment: 'positive', summary: 'Several Soweto-based hardware retailers, including Thabo\'s Hardware, reported strong sales growth driven by government housing development projects.' },
    ],
  },

  'Sunrise Fresh Produce (Pty) Ltd': {
    googleBusiness: { found: true, url: 'https://g.co/sunrisefresh', rating: 4.6, reviews: 142, category: 'Wholesale Grocer', verified: true },
    website:   { found: true,  url: 'https://sunrisefreshproduce.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/sunrisefreshproduce', handle: 'sunrisefreshproduce', verified: false },
    twitter:   { found: false },
    instagram: { found: true,  handle: 'sunrisefreshsa', url: 'https://instagram.com/sunrisefreshsa', verified: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/sunrise-fresh-produce', handle: 'sunrise-fresh-produce' },
    mediaReports: [
      { title: "Gauteng fresh produce suppliers ramp up capacity for informal markets", date: '2025-01', source: 'Farmer\'s Weekly', sentiment: 'positive', summary: 'Sunrise Fresh Produce is among several Gauteng suppliers expanding cold-chain capacity to service township informal traders.' },
      { title: "Food safety inspections flag 3 Johannesburg wholesalers", date: '2023-11', source: 'Health24', sentiment: 'negative', summary: 'A routine DAFF inspection flagged minor labelling non-compliance at several Johannesburg fresh produce wholesalers. Sunrise Fresh Produce received a compliance notice that was subsequently resolved.' },
    ],
  },

  "Nomsa's Fashion Boutique CC": {
    googleBusiness: { found: true, url: 'https://g.co/nomsafashion', rating: 4.8, reviews: 312, category: 'Clothing Boutique', verified: true },
    website:   { found: true,  url: 'https://nomsafashion.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/NomsaFashionBoutique', handle: 'NomsaFashionBoutique', verified: true },
    twitter:   { found: true,  handle: '@nomsafashionsa', url: 'https://twitter.com/nomsafashionsa' },
    instagram: { found: true,  handle: 'nomsa.fashion', url: 'https://instagram.com/nomsa.fashion', verified: true },
    linkedin:  { found: false },
    mediaReports: [
      { title: "Cape Town boutique designer Nomsa Dlamini featured in Elle SA", date: '2024-03', source: 'Elle South Africa', sentiment: 'positive', summary: 'Nomsa Dlamini\'s eponymous boutique was featured in Elle SA\'s "10 Independent Fashion Labels to Watch" feature for Spring 2024.' },
      { title: "Business Rescue proceedings filed for Cape Town fashion retailer", date: '2026-01', source: 'Cape Argus', sentiment: 'negative', summary: 'Nomsa\'s Fashion Boutique CC entered Business Rescue in January 2026, citing post-pandemic retail pressures and rising import costs.' },
    ],
  },

  'TechStart Solutions (Pty) Ltd': {
    googleBusiness: { found: false },
    website:   { found: true,  url: 'https://techstartsolutions.co.za' },
    facebook:  { found: false },
    twitter:   { found: true,  handle: '@techstartsa', url: 'https://twitter.com/techstartsa' },
    instagram: { found: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/techstart-solutions', handle: 'techstart-solutions' },
    mediaReports: [],
  },

  'Metro Property Holdings CC': {
    googleBusiness: { found: true, url: 'https://g.co/metroproperty', rating: 3.9, reviews: 28, category: 'Property Management', verified: false },
    website:   { found: true,  url: 'https://metropropertyholdings.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/metropropertysa', handle: 'metropropertysa', verified: false },
    twitter:   { found: false },
    instagram: { found: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/metro-property-holdings', handle: 'metro-property-holdings' },
    mediaReports: [
      { title: "Johannesburg property market attracts smaller portfolio investors", date: '2024-07', source: 'Property24', sentiment: 'positive', summary: 'Smaller property holding companies like Metro Property Holdings are capitalising on distressed commercial real estate sales in Johannesburg\'s CBD.' },
      { title: "Disputes between tenants and landlords rise in Gauteng commercial sector", date: '2023-04', source: 'Moneyweb', sentiment: 'negative', summary: 'Metro Property Holdings was mentioned in a rental dispute case at the Johannesburg Commercial Rental Tribunal — matter was resolved out of court.' },
    ],
  },

  'African Spice Trading (Pty) Ltd': {
    googleBusiness: { found: true, url: 'https://g.co/africanspicetrading', rating: 4.7, reviews: 203, category: 'Wholesale Food Importer', verified: true },
    website:   { found: true,  url: 'https://africanspicetrading.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/AfricanSpiceTradingSA', handle: 'AfricanSpiceTradingSA', verified: true },
    twitter:   { found: true,  handle: '@africanspicesa', url: 'https://twitter.com/africanspicesa', verified: false },
    instagram: { found: true,  handle: 'africanspice.trading', url: 'https://instagram.com/africanspice.trading', verified: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/african-spice-trading', handle: 'african-spice-trading' },
    mediaReports: [
      { title: "SA spice importers benefit from weaker rand and growing restaurant sector", date: '2025-02', source: 'BusinessDay', sentiment: 'positive', summary: 'African Spice Trading cited as one of several importers benefiting from the growing demand for authentic ingredients in SA\'s expanding restaurant and hospitality sector.' },
      { title: "Top female entrepreneurs in SA food & beverage sector", date: '2024-08', source: 'Forbes Africa', sentiment: 'positive', summary: 'Yasmin Moosa, founder of African Spice Trading, was profiled in Forbes Africa\'s annual list of top female entrepreneurs in the food and beverage sector.' },
    ],
  },

  'Bright Future Academy CC': {
    googleBusiness: { found: true, url: 'https://g.co/brightfutureacademy', rating: 4.1, reviews: 56, category: 'Private College', verified: false },
    website:   { found: true,  url: 'https://brightfutureacademy.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/BrightFutureAcademySA', handle: 'BrightFutureAcademySA', verified: false },
    twitter:   { found: false },
    instagram: { found: true,  handle: 'brightfuture.academy', url: 'https://instagram.com/brightfuture.academy', verified: false },
    linkedin:  { found: false },
    mediaReports: [
      { title: "Gauteng private education sector sees steady demand despite economic pressure", date: '2024-05', source: 'The Citizen', sentiment: 'positive', summary: 'Bright Future Academy and other Gauteng private colleges report stable enrolment numbers despite broader economic pressure on household income.' },
    ],
  },

  'Cape Coast Construction CC': {
    googleBusiness: { found: true, url: 'https://g.co/capecoastconstruction', rating: 4.0, reviews: 41, category: 'Construction Company', verified: false },
    website:   { found: true,  url: 'https://capecoastconstruction.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/CapeCoastConstruction', handle: 'CapeCoastConstruction', verified: false },
    twitter:   { found: false },
    instagram: { found: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/cape-coast-construction', handle: 'cape-coast-construction' },
    mediaReports: [
      { title: "Western Cape infrastructure boom drives demand for smaller contractors", date: '2025-03', source: 'Cape Times', sentiment: 'positive', summary: 'Cape Coast Construction was awarded a R12M subcontract for a Western Cape government housing project, part of the Western Cape\'s infrastructure acceleration programme.' },
      { title: "Construction sector faces skills shortage and material cost pressures", date: '2024-02', source: 'Engineering News', sentiment: 'negative', summary: 'Industry reports flag rising input costs and a shortage of skilled artisans as key risks for smaller construction firms in the Western Cape.' },
    ],
  },

  'Limpopo Logistics (Pty) Ltd': {
    googleBusiness: { found: true, url: 'https://g.co/limpopologistics', rating: 4.5, reviews: 119, category: 'Freight & Logistics', verified: true },
    website:   { found: true,  url: 'https://limpopologistics.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/LimpopoLogisticsSA', handle: 'LimpopoLogisticsSA', verified: false },
    twitter:   { found: false },
    instagram: { found: false },
    linkedin:  { found: true,  url: 'https://linkedin.com/company/limpopo-logistics', handle: 'limpopo-logistics' },
    mediaReports: [
      { title: "Limpopo logistics firms benefit from platinum mining supply chain growth", date: '2025-01', source: 'Mining Weekly', sentiment: 'positive', summary: 'Limpopo Logistics is among regional transport operators benefiting from expanded supply chain contracts with platinum mining operations in the Limpopo province.' },
      { title: "Road freight sector disputes over toll pricing continue", date: '2024-09', source: 'Trucking SA', sentiment: 'neutral', summary: 'The ongoing debate over N1 toll pricing continues to affect operating costs for Limpopo-based logistics operators, though no individual companies were cited.' },
    ],
  },

  'Rainbow Retail Group CC': {
    googleBusiness: { found: true, url: 'https://g.co/rainbowretailgroup', rating: 3.7, reviews: 94, category: 'Retail Chain', verified: false },
    website:   { found: true,  url: 'https://rainbowretail.co.za' },
    facebook:  { found: true,  url: 'https://facebook.com/RainbowRetailSA', handle: 'RainbowRetailSA', verified: false },
    twitter:   { found: false },
    instagram: { found: true,  handle: 'rainbowretailsa', url: 'https://instagram.com/rainbowretailsa', verified: false },
    linkedin:  { found: false },
    mediaReports: [
      { title: "Gauteng retail group expands into Soweto township market", date: '2024-11', source: 'Retail Brief Africa', sentiment: 'positive', summary: 'Rainbow Retail Group opened two new outlets in Soweto in November 2024 as part of its township retail expansion strategy.' },
      { title: "Consumer complaints spike at Rainbow Retail locations", date: '2023-08', source: 'HelloPeter Report', sentiment: 'negative', summary: 'Consumer feedback platform HelloPeter recorded a spike in complaints against Rainbow Retail Group stores in Q3 2023, primarily relating to returns policy and product quality.' },
    ],
  },
}

// ─── Generic fallback for unknown businesses ──────────────────────────────────
const FALLBACK: Omit<BusinessPresenceResult, 'businessName' | 'searchedAt' | 'source'> = {
  googleBusiness: { found: false },
  website:   { found: false },
  facebook:  { found: false },
  twitter:   { found: false },
  instagram: { found: false },
  linkedin:  { found: false },
  mediaReports: [],
}

export function getMockPresence(businessName: string): BusinessPresenceResult {
  const key = Object.keys(MOCK_PRESENCE).find(k => k.toLowerCase() === businessName.toLowerCase())
  const data = key ? MOCK_PRESENCE[key] : FALLBACK
  return { ...data, businessName, searchedAt: new Date().toLocaleTimeString(), source: 'mock' }
}

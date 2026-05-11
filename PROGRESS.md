# Session Handoff — 2026-04-09

## Completed
- `src/data/creditScorecard.ts` — NEW: 10 mock scenarios, full interfaces (PolicyRule, OwnerBureau, ProductDecision, CreditAssessmentResult), utility fns; added `rateNumeric`, `termMonths`, `isRevolving` to ProductDecision
- `src/App.tsx` — NEW: `CreditAssessmentModal` (3-tab, inline chat side panel), `calcCreditInstalment()`, `exportJudgementalProposal()`; amber header button `.header-btn-credit`; affordability reallocation sliders in Decision Results tab; Application tab shows customer detail + owners + products applied
- `src/index.css` — NEW: `.ca-*` namespace (credit assessment), `.ca-cust-*` (customer detail), `.ca-alloc-*` (reallocation sliders); `.ca-decision-footer` updated for multi-button layout
- `CLAUDE.md` — updated with credit assessment section, new file sizes, new components

## In Progress
- Nothing half-finished. All features verified in preview (build clean ✓).

## Next Steps
1. Build **Business Online Presence Search** feature on the intake form home screen:
   - Button next to Business Name field: "Search Online Presence"
   - Calls a backend endpoint or web search to look up the business name
   - Returns: Google Business Card (yes/no), Website (yes/no + URL), Facebook (yes/no), Twitter/X (yes/no + handle), Instagram (yes/no + handle)
   - Media section: positive/negative news mentions over last 5 years
   - User has agreed to **discuss approach first** before building — need to settle on mock vs live search vs Claude web tool

## Notes
- `calcInstalment` already exists in the AffordabilityCalculator — new credit version is `calcCreditInstalment` to avoid name clash
- Credit assessment is fully client-side (mock). Real API swap = one line in `runAssessment()` inside `CreditAssessmentModal`
- Judgemental export button only renders when `overallDecision === 'REFER'`
- Preview MCP screenshot tool times out — use `preview_snapshot` or `preview_eval` for verification; screenshots work when server is warmed up
- Build chunk size warning (>500KB) is expected — not an error

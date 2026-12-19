export const EXPLAIN_DISCLAIMER =
  "FOINWI explanations are educational only. They describe how calculator results relate to your inputs — not financial, investment, tax, loan, or legal advice.";

export const CALCULATOR_EXPLAINS = {
  "/sip-calculator": {
    whyGenerated:
      "This result shows the projected future value of investing a fixed amount at the beginning of every month. The monthly rate is the annual assumed rate divided by 12, and returns compound monthly. The formula treats each SIP instalment as a separate growing stream. The result is an illustration, not an assured return. A calculator that uses an effective monthly rate can produce a different result.",
    keyInputs: [
      "Monthly investment amount — directly scales the final corpus",
      "Expected annual return — small changes compound significantly over long tenures",
      "Investment tenure — longer periods allow more instalments and more compounding",
    ],
    ifInputsChange: [
      "Higher monthly SIP → corpus rises roughly in proportion to the amount invested",
      "Higher return assumption → corpus grows faster, especially over 10+ years",
      "Longer tenure → more contributions and more time for compounding",
      "Lower return or shorter tenure → projected value falls; actual markets vary",
    ],
    beginnerMistakes: [
      "Assuming the same return every year — real returns fluctuate",
      "Ignoring inflation when judging whether the corpus is enough",
      "Stopping SIP during market dips and missing lower average purchase prices",
      "Comparing SIP projection to a lumpsum without matching the total amount invested",
    ],
    relatedCalculators: ["/lumpsum-calculator", "/advanced-investment-calculator", "/cagr-calculator", "/goal-planner", "/inflation-calculator"],
    relatedLessons: ["mutual-funds-sip", "investing-fundamentals"],
    relatedMissions: ["build-wealth", "retirement-planning"],
  },
  "/emi-calculator": {
    whyGenerated:
      "The EMI is calculated so that equal monthly payments over the loan tenure fully repay principal plus interest. Early payments include more interest; later payments include more principal.",
    keyInputs: [
      "Loan amount — larger principal means higher EMI",
      "Annual interest rate — rate has a strong effect on EMI and total interest",
      "Loan tenure — longer tenure lowers EMI but increases total interest paid",
    ],
    ifInputsChange: [
      "Higher loan amount → EMI increases",
      "Higher interest rate → EMI and total interest both rise",
      "Longer tenure → EMI falls but total interest often rises",
      "Shorter tenure → EMI rises but total interest usually falls",
    ],
    beginnerMistakes: [
      "Choosing the longest tenure only to lower EMI without checking total interest",
      "Comparing loans using EMI alone instead of total cost",
      "Forgetting processing fees, insurance, and other charges",
      "Not stress-testing EMI if rates rise on floating loans",
    ],
    relatedCalculators: ["/loan-prepayment-calculator", "/home-loan-eligibility-calculator"],
    relatedLessons: ["loans-emi"],
    relatedMissions: ["buy-dream-home", "become-debt-free", "buy-your-car"],
  },
  "/fd-calculator": {
    whyGenerated:
      "This estimates cumulative maturity value by reinvesting interest on a fixed deposit for the chosen tenure and compounding frequency.",
    keyInputs: [
      "Deposit amount — scales maturity value linearly at a given rate",
      "Interest rate — a higher selected annual rate increases the illustration",
      "Tenure and compounding frequency — longer tenure and more frequent compounding help growth",
    ],
    ifInputsChange: [
      "Higher deposit → higher maturity",
      "Higher rate → faster growth over the same period",
      "Quarterly compounding typically yields slightly more than annual",
      "Shorter tenure → less interest earned overall",
    ],
    beginnerMistakes: [
      "Ignoring tax on FD interest for your slab",
      "Comparing FD returns to equity without considering risk differences",
      "Not checking premature withdrawal penalties",
      "Assuming today's FD rates will stay unchanged for years",
    ],
    relatedCalculators: ["/rd-calculator", "/compound-interest-calculator", "/inflation-calculator"],
    relatedLessons: ["saving-budgeting", "investing-fundamentals"],
    relatedMissions: ["build-wealth"],
  },
  "/ppf-calculator": {
    whyGenerated:
      "This is an educational PPF accumulation estimate using an annual contribution assumed deposited on or before 5 April of each financial year and a constant illustrative interest-rate assumption. It is not an official PPF passbook, an exact statutory maturity calculation, or tax advice.",
    keyInputs: [
      "Annual contribution — ₹500 to ₹1,50,000 in multiples of ₹50; the ₹1.5 lakh annual limit can include own-account and minor-account deposits where applicable",
      "Illustrative interest rate assumption — 7.1% remains the illustrative rate for 1 October–31 December 2026, because small-savings rates were left unchanged from 1 July–30 September 2026, and is applied unchanged only for illustration",
      "Contribution years — this estimate models 15 contribution years as the standard scenario, which is not the same as statutory PPF maturity",
    ],
    ifInputsChange: [
      "A higher annual contribution typically increases the estimated PPF balance under the stated assumptions",
      "A higher illustrative rate typically increases the estimated PPF balance; Government-notified PPF rates can change, including quarter by quarter",
      "Depositing after 5 April is not modelled here and can reduce interest earned under official PPF rules",
    ],
    beginnerMistakes: [
      "Treating the estimated PPF balance as an exact amount that will be paid",
      "Assuming today's 7.1% rate will apply unchanged for 15 years",
      "Treating PPF interest as if it is added to the balance every month",
      "Treating 15 contribution years as 15 calendar years from the opening date",
      "Assuming this calculator estimates tax benefits or an 80C deduction for every visitor",
    ],
    relatedCalculators: ["/fd-calculator", "/goal-planner", "/retirement-calculator"],
    relatedLessons: ["income-tax-basics", "retirement-planning"],
    relatedMissions: ["save-tax", "retirement-planning"],
  },
  "/retirement-calculator": {
    whyGenerated:
      "Under the assumptions entered, this illustration inflates current monthly expenses to retirement, then estimates a retirement-age corpus by modelling beginning-of-month withdrawals over the selected retirement years, with retirement-period inflation and post-retirement growth. Current retirement savings are grown to retirement with annual compounding only. Any illustrative monthly contribution is calculated separately to bridge a remaining funding gap.",
    keyInputs: [
      "Current monthly expenses — inflated to retirement using the pre-retirement inflation assumption",
      "Illustrated years in retirement — visitor-selected duration for the monthly withdrawal model",
      "Illustrative inflation and return assumptions before and during retirement",
      "Current retirement savings — grown to retirement with annual compounding; monthly contributions are not included in that projection",
    ],
    ifInputsChange: [
      "Higher pre-retirement inflation → higher modelled monthly expense at retirement",
      "Longer illustrated retirement years → typically a larger illustrative corpus",
      "Higher post-retirement return assumption → typically a smaller illustrative corpus",
      "Larger current savings → a smaller illustrative funding gap, or an illustrative surplus",
    ],
    beginnerMistakes: [
      "Treating the 25× simple comparison as the primary corpus estimate",
      "Assuming the projected value of current savings already includes future monthly contributions",
      "Using today's expenses without an inflation assumption",
      "Treating the illustration as a prediction rather than an educational estimate",
    ],
    relatedCalculators: ["/nps-calculator", "/epf-calculator", "/swp-calculator", "/inflation-calculator"],
    relatedLessons: ["retirement-planning"],
    relatedMissions: ["retirement-planning"],
  },
  "/goal-planner": {
    whyGenerated:
      "The planner compounds current savings and monthly SIP contributions at the same monthly rate, then compares the projected value to your target goal amount at the chosen horizon. Monthly contributions are assumed at the beginning of each month.",
    keyInputs: [
      "Target goal amount — defines the finish line",
      "Monthly SIP and current savings — drive the projected corpus",
      "Expected return and time horizon — determine compounding effect",
    ],
    ifInputsChange: [
      "Higher goal → larger gap if savings stay the same",
      "Higher SIP → closes the gap faster",
      "Longer horizon → more time to compound but goal may also need inflation adjustment separately",
      "Lower return → projected value falls",
    ],
    beginnerMistakes: [
      "Setting a goal without a timeline",
      "Not revisiting the plan after salary changes",
      "Ignoring inflation on long-term goals like education or home",
      "Stopping SIP when markets fall temporarily",
    ],
    relatedCalculators: ["/sip-calculator", "/inflation-calculator", "/lumpsum-calculator"],
    relatedLessons: ["money-basics", "mutual-funds-sip"],
    relatedMissions: ["build-wealth", "child-education", "buy-dream-home"],
  },
  "/cagr-calculator": {
    whyGenerated:
      "CAGR smooths an investment's growth into one annualised percentage between a starting value and ending value over the selected number of years.",
    keyInputs: [
      "Beginning value and ending value — define total growth",
      "Number of years — longer periods with same total return mean lower CAGR",
    ],
    ifInputsChange: [
      "Higher ending value → higher CAGR",
      "Longer time with same absolute gain → lower CAGR",
      "Volatile paths with the same start and end can show the same CAGR as steady growth",
    ],
    beginnerMistakes: [
      "Expecting the same CAGR every future year",
      "Using CAGR from a short bull period to plan decades ahead",
      "Ignoring fees and taxes when comparing investments",
      "Confusing CAGR with average simple returns",
    ],
    relatedCalculators: ["/sip-calculator", "/lumpsum-calculator", "/compound-interest-calculator"],
    relatedLessons: ["mutual-funds-sip", "investing-fundamentals"],
    relatedMissions: ["build-wealth"],
  },
  "/lumpsum-calculator": {
    whyGenerated:
      "This projects how a one-time investment grows with compound interest at the stated annual return over the selected period.",
    keyInputs: [
      "Investment amount — starting principal",
      "Expected annual return — drives compounding speed",
      "Investment period — more years allow more compounding",
    ],
    ifInputsChange: [
      "Larger lumpsum → proportionally larger maturity value",
      "Higher return → faster growth",
      "Longer period → significantly higher outcome due to compounding",
    ],
    beginnerMistakes: [
      "Investing a lumpsum without an emergency fund first",
      "Comparing lumpsum results to SIP without equal total cash flow",
      "Assuming fixed returns in volatile assets",
      "Ignoring entry timing risk in equity lumpsum",
    ],
    relatedCalculators: ["/sip-calculator", "/advanced-investment-calculator", "/cagr-calculator", "/goal-planner"],
    relatedLessons: ["mutual-funds-sip", "investing-fundamentals"],
    relatedMissions: ["build-wealth"],
  },
  "/rd-calculator": {
    whyGenerated:
      "This simplified RD estimate uses equal monthly deposits made at the beginning of each month and compounds them monthly for the selected tenure. Actual bank maturity may differ.",
    keyInputs: [
      "Monthly deposit — each instalment adds to the corpus",
      "Interest rate — selected annual rate used in this monthly-compounding estimate",
      "Tenure — number of months deposits continue",
    ],
    ifInputsChange: [
      "Higher monthly deposit → higher maturity",
      "Higher rate → more interest earned",
      "Longer tenure → more deposits and more compounding",
    ],
    beginnerMistakes: [
      "Assuming all banks use the same compounding or deposit-date rules",
      "Comparing RD to equity without risk context",
      "Ignoring TDS/tax, missed-instalment terms, penalties, or premature-closure rules",
      "Choosing tenure without matching the goal date",
    ],
    relatedCalculators: ["/fd-calculator", "/goal-planner", "/sip-calculator"],
    relatedLessons: ["saving-budgeting"],
    relatedMissions: ["build-wealth"],
  },
  "/swp-calculator": {
    whyGenerated:
      "SWP applies the selected monthly return to the corpus before each withdrawal, limits the final withdrawal to the available balance, and shows whether the corpus lasts through the selected tenure.",
    keyInputs: [
      "Starting corpus — pool available for withdrawals",
      "Monthly withdrawal — cash taken out each month",
      "Expected return — growth on the remaining balance",
      "Withdrawal period — duration of the SWP plan",
    ],
    ifInputsChange: [
      "Higher withdrawals → corpus depletes faster",
      "Higher return → may sustain withdrawals longer",
      "Larger starting corpus → supports higher or longer withdrawals",
    ],
    beginnerMistakes: [
      "Setting withdrawals too high for the corpus size",
      "Ignoring inflation on post-retirement expenses",
      "Assuming fixed returns during withdrawal years",
      "Not keeping an emergency buffer outside the SWP corpus",
    ],
    relatedCalculators: ["/retirement-calculator", "/nps-calculator", "/inflation-calculator"],
    relatedLessons: ["retirement-planning"],
    relatedMissions: ["retirement-planning"],
  },
  "/inflation-calculator": {
    whyGenerated:
      "Future cost is calculated by growing today's amount at the selected inflation rate over the selected years. It is a nominal future-cost estimate, not a purchasing-power calculation.",
    keyInputs: [
      "Current amount — today's price or expense",
      "Inflation rate — annual price rise assumption",
      "Number of years — how long inflation compounds",
    ],
    ifInputsChange: [
      "Higher inflation → much higher future cost over long periods",
      "Longer horizon → greater gap between today and future amount",
      "Lower inflation assumption → smaller future figure",
    ],
    beginnerMistakes: [
      "Planning long-term goals using today's prices only",
      "Using one inflation rate for all expense types",
      "Ignoring that salaries may rise but not always match inflation",
      "Confusing nominal investment returns with real returns",
    ],
    relatedCalculators: ["/goal-planner", "/retirement-calculator", "/sip-calculator"],
    relatedLessons: ["money-basics", "investing-fundamentals"],
    relatedMissions: ["retirement-planning", "child-education"],
  },
  "/gratuity-calculator": {
    whyGenerated:
      "This educational estimate applies the Code on Social Security, 2020 monthly-rated formula: last drawn statutory wages × 15 × qualifying years ÷ 26. The Code on Social Security, 2020 provides that gratuity is subject to an amount notified by the Central Government. This calculator currently models ₹20 lakh, consistent with the earlier notified ceiling and current Ministry guidance.",
    keyInputs: [
      "Last drawn statutory wages — monthly wage amount applicable for gratuity under the current labour-code wage definition; this may differ from Basic + DA where allowance-add-back rules apply",
      "Completed years of service — whole years only; decimal years are not rounded",
      "Additional months of service — 0 to 11; more than 6 months adds one qualifying year",
    ],
    ifInputsChange: [
      "Higher last drawn statutory wages → higher estimated gratuity before the ceiling used in this estimate",
      "More completed years → higher estimated gratuity before the ceiling used in this estimate",
      "Additional months above 6 → one extra qualifying year in this estimate",
      "Uncapped estimate above ₹20 lakh → this estimate is limited to the ₹20 lakh ceiling used here",
    ],
    beginnerMistakes: [
      "Treating the result as a payout confirmation",
      "Assuming Basic + DA is always equal to statutory wages",
      "Applying this ordinary five-year estimate to fixed-term employment",
      "Assuming ₹20,00,000 is an absolute maximum in every private arrangement",
    ],
    relatedCalculators: ["/epf-calculator", "/retirement-calculator"],
    relatedLessons: ["retirement-planning"],
    relatedMissions: ["retirement-planning"],
  },
  "/epf-calculator": {
    whyGenerated:
      "This is an educational EPF accumulation estimate for a standard already-enrolled EPF/EPS member using statutory contribution assumptions under the Code on Social Security, 2020. Contributions use Monthly PF wages up to the ₹25,000 statutory wage ceiling. Employer total contribution is 12% in this model; the EPS diversion is excluded from the projected EPF balance.",
    keyInputs: [
      "Monthly PF wages — wage amount applicable for provident-fund contribution purposes; this may differ from Basic salary alone",
      "Current EPF balance — starting balance used in the estimate",
      "Years remaining — contribution period used in the simplified projection",
      "Illustrative EPF interest assumption — the projection uses 8.25% only as an assumption. FY 2024-25 is the last Government-approved/notified year verified for the historical rate",
    ],
    ifInputsChange: [
      "PF wages above ₹25,000 do not increase default statutory contributions in this estimate",
      "A longer remaining period typically increases estimated contributions and illustrative growth",
      "A higher illustrative interest assumption typically increases the projected EPF balance",
    ],
    beginnerMistakes: [
      "Treating PF wages as always equal to Basic salary",
      "Assuming contributions in this estimate are calculated on full wages above ₹25,000",
      "Treating the residual employer EPF amount as the full employer contribution",
      "Treating the illustrative 8.25% projection assumption as the rate a later year will use",
      "Using this default estimate for 10% establishments, VPF, higher-wage contribution, or a new joiner above ₹25,000 who is not an EPS member",
    ],
    relatedCalculators: ["/salary-calculator", "/nps-calculator", "/gratuity-calculator", "/retirement-calculator"],
    relatedLessons: ["retirement-planning"],
    relatedMissions: ["retirement-planning"],
  },
  "/nps-calculator": {
    whyGenerated:
      "This educational estimate projects a non-Government All Citizen Common Scheme Tier-I corpus from monthly contributions and an illustrative market-linked return. The 20%/80% exit split and illustrative annuity income are shown only for a normal-exit case at age 60 or later when projected corpus is above ₹12 lakh. This calculator does not compute tax. NPS contribution deductions and exit treatment depend on the applicable tax year and tax regime.",
    keyInputs: [
      "Monthly contribution — illustrated regular deposit",
      "Current age and illustrated exit age — contribution years for this scoped normal-exit case",
      "Illustrative market-linked return assumption — not a fixed NPS rate",
      "Illustrative annuity allocation — at least the 20% statutory minimum for this scope",
      "Illustrative annuity-rate assumption — not an ASP quote",
    ],
    ifInputsChange: [
      "Higher contribution → larger estimated projected corpus",
      "Longer horizon → more compounding in this simplified model",
      "Higher illustrative return assumption → higher projected corpus",
      "Higher annuity allocation → more of the corpus is treated as annuity purchase and less as the non-annuity portion",
    ],
    beginnerMistakes: [
      "Treating the estimated projected corpus as a fully withdrawable lump sum",
      "Treating 20% as the only allocation a subscriber may choose, rather than the statutory minimum for this scoped case",
      "Treating illustrative monthly annuity income as an ASP quote or a promised monthly income",
      "Assuming every NPS subscriber, exit type, or corpus size follows this 20%/80% split",
    ],
    relatedCalculators: ["/epf-calculator", "/retirement-calculator", "/swp-calculator"],
    relatedLessons: ["retirement-planning"],
    relatedMissions: ["retirement-planning", "save-tax"],
  },
  "/home-loan-eligibility-calculator": {
    whyGenerated:
      "Under the assumptions entered, this illustration estimates an affordable EMI from monthly income, existing EMIs, and an illustrative affordability ratio, then converts that EMI into a loan amount. It does not determine a lender's loan-to-value limit for a property.",
    keyInputs: [
      "Monthly income — used with the illustrative affordability ratio",
      "Existing EMIs — reduce the modelled affordable EMI",
      "Interest rate and tenure — convert that EMI into an illustrative loan amount",
      "Illustrative affordability ratio — a visitor-editable share of income, not a lender or RBI rule",
    ],
    ifInputsChange: [
      "Higher income → typically a larger illustrative loan amount",
      "More existing EMIs → typically a smaller illustrative loan amount",
      "Longer tenure → may increase the illustrated loan at the same affordable EMI",
      "Higher interest rate → typically lowers the illustrated loan for the same EMI",
    ],
    beginnerMistakes: [
      "Treating the illustrated loan as a lender sanction or credit decision",
      "Treating the affordability ratio as a universal bank or RBI rule",
      "Ignoring that property value and loan-to-value limits are not modelled here",
      "Assuming an illustrated amount equals comfortable household affordability",
    ],
    relatedCalculators: ["/emi-calculator", "/goal-planner", "/loan-prepayment-calculator"],
    relatedLessons: ["loans-emi"],
    relatedMissions: ["buy-dream-home"],
  },
  "/loan-prepayment-calculator": {
    whyGenerated:
      "This compares total interest on the original loan schedule against a reduced balance after prepayment, typically with the same EMI and shorter tenure.",
    keyInputs: [
      "Outstanding principal — base for remaining interest",
      "Prepayment amount — reduces balance",
      "Interest rate and remaining tenure — drive interest savings",
    ],
    ifInputsChange: [
      "Larger prepayment → more interest saved",
      "Higher rate loans → prepayment saves more interest",
      "Earlier prepayment in the loan → often greater savings",
    ],
    beginnerMistakes: [
      "Prepaying without checking lender charges or rules",
      "Draining emergency fund to prepay low-priority debt",
      "Not comparing prepayment benefit with alternative investments educationally",
      "Assuming all lenders recalculate the same way",
    ],
    relatedCalculators: ["/emi-calculator", "/home-loan-eligibility-calculator"],
    relatedLessons: ["loans-emi"],
    relatedMissions: ["become-debt-free", "buy-dream-home"],
  },
  "/gst-calculator": {
    whyGenerated:
      "This calculator estimates transaction-level GST arithmetic only, using a visitor-entered applicable GST rate. FOINWI does not determine the legally applicable rate. It does not calculate GST return liability or input tax credit.",
    keyInputs: [
      "Taxable value or GST-inclusive amount — depending on calculation type",
      "Applicable GST rate (%) — entered by the visitor; 18% is only this calculator's starting value",
      "Add GST to taxable value, or extract GST from a GST-inclusive amount",
    ],
    ifInputsChange: [
      "A higher taxable value or inclusive amount changes the estimated GST component",
      "A higher visitor-entered rate increases the estimated GST component",
      "Switching add and extract changes whether GST is added or taken out of the entered amount",
    ],
    beginnerMistakes: [
      "Applying GST twice on the same amount",
      "Treating 18% as FOINWI's classification of the transaction",
      "Subtracting rate% from a GST-inclusive amount instead of using inclusive amount × rate / (100 + rate)",
      "Not checking whether a quote already includes GST",
    ],
    relatedCalculators: ["/income-tax-calculator"],
    relatedLessons: ["income-tax-basics"],
    relatedMissions: ["save-tax"],
  },
  "/income-tax-calculator": {
    whyGenerated:
      "This educational estimate applies FY 2025-26 (AY 2026-27) slabs to simplified taxable salary income, then applies an educational Section 87A rebate or Section 87A marginal relief where this normal-rate model supports it, then adds 4% cess.",
    keyInputs: [
      "Annual salary income — scoped as salary so the current salary standard deduction can be applied",
      "Tax regime — New regime uses the ₹75,000 salary standard deduction; Old regime uses the ₹50,000 salary standard deduction plus entered deductions",
      "Eligible deductions considered — old-regime additional input only; not a second standard deduction and not a confirmation that every rupee is deductible",
    ],
    ifInputsChange: [
      "Higher salary → higher estimated taxable income after supported deductions",
      "More entered old-regime deductions → lower estimated taxable income in that regime only",
      "Crossing the new-regime ₹12,00,000 87A threshold — ordinary rebate no longer applies; Section 87A marginal relief may reduce estimated tax just above that threshold for eligible normal-rate income",
    ],
    beginnerMistakes: [
      "Treating the result as a filing-ready tax figure",
      "Assuming this estimate covers capital gains or other special-rate income",
      "Assuming old-regime slabs cover senior citizens or non-residents",
      "Using this estimate above ₹50 lakh, where surcharge is not modelled",
      "Reading this FY 2025-26 estimate as the tax year 2026-27 salary calculator result",
      "Reading the nearest-rupee display as statutory rounding of tax payable to the nearest ₹10",
    ],
    relatedCalculators: ["/salary-calculator", "/hra-calculator", "/ppf-calculator", "/nps-calculator"],
    relatedLessons: ["income-tax-basics"],
    relatedMissions: ["save-tax"],
  },
  "/hra-calculator": {
    whyGenerated:
      "This is an educational monthly HRA exemption estimate for FY 2026-27 under Rule 279, for a person who has opted out of the default tax regime under section 202. It is not tax advice, a tax-payable estimate, a tax-saving calculator, or an employer TDS calculation.",
    keyInputs: [
      "Monthly basic salary and monthly qualifying DA — this simplified calculator uses Basic salary plus qualifying DA. Commission is not modelled",
      "Monthly HRA received and monthly rent actually paid — used for one consistent monthly period",
      "Residence category — 50% cities (Mumbai, Kolkata, Delhi, Chennai, Hyderabad, Pune, Ahmedabad and Bengaluru) or any other place (40%), including Gurugram and Noida",
    ],
    ifInputsChange: [
      "A higher monthly rent may increase the estimated monthly exemption up to the Rule 279 ceiling",
      "Adding qualifying DA typically changes Rule 279 salary and can change both the rent limb and the city limb",
      "Changing from a 50% city to any other place typically reduces the city limb from 50% to 40% of Rule 279 salary",
    ],
    beginnerMistakes: [
      "Treating this estimate as available under the default tax regime under section 202",
      "Treating any modern metropolitan city as a 50% city",
      "Using CTC or other allowances as Rule 279 salary",
      "Treating a monthly result as an annual exemption, or mixing months when salary, HRA, rent or residence changed",
    ],
    relatedCalculators: ["/salary-calculator", "/income-tax-calculator"],
    relatedLessons: ["income-tax-basics"],
    relatedMissions: ["save-tax"],
  },
  "/compound-interest-calculator": {
    whyGenerated:
      "Maturity value applies compound interest on principal at the chosen annual rate and compounding frequency over the selected years.",
    keyInputs: [
      "Principal — starting amount",
      "Annual interest rate — return assumption",
      "Compounding frequency — more frequent compounding slightly increases outcome",
      "Time period — years money remains invested",
    ],
    ifInputsChange: [
      "Higher principal or rate → higher maturity",
      "More compounding periods per year → slightly higher result",
      "Longer time → exponential effect from compounding",
    ],
    beginnerMistakes: [
      "Using simple interest intuition for long periods",
      "Ignoring taxes on interest income",
      "Assuming any investment compounds at a fixed guaranteed rate",
      "Not matching compounding frequency to the actual product",
    ],
    relatedCalculators: ["/fd-calculator", "/sip-calculator", "/cagr-calculator", "/advanced-investment-calculator"],
    relatedLessons: ["money-basics", "investing-fundamentals"],
    relatedMissions: ["build-wealth"],
  },
  "/advanced-investment-calculator": {
    whyGenerated:
      "This illustration combines one lump sum, compounded once each year, with monthly SIP contributions made at the beginning of each month. The SIP monthly rate is the illustrative annual return divided by 12. After every completed 12 months, the monthly SIP may increase by the step-up rate you enter. The purchasing-power figure restates only the terminal illustrated value. The return is an illustration, not an assured result. A calculator that uses an effective monthly rate can produce a different result.",
    keyInputs: [
      "Initial lump sum — compounds once a year and is independent of the SIP step-up",
      "Monthly SIP — added at the beginning of each month",
      "Annual step-up — may raise the monthly SIP after every completed 12 months",
      "Illustrative annual return — a constant assumption for this illustration",
      "Illustrative annual inflation — restates the terminal value in today's purchasing power",
    ],
    ifInputsChange: [
      "A larger lump sum or monthly SIP typically raises the illustrated future value",
      "A higher return assumption typically raises the illustrated future value",
      "A longer period typically increases both contributions and compounding time",
      "A higher step-up typically raises later monthly contributions",
      "A higher inflation assumption typically lowers the purchasing-power restatement",
    ],
    beginnerMistakes: [
      "Treating the illustrated return as a forecast of future performance",
      "Comparing a stepped SIP with a level SIP without matching the total contributions",
      "Reading purchasing-power value minus nominal contributions as real profit",
      "Assuming the lump sum compounds monthly in this illustration",
      "Ignoring that a one-year illustration does not apply a step-up",
    ],
    relatedCalculators: ["/sip-calculator", "/lumpsum-calculator", "/inflation-calculator", "/compound-interest-calculator"],
    relatedLessons: ["mutual-funds-sip", "investing-fundamentals"],
    relatedMissions: ["build-wealth"],
  },
  "/salary-calculator": {
    whyGenerated:
      "This illustration starts from annual CTC, removes employer PF and any gratuity provision that the visitor includes in CTC, then estimates employee deductions and tax-year 2026-27 tax on the remaining salary.",
    keyInputs: [
      "Annual CTC — the starting cost figure, not take-home pay",
      "Basic and HRA percentages — payroll assumptions used to split gross cash",
      "PF and EPS settings — employee EPF reduces take-home; employer PF is employer cost",
      "Tax regime — default and opt-out regimes can treat HRA, professional tax and Schedule XV differently",
    ],
    ifInputsChange: [
      "A higher CTC typically raises illustrated gross cash and may raise estimated tax",
      "Including employer PF in CTC typically lowers gross cash",
      "A higher-wage PF contribution typically raises employee EPF",
      "Professional tax reduces take-home and, in the opt-out regime, may also reduce taxable salary",
    ],
    beginnerMistakes: [
      "Treating CTC as monthly take-home pay",
      "Deducting employer PF again after it has already been removed from CTC",
      "Treating estimated monthly tax as the exact employer TDS deduction",
      "Assuming one professional-tax amount applies in every State",
      "Reading a CTC gratuity provision as cash paid this month",
      "Treating the 12-month projection as an exact FY 2026-27 payroll reconstruction after the PF wage ceiling changed on 17 September 2026",
      "Reading this tax year 2026-27 estimate as the FY 2025-26 income-tax calculator result",
      "Reading a displayed tax figure as statutory rounding of tax payable to the nearest ₹10",
    ],
    relatedCalculators: ["/income-tax-calculator", "/hra-calculator", "/epf-calculator", "/gratuity-calculator"],
    relatedLessons: ["income-tax-basics", "retirement-planning"],
    relatedMissions: ["save-tax"],
  },
};

export function getCalculatorExplain(calculatorId) {
  return CALCULATOR_EXPLAINS[calculatorId] ?? null;
}

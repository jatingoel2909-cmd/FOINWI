export const ALL_CALCULATORS = [
  { icon: "📈", title: "SIP Calculator", desc: "Estimate SIP returns and future wealth.", path: "/sip-calculator" },
  { icon: "💳", title: "EMI Calculator", desc: "Plan loan EMI and repayment.", path: "/emi-calculator" },
  { icon: "🏦", title: "FD Calculator", desc: "Calculate fixed deposit maturity value.", path: "/fd-calculator" },
  { icon: "💰", title: "PPF Calculator", desc: "Explore an illustrative PPF accumulation estimate.", path: "/ppf-calculator" },
  { icon: "🌅", title: "Retirement Calculator", desc: "Explore an illustrative retirement-corpus estimate.", path: "/retirement-calculator" },
  { icon: "🎯", title: "Goal Planner", desc: "Plan financial goals with clarity.", path: "/goal-planner" },
  { icon: "📊", title: "CAGR Calculator", desc: "Measure annualized investment return.", path: "/cagr-calculator" },
  { icon: "💵", title: "Lumpsum Calculator", desc: "Project one-time investment growth.", path: "/lumpsum-calculator" },
  { icon: "🏖️", title: "RD Calculator", desc: "Calculate recurring deposit maturity.", path: "/rd-calculator" },
  { icon: "🔁", title: "SWP Calculator", desc: "Plan systematic withdrawals.", path: "/swp-calculator" },
  { icon: "📉", title: "Inflation Calculator", desc: "See how inflation affects costs over time.", path: "/inflation-calculator" },
  { icon: "🎁", title: "Gratuity Calculator", desc: "Simplified statutory estimate under the Code on Social Security, 2020.", path: "/gratuity-calculator" },
  { icon: "🏛️", title: "EPF Calculator", desc: "Explore an illustrative EPF accumulation estimate.", path: "/epf-calculator" },
  { icon: "🛡️", title: "NPS Calculator", desc: "Explore an educational NPS accumulation and normal-exit illustration.", path: "/nps-calculator" },
  { icon: "🏠", title: "Home Loan Eligibility Calculator", desc: "Explore an illustrative home-loan affordability estimate.", path: "/home-loan-eligibility-calculator" },
  { icon: "💸", title: "Loan Prepayment Calculator", desc: "See interest saved from loan prepayment.", path: "/loan-prepayment-calculator" },
  { icon: "🧾", title: "GST Calculator", desc: "Estimate GST arithmetic for a visitor-entered applicable rate.", path: "/gst-calculator" },
  { icon: "📋", title: "Income Tax Calculator", desc: "Educational tax estimate for FY 2025-26 (AY 2026-27).", path: "/income-tax-calculator" },
  { icon: "🏢", title: "HRA Calculator", desc: "Explore an educational monthly HRA exemption estimate for FY 2026-27.", path: "/hra-calculator" },
  { icon: "📐", title: "Compound Interest Calculator", desc: "Project growth with compounding frequency.", path: "/compound-interest-calculator" },
  { icon: "🧮", title: "Advanced Investment Calculator", desc: "Illustrative estimate for a lump sum and monthly SIP under the assumptions you enter.", path: "/advanced-investment-calculator" },
  { icon: "💼", title: "Salary Calculator", desc: "Illustrative CTC to in-hand estimate for tax year 2026-27 under the payroll and tax assumptions you enter.", path: "/salary-calculator" },
];

export const POPULAR_CALCULATOR_TITLES = [
  "SIP Calculator",
  "EMI Calculator",
  "FD Calculator",
  "PPF Calculator",
  "Retirement Calculator",
  "Goal Planner",
];

export function getPopularCalculators({ shortTitles = false } = {}) {
  const shortTitleMap = {
    "SIP Calculator": "SIP",
    "EMI Calculator": "EMI",
    "FD Calculator": "FD",
    "PPF Calculator": "PPF",
    "Retirement Calculator": "Retirement",
    "Goal Planner": "Goal Planner",
  };

  return POPULAR_CALCULATOR_TITLES.map((title) => {
    const calculator = ALL_CALCULATORS.find((item) => item.title === title);
    if (!calculator) return null;

    if (!shortTitles) return calculator;

    return {
      ...calculator,
      cardTitle: shortTitleMap[title] || title,
    };
  }).filter(Boolean);
}

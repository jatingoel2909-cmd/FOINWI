import { useState } from "react";
import CalculatorLayout from "./ui/CalculatorLayout";
import CalculatorResults from "./ui/CalculatorResults";
import CurrencyInput from "./ui/CurrencyInput";
import InputField from "./ui/InputField";
import { formatCurrency } from "../utils/calculatorFormat";
import { buildSipSummary } from "../utils/sipFormula";

const SIP_LIMITS = {
  monthly: { min: 500, max: 1000000, step: 500 },
  rate: { min: 0, max: 30, step: 0.5 },
  years: { min: 1, max: 40, step: 1 },
};

function SipCalculator({
  defaultMonthly = 10000,
  defaultRate = 12,
  defaultYears = 15,
  className = "",
  showHeader = true,
}) {
  const [monthly, setMonthly] = useState(defaultMonthly);
  const [rate, setRate] = useState(defaultRate);
  const [years, setYears] = useState(defaultYears);

  const summary = buildSipSummary(monthly, rate, years);

  return (
    <CalculatorLayout
      label="Systematic Investment Plan (SIP) Calculator"
      title="Plan your wealth with clarity"
      description="This educational illustration uses the annual assumed rate divided by 12, with contributions at the beginning of each month. The result is an illustration, not an assured return. A calculator that uses an effective monthly rate can produce a different result."
      showHeader={showHeader}
      variant="default"
      className={className}
      calculatorId="/sip-calculator"
      form={
        <>
          <CurrencyInput
            id="sip-monthly"
            label="Monthly Investment"
            value={monthly}
            onChange={setMonthly}
            limits={SIP_LIMITS.monthly}
          />
          <InputField
            id="sip-rate"
            label="Expected Return (% yearly)"
            value={rate}
            onChange={setRate}
            format="percent"
            limits={SIP_LIMITS.rate}
          />
          <p className="calc-field__helper">
            Assumes contributions are made at the beginning of each month and returns compound monthly.
          </p>
          <InputField
            id="sip-years"
            label="Time Period (Years)"
            value={years}
            onChange={setYears}
            format="years"
            limits={SIP_LIMITS.years}
          />
        </>
      }
      results={
        summary ? (
          <CalculatorResults
            primary={{ label: "Estimated Wealth", value: formatCurrency(summary.futureValue) }}
            metrics={[
              { label: "Monthly Investment", value: formatCurrency(monthly) },
              { label: "Investment Period", value: `${years} years` },
              { label: "Total Invested", value: formatCurrency(summary.investedAmount) },
              { label: "Estimated Returns", value: formatCurrency(summary.estimatedReturns) },
            ]}
            story={
              summary.estimatedReturns > summary.investedAmount
                ? "Your estimated returns are greater than your invested amount, illustrating the long-term impact of compounding."
                : "Comparing estimated returns with total invested shows how regular contributions and compounding interact over time."
            }
          />
        ) : null
      }
    />
  );
}

export default SipCalculator;

import { useState } from "react";
import CalculatorLayout from "./ui/CalculatorLayout";
import CalculatorResults from "./ui/CalculatorResults";
import CalcSectionAccordion from "./ui/CalcSectionAccordion";
import CurrencyInput from "./ui/CurrencyInput";
import InputField from "./ui/InputField";
import { formatCurrency } from "../utils/calculatorFormat";
import { calculateAdvancedInvestmentEstimate } from "../utils/advancedInvestment/advancedInvestmentEngine.js";
import {
  ADVANCED_INVESTMENT_BEGINNER_POINTS,
  ADVANCED_INVESTMENT_BEGINNER_TITLE,
  ADVANCED_INVESTMENT_CHART_NOTE,
  ADVANCED_INVESTMENT_CHART_TITLE,
  ADVANCED_INVESTMENT_DEFAULTS,
  ADVANCED_INVESTMENT_DESCRIPTION,
  ADVANCED_INVESTMENT_DISPLAY_NOTE,
  ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE,
  ADVANCED_INVESTMENT_FUTURE_VALUE_LABEL,
  ADVANCED_INVESTMENT_GAIN_LABEL,
  ADVANCED_INVESTMENT_GAIN_NOTE,
  ADVANCED_INVESTMENT_INFLATION_ADJUSTED_LABEL,
  ADVANCED_INVESTMENT_INFLATION_FORMULA,
  ADVANCED_INVESTMENT_INFLATION_LABEL,
  ADVANCED_INVESTMENT_INFLATION_NOTE,
  ADVANCED_INVESTMENT_INPUT_LIMITS,
  ADVANCED_INVESTMENT_INVESTED_LABEL,
  ADVANCED_INVESTMENT_INVESTED_NOTE,
  ADVANCED_INVESTMENT_LIMIT_NOTE,
  ADVANCED_INVESTMENT_LUMP_SUM_FORMULA,
  ADVANCED_INVESTMENT_LUMP_SUM_LABEL,
  ADVANCED_INVESTMENT_LUMP_SUM_NOTE,
  ADVANCED_INVESTMENT_PRECISION_NOTE,
  ADVANCED_INVESTMENT_RETURN_LABEL,
  ADVANCED_INVESTMENT_SCHEDULE_NOTE,
  ADVANCED_INVESTMENT_SCOPE_NOTE,
  ADVANCED_INVESTMENT_SIP_FORMULA,
  ADVANCED_INVESTMENT_SIP_LABEL,
  ADVANCED_INVESTMENT_SIP_NOTE,
  ADVANCED_INVESTMENT_STARTING_VALUE_NOTE,
  ADVANCED_INVESTMENT_STEP_UP_FORMULA,
  ADVANCED_INVESTMENT_STEP_UP_LABEL,
  ADVANCED_INVESTMENT_STEP_UP_NOTE,
  ADVANCED_INVESTMENT_TABLE_TITLE,
  ADVANCED_INVESTMENT_TITLE,
  ADVANCED_INVESTMENT_YEAR_GROWTH_LABEL,
  ADVANCED_INVESTMENT_YEARS_LABEL,
  ADVANCED_INVESTMENT_ZERO_RETURN_NOTE,
} from "../utils/advancedInvestment/advancedInvestmentRules.js";
import "./advanced-investment/advanced-investment.css";

const CHART_WIDTH = 640;
const CHART_HEIGHT = 240;
const CHART_PAD = { left: 16, right: 16, top: 16, bottom: 32 };

function axisYears(yearCount) {
  const step = yearCount <= 12 ? 1 : yearCount <= 20 ? 2 : 5;
  const years = [];
  for (let year = 0; year <= yearCount; year += step) years.push(year);
  if (years[years.length - 1] !== yearCount) years.push(yearCount);
  return years;
}

/**
 * Pixel positions for the schedule already produced by the engine.
 * This does not calculate investment values.
 */
function chartGeometry(nominal, purchasingPower) {
  const count = nominal.length;
  const max = Math.max(...nominal, ...purchasingPower, 1);
  const innerWidth = CHART_WIDTH - CHART_PAD.left - CHART_PAD.right;
  const innerHeight = CHART_HEIGHT - CHART_PAD.top - CHART_PAD.bottom;
  const xFor = (index) => (
    count === 1
      ? CHART_PAD.left + innerWidth / 2
      : CHART_PAD.left + (index / (count - 1)) * innerWidth
  );
  const yFor = (value) => CHART_PAD.top + innerHeight - (value / max) * innerHeight;
  const pathFor = (series) => series.map((value, index) => {
    const command = index === 0 ? "M" : "L";
    return `${command}${xFor(index).toFixed(2)} ${yFor(value).toFixed(2)}`;
  }).join(" ");

  return {
    nominalPath: pathFor(nominal),
    purchasingPath: pathFor(purchasingPower),
    xFor,
  };
}

function GrowthChart({ schedule }) {
  const nominal = [schedule[0].openingBalance, ...schedule.map((row) => row.closingBalance)];
  const purchasingPower = [
    schedule[0].openingBalance,
    ...schedule.map((row) => row.closingBalanceInTodaysPurchasingPower),
  ];
  const geometry = chartGeometry(nominal, purchasingPower);
  const summary = `Year 0 starts at ${formatCurrency(nominal[0])}. After ${schedule.length} ${
    schedule.length === 1 ? "year" : "years"
  }, the nominal closing balance is ${formatCurrency(nominal[nominal.length - 1])} and the purchasing-power closing balance is ${formatCurrency(purchasingPower[purchasingPower.length - 1])}.`;

  return (
    <div className="adv-invest__chart-panel">
      <p className="adv-invest__visually-hidden" id="adv-invest-chart-desc">
        {summary}
      </p>
      <svg
        className="adv-invest__chart"
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-labelledby="calc-section-trigger-adv-invest-chart adv-invest-chart-desc"
      >
        <path className="adv-invest__line adv-invest__line--nominal" d={geometry.nominalPath} />
        <path className="adv-invest__line adv-invest__line--power" d={geometry.purchasingPath} />
        {axisYears(schedule.length).map((year) => (
          <text
            key={year}
            className="adv-invest__axis"
            x={geometry.xFor(year)}
            y={CHART_HEIGHT - 8}
            textAnchor="middle"
          >
            {year}
          </text>
        ))}
      </svg>
      <ul className="adv-invest__legend">
        <li>
          <span className="adv-invest__swatch" aria-hidden="true" />
          Nominal closing balance
        </li>
        <li>
          <span className="adv-invest__swatch adv-invest__swatch--power" aria-hidden="true" />
          Closing balance in today&apos;s purchasing power
        </li>
      </ul>
      <p className="calc-field__helper">{ADVANCED_INVESTMENT_CHART_NOTE}</p>
    </div>
  );
}

function YearTable({ schedule }) {
  return (
    <div className="adv-invest__table-wrap">
      <table className="adv-invest__table">
        <caption>{ADVANCED_INVESTMENT_SCHEDULE_NOTE}</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Opening balance</th>
            <th scope="col">Monthly SIP</th>
            <th scope="col">SIP contributions this year</th>
            <th scope="col">{ADVANCED_INVESTMENT_YEAR_GROWTH_LABEL}</th>
            <th scope="col">Closing balance</th>
            <th scope="col">Closing balance in today&apos;s purchasing power</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((row) => (
            <tr key={row.year}>
              <th scope="row">{row.year}</th>
              <td>{formatCurrency(row.openingBalance)}</td>
              <td>{formatCurrency(row.sipMonthlyAmount)}</td>
              <td>{formatCurrency(row.sipContributed)}</td>
              <td>{formatCurrency(row.estimatedGrowth)}</td>
              <td>{formatCurrency(row.closingBalance)}</td>
              <td>{formatCurrency(row.closingBalanceInTodaysPurchasingPower)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdvancedInvestmentCalculator({
  defaultLumpSum = ADVANCED_INVESTMENT_DEFAULTS.lumpSum,
  defaultMonthlySip = ADVANCED_INVESTMENT_DEFAULTS.monthlySip,
  defaultStepUp = ADVANCED_INVESTMENT_DEFAULTS.annualStepUpPercent,
  defaultYears = ADVANCED_INVESTMENT_DEFAULTS.years,
  defaultReturn = ADVANCED_INVESTMENT_DEFAULTS.annualReturnPercent,
  defaultInflation = ADVANCED_INVESTMENT_DEFAULTS.inflationPercent,
  className = "",
  showHeader = true,
}) {
  const [lumpSum, setLumpSum] = useState(defaultLumpSum);
  const [monthlySip, setMonthlySip] = useState(defaultMonthlySip);
  const [annualStepUpPercent, setAnnualStepUpPercent] = useState(defaultStepUp);
  const [years, setYears] = useState(defaultYears);
  const [annualReturnPercent, setAnnualReturnPercent] = useState(defaultReturn);
  const [inflationPercent, setInflationPercent] = useState(defaultInflation);

  const estimate = calculateAdvancedInvestmentEstimate({
    lumpSum,
    monthlySip,
    annualStepUpPercent,
    years,
    annualReturnPercent,
    inflationPercent,
  });

  const results = estimate.valid ? (
    <CalculatorResults
      headerTitle="Your illustration"
      headerSubtitle="These figures use the assumptions entered above."
      primary={{
        label: ADVANCED_INVESTMENT_FUTURE_VALUE_LABEL,
        value: formatCurrency(estimate.futureValue),
      }}
      metrics={[
        {
          label: ADVANCED_INVESTMENT_INVESTED_LABEL,
          value: formatCurrency(estimate.totalInvested),
        },
        {
          label: ADVANCED_INVESTMENT_GAIN_LABEL,
          value: formatCurrency(estimate.estimatedGain),
        },
        {
          label: ADVANCED_INVESTMENT_INFLATION_ADJUSTED_LABEL,
          value: formatCurrency(estimate.inflationAdjustedValue),
        },
      ]}
      story={`${ADVANCED_INVESTMENT_INVESTED_NOTE} ${ADVANCED_INVESTMENT_GAIN_NOTE} ${ADVANCED_INVESTMENT_INFLATION_NOTE}`}
    />
  ) : (
    <CalculatorResults
      headerTitle="Your illustration"
      headerSubtitle="Adjust the inputs to continue this illustration."
      primary={{ label: ADVANCED_INVESTMENT_FUTURE_VALUE_LABEL, value: "—" }}
      story={estimate.validationErrors.map((error) => error.message).join(" ")}
    />
  );

  return (
    <CalculatorLayout
      label="Advanced Investment Calculator"
      title={ADVANCED_INVESTMENT_TITLE}
      description={ADVANCED_INVESTMENT_DESCRIPTION}
      showHeader={showHeader}
      variant="default"
      className={`adv-invest-layout${className ? ` ${className}` : ""}`}
      calculatorId="/advanced-investment-calculator"
      form={
        <>
          <CurrencyInput
            id="adv-invest-lump-sum"
            label={ADVANCED_INVESTMENT_LUMP_SUM_LABEL}
            value={lumpSum}
            onChange={setLumpSum}
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.lumpSum}
          />
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_LUMP_SUM_NOTE}</p>
          <CurrencyInput
            id="adv-invest-sip"
            label={ADVANCED_INVESTMENT_SIP_LABEL}
            value={monthlySip}
            onChange={setMonthlySip}
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.monthlySip}
          />
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_SIP_NOTE}</p>
          <InputField
            id="adv-invest-step-up"
            label={ADVANCED_INVESTMENT_STEP_UP_LABEL}
            value={annualStepUpPercent}
            onChange={setAnnualStepUpPercent}
            format="percent"
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.annualStepUpPercent}
          />
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_STEP_UP_NOTE}</p>
          <InputField
            id="adv-invest-years"
            label={ADVANCED_INVESTMENT_YEARS_LABEL}
            value={years}
            onChange={setYears}
            format="years"
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.years}
          />
          <InputField
            id="adv-invest-return"
            label={ADVANCED_INVESTMENT_RETURN_LABEL}
            value={annualReturnPercent}
            onChange={setAnnualReturnPercent}
            format="percent"
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.annualReturnPercent}
          />
          <InputField
            id="adv-invest-inflation"
            label={ADVANCED_INVESTMENT_INFLATION_LABEL}
            value={inflationPercent}
            onChange={setInflationPercent}
            format="percent"
            limits={ADVANCED_INVESTMENT_INPUT_LIMITS.inflationPercent}
          />
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_STARTING_VALUE_NOTE}</p>
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE}</p>
          <p className="calc-field__helper">{ADVANCED_INVESTMENT_LIMIT_NOTE}</p>
        </>
      }
      results={results}
      extension={
        <div className="adv-invest">
          <section className="adv-invest__intro" aria-labelledby="adv-invest-beginner-title">
            <h3 id="adv-invest-beginner-title">{ADVANCED_INVESTMENT_BEGINNER_TITLE}</h3>
            <ul className="adv-invest__points">
              {ADVANCED_INVESTMENT_BEGINNER_POINTS.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>

          {estimate.valid ? (
            <>
              <CalcSectionAccordion
                id="adv-invest-chart"
                title={ADVANCED_INVESTMENT_CHART_TITLE}
                description="A picture of the illustrated balance at the end of each year."
                defaultOpen
              >
                <GrowthChart schedule={estimate.yearlySchedule} />
              </CalcSectionAccordion>

              <CalcSectionAccordion
                id="adv-invest-years"
                title={ADVANCED_INVESTMENT_TABLE_TITLE}
                description={ADVANCED_INVESTMENT_SCHEDULE_NOTE}
                defaultOpen
              >
                <YearTable schedule={estimate.yearlySchedule} />
              </CalcSectionAccordion>
            </>
          ) : null}

          <CalcSectionAccordion
            id="adv-invest-assumptions"
            title="What this illustration assumes"
            description="Plain-language notes for the formulas used in this estimate."
          >
            <div className="adv-invest__notes">
              <p className="calc-field__helper">{ADVANCED_INVESTMENT_LUMP_SUM_FORMULA}</p>
              <p className="calc-field__helper">{ADVANCED_INVESTMENT_SIP_FORMULA}</p>
              <p className="calc-field__helper">{ADVANCED_INVESTMENT_STEP_UP_FORMULA}</p>
              <p className="calc-field__helper">{ADVANCED_INVESTMENT_INFLATION_FORMULA}</p>
              <p className="calc-field__helper">{ADVANCED_INVESTMENT_ZERO_RETURN_NOTE}</p>
            </div>
          </CalcSectionAccordion>

          <section className="adv-invest__notes" aria-labelledby="adv-invest-disclosures">
            <h3 id="adv-invest-disclosures">Understanding your illustration</h3>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_SCOPE_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_EXTREME_VALUE_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_INVESTED_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_GAIN_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_INFLATION_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_PRECISION_NOTE}</p>
            <p className="calc-field__helper">{ADVANCED_INVESTMENT_DISPLAY_NOTE}</p>
          </section>
        </div>
      }
    />
  );
}

export default AdvancedInvestmentCalculator;

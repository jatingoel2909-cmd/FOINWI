import { useState } from "react";
import { Link } from "react-router-dom";
import CalculatorFormula from "./ui/CalculatorFormula";
import CalculatorLayout from "./ui/CalculatorLayout";
import CalculatorResults from "./ui/CalculatorResults";
import CurrencyInput from "./ui/CurrencyInput";
import InputField from "./ui/InputField";
import { formatCurrency, formatCurrencyPaise } from "../utils/calculatorFormat";
import { calculateSalaryCtcEstimate } from "../utils/salaryInHand/salaryCtcEngine.js";
import { SALARY_TAX_REGIMES } from "../utils/salaryInHand/salaryInHandRules.js";
import {
  SALARY_CTC_ANNUALISATION_NOTE,
  SALARY_CTC_ASSUMPTION_NOTE,
  SALARY_CTC_BONUS_NOTE,
  SALARY_CTC_DEFAULTS,
  SALARY_CTC_DESCRIPTION,
  SALARY_CTC_EMPLOYER_NOTE,
  SALARY_CTC_GRATUITY_NOTE,
  SALARY_CTC_LIMITS,
  SALARY_CTC_PERIOD_LABEL,
  SALARY_CTC_PF_NOTE,
  SALARY_CTC_PT_NOTE,
  SALARY_CTC_SCOPE_NOTE,
  SALARY_CTC_STARTING_NOTE,
  SALARY_CTC_TAX_NOTE,
  SALARY_CTC_TAX_ROUNDING_NOTE,
  SALARY_CTC_TITLE,
} from "../utils/salaryInHand/salaryCtcRules.js";
import "./salary/salary-calculator.css";

const REGIMES = [
  { value: SALARY_TAX_REGIMES.DEFAULT, label: "Default regime" },
  { value: SALARY_TAX_REGIMES.OPT_OUT, label: "Opt-out regime, resident below 60" },
];

function money(value) {
  return Number.isFinite(value) ? formatCurrency(value) : "—";
}

function moneyPaise(value) {
  return Number.isFinite(value) ? formatCurrencyPaise(value) : "—";
}

function reasonText(reason) {
  const messages = {
    "ctc-structure-does-not-fit":
      "The basic, DA and HRA assumptions are larger than the gross cash left after the selected CTC costs. Lower those percentages or review the CTC inclusions.",
    "ctc-employer-cost-exceeds-ctc":
      "The selected employer PF and gratuity assumptions are larger than the annual CTC.",
    "bonus-above-ctc": "Annual bonus cannot be larger than annual CTC in this illustration.",
    "bonus-above-gross": "Annual bonus cannot be larger than the illustrated annual gross cash.",
    "cash-deductions-exceed-gross":
      "Employee deductions are larger than illustrated gross cash, so no take-home figure is shown.",
    "taxable-income-above-educational-cap":
      "Taxable income above ₹50,00,000 is outside this illustration because surcharge is not modelled.",
    "payroll-month-before-october-2026":
      "This illustration starts from October 2026, after the ₹25,000 PF wage ceiling applies for a full month.",
  };
  return messages[reason] || "These inputs cannot be illustrated with the current assumptions.";
}

function SalaryCalculator() {
  const [annualCtc, setAnnualCtc] = useState(SALARY_CTC_DEFAULTS.annualCtc);
  const [basicPercentOfCtc, setBasicPercentOfCtc] = useState(SALARY_CTC_DEFAULTS.basicPercentOfCtc);
  const [monthlyDearnessAllowance, setMonthlyDearnessAllowance] = useState(
    SALARY_CTC_DEFAULTS.monthlyDearnessAllowance,
  );
  const [hraPercentOfBasic, setHraPercentOfBasic] = useState(SALARY_CTC_DEFAULTS.hraPercentOfBasic);
  const [annualBonus, setAnnualBonus] = useState(SALARY_CTC_DEFAULTS.annualBonus);
  const [monthlyProfessionalTax, setMonthlyProfessionalTax] = useState(
    SALARY_CTC_DEFAULTS.monthlyProfessionalTax,
  );
  const [monthlyOtherDeductions, setMonthlyOtherDeductions] = useState(
    SALARY_CTC_DEFAULTS.monthlyOtherDeductions,
  );
  const [includeEmployerPfInCtc, setIncludeEmployerPfInCtc] = useState(
    SALARY_CTC_DEFAULTS.includeEmployerPfInCtc,
  );
  const [includeGratuityInCtc, setIncludeGratuityInCtc] = useState(
    SALARY_CTC_DEFAULTS.includeGratuityInCtc,
  );
  const [epsMember, setEpsMember] = useState(SALARY_CTC_DEFAULTS.epsMember);
  const [higherWageContribution, setHigherWageContribution] = useState(
    SALARY_CTC_DEFAULTS.higherWageContribution,
  );
  const [regime, setRegime] = useState(SALARY_TAX_REGIMES.DEFAULT);
  const [annualHraExemption, setAnnualHraExemption] = useState(SALARY_CTC_DEFAULTS.annualHraExemption);
  const [annualScheduleXvDeductions, setAnnualScheduleXvDeductions] = useState(
    SALARY_CTC_DEFAULTS.annualScheduleXvDeductions,
  );

  const estimate = calculateSalaryCtcEstimate({
    annualCtc,
    basicPercentOfCtc,
    monthlyDearnessAllowance,
    hraPercentOfBasic,
    annualBonus,
    monthlyProfessionalTax,
    monthlyOtherDeductions,
    includeEmployerPfInCtc,
    includeGratuityInCtc,
    epsMember,
    higherWageContribution,
    regime,
    annualHraExemption,
    annualScheduleXvDeductions,
  });

  const optOut = regime === SALARY_TAX_REGIMES.OPT_OUT;

  return (
    <CalculatorLayout
      label="Salary Calculator"
      title={SALARY_CTC_TITLE}
      description={SALARY_CTC_DESCRIPTION}
      calculatorId="/salary-calculator"
      simplifiedModelNotice
      form={
        <>
          <p className="calc-field__helper">{SALARY_CTC_PERIOD_LABEL}</p>
          <p className="calc-field__helper">
            This tax year 2026-27 estimate is separate from the{" "}
            <Link to="/income-tax-calculator">Income Tax Calculator</Link>, which
            illustrates FY 2025-26. Each result stays with its own year.
          </p>
          <p className="calc-field__helper">{SALARY_CTC_STARTING_NOTE}</p>
          <p className="calc-field__helper">{SALARY_CTC_TAX_ROUNDING_NOTE}</p>
          <CurrencyInput
            id="salary-ctc"
            label="Annual CTC"
            value={annualCtc}
            onChange={setAnnualCtc}
            limits={SALARY_CTC_LIMITS.annualCtc}
          />
          <InputField
            id="salary-basic-percent"
            label="Basic pay as % of CTC"
            value={basicPercentOfCtc}
            onChange={setBasicPercentOfCtc}
            format="percent"
            limits={SALARY_CTC_LIMITS.basicPercentOfCtc}
          />
          <CurrencyInput
            id="salary-da"
            label="Monthly dearness allowance"
            value={monthlyDearnessAllowance}
            onChange={setMonthlyDearnessAllowance}
            limits={SALARY_CTC_LIMITS.monthlyDearnessAllowance}
          />
          <InputField
            id="salary-hra-percent"
            label="HRA as % of basic pay"
            value={hraPercentOfBasic}
            onChange={setHraPercentOfBasic}
            format="percent"
            limits={SALARY_CTC_LIMITS.hraPercentOfBasic}
          />
          <CurrencyInput
            id="salary-bonus"
            label="Annual bonus included in CTC"
            value={annualBonus}
            onChange={setAnnualBonus}
            limits={SALARY_CTC_LIMITS.annualBonus}
          />
          <CurrencyInput
            id="salary-pt"
            label="Monthly professional tax"
            value={monthlyProfessionalTax}
            onChange={setMonthlyProfessionalTax}
            limits={SALARY_CTC_LIMITS.monthlyProfessionalTax}
          />
          <CurrencyInput
            id="salary-other-deductions"
            label="Other monthly deductions"
            value={monthlyOtherDeductions}
            onChange={setMonthlyOtherDeductions}
            limits={SALARY_CTC_LIMITS.monthlyOtherDeductions}
          />
          <div className="calc-field">
            <label className="calc-field__label" htmlFor="salary-regime">
              Tax regime
            </label>
            <select
              id="salary-regime"
              className="calc-field__select"
              value={regime}
              onChange={(event) => setRegime(event.target.value)}
            >
              {REGIMES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {optOut ? (
            <>
              <CurrencyInput
                id="salary-hra-exemption"
                label="Annual HRA exemption entered for opt-out"
                value={annualHraExemption}
                onChange={setAnnualHraExemption}
                limits={SALARY_CTC_LIMITS.annualHraExemption}
              />
              <CurrencyInput
                id="salary-schedule-xv"
                label="Annual Schedule XV deductions entered for opt-out"
                value={annualScheduleXvDeductions}
                onChange={setAnnualScheduleXvDeductions}
                limits={SALARY_CTC_LIMITS.annualScheduleXvDeductions}
              />
            </>
          ) : null}
          <div className="salary-calc__toggles">
            <label className="salary-calc__toggle" htmlFor="salary-employer-pf">
              <input
                id="salary-employer-pf"
                type="checkbox"
                checked={includeEmployerPfInCtc}
                onChange={(event) => setIncludeEmployerPfInCtc(event.target.checked)}
              />
              Include employer PF in CTC
            </label>
            <label className="salary-calc__toggle" htmlFor="salary-gratuity">
              <input
                id="salary-gratuity"
                type="checkbox"
                checked={includeGratuityInCtc}
                onChange={(event) => setIncludeGratuityInCtc(event.target.checked)}
              />
              Include a gratuity provision in CTC
            </label>
            <label className="salary-calc__toggle" htmlFor="salary-eps">
              <input
                id="salary-eps"
                type="checkbox"
                checked={epsMember}
                onChange={(event) => setEpsMember(event.target.checked)}
              />
              EPS member
            </label>
            <label className="salary-calc__toggle" htmlFor="salary-higher-wage">
              <input
                id="salary-higher-wage"
                type="checkbox"
                checked={higherWageContribution}
                onChange={(event) => setHigherWageContribution(event.target.checked)}
              />
              Contribute PF on wages above ₹25,000
            </label>
          </div>
          <p className="calc-field__helper">{SALARY_CTC_ASSUMPTION_NOTE}</p>
          <p className="calc-field__helper">{SALARY_CTC_PF_NOTE}</p>
          <p className="calc-field__helper">{SALARY_CTC_PT_NOTE}</p>
          <p className="calc-field__helper">{SALARY_CTC_BONUS_NOTE}</p>
          <p className="calc-field__helper">{SALARY_CTC_GRATUITY_NOTE}</p>
        </>
      }
      results={
        estimate.ok ? (
          <>
            <CalculatorResults
              headerTitle="Your estimated take-home"
              headerSubtitle="These figures use the CTC and payroll assumptions entered above."
              primary={{
                label: "Estimated monthly take-home",
                value: moneyPaise(estimate.estimatedMonthlyTakeHome),
              }}
              metrics={[
                { label: "Estimated annual take-home", value: moneyPaise(estimate.estimatedAnnualTakeHome) },
                { label: "Monthly gross salary", value: moneyPaise(estimate.monthlyGrossCash) },
                { label: "Annual gross salary", value: moneyPaise(estimate.annualGrossCash) },
                { label: "Estimated annual tax", value: moneyPaise(estimate.estimatedAnnualTax) },
                { label: "Estimated monthly tax", value: moneyPaise(estimate.estimatedMonthlyTax) },
              ]}
              story={`${SALARY_CTC_TAX_NOTE} ${SALARY_CTC_EMPLOYER_NOTE}`}
            />
            <table className="salary-calc__breakdown">
              <caption>Transparent salary breakdown</caption>
              <tbody>
                <tr><th scope="row">Annual CTC</th><td>{money(estimate.annualCtc)}</td></tr>
                <tr><th scope="row">Monthly basic pay</th><td>{moneyPaise(estimate.monthlyBasic)}</td></tr>
                <tr><th scope="row">Monthly HRA</th><td>{moneyPaise(estimate.monthlyHra)}</td></tr>
                <tr><th scope="row">Monthly other allowances</th><td>{moneyPaise(estimate.monthlyOtherCashAllowances)}</td></tr>
                <tr><th scope="row">Monthly PF wages</th><td>{moneyPaise(estimate.monthlyPfWages)}</td></tr>
                <tr><th scope="row">Employee EPF</th><td>{money(estimate.employeeEpf)}</td></tr>
                <tr><th scope="row">Employer EPF</th><td>{money(estimate.employerEpf)}</td></tr>
                <tr><th scope="row">Employer EPS</th><td>{money(estimate.employerEps)}</td></tr>
                <tr><th scope="row">Annual gratuity provision in CTC</th><td>{moneyPaise(estimate.annualGratuityProvision)}</td></tr>
                <tr><th scope="row">Professional tax used</th><td>{moneyPaise(estimate.monthlyProfessionalTaxApplied)} a month</td></tr>
                <tr><th scope="row">Taxable income</th><td>{moneyPaise(estimate.taxableIncome)}</td></tr>
                <tr><th scope="row">Standard deduction</th><td>{money(estimate.standardDeduction)}</td></tr>
              </tbody>
            </table>
            {estimate.professionalTaxCapped ? (
              <p className="salary-calc__message">
                The entered professional tax was limited to the ₹2,500 annual constitutional cap.
              </p>
            ) : null}
            <p className="salary-calc__message">{SALARY_CTC_ANNUALISATION_NOTE}</p>
            <p className="salary-calc__message">{SALARY_CTC_SCOPE_NOTE}</p>
            <p className="salary-calc__message">{SALARY_CTC_TAX_ROUNDING_NOTE}</p>
          </>
        ) : (
          <p className="salary-calc__message" role="status">
            {reasonText(estimate.reason)}
          </p>
        )
      }
      formula={
        <CalculatorFormula
          formula="Annual gross cash = annual CTC − employer PF included in CTC − gratuity provision included in CTC. Monthly gross cash = annual gross cash ÷ 12. Estimated annual take-home = annual gross cash − employee EPF − professional tax − other deductions − estimated annual tax."
          estimateNote="Estimated monthly tax is estimated annual tax divided by 12. It is not the exact monthly employer TDS deduction."
        />
      }
    />
  );
}

export default SalaryCalculator;

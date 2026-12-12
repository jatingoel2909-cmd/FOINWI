import SalaryCalculator from "../components/SalaryCalculator";
import CalculatorPageFrame from "../components/ui/CalculatorPageFrame";
import "../styles/global.css";

function SalaryCalculatorPage() {
  return (
    <CalculatorPageFrame>
      <SalaryCalculator />
    </CalculatorPageFrame>
  );
}

export default SalaryCalculatorPage;

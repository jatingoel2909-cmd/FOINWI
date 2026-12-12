import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import ScrollReveal from "./components/ScrollReveal";
import DocumentSeo from "./components/DocumentSeo";
import Home from "./pages/Home";
import SipCalculatorPage from "./pages/SipCalculatorPage";
import EmiCalculatorPage from "./pages/EmiCalculatorPage";
import FdCalculatorPage from "./pages/FdCalculatorPage";
import PpfCalculatorPage from "./pages/PpfCalculatorPage";
import CagrCalculatorPage from "./pages/CagrCalculatorPage";
import LumpsumCalculatorPage from "./pages/LumpsumCalculatorPage";
import SwpCalculatorPage from "./pages/SwpCalculatorPage";
import RdCalculatorPage from "./pages/RdCalculatorPage";
import InflationCalculatorPage from "./pages/InflationCalculatorPage";
import GratuityCalculatorPage from "./pages/GratuityCalculatorPage";
import EpfCalculatorPage from "./pages/EpfCalculatorPage";
import NpsCalculatorPage from "./pages/NpsCalculatorPage";
import GoalPlannerCalculatorPage from "./pages/GoalPlannerCalculatorPage";
import CalculatorsPage from "./pages/CalculatorsPage";
import LearnPage from "./pages/LearnPage";
import LearnPathPage from "./pages/LearnPathPage";
import LearnLessonPage from "./pages/LearnLessonPage";
import AiToolsPage from "./pages/AiToolsPage";
import AboutPage from "./pages/AboutPage";
import RetirementCalculatorPage from "./pages/RetirementCalculatorPage";
import HomeLoanEligibilityCalculatorPage from "./pages/HomeLoanEligibilityCalculatorPage";
import LoanPrepaymentCalculatorPage from "./pages/LoanPrepaymentCalculatorPage";
import GstCalculatorPage from "./pages/GstCalculatorPage";
import IncomeTaxCalculatorPage from "./pages/IncomeTaxCalculatorPage";
import HraCalculatorPage from "./pages/HraCalculatorPage";
import CompoundInterestCalculatorPage from "./pages/CompoundInterestCalculatorPage";
import AdvancedInvestmentCalculatorPage from "./pages/AdvancedInvestmentCalculatorPage";
import SalaryCalculatorPage from "./pages/SalaryCalculatorPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsAndConditionsPage from "./pages/TermsAndConditionsPage";
import DisclaimerPage from "./pages/DisclaimerPage";
import JourneyPage from "./pages/JourneyPage";
import FinancialHealthScorePage from "./pages/FinancialHealthScorePage";
import GuideTrialPage from "./guide-trial/GuideTrialPage";
import NotFoundPage from "./pages/NotFoundPage";
import ExchangeRatesPage from "./pages/ExchangeRatesPage";
import AnalyticsConsentProvider from "./components/AnalyticsConsent";

export function AppShell() {
  return (
    <>
      <DocumentSeo />
      <ScrollToTop />
      <ScrollReveal />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/calculators" element={<CalculatorsPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/:pathSlug/:lessonSlug" element={<LearnLessonPage />} />
        <Route path="/learn/:slug" element={<LearnPathPage />} />
        <Route path="/ai-tools" element={<AiToolsPage />} />
        <Route path="/guide-trial" element={<GuideTrialPage />} />
        <Route path="/exchange-rates" element={<ExchangeRatesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/financial-health-score" element={<FinancialHealthScorePage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/journeys/:slug" element={<JourneyPage />} />
        <Route path="/sip-calculator" element={<SipCalculatorPage />} />
        <Route path="/emi-calculator" element={<EmiCalculatorPage />} />
        <Route path="/fd-calculator" element={<FdCalculatorPage />} />
        <Route path="/ppf-calculator" element={<PpfCalculatorPage />} />
        <Route path="/cagr-calculator" element={<CagrCalculatorPage />} />
        <Route path="/lumpsum-calculator" element={<LumpsumCalculatorPage />} />
        <Route path="/swp-calculator" element={<SwpCalculatorPage />} />
        <Route path="/rd-calculator" element={<RdCalculatorPage />} />
        <Route path="/inflation-calculator" element={<InflationCalculatorPage />} />
        <Route path="/gratuity-calculator" element={<GratuityCalculatorPage />} />
        <Route path="/epf-calculator" element={<EpfCalculatorPage />} />
        <Route path="/nps-calculator" element={<NpsCalculatorPage />} />
        <Route path="/goal-planner" element={<GoalPlannerCalculatorPage />} />
        <Route path="/retirement-calculator" element={<RetirementCalculatorPage />} />
        <Route path="/home-loan-eligibility-calculator" element={<HomeLoanEligibilityCalculatorPage />} />
        <Route path="/loan-prepayment-calculator" element={<LoanPrepaymentCalculatorPage />} />
        <Route path="/gst-calculator" element={<GstCalculatorPage />} />
        <Route path="/income-tax-calculator" element={<IncomeTaxCalculatorPage />} />
        <Route path="/hra-calculator" element={<HraCalculatorPage />} />
        <Route path="/compound-interest-calculator" element={<CompoundInterestCalculatorPage />} />
        <Route path="/advanced-investment-calculator" element={<AdvancedInvestmentCalculatorPage />} />
        <Route path="/salary-calculator" element={<SalaryCalculatorPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AnalyticsConsentProvider>
        <AppShell />
      </AnalyticsConsentProvider>
    </BrowserRouter>
  );
}

export default App;

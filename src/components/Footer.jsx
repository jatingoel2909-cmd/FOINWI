import { Link } from "react-router-dom";
import BrandWordmark from "./BrandWordmark";
import { useAnalyticsConsent } from "./analyticsConsentContext";

function Footer() {
  const analytics = useAnalyticsConsent();

  return (
    <footer className="shrix-footer">
      <BrandWordmark className="foinwi-wordmark--footer" />
      <p>Premium educational finance platform for Indian users.</p>
      <nav className="shrix-footer__links" aria-label="Footer links">
        <Link to="/about">About</Link>
        <Link to="/privacy-policy">Privacy Policy</Link>
        <button
          type="button"
          className="shrix-footer__privacy"
          aria-haspopup="dialog"
          aria-expanded={analytics?.settingsOpen ? "true" : "false"}
          aria-controls="analytics-settings-dialog"
          onClick={(event) => analytics?.openSettings(event.currentTarget)}
        >
          Privacy settings
        </button>
        <Link to="/terms-and-conditions">Terms & Conditions</Link>
        <Link to="/disclaimer">Disclaimer</Link>
        <Link to="/#contact">Contact</Link>
      </nav>
      <p
        className="shrix-footer__contact"
        id="contact"
        dangerouslySetInnerHTML={{
          __html: "For general queries, feedback, calculator issues, partnership requests, or collaboration, contact us at <!--email_off--><a href=\"mailto:support@foinwi.com\">support@foinwi.com</a><!--/email_off-->.",
        }}
      />
      <small>
        FOINWI provides educational financial tools only. We do not provide
        personalized investment, tax, loan, legal, or financial advice.
      </small>
    </footer>
  );
}

export default Footer;

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { readStoredConsent, writeStoredConsent, readBannerDismissed, writeBannerDismissed, CONSENT_DENIED, CONSENT_GRANTED, CONSENT_UNKNOWN, CONSENT_STORAGE_KEY, BANNER_DISMISS_KEY } from "../analytics/consentStore.js";
import { shouldLoadGa4, shouldSendPageView } from "../analytics/collectionPolicy.js";
import { createAnalyticsController } from "../analytics/ga4Loader.js";
import { isAnalyticsDocumentEligible, toAnalyticsPageView } from "../analytics/pageView.js";
import { isApprovedProductionEnvironment, readMeasurementId } from "../analytics/productionGate.js";
import { resolvePublicSeo } from "../seo/publicSeoMap.js";
import { AnalyticsConsentContext } from "./analyticsConsentContext.js";
import "./AnalyticsConsent.css";

const FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])";
const STORAGE_UNSAVED = "This browser did not save that choice. Analytics stays off.";
const STORAGE_UNCHANGED = "This browser did not save that choice. The earlier choice in this browser is unchanged.";

function trapDialogTab(event, container) {
  if (event.key !== "Tab" || !container) return;
  const focusable = [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter((element) => {
    return element.getClientRects().length > 0;
  });
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
    return;
  }
  if (active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

function activateButtonKey(event) {
  if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
  event.preventDefault();
  event.currentTarget.click();
}

function ChoiceButtons({ onChoose, labelId }) {
  return (
    <div className="analytics-consent__actions" role="group" aria-labelledby={labelId}>
      <button type="button" className="analytics-consent__choice" onClick={() => onChoose(CONSENT_GRANTED)}>
        Accept
      </button>
      <button type="button" className="analytics-consent__choice" onClick={() => onChoose(CONSENT_DENIED)}>
        Reject
      </button>
    </div>
  );
}

function consentStatus(consent) {
  if (consent === CONSENT_GRANTED) return "accepted";
  if (consent === CONSENT_DENIED) return "rejected";
  return "not set";
}

function AnalyticsConsentProvider({ children }) {
  const location = useLocation();
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  const bannerRef = useRef(null);
  const [consent, setConsent] = useState(() => readStoredConsent(window.localStorage));
  const [bannerDismissed, setBannerDismissed] = useState(() => readBannerDismissed(window.localStorage));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storageNote, setStorageNote] = useState("");
  const [liveMessage, setLiveMessage] = useState("");
  const [analytics] = useState(() => {
    const measurementId = readMeasurementId();
    return {
      measurementId,
      controller: createAnalyticsController({
        window,
        document,
        measurementId,
      }),
    };
  });

  const production = isApprovedProductionEnvironment({
    prod: import.meta.env.PROD,
    mode: import.meta.env.MODE,
    protocol: window.location.protocol,
    hostname: window.location.hostname,
    measurementId: analytics.measurementId,
  });

  const choose = (next) => {
    const saved = writeStoredConsent(window.localStorage, next);
    if (saved === CONSENT_UNKNOWN) {
      const existing = readStoredConsent(window.localStorage);
      setConsent(existing);
      setLiveMessage("");
      setStorageNote(existing === CONSENT_UNKNOWN ? STORAGE_UNSAVED : STORAGE_UNCHANGED);
      return;
    }
    setStorageNote("");
    setConsent(saved);
    setLiveMessage(saved === CONSENT_GRANTED
      ? "Analytics accepted in this browser."
      : "Analytics rejected in this browser.");
  };

  const dismissBanner = () => {
    const saved = writeBannerDismissed(window.localStorage);
    if (!saved) {
      setLiveMessage("");
      setStorageNote(STORAGE_UNSAVED);
      return;
    }
    setStorageNote("");
    setBannerDismissed(true);
  };

  const openSettings = useCallback((opener) => {
    openerRef.current = opener || null;
    setSettingsOpen(true);
  }, []);

  const contextValue = useMemo(() => ({
    consent,
    settingsOpen,
    openSettings,
  }), [consent, settingsOpen, openSettings]);

  useLayoutEffect(() => {
    const seo = resolvePublicSeo(location.pathname);
    if (typeof seo?.title === "string" && seo.title) {
      document.title = seo.title;
    }
    const documentEligible = isAnalyticsDocumentEligible({
      href: window.location.href,
      referrer: document.referrer,
    });
    const page = documentEligible
      ? toAnalyticsPageView(location.pathname, window.location.origin)
      : null;
    const load = shouldLoadGa4({ consent, production });
    try {
      analytics.controller.sync({
        collect: load && shouldSendPageView({ consent, production, page }),
        clearCookies: consent === CONSENT_DENIED,
        page: load ? page : null,
      });
    } catch {
      return undefined;
    }
    return undefined;
  }, [analytics, consent, location.hash, location.pathname, location.search, production]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== null && event.key !== CONSENT_STORAGE_KEY && event.key !== BANNER_DISMISS_KEY) return;
      setConsent(readStoredConsent(window.localStorage));
      setBannerDismissed(readBannerDismissed(window.localStorage));
      setStorageNote("");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useLayoutEffect(() => {
    const banner = bannerRef.current;
    if (!banner) return undefined;
    const previous = document.body.style.paddingBottom;
    const apply = () => {
      const height = Math.ceil(banner.getBoundingClientRect().height);
      document.body.style.paddingBottom = height > 0 ? `${height}px` : previous;
    };
    apply();
    let observer;
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(apply);
      observer.observe(banner);
    }
    return () => {
      observer?.disconnect();
      document.body.style.paddingBottom = previous;
    };
  }, [consent, settingsOpen, storageNote, bannerDismissed]);

  const choiceSaved = consent !== CONSENT_UNKNOWN || bannerDismissed;
  const showLauncher = choiceSaved && !settingsOpen;
  const reserveLauncherSpace = choiceSaved;

  useLayoutEffect(() => {
    if (!reserveLauncherSpace) return undefined;
    document.body.classList.add("analytics-consent-launcher-offset");
    return () => {
      document.body.classList.remove("analytics-consent-launcher-offset");
    };
  }, [reserveLauncherSpace]);

  useEffect(() => {
    if (!settingsOpen) return undefined;
    const dialog = dialogRef.current;
    const opener = openerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSettingsOpen(false);
        return;
      }
      trapDialogTab(event, dialog);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [settingsOpen]);

  const showBanner = consent === CONSENT_UNKNOWN && !bannerDismissed && !settingsOpen;

  return (
    <AnalyticsConsentContext.Provider value={contextValue}>
      {children}
      {showBanner ? (
        <section
          ref={bannerRef}
          className="analytics-consent"
          aria-labelledby="analytics-consent-title"
        >
          <div className="analytics-consent__copy">
            <h2 id="analytics-consent-title">Your privacy matters</h2>
            <p id="analytics-consent-description">
              We use optional analytics to understand how visitors use FOINWI. Accept or reject analytics. You can change your choice anytime.
            </p>
            {storageNote ? <p className="analytics-consent__note" role="status">{storageNote}</p> : null}
          </div>
          <button
            type="button"
            className="analytics-consent__dismiss"
            aria-label="Dismiss privacy notice"
            onClick={dismissBanner}
            onKeyDown={activateButtonKey}
          >
            <span aria-hidden="true">×</span>
          </button>
          <div className="analytics-consent__controls">
            <ChoiceButtons onChoose={choose} labelId="analytics-consent-title" />
            <Link className="analytics-consent__link" to="/privacy-policy">
              Privacy policy
            </Link>
          </div>
        </section>
      ) : null}
      {choiceSaved ? (
        <button
          type="button"
          className="analytics-consent__launcher"
          aria-label="Privacy settings"
          title="Privacy settings"
          aria-haspopup="dialog"
          aria-controls="analytics-settings-dialog"
          hidden={settingsOpen}
          onClick={(event) => openSettings(event.currentTarget)}
        >
          <svg
            className="analytics-consent__shield"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M12 3.2 5.2 6v5.4c0 4.4 2.8 7.4 6.8 8.8 4-1.4 6.8-4.4 6.8-8.8V6L12 3.2z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ) : null}
      {settingsOpen ? (
        <div
          className="analytics-consent__backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            id="analytics-settings-dialog"
            className="analytics-consent__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="analytics-settings-title"
            aria-describedby="analytics-settings-status"
            tabIndex={-1}
          >
            <div className="analytics-consent__dialog-head">
              <h2 id="analytics-settings-title">Privacy settings</h2>
              <button
                type="button"
                className="analytics-consent__close"
                aria-label="Close privacy settings"
                onClick={() => setSettingsOpen(false)}
                onKeyDown={activateButtonKey}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="analytics-consent__dialog-body">
              <p id="analytics-settings-status" role="status">
                Current choice: {consentStatus(consent)}. You can accept or reject analytics here.
                Choosing Reject withdraws an earlier acceptance.
                {production
                  ? " Analytics can load on this production website for public pages after you accept."
                  : " This browser is not sending analytics."}
                {storageNote ? ` ${storageNote}` : ""}
              </p>
              <ChoiceButtons onChoose={choose} labelId="analytics-settings-title" />
              <p>
                Reject stops further collection in this browser and clears analytics cookies this site can remove.
                It does not erase data Google may already have received. How long Google keeps that data depends on
                the Google Analytics retention settings, which this website cannot enforce.
              </p>
              <p>
                <Link className="analytics-consent__link" to="/privacy-policy" onClick={() => setSettingsOpen(false)}>
                  Privacy policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      ) : null}
      <p className="analytics-consent__live" role="status" aria-atomic="true">
        {settingsOpen ? "" : liveMessage}
      </p>
    </AnalyticsConsentContext.Provider>
  );
}

export default AnalyticsConsentProvider;

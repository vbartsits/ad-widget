(function () {
  "use strict";

  const LOG_PREFIX = "[ad-widget]";
  const VIEWABLE_THRESHOLD = 0.5;
  const VIEWABLE_DWELL_MS = 1000;
  const TRACKING_ENDPOINT = null; // prod: "https://tracker.example.com/events"
  const OFFERS = {
    10932: { target_url: window.location.origin + "/landing/" },
  };
  const EXCLUDED_KEYS = ["page_url", "target_behavior"];
  const ALLOWED_PAGE_PARAMS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "fbclid",
  ];

  const loadParams = new URLSearchParams(window.location.search);
  const clickId =
    window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : String(Date.now());

  const pageUrl = loadParams.get("page_url") || document.referrer || "";

  function extractPageQueryParams(pageUrlString) {
    try {
      return new URL(pageUrlString).searchParams;
    } catch (err) {
      return new URLSearchParams();
    }
  }
  const pageQueryParams = extractPageQueryParams(pageUrl);

  function buildEventPayload(eventType) {
    const payload = {
      event: eventType,
      click_id: clickId,
      page_url: pageUrl,
      ts: new Date().toISOString(),
    };

    pageQueryParams.forEach(function (value, key) {
      if (ALLOWED_PAGE_PARAMS.indexOf(key) !== -1) {
        payload[key] = value;
      }
    });
    loadParams.forEach(function (value, key) {
      if (EXCLUDED_KEYS.indexOf(key) === -1) {
        payload[key] = value;
      }
    });
    return payload;
  }

  function sendEvent(payload) {
    if (!TRACKING_ENDPOINT) {
      return;
    }

    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(TRACKING_ENDPOINT, blob)) {
        return;
      }
    }

    fetch(TRACKING_ENDPOINT, {
      method: "POST",
      body: body,
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      credentials: "omit",
    }).catch(function () {});
  }

  function track(payload) {
    console.log(LOG_PREFIX, payload.event, payload);
    sendEvent(payload);
  }

  function logEvent(eventType) {
    track(buildEventPayload(eventType));
  }

  function setupImpressionTracking(rootEl) {
    let countedAsViewed = false;
    let dwellTimer = null;

    function clearDwellTimer() {
      if (dwellTimer) {
        clearTimeout(dwellTimer);
        dwellTimer = null;
      }
    }

    function fire() {
      dwellTimer = null;
      countedAsViewed = true;
      logEvent("impression");
    }

    const observer = new IntersectionObserver(
      function (entries) {
        const entry = entries[0];
        const isViewable =
          entry.isIntersecting &&
          entry.intersectionRatio >= VIEWABLE_THRESHOLD &&
          document.visibilityState === "visible";

        if (isViewable && !dwellTimer && !countedAsViewed) {
          dwellTimer = setTimeout(fire, VIEWABLE_DWELL_MS);
        } else if (!isViewable) {
          clearDwellTimer();
          countedAsViewed = false;
        }
      },
      { threshold: VIEWABLE_THRESHOLD },
    );

    observer.observe(rootEl);

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible") {
        clearDwellTimer();
        countedAsViewed = false;
      }
    });
  }

  function mergeParamsIntoUrl(targetUrlString, params) {
    let url;
    try {
      url = new URL(targetUrlString);
    } catch (err) {
      console.log(
        LOG_PREFIX,
        "invalid target_url, click not navigated",
        targetUrlString,
      );
      return null;
    }
    Object.keys(params).forEach(function (key) {
      url.searchParams.set(key, params[key]);
    });
    return url.toString();
  }

  function handleClick() {
    const clickPayload = buildEventPayload("click");
    track(clickPayload);

    const offer = OFFERS[loadParams.get("offer_id")];
    if (!offer) {
      console.log(
        LOG_PREFIX,
        "unknown offer_id, click not navigated",
        loadParams.get("offer_id"),
      );
      return;
    }

    const finalUrl = mergeParamsIntoUrl(offer.target_url, clickPayload);
    if (!finalUrl) {
      return;
    }

    const behavior = loadParams.get("target_behavior") || "blank";
    if (behavior === "self") {
      window.top.location.href = finalUrl;
    } else {
      window.open(finalUrl, "_blank", "noopener,noreferrer");
    }
  }

  function applyReducedMotion(videoEl) {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      videoEl.removeAttribute("autoplay");
      videoEl.loop = false;
      videoEl.pause();
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const rootEl = document.getElementById("adWidget");
    const videoEl = document.getElementById("adWidgetVideo");
    const ctaButton = document.getElementById("ctaButton");

    applyReducedMotion(videoEl);
    setupImpressionTracking(rootEl);
    ctaButton.addEventListener("click", handleClick);
  });
})();

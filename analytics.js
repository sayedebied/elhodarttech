"use strict";

(function initializeAnalytics() {
  const config = typeof SITE_CONFIG !== "undefined" ? SITE_CONFIG : null;

  // يتم تفعيل الإحصائيات فقط عند إضافة Measurement ID الخاص بالعميل
  const measurementId =
    config && config.analyticsId ? config.analyticsId.trim() : "";
  const isValidId = Boolean(measurementId && /^G-[A-Z0-9]+$/i.test(measurementId));

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  function trackEvent(eventName, params) {
    if (!isValidId) return;
    if (!eventName || !/^[a-z][a-z0-9_]{0,39}$/.test(eventName)) return;

    const payload = Object.assign(
      {
        page_path: window.location ? window.location.pathname : "",
        page_title: document.title || ""
      },
      params || {}
    );
    window.gtag("event", eventName, payload);
  }

  window.trackEvent = trackEvent;

  if (isValidId) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);

    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      send_page_view: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
  }

  function handleTrackedInteraction(target) {
    if (!target || typeof target.closest !== "function") return;
    const trackedElement = target.closest("[data-analytics-event]");
    if (!trackedElement) return;

    const eventName = trackedElement.dataset.analyticsEvent;
    const labelText = (trackedElement.textContent || "").trim().slice(0, 80);
    const linkUrl =
      trackedElement.tagName === "A" && trackedElement.href
        ? trackedElement.href
        : "";

    trackEvent(eventName, {
      event_category: "engagement",
      event_label: labelText,
      link_url: linkUrl
    });
  }

  document.addEventListener(
    "click",
    (event) => {
      handleTrackedInteraction(event.target);
    },
    { capture: true }
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      handleTrackedInteraction(event.target);
    },
    { capture: true }
  );

  // تتبع عمق التمرير (50% و 90%) لقياس تفاعل الزوار مع الصفحة
  if (isValidId && typeof window.addEventListener === "function") {
    const reachedDepths = new Set();
    const checkScrollDepth = () => {
      const docEl = document.documentElement;
      const scrollHeight = docEl ? docEl.scrollHeight - window.innerHeight : 0;
      if (scrollHeight <= 0) return;

      const percent = Math.round((window.scrollY / scrollHeight) * 100);
      [50, 90].forEach((milestone) => {
        if (percent >= milestone && !reachedDepths.has(milestone)) {
          reachedDepths.add(milestone);
          trackEvent(`scroll_depth_${milestone}`, {
            event_category: "scroll",
            percent_scrolled: milestone
          });
        }
      });
    };

    window.addEventListener("scroll", checkScrollDepth, { passive: true });
  }
})();

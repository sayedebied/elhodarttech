"use strict";

const SITE = {
  getConfig() {
    if (typeof SITE_CONFIG !== "undefined") return SITE_CONFIG;
    return {};
  },

  /**
   * تحويل رقم الهاتف المصري أو الدولي إلى صيغة E.164 القياسية (+20...)
   */
  toE164(phone) {
    const raw = String(phone || "").trim();
    if (!raw) return "";

    const cleaned = raw.replace(/[^\d+]/g, "");
    if (!cleaned) return "";

    if (cleaned.startsWith("+")) {
      return cleaned;
    }

    const digits = cleaned.replace(/\D/g, "");
    if (!digits) return "";

    if (digits.startsWith("00")) {
      return `+${digits.slice(2)}`;
    }
    if (digits.startsWith("20") && digits.length >= 12) {
      return `+${digits}`;
    }
    if (digits.startsWith("0") && digits.length === 11) {
      return `+20${digits.slice(1)}`;
    }
    if (digits.length === 10 && digits.startsWith("1")) {
      return `+20${digits}`;
    }

    return `+${digits}`;
  },

  /**
   * تحويل رقم الهاتف إلى صيغة واتساب الدولية بدون علامة + (مثل 201009770070)
   */
  toWaNumber(phone) {
    const e164 = this.toE164(phone);
    return e164 ? e164.replace(/^\+/, "") : "";
  },

  /**
   * التحقق مما إذا كان الجهاز يعمل بنظام أندرويد
   */
  isAndroidDevice(env) {
    const ua =
      env && typeof env.userAgent === "string"
        ? env.userAgent
        : typeof navigator !== "undefined" && navigator.userAgent
        ? navigator.userAgent
        : "";
    return /Android/i.test(ua);
  },

  /**
   * بناء رابط واتساب:
   * - على Android: يستخدم Android WhatsApp Chooser Intent لاختيار WhatsApp أو WhatsApp Business مع fallback لـ wa.me
   * - على iOS و Desktop: يستخدم https://wa.me/...
   */
  buildWhatsAppUrl(phone, message, env) {
    const waNumber = this.toWaNumber(phone);
    if (!waNumber) return "";

    const encodedMsg = message ? encodeURIComponent(message) : "";
    const fallbackUrl = encodedMsg
      ? `https://wa.me/${waNumber}?text=${encodedMsg}`
      : `https://wa.me/${waNumber}`;

    if (this.isAndroidDevice(env)) {
      const query = encodedMsg
        ? `phone=${waNumber}&text=${encodedMsg}`
        : `phone=${waNumber}`;
      return `intent://send?${query}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`;
    }

    return fallbackUrl;
  },

  /**
   * تطبيق رابط واتساب على عنصر رابط <a> مع ضبط target/rel حسب المنصة
   */
  applyWhatsAppLink(anchorEl, phone, message, env) {
    if (!anchorEl) return;
    const url = this.buildWhatsAppUrl(phone, message, env);
    if (!url) return;

    anchorEl.href = url;
    if (url.startsWith("intent://")) {
      anchorEl.removeAttribute("target");
      anchorEl.removeAttribute("rel");
    } else {
      anchorEl.target = "_blank";
      anchorEl.rel = "noopener noreferrer";
    }
  },

  getCairoTime() {
    const config = this.getConfig();
    const timezone = (config.hours && config.hours.timezone) || "Africa/Cairo";
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });

    const parts = Object.fromEntries(
      formatter.formatToParts(new Date()).map((part) => [part.type, part.value])
    );

    return {
      weekday: parts.weekday,
      hour: Number(parts.hour),
      minute: Number(parts.minute)
    };
  },

  getStatusState() {
    const config = this.getConfig();
    const hours = config.hours;

    if (!hours) {
      return {
        isOpen: true,
        text: "مفتوح الآن"
      };
    }

    if (hours.mode === "always-open") {
      return {
        isOpen: true,
        text: hours.openLabel || "مفتوح الآن • في خدمتكم 24 ساعة"
      };
    }

    if (hours.mode === "schedule") {
      const now = this.getCairoTime();
      const currentMinutes = now.hour * 60 + now.minute;
      const openMinutes = (hours.opensAt ?? 9) * 60;
      const closeMinutes = (hours.closesAt ?? 2) * 60;
      const closedDay = hours.closedWeekday || "Friday";

      const previousDayMap = {
        Monday: "Sunday",
        Tuesday: "Monday",
        Wednesday: "Tuesday",
        Thursday: "Wednesday",
        Friday: "Thursday",
        Saturday: "Friday",
        Sunday: "Saturday"
      };
      const previousDay = previousDayMap[now.weekday];

      // يفتح من 9 صباحًا حتى نهاية اليوم (ما عدا يوم الإجازة)
      const isOpenDaytime = now.weekday !== closedDay && currentMinutes >= openMinutes;
      // ويمتد بعد منتصف الليل حتى 2 صباحًا إذا كان اليوم السابق يوم عمل
      const isOpenAfterMidnight = previousDay !== closedDay && currentMinutes < closeMinutes;
      const isOpen = isOpenDaytime || isOpenAfterMidnight;

      if (isOpen) {
        return {
          isOpen: true,
          text: hours.openLabel || "مفتوح الآن • من 9 ص حتى 2 ص"
        };
      }

      if (now.weekday === closedDay) {
        return {
          isOpen: false,
          text: hours.fridayClosedLabel || "مغلق الآن • الجمعة إجازة"
        };
      }

      return {
        isOpen: false,
        text: hours.closedLabel || "مغلق الآن • مواعيدنا 9 ص - 2 ص"
      };
    }

    return {
      isOpen: true,
      text: "مفتوح الآن"
    };
  },

  getStatusText() {
    return this.getStatusState().text;
  },

  /**
   * إدارة الوضع الداكن والفاتح (Dark / Light Mode) مع حفظ اختيار المستخدم
   */
  getPreferredTheme() {
    try {
      const saved =
        typeof localStorage !== "undefined" ? localStorage.getItem("theme") : null;
      if (saved === "dark" || saved === "light") return saved;
    } catch (_err) {
      // تجاهل أخطاء localStorage في وضع التصفح الخاص
    }

    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  },

  applyTheme(theme, persist = false) {
    const resolved = theme === "dark" ? "dark" : "light";
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-theme", resolved);

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute(
          "content",
          resolved === "dark" ? "#061124" : "#0b1a3d"
        );
      }

      const toggleBtn = document.getElementById("themeToggleBtn");
      if (toggleBtn) {
        const isDark = resolved === "dark";
        toggleBtn.setAttribute("aria-pressed", String(isDark));
        toggleBtn.setAttribute(
          "aria-label",
          isDark ? "التبديل إلى الوضع الفاتح" : "تفعيل الوضع الداكن"
        );
      }
    }

    if (persist) {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem("theme", resolved);
        }
      } catch (_err) {
        // تجاهل أخطاء التخزين
      }
    }

    return resolved;
  },

  toggleTheme() {
    const current =
      typeof document !== "undefined" && document.documentElement
        ? document.documentElement.getAttribute("data-theme")
        : "light";
    const next = current === "dark" ? "light" : "dark";
    return this.applyTheme(next, true);
  },

  initTheme() {
    this.applyTheme(this.getPreferredTheme(), false);
    if (typeof document !== "undefined") {
      const toggleBtn = document.getElementById("themeToggleBtn");
      if (toggleBtn && !toggleBtn.dataset.themeBound) {
        toggleBtn.dataset.themeBound = "1";
        toggleBtn.addEventListener("click", () => {
          const next = this.toggleTheme();
          if (typeof window !== "undefined" && typeof window.trackEvent === "function") {
            window.trackEvent("theme_changed", {
              event_category: "ui",
              theme_mode: next
            });
          }
        });
      }
    }
  },

  applyHeader() {
    const config = this.getConfig();
    const nameEl = document.getElementById("businessName");
    const enNameEl = document.getElementById("businessEnglishName");
    const taglineEl = document.getElementById("businessTagline");
    const statusEl = document.getElementById("businessStatus");
    const badgeEl = document.getElementById("statusBadge");
    const logoImgs = document.querySelectorAll(".logo-img");

    if (nameEl && config.name) nameEl.textContent = config.name;
    if (enNameEl && config.englishName) enNameEl.textContent = config.englishName;
    if (taglineEl && config.tagline) taglineEl.textContent = config.tagline;

    if (config.logo && logoImgs.length > 0) {
      logoImgs.forEach((img) => {
        img.src = config.logo;
        img.alt = `شعار ${config.fullName || config.name}`;
      });
    }

    if (statusEl) {
      const state = this.getStatusState();
      statusEl.textContent = state.text;
      const containerBadge = badgeEl || statusEl.closest(".badge-status");
      if (containerBadge) {
        containerBadge.classList.toggle("is-closed", !state.isOpen);
      }
    }

    this.initTheme();
  }
};

// تحديث حالة العمل تلقائيًا كل دقيقة
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("DOMContentLoaded", () => {
    window.setInterval(() => {
      if (typeof document !== "undefined" && document.getElementById("businessStatus")) {
        SITE.applyHeader();
      }
    }, 60000);
  });

  // تسجيل Service Worker لدعم العمل أوفلاين والأداء السريع
  if (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    window.location &&
    /^https?:$/i.test(window.location.protocol)
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // تجاهل أخطاء التسجيل في البيئات غير المدعومة
      });
    });
  }
}

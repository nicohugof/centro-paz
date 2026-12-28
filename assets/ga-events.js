/**
 * Conversiones de Centro Paz (GA4).
 * Cuenta clics de WhatsApp, correo y agendamiento.
 * No envía mensajes, motivos clínicos, Isapre ni datos de contacto.
 */
(function (root) {
  var CLINIC_WA = "56965163893";
  var CLINIC_EMAIL = "contacto.centropaz@gmail.com";
  var SCHEDULE_HASH = { orientador: 1, reservas: 1, contacto: 1 };

  function hrefOf(link) {
    return (link.getAttribute("href") || "").trim();
  }

  function isClinicWhatsApp(href) {
    var h = href.toLowerCase();
    if (h.indexOf("wa.me/" + CLINIC_WA) !== -1) return true;
    return h.indexOf("api.whatsapp.com") !== -1 && h.indexOf(CLINIC_WA) !== -1;
  }

  function isClinicEmail(href) {
    return href.toLowerCase().replace(/\s/g, "").indexOf("mailto:" + CLINIC_EMAIL) === 0;
  }

  function isScheduleHref(href) {
    var hashIdx = href.indexOf("#");
    if (hashIdx === -1) return false;
    var hash = href.slice(hashIdx + 1).split("?")[0].split("&")[0].toLowerCase();
    if (!SCHEDULE_HASH[hash]) return false;
    var path = href.slice(0, hashIdx).split("?")[0].toLowerCase();
    if (path === "") return true;
    return /(^|\/)index\.html$/.test(path) || /\/$/.test(path);
  }

  function placement(link) {
    var closest = link.closest;
    if (link.classList && link.classList.contains("whatsapp-float")) return "float";
    if (closest && closest.call(link, "#mobile-sticky-bar, .mobile-sticky-bar")) return "sticky";
    if (closest && closest.call(link, "header, .navbar")) return "nav";
    if (closest && closest.call(link, "footer, .site-footer")) return "footer";
    if (closest && closest.call(link, ".hero, .cta-banner, .cta-conversion-box")) return "banner";
    return "inline";
  }

  function classifyConversion(link) {
    if (!link || !link.getAttribute) return null;
    var href = hrefOf(link);
    var whatsapp = (link.hasAttribute && link.hasAttribute("data-wa-action")) || isClinicWhatsApp(href);

    if (whatsapp) {
      return {
        event: "generate_lead",
        params: {
          lead_type: "whatsapp",
          cta_id: placement(link),
          value: 45000,
          currency: "CLP"
        }
      };
    }

    if (isClinicEmail(href)) {
      return {
        event: "generate_lead",
        params: {
          lead_type: "email",
          cta_id: placement(link)
        }
      };
    }

    if (isScheduleHref(href)) {
      return {
        event: "schedule_cta",
        params: { cta_id: placement(link) }
      };
    }

    return null;
  }

  function track(result) {
    var params = result.params;
    var payload = { event: result.event, cta_id: params.cta_id };
    if (params.lead_type) payload.lead_type = params.lead_type;
    if (params.value != null) payload.value = params.value;
    if (params.currency) payload.currency = params.currency;

    root.dataLayer = root.dataLayer || [];
    root.dataLayer.push(payload);

    if (typeof root.gtag === "function") {
      var clean = { cta_id: params.cta_id };
      if (params.lead_type) clean.lead_type = params.lead_type;
      if (params.value != null) clean.value = params.value;
      if (params.currency) clean.currency = params.currency;
      root.gtag("event", result.event, clean);
    }

    try {
      if (root.location && String(root.location.search || "").indexOf("debug=true") !== -1 && root.console) {
        root.console.log("[CPAZ Analytics]", result.event, payload.lead_type || "", payload.cta_id);
      }
    } catch (err) {}
  }

  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var link = target.closest("a, button");
    if (!link) return;
    var result = classifyConversion(link);
    if (result) track(result);
  }

  root.CPAZClassifyConversion = classifyConversion;

  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("click", onClick);
  }
})(typeof window !== "undefined" ? window : globalThis);

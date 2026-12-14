"use strict";

SITE.applyHeader();

const config = SITE.getConfig();
const waMessage = config.whatsappMessage || "السلام عليكم كنت حابب أستفسر عن";

const whatsappBtn = document.getElementById("whatsappOrderBtn");
if (whatsappBtn && config.whatsapp) {
  SITE.applyWhatsAppLink(whatsappBtn, config.whatsapp, waMessage);
}

const quickWa = document.getElementById("quickWa");
if (quickWa && config.whatsapp) {
  SITE.applyWhatsAppLink(quickWa, config.whatsapp, waMessage);
}

const quickCall = document.getElementById("quickCall");
if (quickCall && config.phone) {
  quickCall.href = `tel:${SITE.toE164(config.phone)}`;
}

const quickMap = document.getElementById("quickMap");
if (quickMap && config.mapsUrl) {
  quickMap.href = config.mapsUrl;
}

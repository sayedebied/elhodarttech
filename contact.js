"use strict";

SITE.applyHeader();

const config = SITE.getConfig();

const addressEl = document.getElementById("addressText");
if (addressEl && config.address) {
  addressEl.textContent = config.address;
}

const mapsTile = document.getElementById("mapsTile");
if (mapsTile && config.mapsUrl) {
  mapsTile.href = config.mapsUrl;
}

const directionsBtn = document.getElementById("directionsBtn");
if (directionsBtn && config.mapsUrl) {
  directionsBtn.href = config.mapsUrl;
}

const googleReviewBtn = document.getElementById("googleReviewBtn");
if (googleReviewBtn) {
  if (config.googleReviewUrl) {
    googleReviewBtn.href = config.googleReviewUrl;
  } else {
    googleReviewBtn.hidden = true;
  }
}

// ربط كارت أرقام الاتصال #phonesList ديناميكيًا بـ SITE_CONFIG.phones
const phonesListEl = document.getElementById("phonesList");
if (phonesListEl && Array.isArray(config.phones) && config.phones.length > 0) {
  const existingBranches = phonesListEl.querySelectorAll(".call-branch");
  config.phones.forEach((phoneItem, index) => {
    const branchEl = existingBranches[index];
    if (!branchEl || !phoneItem || !phoneItem.number) return;

    const e164 = SITE.toE164(phoneItem.number);
    branchEl.href = `tel:${e164}`;
    if (phoneItem.id) {
      branchEl.dataset.analyticsEvent = `phone_${phoneItem.id}_click`;
    }
    const roleEl = branchEl.querySelector(".branch-role");
    const numEl = branchEl.querySelector(".branch-number");
    if (roleEl && phoneItem.label) roleEl.textContent = phoneItem.label;
    if (numEl) numEl.textContent = phoneItem.number;
  });
}

const waMessage = config.whatsappMessage || "السلام عليكم كنت حابب أستفسر عن";

const whatsappBtn = document.getElementById("whatsappOrderBtn");
if (whatsappBtn && config.whatsapp) {
  SITE.applyWhatsAppLink(whatsappBtn, config.whatsapp, waMessage);
}

const whatsappBranchesMap = {
  sales: document.getElementById("waSalesBtn"),
  support: document.getElementById("waSupportBtn")
};

if (Array.isArray(config.whatsappBranches)) {
  config.whatsappBranches.forEach((branch) => {
    const branchEl = whatsappBranchesMap[branch.id];
    if (!branchEl || !(branch.whatsapp || branch.number)) return;

    SITE.applyWhatsAppLink(branchEl, branch.whatsapp || branch.number, waMessage);
    const roleEl = branchEl.querySelector(".branch-role");
    const numEl = branchEl.querySelector(".branch-number");
    if (roleEl && branch.label) roleEl.textContent = branch.label;
    if (numEl && branch.number) numEl.textContent = branch.number;
  });
} else {
  if (whatsappBranchesMap.sales) {
    SITE.applyWhatsAppLink(whatsappBranchesMap.sales, "201007802888", waMessage);
  }
  if (whatsappBranchesMap.support) {
    SITE.applyWhatsAppLink(whatsappBranchesMap.support, "201115905060", waMessage);
  }
}

const whatsappChannelLink = document.getElementById("waChannelTile");
if (whatsappChannelLink) {
  if (config.whatsappChannelUrl) {
    whatsappChannelLink.href = config.whatsappChannelUrl;
  } else {
    whatsappChannelLink.hidden = true;
  }
}

const whatsappCommunityLink = document.getElementById("waCommunityTile");
if (whatsappCommunityLink) {
  if (config.whatsappCommunityUrl) {
    whatsappCommunityLink.href = config.whatsappCommunityUrl;
  } else {
    whatsappCommunityLink.hidden = true;
  }
}

const facebookLink = document.getElementById("fbTile");
if (facebookLink) {
  if (config.facebookUrl) {
    facebookLink.href = config.facebookUrl;
  } else {
    facebookLink.hidden = true;
  }
}

const instagramLink = document.getElementById("igTile");
if (instagramLink) {
  if (config.instagramUrl) {
    instagramLink.href = config.instagramUrl;
  } else {
    instagramLink.hidden = true;
  }
}

const tiktokLink = document.getElementById("tiktokTile");
if (tiktokLink) {
  if (config.tiktokUrl) {
    const rawTikTok = config.tiktokUrl.trim();
    tiktokLink.href = /^https?:\/\//i.test(rawTikTok)
      ? rawTikTok
      : `https://${rawTikTok}`;
  } else {
    tiktokLink.hidden = true;
  }
}

/**
 * حفظ وتنزيل جهة الاتصال (vCard)
 * يستخدم الملف الثابت contact.vcf الخفيف والمنظم بدون target="_blank" لتجنب التبويب الفارغ على iOS Safari
 */
function saveContact() {
  const arabicFileName = `${config.fullName || config.name || "مؤسسة سيد عبيد المتكاملة"}.vcf`;
  const link = document.createElement("a");
  link.href = "contact.vcf";
  link.download = arabicFileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

const saveContactBtn = document.getElementById("saveContactBtn");
if (saveContactBtn) {
  saveContactBtn.addEventListener("click", saveContact);
}

// Place webp assets in frontend/public/blissora/services/
// Then import getServiceArtwork from this module.

const SERVICE_IMAGES = {
  90001: "90001-classic-haircut.webp",
  90002: "90002-nourishing-hair-spa.webp",
  90003: "90003-hair-colour.webp",
  90004: "90004-glow-facial.webp",
  90005: "90005-face-cleanup.webp",
  90006: "90006-eyebrow-threading.webp",
  90007: "90007-classic-manicure.webp",
  90008: "90008-spa-pedicure.webp",
  90009: "90009-occasion-makeup.webp",
  90010: "90010-relaxation-massage.webp",
  90011: "90011-keratin-treatment.webp",
  90012: "90012-gel-nail-polish.webp",
};

export function getServiceArtwork(service) {
  const file = SERVICE_IMAGES[Number(service?.id)];
  if (!file) return null;
  const base = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
  return `${base}blissora/services/${file}`;
}

const cache = new Map();

const buildCacheKey = (lat, lng) => {
  const latKey = typeof lat === "number" ? lat.toFixed(2) : "";
  const lngKey = typeof lng === "number" ? lng.toFixed(2) : "";
  return `${latKey},${lngKey}`;
};

export const reverseGeocode = async ({ lat, lng, signal } = {}) => {
  if (typeof lat !== "number" || typeof lng !== "number") return null;

  const key = buildCacheKey(lat, lng);
  if (cache.has(key)) return cache.get(key);

  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}&zoom=10&addressdetails=1`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  if (!res.ok) return null;

  const data = await res.json();
  const addr = data?.address || {};

  const city = addr.city || addr.town || addr.village || addr.suburb || addr.county;
  const state = addr.state;

  const label = [city, state].filter(Boolean).join(", ") || data?.display_name || null;
  if (label) cache.set(key, label);

  return label;
};

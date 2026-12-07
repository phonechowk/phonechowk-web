// Approximate centre points of cities, used by "Near me" to find the closest city that is switched on.
// The key is the city's slug (what admin's catalog creates from the name). A city added in admin that
// is not in this list still works everywhere, it just cannot be picked by "Near me" yet.
export const CITY_COORDS: Record<string, [number, number]> = {
  thatta: [24.7475, 67.9235],
  makli: [24.7439, 67.8903],
  gharo: [24.7414, 67.5879],
  sujawal: [24.6034, 68.0858],
  badin: [24.656, 68.837],
  karachi: [24.8607, 67.0011],
  hyderabad: [25.396, 68.3578],
  jamshoro: [25.4283, 68.2803],
  "mirpur-khas": [25.5276, 69.0159],
  mirpurkhas: [25.5276, 69.0159],
  nawabshah: [26.2483, 68.41],
  sukkur: [27.7052, 68.8574],
  larkana: [27.5589, 68.2264],
  lahore: [31.5204, 74.3587],
  islamabad: [33.6844, 73.0479],
  rawalpindi: [33.5651, 73.0169],
  faisalabad: [31.4504, 73.135],
  multan: [30.1575, 71.5249],
  peshawar: [34.0151, 71.5249],
  quetta: [30.1798, 66.975],
  gwadar: [25.1216, 62.3254],
};

export function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// A city this close (in km) counts as "nearby": used by Phones near me and by phone requests.
export const NEAR_KM = 40;

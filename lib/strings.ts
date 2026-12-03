// All visible text lives here, so Urdu (right-to-left) can be added later by
// copying this object to a `ur` version and choosing one by language.
// Placeholders like {n} are filled in with fmt().

export const en = {
  meta: {
    title: "PhoneChowk | Verified Used Phones",
    description:
      "PhoneChowk is a marketplace of verified used-phone shops. Browse real phones from real shopkeepers, then visit and buy with trust.",
  },
  nav: {
    home: "PhoneChowk home",
    browse: "Browse phones",
    join: "Join as a shop",
  },
  browse: {
    heading: "Used phones in Thatta",
    headingIn: "Used phones in {city}",
    headingAll: "Used phones",
    sub: "Real phones from verified shops. Message the shop on WhatsApp, then visit and check the phone before you pay.",
    city: "City",
    cityValue: "Thatta",
    results: "{n} phones",
    resultsOne: "1 phone",
    empty: "No phones match these filters.",
    emptyHint: "Try a wider price range or fewer filters.",
    demo: "Demo listings for testing. These are not real shops or phones.",
    filters: "Filters",
    apply: "Show results",
    reset: "Reset filters",
    loadError: "We could not load phones right now. Please try again in a moment.",
  },
  filters: {
    brand: "Brand",
    anyBrand: "All brands",
    priceMin: "Lowest price (Rs)",
    priceMax: "Highest price (Rs)",
    storage: "Storage",
    anyStorage: "Any storage",
    storageOption: "{n} GB",
    condition: "Condition",
    anyCondition: "Any condition",
    conditionMin: "{n}/10 and above",
    conditionPill: "{n}/10+",
    all: "All",
    price: "Price",
    priceUpTo: "Up to {n}",
    priceBetween: "{a} to {b}",
    priceFrom: "{n} and above",
    active: "Active filters",
    clearAll: "Clear all",
    any: "Any",
    customRange: "Your own price range",
    remove: "Remove filter: {name}",
    cityNote: "More cities soon",
    apply: "Apply price",
    pta: "PTA status",
    anyPta: "Any",
    sort: "Sort by",
  },
  sort: {
    newest: "Newest first",
    price_asc: "Price: low to high",
    price_desc: "Price: high to low",
  },
  pta: {
    pta_approved: "PTA approved",
    non_pta: "Non-PTA",
    unknown: "PTA status unknown",
  },
  status: {
    active: "Available",
    reserved: "Reserved",
    sold: "Sold",
  },
  listing: {
    back: "Back to all phones",
    ram: "{n} GB RAM",
    condition: "Condition",
    conditionValue: "{n}/10",
    battery: "Battery health",
    batteryValue: "{n}%",
    storage: "Storage",
    ramLabel: "RAM",
    colour: "Colour",
    pta: "PTA status",
    accessories: "Comes with",
    warranty: "Warranty",
    about: "About this phone",
    details: "Details",
    soldShop: "Sold by",
    shopArea: "Shop area",
    directions: "Open shop location on map",
    whatsapp: "Contact on WhatsApp",
    call: "Call the shop",
    soldNote: "This phone has been sold.",
    reservedNote: "This phone is reserved for a buyer. You can still ask the shop if it becomes available.",
    waMessage: "Hi, I saw the {phone} for {price} on PhoneChowk. Is it still available?",
    noPhoto: "No photo yet",
    checklistTitle: "Before you pay",
    checklist: [
      "Test the phone yourself: screen, camera, speaker, charging and network.",
      "Check the IMEI on the phone (dial *#06#) and ask the shop to show it matches the box or receipt.",
      "Check the PTA status in person.",
      "Ask for a receipt and for anything the shop promised, such as a charger, box or warranty.",
    ],
  },
  footer: {
    disclaimer:
      "PhoneChowk is a listing marketplace. Prices and phone conditions are set by each shop. Buyers and shops deal directly, and PhoneChowk is not a party to any sale. Please inspect any phone in person before paying.",
    terms: "Terms",
    privacy: "Privacy",
    home: "Home",
    copyright: "PhoneChowk",
  },
  errors: {
    notFoundTitle: "Page not found",
    notFoundBody: "We could not find that page. It may have been removed.",
    notFoundCta: "See all phones",
  },
};

export const t = en;

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
}

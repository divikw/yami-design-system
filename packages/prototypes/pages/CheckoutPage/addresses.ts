import type { Locale, Scenario } from "./checkout";

export type StreetAddress = {
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
};
export type Country = "US" | "CA";
export type PostalAddress = StreetAddress & { country: Country };
export type Address = PostalAddress & { name: string; phone: string; phoneRegion: Country };

export const addressTextLimit = 60;
export const phoneLimit = 14;

function compactPhone(value: string) {
  return value.replace(/[\s().-]/g, "");
}

// Both dialing regions already supply +1. Never count the prefix as a local digit.
export function localPhone(value: string) {
  return /^(?:\+?1)?([2-9]\d{9})$/.exec(compactPhone(value))?.[1];
}

export function phoneInput(value: string) {
  // Leave space for the next digit when formatting fills the native input.
  return value.length < phoneLimit ? value : compactPhone(value);
}

export function countryDefaults(country: Country): PostalAddress {
  return { country, street: "", unit: "", city: "", state: "", zip: "" };
}

export const blankAddress: Address = {
  name: "", phone: "", phoneRegion: "US", ...countryDefaults("US"),
};
export const countries = [
  { value: "US", label: "United States" }, { value: "CA", label: "Canada" },
] as const;
export const regions = {
  US: "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY",
  CA: "AB BC MB NB NL NS NT NU ON PE QC SK YT",
};

const brea = { street: "18 Orchard Lane", unit: "", city: "Brea", state: "CA", zip: "92821" };
export const locations: Record<Country, StreetAddress[]> = {
  US: [
    { street: "128 Maple Grove Drive", unit: "", city: "Irvine", state: "CA", zip: "92618" },
    { street: "56 Spring Lane", unit: "", city: "Pasadena", state: "CA", zip: "91101" },
    { street: "28 Lakeview Avenue", unit: "", city: "Seattle", state: "WA", zip: "98101" },
    { street: "87 Cedar Street", unit: "", city: "Portland", state: "OR", zip: "97205" },
    { street: "42 Park Place", unit: "", city: "New York", state: "NY", zip: "10007" },
    brea,
  ],
  CA: [
    { street: "38 Harbour Lane", unit: "", city: "Vancouver", state: "BC", zip: "V6B 1A1" },
    { street: "26 Birch Avenue", unit: "", city: "Toronto", state: "ON", zip: "M5V 2T6" },
  ],
};

export function addressBook(scenario: Scenario): Address[] {
  if (scenario === "no-address") return [];
  const home = scenario === "mixed-merchants" ? brea : locations.US[0];
  const canada: Address = { ...locations.CA[0], country: "CA", phoneRegion: "CA", name: "Casey Liu", phone: "(604) 555-0188" };
  const us: Address[] = [
    {
      ...blankAddress, ...home, name: "Alex Chen", phone: "(714) 555-0146",
      street: scenario === "long-address" ? `${home.street}, North Courtyard Apartments` : home.street,
      unit: scenario === "long-address" ? "Building 12, Floor 3, Suite 310, Receiving Office" : "Apt 302",
      zip: scenario === "undeliverable" ? "00000" : home.zip,
    },
    { ...blankAddress, ...locations.US[1], name: "Jamie Lin", phone: "(626) 555-0152" },
    { ...blankAddress, ...locations.US[2], name: "Morgan Lee", phone: "(206) 555-0124" },
    { ...blankAddress, ...locations.US[3], name: "Taylor Wu", phone: "(503) 555-0113", state: "WA" },
    { ...blankAddress, ...locations.US[4], name: "Sam Li", phone: "(212) 555-0168" },
  ];
  if (scenario === "single-address") return [us[0]];
  return scenario === "canada" ? [canada, ...us] : [...us, canada];
}

// The first entry is the order destination. The address book default is independent.
export function removeAddress(addresses: Address[], removed: Address, preferred?: Address) {
  const remaining = addresses.filter(address => address !== removed);
  const nextDefault = preferred && remaining.includes(preferred) ? preferred : remaining[0];
  if (removed === addresses[0] && nextDefault) {
    return { addresses: [nextDefault, ...remaining.filter(address => address !== nextDefault)], preferred: nextDefault };
  }
  return { addresses: remaining, preferred: nextDefault };
}

export function postalCode(zip: string, country: Country) {
  const value = zip.trim();
  return country === "CA" ? value.toUpperCase().replace(/^(.{3}) ?(.{3})$/, "$1 $2") : value;
}

export function normalizeAddress(address: PostalAddress): PostalAddress {
  const { country, state, street, unit, city, zip } = address;
  return { country, state, street: street.trim(), unit: unit.trim(), city: city.trim(), zip: postalCode(zip, country) };
}

// Additional postal examples need no suggested street or address-book entry.
const postalExamples = {
  US: [...locations.US, { zip: "10001", city: "New York", state: "NY" }, { zip: "98102", city: "Seattle", state: "WA" }],
  CA: locations.CA,
};

export function addressWarning(address: PostalAddress, locale: Locale) {
  const zip = postalCode(address.zip, address.country).replace(/-\d{4}$/, "");
  const known = postalExamples[address.country].find(item => item.zip === zip);
  if (!known || !address.city.trim() || !address.state ||
      (known.city.toLowerCase() === address.city.trim().toLowerCase() && known.state === address.state)) return "";
  return locale === "zh" ? `请核对城市、州或省和邮编。示例邮编 ${zip} 对应 ${known.city}, ${known.state}。`
    : `Check the city, state or province and postal code. The sample for ${zip} is ${known.city}, ${known.state}.`;
}

export function addressLengthError(locale: Locale, limit = addressTextLimit) {
  return locale === "zh" ? `请勿超过 ${limit} 个字符` : `Use up to ${limit} characters.`;
}

export function addressErrors(address: Address, locale: Locale) {
  const zh = locale === "zh";
  const errors: Partial<Record<keyof Address, string>> = {};
  if (!address.name.trim()) errors.name = zh ? "请输入姓名" : "Enter your full name.";
  else if (address.name.length > addressTextLimit) errors.name = addressLengthError(locale);
  if (address.phone.length > phoneLimit) errors.phone = addressLengthError(locale, phoneLimit);
  else if (!localPhone(address.phone)) errors.phone = zh ? "请输入有效的 10 位电话号码" : "Enter a valid 10-digit phone number.";
  return { ...errors, ...streetErrors(address, locale) };
}

export function savedAddressError(address: Address, locale: Locale = "en") {
  return Object.values(addressErrors(address, locale))[0];
}

export function streetErrors(address: PostalAddress, locale: Locale) {
  const zh = locale === "zh";
  const { country } = address;
  const errors: Partial<Record<keyof StreetAddress, string>> = {};
  if (!address.street.trim()) errors.street = zh ? "请输入街道地址" : "Enter your street address.";
  else if (address.street.length > addressTextLimit) errors.street = addressLengthError(locale);
  if (address.unit.length > addressTextLimit) errors.unit = addressLengthError(locale);
  if (!address.city.trim()) errors.city = zh ? "请输入城市" : "Enter your city.";
  else if (address.city.length > addressTextLimit) errors.city = addressLengthError(locale);
  if (!regions[country].split(" ").includes(address.state)) {
    errors.state = country === "CA" ? (zh ? "请选择省或地区" : "Select a province or territory.") : (zh ? "请选择州" : "Select a state.");
  }
  if (country === "CA") {
    if (!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] \d[ABCEGHJ-NPRSTV-Z]\d$/.test(postalCode(address.zip, country))) {
      errors.zip = zh ? "请输入加拿大邮编，如 V6B 1A1" : "Enter a Canadian postal code, e.g. V6B 1A1.";
    }
  } else if (!/^\d{5}(-\d{4})?$/.test(address.zip)) errors.zip = zh ? "请输入有效的邮编" : "Enter a valid ZIP code.";
  const mismatch = addressWarning(address, locale);
  if (!errors.zip && mismatch) errors.zip = mismatch;
  return errors;
}

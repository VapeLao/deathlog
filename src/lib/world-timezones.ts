export interface TimezoneRegion {
  state: string;
  tz: string;
}

export interface WorldCountry {
  code: string; // ISO-3166 alpha-2 lowercase, e.g. "mx", "us", "es"
  name: string;
  regions: TimezoneRegion[];
}

export const WORLD_TIMEZONES: WorldCountry[] = [
  {
    code: "mx",
    name: "Mexico",
    regions: [
      { state: "Ciudad de México (CDMX)", tz: "America/Mexico_City" },
      { state: "Monterrey / Nuevo León", tz: "America/Monterrey" },
      { state: "Guadalajara / Jalisco", tz: "America/Mexico_City" },
      { state: "Tijuana / Baja California", tz: "America/Tijuana" },
      { state: "Hermosillo / Sonora", tz: "America/Hermosillo" },
      { state: "Chihuahua", tz: "America/Chihuahua" },
      { state: "Mazatlán / Sinaloa", tz: "America/Mazatlan" },
      { state: "Cancún / Quintana Roo", tz: "America/Cancun" },
      { state: "Mérida / Yucatán", tz: "America/Merida" },
    ],
  },
  {
    code: "us",
    name: "United States",
    regions: [
      { state: "New York (Eastern)", tz: "America/New_York" },
      { state: "Miami / Florida", tz: "America/New_York" },
      { state: "Chicago / Illinois (Central)", tz: "America/Chicago" },
      { state: "Dallas / Texas", tz: "America/Chicago" },
      { state: "Denver / Colorado (Mountain)", tz: "America/Denver" },
      { state: "Phoenix / Arizona", tz: "America/Phoenix" },
      { state: "Los Angeles / California (Pacific)", tz: "America/Los_Angeles" },
      { state: "Seattle / Washington", tz: "America/Los_Angeles" },
      { state: "Anchorage / Alaska", tz: "America/Anchorage" },
      { state: "Honolulu / Hawaii", tz: "Pacific/Honolulu" },
    ],
  },
  {
    code: "ca",
    name: "Canada",
    regions: [
      { state: "Toronto / Ontario", tz: "America/Toronto" },
      { state: "Vancouver / British Columbia", tz: "America/Vancouver" },
      { state: "Montreal / Quebec", tz: "America/Toronto" },
      { state: "Calgary / Alberta", tz: "America/Edmonton" },
      { state: "Winnipeg / Manitoba", tz: "America/Winnipeg" },
      { state: "Halifax / Nova Scotia", tz: "America/Halifax" },
      { state: "St. John's / Newfoundland", tz: "America/St_Johns" },
    ],
  },
  {
    code: "es",
    name: "Spain",
    regions: [
      { state: "Madrid / Península", tz: "Europe/Madrid" },
      { state: "Barcelona / Cataluña", tz: "Europe/Madrid" },
      { state: "Islas Canarias", tz: "Atlantic/Canary" },
    ],
  },
  {
    code: "ar",
    name: "Argentina",
    regions: [
      { state: "Buenos Aires", tz: "America/Argentina/Buenos_Aires" },
      { state: "Córdoba", tz: "America/Argentina/Cordoba" },
      { state: "Mendoza", tz: "America/Argentina/Mendoza" },
      { state: "Rosario / Santa Fe", tz: "America/Argentina/Buenos_Aires" },
    ],
  },
  {
    code: "co",
    name: "Colombia",
    regions: [
      { state: "Bogotá", tz: "America/Bogota" },
      { state: "Medellín / Antioquia", tz: "America/Bogota" },
      { state: "Cali / Valle del Cauca", tz: "America/Bogota" },
    ],
  },
  {
    code: "cl",
    name: "Chile",
    regions: [
      { state: "Santiago", tz: "America/Santiago" },
      { state: "Punta Arenas / Magallanes", tz: "America/Punta_Arenas" },
      { state: "Isla de Pascua", tz: "Pacific/Easter" },
    ],
  },
  {
    code: "pe",
    name: "Peru",
    regions: [
      { state: "Lima", tz: "America/Lima" },
      { state: "Arequipa", tz: "America/Lima" },
      { state: "Cusco", tz: "America/Lima" },
    ],
  },
  {
    code: "ve",
    name: "Venezuela",
    regions: [{ state: "Caracas", tz: "America/Caracas" }],
  },
  {
    code: "ec",
    name: "Ecuador",
    regions: [
      { state: "Quito / Guayaquil", tz: "America/Guayaquil" },
      { state: "Galápagos", tz: "Pacific/Galapagos" },
    ],
  },
  {
    code: "bo",
    name: "Bolivia",
    regions: [{ state: "La Paz / Santa Cruz", tz: "America/La_Paz" }],
  },
  {
    code: "py",
    name: "Paraguay",
    regions: [{ state: "Asunción", tz: "America/Asuncion" }],
  },
  {
    code: "uy",
    name: "Uruguay",
    regions: [{ state: "Montevideo", tz: "America/Montevideo" }],
  },
  {
    code: "br",
    name: "Brazil",
    regions: [
      { state: "São Paulo / Rio de Janeiro", tz: "America/Sao_Paulo" },
      { state: "Manaus / Amazonas", tz: "America/Manaus" },
      { state: "Fortaleza / Nordeste", tz: "America/Fortaleza" },
      { state: "Rio Branco / Acre", tz: "America/Rio_Branco" },
    ],
  },
  {
    code: "do",
    name: "Dominican Republic",
    regions: [{ state: "Santo Domingo", tz: "America/Santo_Domingo" }],
  },
  {
    code: "pr",
    name: "Puerto Rico",
    regions: [{ state: "San Juan", tz: "America/Puerto_Rico" }],
  },
  {
    code: "cu",
    name: "Cuba",
    regions: [{ state: "La Habana", tz: "America/Havana" }],
  },
  {
    code: "pa",
    name: "Panama",
    regions: [{ state: "Ciudad de Panamá", tz: "America/Panama" }],
  },
  {
    code: "cr",
    name: "Costa Rica",
    regions: [{ state: "San José", tz: "America/Costa_Rica" }],
  },
  {
    code: "gt",
    name: "Guatemala",
    regions: [{ state: "Ciudad de Guatemala", tz: "America/Guatemala" }],
  },
  {
    code: "sv",
    name: "El Salvador",
    regions: [{ state: "San Salvador", tz: "America/El_Salvador" }],
  },
  {
    code: "hn",
    name: "Honduras",
    regions: [{ state: "Tegucigalpa", tz: "America/Tegucigalpa" }],
  },
  {
    code: "ni",
    name: "Nicaragua",
    regions: [{ state: "Managua", tz: "America/Managua" }],
  },
  {
    code: "gb",
    name: "United Kingdom",
    regions: [
      { state: "London / England", tz: "Europe/London" },
      { state: "Edinburgh / Scotland", tz: "Europe/London" },
      { state: "Manchester", tz: "Europe/London" },
    ],
  },
  {
    code: "fr",
    name: "France",
    regions: [
      { state: "Paris", tz: "Europe/Paris" },
      { state: "Lyon / Marseille", tz: "Europe/Paris" },
    ],
  },
  {
    code: "de",
    name: "Germany",
    regions: [
      { state: "Berlin", tz: "Europe/Berlin" },
      { state: "Munich / Frankfurt", tz: "Europe/Berlin" },
    ],
  },
  {
    code: "it",
    name: "Italy",
    regions: [
      { state: "Rome", tz: "Europe/Rome" },
      { state: "Milan", tz: "Europe/Rome" },
    ],
  },
  {
    code: "pt",
    name: "Portugal",
    regions: [
      { state: "Lisbon / Porto", tz: "Europe/Lisbon" },
      { state: "Azores", tz: "Atlantic/Azores" },
      { state: "Madeira", tz: "Atlantic/Madeira" },
    ],
  },
  {
    code: "nl",
    name: "Netherlands",
    regions: [{ state: "Amsterdam", tz: "Europe/Amsterdam" }],
  },
  {
    code: "be",
    name: "Belgium",
    regions: [{ state: "Brussels", tz: "Europe/Brussels" }],
  },
  {
    code: "ch",
    name: "Switzerland",
    regions: [{ state: "Zurich / Geneva", tz: "Europe/Zurich" }],
  },
  {
    code: "at",
    name: "Austria",
    regions: [{ state: "Vienna", tz: "Europe/Vienna" }],
  },
  {
    code: "se",
    name: "Sweden",
    regions: [{ state: "Stockholm", tz: "Europe/Stockholm" }],
  },
  {
    code: "no",
    name: "Norway",
    regions: [{ state: "Oslo", tz: "Europe/Oslo" }],
  },
  {
    code: "dk",
    name: "Denmark",
    regions: [{ state: "Copenhagen", tz: "Europe/Copenhagen" }],
  },
  {
    code: "fi",
    name: "Finland",
    regions: [{ state: "Helsinki", tz: "Europe/Helsinki" }],
  },
  {
    code: "ie",
    name: "Ireland",
    regions: [{ state: "Dublin", tz: "Europe/Dublin" }],
  },
  {
    code: "pl",
    name: "Poland",
    regions: [{ state: "Warsaw", tz: "Europe/Warsaw" }],
  },
  {
    code: "cz",
    name: "Czech Republic",
    regions: [{ state: "Prague", tz: "Europe/Prague" }],
  },
  {
    code: "gr",
    name: "Greece",
    regions: [{ state: "Athens", tz: "Europe/Athens" }],
  },
  {
    code: "ro",
    name: "Romania",
    regions: [{ state: "Bucharest", tz: "Europe/Bucharest" }],
  },
  {
    code: "ua",
    name: "Ukraine",
    regions: [{ state: "Kyiv", tz: "Europe/Kyiv" }],
  },
  {
    code: "ru",
    name: "Russia",
    regions: [
      { state: "Moscow", tz: "Europe/Moscow" },
      { state: "Yekaterinburg", tz: "Asia/Yekaterinburg" },
      { state: "Novosibirsk", tz: "Asia/Novosibirsk" },
      { state: "Vladivostok", tz: "Asia/Vladivostok" },
    ],
  },
  {
    code: "tr",
    name: "Turkey",
    regions: [{ state: "Istanbul / Ankara", tz: "Europe/Istanbul" }],
  },
  {
    code: "ae",
    name: "United Arab Emirates",
    regions: [{ state: "Dubai / Abu Dhabi", tz: "Asia/Dubai" }],
  },
  {
    code: "sa",
    name: "Saudi Arabia",
    regions: [{ state: "Riyadh", tz: "Asia/Riyadh" }],
  },
  {
    code: "il",
    name: "Israel",
    regions: [{ state: "Tel Aviv / Jerusalem", tz: "Asia/Jerusalem" }],
  },
  {
    code: "eg",
    name: "Egypt",
    regions: [{ state: "Cairo", tz: "Africa/Cairo" }],
  },
  {
    code: "ma",
    name: "Morocco",
    regions: [{ state: "Casablanca / Rabat", tz: "Africa/Casablanca" }],
  },
  {
    code: "za",
    name: "South Africa",
    regions: [{ state: "Johannesburg / Cape Town", tz: "Africa/Johannesburg" }],
  },
  {
    code: "ng",
    name: "Nigeria",
    regions: [{ state: "Lagos", tz: "Africa/Lagos" }],
  },
  {
    code: "in",
    name: "India",
    regions: [
      { state: "New Delhi / Mumbai", tz: "Asia/Kolkata" },
      { state: "Bengaluru", tz: "Asia/Kolkata" },
    ],
  },
  {
    code: "pk",
    name: "Pakistan",
    regions: [{ state: "Karachi / Islamabad", tz: "Asia/Karachi" }],
  },
  {
    code: "th",
    name: "Thailand",
    regions: [{ state: "Bangkok", tz: "Asia/Bangkok" }],
  },
  {
    code: "vn",
    name: "Vietnam",
    regions: [{ state: "Ho Chi Minh City / Hanoi", tz: "Asia/Ho_Chi_Minh" }],
  },
  {
    code: "id",
    name: "Indonesia",
    regions: [
      { state: "Jakarta (WIB)", tz: "Asia/Jakarta" },
      { state: "Bali / Makassar (WITA)", tz: "Asia/Makassar" },
      { state: "Jayapura (WIT)", tz: "Asia/Jayapura" },
    ],
  },
  {
    code: "my",
    name: "Malaysia",
    regions: [{ state: "Kuala Lumpur", tz: "Asia/Kuala_Lumpur" }],
  },
  {
    code: "sg",
    name: "Singapore",
    regions: [{ state: "Singapore", tz: "Asia/Singapore" }],
  },
  {
    code: "ph",
    name: "Philippines",
    regions: [{ state: "Manila", tz: "Asia/Manila" }],
  },
  {
    code: "cn",
    name: "China",
    regions: [
      { state: "Beijing / Shanghai", tz: "Asia/Shanghai" },
      { state: "Hong Kong", tz: "Asia/Hong_Kong" },
    ],
  },
  {
    code: "tw",
    name: "Taiwan",
    regions: [{ state: "Taipei", tz: "Asia/Taipei" }],
  },
  {
    code: "kr",
    name: "South Korea",
    regions: [{ state: "Seoul", tz: "Asia/Seoul" }],
  },
  {
    code: "jp",
    name: "Japan",
    regions: [
      { state: "Tokyo", tz: "Asia/Tokyo" },
      { state: "Osaka / Kyoto", tz: "Asia/Tokyo" },
    ],
  },
  {
    code: "au",
    name: "Australia",
    regions: [
      { state: "Sydney / Melbourne", tz: "Australia/Sydney" },
      { state: "Brisbane / Queensland", tz: "Australia/Brisbane" },
      { state: "Adelaide", tz: "Australia/Adelaide" },
      { state: "Perth", tz: "Australia/Perth" },
    ],
  },
  {
    code: "nz",
    name: "New Zealand",
    regions: [{ state: "Auckland / Wellington", tz: "Pacific/Auckland" }],
  },
];

export function getFlagUrl(code?: string): string | null {
  if (!code || !/^[a-z]{2}$/i.test(code)) return null;
  return `https://flagcdn.com/w40/${code.toLowerCase()}.png`;
}

export function findCountryByCode(code?: string): WorldCountry | undefined {
  if (!code) return undefined;
  return WORLD_TIMEZONES.find((c) => c.code === code.toLowerCase());
}

export function findLocationByTimezone(tz?: string): {
  country: WorldCountry;
  region: TimezoneRegion;
} | null {
  if (!tz) return null;
  for (const country of WORLD_TIMEZONES) {
    const match = country.regions.find((r) => r.tz === tz);
    if (match) return { country, region: match };
  }
  return null;
}

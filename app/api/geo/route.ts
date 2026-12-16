import { NextRequest, NextResponse } from "next/server";
import { City, Country, State } from "country-state-city";
import { venezuelaEstados, type VenezuelaEstado } from "@/lib/data/venezuela";

export interface GeoOption {
  value: string;
  label: string;
  code?: string;
}

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=86400, s-maxage=86400",
};

const normalizeKey = (value: string): string =>
  value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

const toUpperLabel = (value: string): string =>
  value.trim().toLocaleUpperCase("es-VE");

const regionNamesEs = new Intl.DisplayNames(["es"], { type: "region" });

const getSpanishCountryName = (isoCode: string, fallback: string): string => {
  try {
    const localized = regionNamesEs.of(isoCode);
    if (localized && localized.toUpperCase() !== isoCode.toUpperCase()) {
      return toUpperLabel(localized);
    }
  } catch {
    // Fallback al nombre de la librería
  }
  return toUpperLabel(fallback);
};

let cachedCountries: GeoOption[] | null = null;
const getCountries = (): GeoOption[] => {
  if (cachedCountries) return cachedCountries;

  const list = Country.getAllCountries().map((c) => {
    const label = getSpanishCountryName(c.isoCode, c.name);
    return { value: label, label, code: c.isoCode };
  });

  list.sort((a, b) => {
    if (a.code === "VE") return -1;
    if (b.code === "VE") return 1;
    return a.label.localeCompare(b.label, "es");
  });

  cachedCountries = list;
  return list;
};

const resolveCountryCode = (countryParam: string): string | null => {
  const key = normalizeKey(countryParam);
  if (!key) return null;
  if (key === "VE" || key === "VENEZUELA") return "VE";

  const countries = getCountries();
  const byExact = countries.find(
    (c) => normalizeKey(c.value) === key || c.code === key,
  );
  if (byExact?.code) return byExact.code;

  const raw = Country.getAllCountries().find(
    (c) => normalizeKey(c.name) === key || c.isoCode === key,
  );
  return raw?.isoCode ?? null;
};

const findVenezuelaEstado = (
  stateParam: string,
): VenezuelaEstado | undefined => {
  const key = normalizeKey(stateParam);
  if (!key) return undefined;

  return venezuelaEstados.find((e) => {
    const estadoKey = normalizeKey(e.estado);
    if (estadoKey === key) return true;
    // Alias histórico: Vargas <-> La Guaira
    if (
      (key === "LA GUAIRA" && estadoKey === "VARGAS") ||
      (key === "VARGAS" && estadoKey === "LA GUAIRA")
    ) {
      return true;
    }
    return false;
  });
};

const uniqueSortedOptions = (items: string[]): GeoOption[] => {
  const seen = new Map<string, string>();
  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const upper = toUpperLabel(trimmed);
    const key = normalizeKey(upper);
    if (!seen.has(key)) {
      seen.set(key, upper);
    }
  }
  return Array.from(seen.values())
    .sort((a, b) => a.localeCompare(b, "es"))
    .map((label) => ({ value: label, label }));
};

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type") ?? "countries";
  const countryParam = searchParams.get("country") ?? "";
  const stateParam = searchParams.get("state") ?? "";
  const municipalityParam = searchParams.get("municipality") ?? "";

  if (type === "countries") {
    return NextResponse.json(
      { options: getCountries() },
      { headers: CACHE_HEADERS },
    );
  }

  const countryCode = resolveCountryCode(countryParam);
  if (!countryCode) {
    return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
  }

  if (type === "states") {
    if (countryCode === "VE") {
      const options = uniqueSortedOptions(
        venezuelaEstados.map((e) =>
          normalizeKey(e.estado) === "VARGAS" ? "LA GUAIRA" : e.estado,
        ),
      );
      return NextResponse.json({ options }, { headers: CACHE_HEADERS });
    }

    const states = State.getStatesOfCountry(countryCode);
    const options = uniqueSortedOptions(states.map((s) => s.name));
    return NextResponse.json({ options }, { headers: CACHE_HEADERS });
  }

  if (type === "cities") {
    if (!stateParam.trim()) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }

    if (countryCode === "VE") {
      const estado = findVenezuelaEstado(stateParam);
      if (!estado) {
        return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
      }
      const isoStateCode = estado.iso_31662.split("-")[1] ?? "";
      const cscCities = isoStateCode
        ? City.getCitiesOfState("VE", isoStateCode).map((c) => c.name)
        : [];
      const vzlaCities = [
        ...(estado.ciudades ?? []),
        ...(estado.capital ? [estado.capital] : []),
        ...estado.municipios
          .map((m) => m.capital)
          .filter((c): c is string => Boolean(c)),
        ...cscCities,
      ];
      return NextResponse.json(
        { options: uniqueSortedOptions(vzlaCities) },
        { headers: CACHE_HEADERS },
      );
    }

    const stateKey = normalizeKey(stateParam);
    const matchedState = State.getStatesOfCountry(countryCode).find(
      (s) => normalizeKey(s.name) === stateKey || s.isoCode === stateKey,
    );
    if (!matchedState) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const cities = City.getCitiesOfState(countryCode, matchedState.isoCode);
    return NextResponse.json(
      { options: uniqueSortedOptions(cities.map((c) => c.name)) },
      { headers: CACHE_HEADERS },
    );
  }

  if (type === "municipalities") {
    if (countryCode !== "VE" || !stateParam.trim()) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const estado = findVenezuelaEstado(stateParam);
    if (!estado) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const options = uniqueSortedOptions(
      estado.municipios.map((m) => m.municipio),
    );
    return NextResponse.json({ options }, { headers: CACHE_HEADERS });
  }

  if (type === "parishes") {
    if (
      countryCode !== "VE" ||
      !stateParam.trim() ||
      !municipalityParam.trim()
    ) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const estado = findVenezuelaEstado(stateParam);
    if (!estado) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const muniKey = normalizeKey(municipalityParam);
    const muni = estado.municipios.find(
      (m) => normalizeKey(m.municipio) === muniKey,
    );
    if (!muni) {
      return NextResponse.json({ options: [] }, { headers: CACHE_HEADERS });
    }
    const options = uniqueSortedOptions(muni.parroquias);
    return NextResponse.json({ options }, { headers: CACHE_HEADERS });
  }

  return NextResponse.json({ options: [] }, { status: 400 });
}

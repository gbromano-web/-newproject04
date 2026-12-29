// United Kingdom location tree: City or county > Area. Coordinates are
// approximate centres for map pins, not boundaries. Each top-level place
// records its nation, because property tax differs: SDLT in England and
// Northern Ireland, LBTT in Scotland, LTT in Wales (see ./financing.ts).
//
// No advertising permit applies in the UK. Every listing instead shows its
// "material information" (council tax band, tenure, EPC rating), enforced by
// the database for live UK listings.

import type { LocationNode } from "../ph/locations";

export type Nation = "ENGLAND" | "SCOTLAND" | "WALES" | "NORTHERN_IRELAND";

const area = (name: string, lat: number, lng: number, aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "DISTRICT", lat, lng, aliases, popular,
});
const city = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "PROVINCE", lat, lng, aliases, popular, children,
});

export const UK_LOCATIONS: LocationNode[] = [
  city("London", 51.5072, -0.1276, [
    area("Kensington and Chelsea", 51.4991, -0.1938, ["Kensington", "Chelsea", "Notting Hill", "South Kensington"], true),
    area("Westminster", 51.4975, -0.1357, ["Mayfair", "Marylebone", "Soho", "Belgravia", "Pimlico"], true),
    area("Camden", 51.5290, -0.1255, ["Hampstead", "King's Cross", "Primrose Hill"]),
    area("Islington", 51.5465, -0.1058, ["Angel", "Highbury"]),
    area("Hackney", 51.5450, -0.0553, ["Shoreditch", "Dalston"]),
    area("Tower Hamlets", 51.5099, -0.0059, ["Canary Wharf", "Wapping", "Whitechapel"], true),
    area("Southwark", 51.5035, -0.0804, ["London Bridge", "Bermondsey", "Peckham"]),
    area("Wandsworth", 51.4567, -0.1910, ["Battersea", "Nine Elms", "Clapham", "Putney"], true),
    area("Hammersmith and Fulham", 51.4927, -0.2339, ["Fulham", "Hammersmith", "Shepherd's Bush"]),
    area("Greenwich", 51.4892, 0.0648, ["Greenwich Peninsula", "Blackheath"]),
    area("Richmond upon Thames", 51.4479, -0.3260, ["Richmond", "Twickenham"]),
    area("City of London", 51.5155, -0.0922, ["The City", "Barbican"]),
  ], ["Greater London"], true),
  city("Manchester", 53.4808, -2.2426, [
    area("Manchester City Centre", 53.4794, -2.2453, ["Northern Quarter", "Spinningfields", "Deansgate"], true),
    area("Salford Quays", 53.4710, -2.2950, ["MediaCityUK", "Salford"]),
    area("Didsbury", 53.4160, -2.2310, []),
  ], ["Greater Manchester"], true),
  city("Birmingham", 52.4862, -1.8904, [
    area("Birmingham City Centre", 52.4797, -1.9026, ["Jewellery Quarter", "Digbeth"]),
    area("Edgbaston", 52.4630, -1.9330, []),
  ], [], true),
  city("Liverpool", 53.4084, -2.9916, [
    area("Liverpool City Centre", 53.4058, -2.9870, ["Baltic Triangle", "Liverpool Waterfront"]),
  ]),
  city("Leeds", 53.8008, -1.5491, [
    area("Leeds City Centre", 53.7965, -1.5478, []),
    area("Headingley", 53.8193, -1.5780, []),
  ]),
  city("Bristol", 51.4545, -2.5879, [
    area("Clifton", 51.4560, -2.6200, []),
    area("Harbourside", 51.4490, -2.6020, []),
  ]),
  city("Oxford", 51.7520, -1.2577, [], ["Oxfordshire"]),
  city("Cambridge", 52.2053, 0.1218, [], ["Cambridgeshire"]),
  city("Brighton", 50.8225, -0.1372, [area("Hove", 50.8279, -0.1689, [])], ["Brighton and Hove"]),
  city("Edinburgh", 55.9533, -3.1883, [
    area("New Town", 55.9560, -3.1970, []),
    area("Leith", 55.9750, -3.1700, []),
    area("Stockbridge", 55.9590, -3.2090, []),
  ], [], true),
  city("Glasgow", 55.8642, -4.2518, [
    area("West End", 55.8740, -4.2930, ["Hillhead"]),
    area("Merchant City", 55.8590, -4.2450, []),
  ]),
  city("Cardiff", 51.4816, -3.1791, [area("Cardiff Bay", 51.4640, -3.1650, [])]),
  city("Belfast", 54.5973, -5.9301, [area("Titanic Quarter", 54.6080, -5.9080, [])]),
];

/** Which nation each top-level place is in (for property tax) */
export const UK_NATION: Record<string, Nation> = {
  London: "ENGLAND", Manchester: "ENGLAND", Birmingham: "ENGLAND", Liverpool: "ENGLAND", Leeds: "ENGLAND",
  Bristol: "ENGLAND", Oxford: "ENGLAND", Cambridge: "ENGLAND", Brighton: "ENGLAND",
  Edinburgh: "SCOTLAND", Glasgow: "SCOTLAND", Cardiff: "WALES", Belfast: "NORTHERN_IRELAND",
};
export const nationOf = (topPlace?: string | null): Nation => (topPlace && UK_NATION[topPlace]) || "ENGLAND";

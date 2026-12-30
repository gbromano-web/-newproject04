// Malaysia location tree: State (or federal territory) > City > Area. Coordinates
// are approximate centres for map pins, not boundaries. Covers the markets buyers
// search most: Kuala Lumpur, the Klang Valley (Selangor, Putrajaya), Penang,
// Johor Bahru and Iskandar, Melaka, and the resort and Borneo cities.
//
// No place sets `adPermit`: Malaysia's advertising permit (the developer's KPKT
// advertising and sales permit) applies to new projects only, so the listing
// trigger asks for it on new launches rather than by place.

import type { LocationNode } from "../ph/locations";

const area = (name: string, lat: number, lng: number, aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "DISTRICT", lat, lng, aliases, popular,
});
const city = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "CITY", lat, lng, aliases, popular, children,
});
const state = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "PROVINCE", lat, lng, aliases, popular, children,
});

export const MY_LOCATIONS: LocationNode[] = [
  state("Kuala Lumpur", 3.139, 101.6869, [
    area("KLCC", 3.1579, 101.7123, ["Kuala Lumpur City Centre", "Jalan Ampang"], true),
    area("Bukit Bintang", 3.1466, 101.7101, [], true),
    area("Mont Kiara", 3.1717, 101.6503, ["Mont'Kiara"], true),
    area("Bangsar", 3.1297, 101.6787, ["Bangsar South"], true),
    area("Sri Hartamas", 3.1621, 101.6503, ["Desa Sri Hartamas"]),
    area("Damansara Heights", 3.1487, 101.6618, ["Bukit Damansara"]),
    area("Cheras", 3.1059, 101.727),
    area("Bukit Jalil", 3.0583, 101.6913),
    area("Sentul", 3.1857, 101.6929),
  ], ["KL", "Wilayah Persekutuan Kuala Lumpur"], true),
  state("Selangor", 3.0738, 101.5183, [
    city("Petaling Jaya", 3.1073, 101.6067, [
      area("Damansara Utama", 3.1361, 101.6207, ["Uptown", "SS21"]),
      area("Ara Damansara", 3.1181, 101.5859),
    ], ["PJ"], true),
    city("Subang Jaya", 3.0567, 101.5851, [], ["USJ", "SS15"], true),
    city("Shah Alam", 3.0733, 101.5185),
    city("Cyberjaya", 2.9213, 101.6559),
    city("Puchong", 3.0285, 101.6206),
    city("Klang", 3.0449, 101.4456, [], ["Port Klang"]),
  ], [], true),
  state("Putrajaya", 2.9264, 101.6964, [], ["Wilayah Persekutuan Putrajaya"]),
  state("Penang", 5.4141, 100.3288, [
    city("George Town", 5.4141, 100.3288, [
      area("Gurney", 5.4373, 100.3096, ["Gurney Drive", "Pulau Tikus"], true),
      area("Tanjung Tokong", 5.4561, 100.3062, ["Seri Tanjung Pinang"]),
      area("Tanjung Bungah", 5.4669, 100.281),
    ], ["Georgetown", "Penang Island"], true),
    city("Batu Ferringhi", 5.4718, 100.2465),
    city("Bayan Lepas", 5.2945, 100.2593),
    city("Seberang Perai", 5.399, 100.3984, [
      area("Butterworth", 5.3991, 100.3638),
      area("Bukit Mertajam", 5.3631, 100.4667),
    ], ["Penang mainland", "Prai"]),
  ], ["Pulau Pinang"], true),
  state("Johor", 1.4854, 103.7618, [
    city("Johor Bahru", 1.4927, 103.7414, [], ["JB"], true),
    city("Iskandar Puteri", 1.426, 103.6436, [], ["Medini", "Nusajaya", "Puteri Harbour"], true),
    city("Desaru", 1.544, 104.2618),
  ]),
  state("Melaka", 2.1896, 102.2501, [city("Melaka City", 2.1896, 102.2501, [], ["Malacca", "Bandar Hilir"])], ["Malacca"]),
  state("Negeri Sembilan", 2.7258, 101.9424, [city("Seremban", 2.7259, 101.9378)]),
  state("Perak", 4.5921, 101.0901, [city("Ipoh", 4.5975, 101.0901)]),
  state("Pahang", 3.8126, 103.3256, [
    city("Genting Highlands", 3.4236, 101.7932, [], ["Genting"]),
    city("Cameron Highlands", 4.4718, 101.3767, [], ["Tanah Rata", "Brinchang"]),
    city("Kuantan", 3.8077, 103.326),
  ]),
  state("Kedah", 6.1184, 100.3685, [city("Langkawi", 6.35, 99.8, [], ["Pulau Langkawi", "Pantai Cenang"], true)]),
  state("Sabah", 5.9788, 116.0753, [city("Kota Kinabalu", 5.9804, 116.0735, [], ["KK"], true)]),
  state("Sarawak", 1.5533, 110.3592, [city("Kuching", 1.5535, 110.3593)]),
];

/**
 * Minimum prices for foreign buyers in the states where published guides agree
 * (December 2026); every purchase also needs the state's consent. Other states
 * set their own minimums: the calculator tells buyers to check.
 */
export const FOREIGN_MIN: Record<string, { strata: number; landed: number }> = {
  "Kuala Lumpur": { strata: 1_000_000, landed: 1_000_000 },
  Selangor: { strata: 2_000_000, landed: 2_000_000 },
  "Penang Island": { strata: 1_000_000, landed: 3_000_000 },
  "Penang mainland": { strata: 500_000, landed: 1_000_000 },
  Johor: { strata: 1_000_000, landed: 1_000_000 },
};

/** The FOREIGN_MIN key for a listing: its state, with Penang split at the strait. */
export function foreignMinKey(stateName: string, cityName?: string): string | null {
  if (stateName === "Penang") return cityName === "Seberang Perai" ? "Penang mainland" : "Penang Island";
  return stateName in FOREIGN_MIN ? stateName : null;
}

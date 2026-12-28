// Thailand location tree: Province > City (where it matters) > Area. Coordinates
// are approximate centres for map pins, not boundaries. Covers the markets
// foreign buyers search most: Bangkok, Phuket, Pattaya (Chonburi), Chiang Mai,
// Hua Hin, Koh Samui and Krabi.
//
// No advertising permit applies in Thailand, so no place sets `adPermit`.
// Foreigners may own condo units freehold within each building's 49% foreign
// quota (Condominium Act B.E. 2522, s. 19), but not land: agents declare per
// listing whether a condo has foreign quota available.

import type { LocationNode } from "../ph/locations";

const area = (name: string, lat: number, lng: number, aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "DISTRICT", lat, lng, aliases, popular,
});
const city = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "CITY", lat, lng, aliases, popular, children,
});
const province = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "PROVINCE", lat, lng, aliases, popular, children,
});

export const TH_LOCATIONS: LocationNode[] = [
  province("Bangkok", 13.7563, 100.5018, [
    area("Sukhumvit", 13.7367, 100.5608, [], true),
    area("Asok", 13.7371, 100.5603, ["Asoke"], true),
    area("Phrom Phong", 13.7305, 100.5696, ["Phromphong"], true),
    area("Thong Lo", 13.7246, 100.5786, ["Thonglor", "Thong Lor"], true),
    area("Ekkamai", 13.7196, 100.5852, ["Ekamai"]),
    area("On Nut", 13.7056, 100.6011, ["Onnut"]),
    area("Silom", 13.7286, 100.5341, [], true),
    area("Sathorn", 13.7208, 100.5293, ["Sathon"], true),
    area("Riverside", 13.7203, 100.5136, ["Chao Phraya"]),
    area("Ratchadaphisek", 13.7714, 100.5735, ["Ratchada", "Rama 9"]),
    area("Ari", 13.7797, 100.5446, ["Ari Samphan"]),
    area("Lumphini", 13.7314, 100.5414, ["Ploenchit", "Chidlom", "Langsuan"]),
    area("Bang Na", 13.6681, 100.6045, ["Bangna"]),
  ], ["Krung Thep", "BKK"], true),
  province("Phuket", 7.8804, 98.3923, [
    area("Patong", 7.8961, 98.2966, [], true),
    area("Kamala", 7.9501, 98.2826, []),
    area("Bang Tao", 7.9947, 98.2939, ["Bangtao", "Laguna", "Cherng Talay"], true),
    area("Surin", 7.9758, 98.2790, ["Surin Beach"]),
    area("Kata", 7.8205, 98.2989, ["Kata Noi"]),
    area("Karon", 7.8467, 98.2947, []),
    area("Rawai", 7.7797, 98.3256, ["Nai Harn"], true),
    area("Phuket Town", 7.8847, 98.3880, ["Old Town"]),
  ], [], true),
  province("Chonburi", 13.3611, 100.9847, [
    city("Pattaya", 12.9236, 100.8825, [
      area("Central Pattaya", 12.9311, 100.8800, ["Pattaya City"]),
      area("Jomtien", 12.8780, 100.8740, [], true),
      area("Na Jomtien", 12.8130, 100.9040, []),
      area("Pratumnak", 12.9120, 100.8680, ["Pratamnak"]),
      area("Wong Amat", 12.9620, 100.8830, ["Wongamat", "Naklua"], true),
    ], [], true),
    city("Si Racha", 13.1737, 100.9311, [], ["Sriracha"]),
  ]),
  province("Chiang Mai", 18.7883, 98.9853, [
    area("Nimman", 18.7999, 98.9676, ["Nimmanhaemin"], true),
    area("Old City", 18.7877, 98.9931, []),
    area("Hang Dong", 18.6878, 98.9197, []),
    area("San Sai", 18.8472, 99.0383, []),
  ], [], true),
  province("Prachuap Khiri Khan", 11.8124, 99.7973, [
    city("Hua Hin", 12.5684, 99.9577, [
      area("Khao Takiab", 12.5190, 99.9800, ["Khao Tao"]),
    ], [], true),
  ]),
  province("Surat Thani", 9.1382, 99.3215, [
    city("Koh Samui", 9.5120, 100.0136, [
      area("Chaweng", 9.5326, 100.0613, [], true),
      area("Lamai", 9.4708, 100.0444, []),
      area("Bophut", 9.5560, 100.0270, ["Bo Phut", "Fisherman's Village"]),
    ], ["Ko Samui", "Samui"], true),
    city("Koh Phangan", 9.7380, 100.0130, [], ["Ko Pha Ngan"]),
  ]),
  province("Krabi", 8.0863, 98.9063, [
    area("Ao Nang", 8.0335, 98.8248, ["Aonang"]),
  ]),
];

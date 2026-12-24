// Saudi Arabia location tree: City > District. Coordinates are approximate
// centres for map pins, not boundaries. Cities are stored at the PROVINCE level
// (like the emirates) so "Al Olaya, Riyadh" reads like "Dubai Marina, Dubai".
//
// `adPermit`: every property ad in the Kingdom needs its own REGA advertising
// licence (Real Estate Brokerage Law and REGA's marketing and advertising rules),
// so it is set on every city and the database enforces it before a listing goes live.
//
// Where non-Saudis may buy is set by the Cabinet's Geographic Zones Document
// (June 2026): approved zones in Riyadh, Jeddah, Makkah and Madinah, and one home
// for a legal resident elsewhere. The site does not decide zones: agents declare
// "open to non-Saudi buyers" per listing, as with freehold in the UAE.

import type { LocationNode } from "../ph/locations";

const REGA_AD = "REGA advertising licence";
const district = (name: string, lat: number, lng: number, aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "DISTRICT", lat, lng, aliases, popular,
});
const city = (name: string, lat: number, lng: number, children: LocationNode[] = [], aliases: string[] = [], popular = false): LocationNode => ({
  name, level: "PROVINCE", lat, lng, aliases, popular, adPermit: REGA_AD, children,
});

export const SA_LOCATIONS: LocationNode[] = [
  city("Riyadh", 24.7136, 46.6753, [
    district("Al Olaya", 24.6907, 46.6857, ["Olaya", "Olaia"], true),
    district("King Abdullah Financial District", 24.7609, 46.6404, ["KAFD"], true),
    district("Al Malqa", 24.808, 46.61, ["Malqa"], true),
    district("Hittin", 24.765, 46.6, ["Hiteen"], true),
    district("Al Narjis", 24.85, 46.66, ["Narjis"]),
    district("Al Yasmin", 24.82, 46.645, ["Yasmin"]),
    district("Al Sahafa", 24.81, 46.64, ["Sahafa"]),
    district("Al Nakheel", 24.745, 46.63, ["Nakheel"]),
    district("Al Aqiq", 24.78, 46.62, ["Aqiq"]),
    district("Diriyah", 24.7342, 46.5755, ["Ad Diriyah"]),
  ], [], true),
  city("Jeddah", 21.4858, 39.1925, [
    district("Al Shati", 21.585, 39.11, ["Ash Shati", "Corniche"], true),
    district("Obhur", 21.72, 39.1, ["North Obhur", "Abhur"], true),
    district("Al Rawdah", 21.565, 39.155, ["Rawdah"]),
    district("Al Zahra", 21.58, 39.14, ["Zahra"]),
    district("Al Salamah", 21.585, 39.16, ["Salamah"]),
    district("Al Hamra", 21.535, 39.165, ["Hamra"]),
    district("Al Basateen", 21.6, 39.12, ["Basateen"]),
  ], [], true),
  city("Makkah", 21.3891, 39.8579, [
    district("Al Aziziyah", 21.405, 39.89, ["Aziziyah"]),
    district("Al Awali", 21.36, 39.86, ["Awali"]),
  ], ["Mecca", "Makkah Al Mukarramah"]),
  city("Madinah", 24.5247, 39.5692, [
    district("Quba", 24.44, 39.62),
    district("Al Aziziyah", 24.43, 39.6, ["Aziziyah"]),
  ], ["Medina", "Al Madinah Al Munawwarah"]),
  city("Dammam", 26.4207, 50.0888, [
    district("Al Shati (Dammam)", 26.46, 50.12, ["Ash Shati Dammam"]),
    district("Al Faisaliyah", 26.42, 50.04, ["Faisaliyah"]),
  ], [], true),
  city("Al Khobar", 26.2172, 50.1971, [
    district("Al Khobar Al Shamaliyah", 26.29, 50.21, ["North Khobar"]),
    district("Al Ulaya (Khobar)", 26.26, 50.2, ["Olaya Khobar"]),
  ], ["Khobar"], true),
  city("Dhahran", 26.2361, 50.0393),
  city("Taif", 21.2703, 40.4158, [], ["At Taif"]),
  city("Abha", 18.2164, 42.5053),
  city("AlUla", 26.6085, 37.9232, [], ["Al Ula"]),
];

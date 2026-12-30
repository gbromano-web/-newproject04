// Professional photography for the hero slides and destination cards.
//
// All photos are free for commercial use under the Unsplash License
// (https://unsplash.com/license). Attribution is not required, but we credit
// photographers on the slide caption as good practice. Each entry was checked
// on its Unsplash page for location and licence; several photos tagged
// "Banaue" on Unsplash are actually Bali or China, so locations matter.
//
// Production: copy these into Supabase Storage and store the keys on
// HeroBanner.imageKey so the site does not depend on Unsplash's CDN.

export interface Photo {
  src: string; // images.unsplash.com base URL without query params
  alt: string;
  photographer: string;
  profileUrl: string;
  pageUrl: string;
  /** CSS object-position, to keep the subject in frame when cropped */
  position?: string;
  /** Local placeholder shown while loading or if the CDN is unreachable */
  fallback?: string;
  /** Agent upload in Supabase Storage: served as is, no Unsplash resizing */
  upload?: boolean;
}

const UTM = "utm_source=go_search_property&utm_medium=referral";

const ph = (name: string) => `/images/listings/${name}.svg`;

function unsplash(id: string, photoPage: string, photographer: string, username: string, alt: string, fallback?: string, position?: string): Photo {
  return {
    src: `https://images.unsplash.com/${id}`,
    alt,
    photographer,
    profileUrl: `https://unsplash.com/@${username}?${UTM}`,
    pageUrl: `https://unsplash.com/photos/${photoPage}?${UTM}`,
    position,
    fallback,
  };
}

export const PHOTOS = {
  elNido: unsplash(
    "photo-1771533680002-5210c217a16f", "Tm0XygW6gN8", "Jared Rice", "jareddrice",
    "Limestone cliffs around a turquoise cove in El Nido, Palawan", ph("lot-1"),
  ),
  elNidoLagoon: unsplash(
    "photo-1746260948442-4c5ba23d9a7b", "Vb2eRgWU7rc", "Roman Lezhnin", "i_am_5_percent",
    "Turquoise water framed by lush cliffs in El Nido, Palawan", ph("lot-1"),
  ),
  bgc: unsplash(
    "photo-1596564309076-01c1868b07a4", "iacKpANQHNA", "OJ Serrano", "senyor_oj",
    "Aerial view of high-rise buildings in Bonifacio Global City, Taguig", ph("tower-1"),
  ),
  batad: unsplash(
    "photo-1714746093223-083b10d1d9d5", "pozDysoeJ9Y", "Omri D. Cohen", "omridcohen",
    "Batad rice terraces and village in Banaue, Ifugao",
  ),
  mayon: unsplash(
    "photo-1555590858-be28a58c2688", "Z5xHpUH9o8Y", "Camille San Vicente", "camillesanvicente",
    "Mayon Volcano behind the Cagsawa Ruins bell tower in Legazpi, Albay",
  ),
  chocolateHills: unsplash(
    "photo-1546068996-8da61faeceaa", "tyMVaFXcksU", "Zed Benson", "zedbenson",
    "Rolling Chocolate Hills in Bohol",
  ),

  // UAE: hero slides and emirate cards. Each one checked on its Unsplash page
  // for location (shown on the page) and the free Unsplash License (not Unsplash+).
  dubaiMarinaSunset: unsplash(
    "photo-1768463852017-921060ff24fe", "zXhqWOi2uXw", "Dawid Tkocz", "dawidtkocz",
    "A yacht sailing past the Dubai Marina towers at sunset", ph("tower-2"),
  ),
  dubaiMarinaDhows: unsplash(
    "photo-1721448277816-22bf6c8ec8dd", "w8aJFxiwtBc", "Kate Trysh", "katetrysh",
    "Dubai skyline across the marina, with traditional wooden boats on the waterfront", ph("tower-1"),
  ),
  abuDhabiMosque: unsplash(
    "photo-1512632578888-169bbbc64f33", "kZ1zThg6G40", "David Rodrigo", "david__r",
    "The Sheikh Zayed Grand Mosque in Abu Dhabi reflected in its pools at low sun",
  ),
  jebelJais: unsplash(
    "photo-1680425982087-9f6f25861db1", "8B9DS9ycgws", "Dilip James", "dilipjames",
    "Mountain peaks seen from Jebel Jais, the highest point in the UAE, Ras Al Khaimah",
  ),
  sharjahNoorIsland: unsplash(
    "photo-1627120697861-84c863582194", "N0apqUzaOzU", "Hassan Pasha", "hpzworkz",
    "Aerial view of Al Noor Island and the Al Majaz waterfront in Sharjah",
  ),
  sharjahNoorIslandTrees: unsplash(
    "photo-1640808238224-5520de93c939", "dfQL-mleVZc", "Eslam Tawakol", "eslamtawakol",
    "Aerial view of a building among the trees on Al Noor Island, Sharjah",
  ),
  ajmanPark: unsplash(
    "photo-1552141749-ba50d44c9a9f", "i3zVQHDpD68", "Jasin Jose", "jayzeejj",
    "Al Yasmin Park on Sheikh Zayed Street, Ajman",
  ),
  ummAlQuwainBeach: unsplash(
    "photo-1617298126699-b58d6a0bae56", "lNkZt4XJ1M0", "Walid A", "walidphotos",
    "A fishing boat on Umm Al Quwain beach",
  ),
  fujairahMountains: unsplash(
    "photo-1648814037760-1dd4d3169a26", "7zZIGt4cic8", "Yachuzz X1", "yachuzzmp",
    "Fujairah with palm trees and the Hajar Mountains behind",
  ),

  // Sample listing photos (stand-ins until agents upload their own)
  condoLiving: unsplash(
    "photo-1758565811176-ccd94357a844", "12WFO8yWrsw", "Caroline Badran", "___atmos",
    "Living room with floor-to-ceiling windows and a city view", ph("interior-1"),
  ),
  condoLounge: unsplash(
    "photo-1758448511322-8bfc73daf606", "yxO8YG082v8", "Aalo Lens", "aalolens",
    "Modern lounge with a sofa and wide city views", ph("interior-2"),
  ),
  condoTower: unsplash(
    "photo-1564644597667-c82bd44452f5", "iDgXYorA_Ro", "cheng feng", "chengfengrecord",
    "Residential high-rise against a clear blue sky", ph("tower-3"),
  ),
  housePool: unsplash(
    "photo-1711114378455-b1f479d94a19", "Tw1dYTSPSpI", "Zoshua Colah", "zoshuacolah",
    "House with a tropical outdoor swimming pool", ph("villa-2"),
  ),
  townhouses: unsplash(
    "photo-1760473537243-72168ffd273c", "Ph06_YFjRu0", "Roger Starnes Sr", "rstar50",
    "Row of new townhouses", ph("townhouse-2"),
  ),
  taalView: unsplash(
    "photo-1589182175047-646fdcdb5d14", "qDVOuo3kA3M", "Lance Lozano", "lartdelance",
    "Green ridge overlooking Taal Lake", ph("lot-1"),
  ),
  houseGarden: unsplash(
    "photo-1758448756207-54505680d130", "eWOgoFHlE8g", "Aalo Lens", "aalolens",
    "Modern stone-and-concrete house with tall windows and a lush garden", ph("villa-1"),
  ),
  bedroomWhite: unsplash(
    "photo-1741559935512-3b018321e35f", "HajDIO6PKFk", "Brunxs", "brunxs",
    "Bright, minimalist white bedroom in morning sunlight", ph("interior-3"),
  ),
  bedroomDesk: unsplash(
    "photo-1758060215425-303300b1c7e2", "bhoMFZB_6Bg", "Clay Banks", "claybanks",
    "Sunlit bedroom with a large bed, desk and plants", ph("interior-3"),
  ),
  kitchenLiving: unsplash(
    "photo-1737898415581-7dea57a1905b", "kE6Luqa4bBQ", "Prydumano Design", "prydumanodesign",
    "Open kitchen and living area with wooden furniture", ph("interior-4"),
  ),

  // Saudi Arabia: hero slides and city cards. Each one checked on its Unsplash page
  // for location (shown on the page) and the free Unsplash License (not Unsplash+).
  riyadhKingdomCentre: unsplash(
    "photo-1506795213373-430e921fe2ed", "f5ZB0LHwi0s", "Hala AlGhanim", "hala097",
    "The Kingdom Centre tower in Riyadh against a pink and orange evening sky", ph("tower-1"),
  ),
  riyadhFaisaliah: unsplash(
    "photo-1699023654953-ce7fd12741fb", "-ASWZHhRyFw", "Youcef Bouzouina", "youcefbouzouina",
    "Al Faisaliah Tower in Riyadh behind a palm tree", ph("tower-2"),
  ),
  jeddahSunset: unsplash(
    "photo-1601672474201-97038f7c0132", "NUSPjBIyOJE", "Saad Alfozan", "safawzan",
    "The Red Sea at sunset off Jeddah",
  ),
  alulaAshar: unsplash(
    "photo-1733896502846-c37ff5a28f5b", "XMlKElEbl7o", "Zhifei Zhou", "phoebezzf",
    "Sandstone cliffs in the Ashar Valley, AlUla",
  ),

  // Thailand: checked on Unsplash pages for location and the free licence (28 Dec 2026)
  bangkokRiverNight: unsplash(
    "photo-1729658189582-3c4e13cb213b", "g8FVrGbpUrI", "allPhoto Bangkok", "allphotobangkok",
    "Bangkok's skyline at night across the Chao Phraya River, seen from Icon Siam",
  ),
  bangkokTowers: unsplash(
    "photo-1521566878949-d0febfb1e9bb", "k3fmuSvQi2A", "Joshua Rawson-Harris", "joshrh19",
    "High-rise towers in central Bangkok from above",
  ),
  phuketBeach: unsplash(
    "photo-1687622675019-2f2c5aaebe38", "v6qTdfXEnO4", "Ben Koorengevel", "benkoorengevel",
    "A beach in Phuket with palm trees and a hammock",
  ),
  pattayaSkyline: unsplash(
    "photo-1584695930341-e3c68ddb1924", "dUyZYo9s4sg", "Kseniia Ilinykh", "sizzzikova",
    "High-rise towers along the seafront in Pattaya",
  ),
  chiangMaiDoiSuthep: unsplash(
    "photo-1702910682817-c0e11a4362b9", "cCgFOx6EHV0", "Marloes van der Veer", "mvdv99",
    "The golden chedi of Wat Phra That Doi Suthep above Chiang Mai",
  ),
  huaHinBeach: unsplash(
    "photo-1754758652915-1061b6cc22c9", "yxINt3KtV0s", "LM K.", "yellowspiglet",
    "The beach and sea at Hua Hin",
  ),
  samuiCoast: unsplash(
    "photo-1572529593091-6c05c37cacc7", "EerfoqyC7aM", "Yavor Punchev", "yavor",
    "Palm trees and houses along the shore of Koh Samui",
  ),
  aoNangSunset: unsplash(
    "photo-1722483537725-3807a1bb78c7", "N10DaC0T8Pg", "Mike Anderson", "anderson_mike",
    "Ao Nang Beach in Krabi at sunset, a boat in the distance",
  ),
  // Malaysia (each checked on its Unsplash page: location and the free Unsplash License, December 2026)
  klPetronas: unsplash(
    "photo-1569874615074-d66c57049270", "GcueZ9hmD6c", "Sasha India", "sasha_india",
    "The Petronas Twin Towers above KLCC Park, Kuala Lumpur",
  ),
  klSkylineSunset: unsplash(
    "photo-1738681172857-4fb5dfe22f14", "vH9z9d6Mbd8", "Igor Savelev", "isavelev",
    "Kuala Lumpur's skyline at sunset, seen from a high-rise",
  ),
  penangGeorgeTownCoast: unsplash(
    "photo-1746543763530-85b23a44ab21", "GduUowJExNk", "Kelvin Zyteng", "zyteng",
    "George Town's towers and coastal highway on Penang Island",
  ),
  penangHeritage: unsplash(
    "photo-1736732603896-5d0eeeb9d9d5", "-aJ17FxrDMI", "Xuedi Liu", "liuxuedi",
    "A white colonial clock-tower building in George Town, Penang",
  ),
  langkawiSkyCab: unsplash(
    "photo-1647878872662-50d50c74d40e", "Azd8Or2Fcss", "Aliff Haikal", "niskal4",
    "Islands and sea from the SkyCab, Langkawi",
  ),
  langkawiPantaiTengah: unsplash(
    "photo-1718132918491-9dc0886ebb42", "af3f9tJo310", "M Hajimie", "jimyviews",
    "Sunset on Pantai Tengah beach, Langkawi",
  ),
  kotaKinabaluSunset: unsplash(
    "photo-1655429818555-057ebe02e988", "99pchbz5JW8", "Jessie Lee", "snowflakeying",
    "Fishing boats at sunset off Kota Kinabalu, Sabah",
  ),
  // United Kingdom (each checked on its Unsplash page: location and the free Unsplash License, December 2026)
  londonSouthwarkSunrise: unsplash(
    "photo-1511882018853-d4006256d2e6", "JlSHJOa-DCE", "tom coe", "tomcoe",
    "Sunrise over the Thames and the City of London, seen from Southwark Bridge",
  ),
  londonEyeDusk: unsplash(
    "photo-1754131359789-d1a096d6cd65", "nQVTLbuacfY", "Bruce Barrow", "bruceb_uk",
    "The London Eye lit up over the Thames at dusk, from Temple Pier",
  ),
  canaryWharf: unsplash(
    "photo-1767171223461-b695ac12d4bf", "JnxOE2qKYrc", "Nitin Tulswani", "nitintulswani",
    "The towers of Canary Wharf in east London",
  ),
  edinburghCaltonHill: unsplash(
    "photo-1595599014147-a419c147bdc0", "d7_TtRp1s9s", "Connor Mollison", "connormollison",
    "Edinburgh's skyline at sunset from Calton Hill, with the Dugald Stewart Monument",
  ),
  edinburghCastle: unsplash(
    "photo-1592039135781-1ac4f03d3351", "fzx7eUbaqww", "Mohammed Alhinai", "mzm0203",
    "Edinburgh Castle on its rock above the city",
  ),
  manchesterCastlefield: unsplash(
    "photo-1627226890711-fd1fdc35d77e", "8FXfFLJ0n0k", "Chris Curry", "chriscurry92",
    "Brick warehouses and new apartment towers in Castlefield, Manchester",
  ),
  bristolCliftonBridge: unsplash(
    "photo-1691665111703-5f7cb4a78a01", "2U4J-U402v0", "Frank Schlattmann", "frankschlattmann",
    "The Clifton Suspension Bridge over the Avon Gorge, Bristol",
  ),
  liverpoolLiverBuilding: unsplash(
    "photo-1662121492504-901cdcf4fa5d", "k4Xf8C8oJWs", "Sreekumar Pillai", "sreeji",
    "The Royal Liver Building on Liverpool's waterfront",
  ),
  glasgowClyde: unsplash(
    "photo-1662455975058-2a19b93cadbe", "ptvlRRoX0ps", "Cat Bassano", "catbassano",
    "The River Clyde in Glasgow on a summer evening",
  ),
  cardiffBay: unsplash(
    "photo-1623493802068-af819642f12b", "SQQ81UjpoW4", "Jonny Gios", "supergios",
    "Wales Millennium Centre on Cardiff Bay",
  ),
  surinBeach: unsplash(
    "photo-1579683670728-96c9abc7a088", "odpWSKMwql4", "Bence Biczó", "biczobence",
    "Surin Beach in Phuket from above, trees along the shore",
  ),
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

/** A listing photo: a built-in sample key, or an uploaded photo. */
export type ListingImage = PhotoKey | Photo;
export const resolvePhoto = (img: ListingImage): Photo => (typeof img === "string" ? PHOTOS[img] : img);

const WIDTHS = [640, 960, 1280, 1600, 1920, 2400];

/** Unsplash serves resized, format-negotiated images through URL params. */
export function photoUrl(p: Photo, width: number, quality = 72) {
  if (p.upload) return p.src;
  return `${p.src}?w=${width}&q=${quality}&auto=format&fit=crop`;
}

export function photoSrcSet(p: Photo, quality?: number) {
  if (p.upload) return undefined;
  return WIDTHS.map((w) => `${photoUrl(p, w, quality)} ${w}w`).join(", ");
}

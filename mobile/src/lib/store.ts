import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import type { Country, ListingSummary } from "./api";

/**
 * Small persisted stores: saved homes (kept on the phone only, like the website's
 * saved homes) and the chosen country. Nothing personal is sent anywhere.
 */
function persisted<T>(key: string, initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const ready = AsyncStorage.getItem(key)
    .then((raw) => {
      if (raw) {
        value = JSON.parse(raw) as T;
        emit();
      }
    })
    .catch(() => {});
  return {
    ready,
    get: () => value,
    set(next: T) {
      value = next;
      emit();
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const savedStore = persisted<ListingSummary[]>("gsp.saved.v1", []);
const countryStore = persisted<Country>("gsp.country.v1", "PH");

export function useSaved() {
  const saved = useSyncExternalStore(savedStore.subscribe, savedStore.get, savedStore.get);
  return {
    saved,
    isSaved: (slug: string) => saved.some((s) => s.slug === slug),
    toggle(l: ListingSummary) {
      const list = savedStore.get();
      if (list.some((s) => s.slug === l.slug)) return savedStore.set(list.filter((s) => s.slug !== l.slug));
      // Keep only what a card shows, even when saved from the full listing
      const { id, slug, country, title, listingType, propertyType, price, rentPeriod, bedrooms, bathrooms, floorAreaSqm, lotAreaSqm, location, city, photo, featured, listedAt } = l;
      const card = { id, slug, country, title, listingType, propertyType, price, rentPeriod, bedrooms, bathrooms, floorAreaSqm, lotAreaSqm, location, city, photo, featured, listedAt };
      savedStore.set([card, ...list].slice(0, 200));
    },
  };
}

export function useCountry() {
  const country = useSyncExternalStore(countryStore.subscribe, countryStore.get, countryStore.get);
  return [country, countryStore.set] as const;
}

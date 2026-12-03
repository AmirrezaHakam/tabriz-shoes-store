import { toPersianDigits } from "./format";

/**
 * Single source of truth for the physical store. Everything shown on the
 * storefront (footer, contact page, map links, JSON-LD) should read from here.
 */

export const STORE_TIMEZONE = "Asia/Tehran";

export type StoreDay =
  | "شنبه"
  | "یکشنبه"
  | "دوشنبه"
  | "سه‌شنبه"
  | "چهارشنبه"
  | "پنجشنبه"
  | "جمعه";

export type StoreHours = {
  day: StoreDay;
  /** 24h "HH:mm" in Asia/Tehran. `null` means closed all day. */
  opensAt: string | null;
  closesAt: string | null;
};

export type MapProvider = "neshan" | "balad" | "google";

export type Coordinates = {
  lat: number;
  lng: number;
};

const WEEKDAY_FA: Record<string, StoreDay> = {
  Saturday: "شنبه",
  Sunday: "یکشنبه",
  Monday: "دوشنبه",
  Tuesday: "سه‌شنبه",
  Wednesday: "چهارشنبه",
  Thursday: "پنجشنبه",
  Friday: "جمعه",
};

export const MAP_PROVIDERS: ReadonlyArray<{ id: MapProvider; label: string }> = [
  { id: "neshan", label: "نشان" },
  { id: "balad", label: "بلد" },
  { id: "google", label: "گوگل مپ" },
];

export const storeConfig = {
  name: "کفش تبریز",
  tagline: "کفش چرم و روزمره، از اصفهان",
  city: "اصفهان",
  province: "اصفهان",
  country: "IR",
  currency: "IRT",
  // TODO: replace with the real store phone number.
  phone: "+983100000000",
  // TODO: replace with the real inbox.
  email: "hello@tabrizshoes.example",
  address: {
    // TODO: replace with the exact street address.
    line: "اصفهان، خیابان چهارباغ بالا، پلاک ۰",
    postalCode: "", // TODO
    district: "", // TODO
  },
  // TODO: replace with the exact shop coordinates. These currently point at
  // the centre of Isfahan so the map links are testable end-to-end.
  coordinates: { lat: 32.6539, lng: 51.6660 } satisfies Coordinates,
  timezone: STORE_TIMEZONE,
  workingHours: [
    { day: "شنبه", opensAt: "10:00", closesAt: "21:00" },
    { day: "یکشنبه", opensAt: "10:00", closesAt: "21:00" },
    { day: "دوشنبه", opensAt: "10:00", closesAt: "21:00" },
    { day: "سه‌شنبه", opensAt: "10:00", closesAt: "21:00" },
    { day: "چهارشنبه", opensAt: "10:00", closesAt: "21:00" },
    { day: "پنجشنبه", opensAt: "10:00", closesAt: "20:00" },
    { day: "جمعه", opensAt: null, closesAt: null },
  ] satisfies StoreHours[],
} as const;

/** Neshan / Balad / Google Maps deep links built from the store coordinates. */
export function buildMapUrl(
  provider: MapProvider,
  coordinates: Coordinates = storeConfig.coordinates,
): string {
  const { lat, lng } = coordinates;

  switch (provider) {
    case "neshan":
      return `https://neshan.org/maps/@${lat},${lng},17.0`;
    case "balad":
      return `https://balad.ir/location?latitude=${lat}&longitude=${lng}`;
    case "google":
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
}

export function buildGoogleDirectionsUrl(coordinates: Coordinates = storeConfig.coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coordinates.lat},${coordinates.lng}`;
}

export function getMapLinks(): Array<{ id: MapProvider; label: string; href: string }> {
  return MAP_PROVIDERS.map(({ id, label }) => ({
    id,
    label,
    href: buildMapUrl(id),
  }));
}

/** Human-readable hours, e.g. "۱۰:۰۰ تا ۲۱:۰۰". */
export function formatWorkingHours(hours: StoreHours): string {
  if (!hours.opensAt || !hours.closesAt) {
    return "تعطیل";
  }

  return `${toPersianDigits(hours.opensAt)} تا ${toPersianDigits(hours.closesAt)}`;
}

/** Current weekday + clock in the store's timezone (not the server's). */
export function getTehranTimeParts(date: Date = new Date()): {
  day: StoreDay;
  hour: string;
  minute: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: storeConfig.timezone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const englishWeekday = getPart("weekday");

  return {
    day: WEEKDAY_FA[englishWeekday] ?? "شنبه",
    hour: getPart("hour").padStart(2, "0"),
    minute: getPart("minute").padStart(2, "0"),
  };
}

export function getTodayHours(date: Date = new Date()): StoreHours {
  const { day } = getTehranTimeParts(date);
  return storeConfig.workingHours.find((hours) => hours.day === day) ?? storeConfig.workingHours[0];
}

export function isStoreOpen(date: Date = new Date()): boolean {
  const { hour, minute } = getTehranTimeParts(date);
  const today = getTodayHours(date);

  if (!today.opensAt || !today.closesAt) {
    return false;
  }

  const now = `${hour}:${minute}`;
  return now >= today.opensAt && now < today.closesAt;
}

export type StoreOpenStatus = {
  isOpen: boolean;
  currentDayFa: string;
  todayHoursFa: string;
  nextStatusTextFa: string;
};

/**
 * Deterministic store status. All wall-clock reads go through Asia/Tehran so
 * the result is identical on the server and in the browser for a given `now`.
 */
export function getStoreOpenStatus(date: Date = new Date()): StoreOpenStatus {
  const { day, hour, minute } = getTehranTimeParts(date);
  const today = getTodayHours(date);
  const todayHoursFa = formatWorkingHours(today);
  const clock = `${hour}:${minute}`;

  if (!today.opensAt || !today.closesAt) {
    return {
      isOpen: false,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: "امروز تعطیل هستیم؛ نزدیکترین روز کاری را در جدول ساعات کاری ببینید.",
    };
  }

  if (clock < today.opensAt) {
    return {
      isOpen: false,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: `امروز ساعت ${toPersianDigits(today.opensAt)} باز می‌شود.`,
    };
  }

  if (clock >= today.closesAt) {
    const todayIndex = storeConfig.workingHours.findIndex((h) => h.day === day);
    const nextOpen = Array.from({ length: 7 }, (_, offset) =>
      storeConfig.workingHours[(todayIndex + offset + 1) % 7],
    ).find((h) => h.opensAt !== null && h.closesAt !== null);

    return {
      isOpen: false,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: nextOpen
        ? `امروز بسته شد؛ ${nextOpen.day} ساعت ${formatWorkingHours(nextOpen)} باز می‌شود.`
        : "برای اطلاع از ساعات کاری با فروشگاه تماس بگیرید.",
    };
  }

  return {
    isOpen: true,
    currentDayFa: day,
    todayHoursFa,
    nextStatusTextFa: `امروز تا ساعت ${toPersianDigits(today.closesAt)} باز است.`,
  };
}

/** Tehran-local calendar day in `YYYY-MM-DD` format. */
export function getTehranDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: STORE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The current Tehran day plus the next two, all as `YYYY-MM-DD`. */
export function getNextThreeVisitDateKeys(date: Date = new Date()): string[] {
  const [year, month, day] = getTehranDateKey(date).split("-").map(Number);
  return [0, 1, 2].map((offset) => {
    const value = new Date(Date.UTC(year, month - 1, day + offset));
    return value.toISOString().slice(0, 10);
  });
}

/** Persian weekday label for a `YYYY-MM-DD` key, computed in Asia/Tehran. */
export function getVisitWeekdayFa(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+03:30`);
  if (Number.isNaN(date.getTime())) return "نامشخص";
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: STORE_TIMEZONE,
    weekday: "long",
  }).format(date);
}

/** Short human label, e.g. "چهارشنبه ۱۲ آذر". */
export function formatVisitDateFa(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+03:30`);
  if (Number.isNaN(date.getTime())) return dateKey;
  const parts = new Intl.DateTimeFormat("fa-IR", {
    timeZone: STORE_TIMEZONE,
    day: "numeric",
    month: "long",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${getVisitWeekdayFa(dateKey)} ${toPersianDigits(part("day"))} ${part("month")}`;
}

export function buildNeshanUrl(coordinates: Coordinates = storeConfig.coordinates): string {
  return buildMapUrl("neshan", coordinates);
}

export function buildBaladUrl(coordinates: Coordinates = storeConfig.coordinates): string {
  return buildMapUrl("balad", coordinates);
}

export function buildGoogleMapsUrl(coordinates: Coordinates = storeConfig.coordinates): string {
  return buildMapUrl("google", coordinates);
}

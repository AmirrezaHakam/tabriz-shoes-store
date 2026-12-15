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

export type StoreShift = {
  /** 24h "HH:mm" in Asia/Tehran. */
  opensAt: string;
  closesAt: string;
};

export type StoreHours = {
  day: StoreDay;
  /** One or more daily shifts. An empty array means closed all day. */
  shifts: ReadonlyArray<StoreShift>;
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
  name: "کیف و کفش تبریز",
  tagline: "کیف و کفش چرم و روزمره، از اصفهان",
  city: "اصفهان",
  province: "اصفهان",
  country: "IR",
  currency: "IRT",
  phone: "+983134513488",
  phoneDisplay: "۰۳۱-۳۴۵۱۳۴۸۸",
  mobile: "+989109840919",
  mobileDisplay: "۰۹۱۰۹۸۴۰۹۱۹",
  whatsappUrl: "https://wa.me/989109840919",
  telegramUrl: "https://t.me/TBSsordering",
  telegramHandle: "@TBSsordering",
  instagramUrl: "https://instagram.com/tabrizshoe.store",
  instagramHandle: "@tabrizshoe.store",
  address: {
    line: "اصفهان، خیابان کاوه، خیابان گلستان، بلوار پرستار، نبش کوچه ۶",
    postalCode: "",
    district: "کاوه",
  },
  coordinates: { lat: 32.7145669, lng: 51.6781415 } satisfies Coordinates,
  timezone: STORE_TIMEZONE,
  workingHours: [
    {
      day: "شنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "یکشنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "دوشنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "سه‌شنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "چهارشنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "پنجشنبه",
      shifts: [
        { opensAt: "09:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
    {
      day: "جمعه",
      shifts: [
        { opensAt: "10:00", closesAt: "13:30" },
        { opensAt: "16:30", closesAt: "22:00" },
      ],
    },
  ] satisfies StoreHours[],
} as const;

/** Shared customer-facing shipping, exchange and hold policies. */
export const storePolicies = {
  shipping: {
    methods: "ارسال پستی به سراسر کشور و پیک درون‌شهری در اصفهان",
    postal: "ارسال پستی به سراسر کشور",
    courier: "پیک درون‌شهری در اصفهان (پس از هماهنگی)",
    cost: "بر اساس تعرفه پست",
    note: "هزینه ارسال پستی پس از ثبت سفارش بر اساس تعرفه پست محاسبه و با شما هماهنگ می‌شود.",
  },
  exchange: {
    allowed: "امکان تعویض سایز در صورت کوچک یا بزرگ بودن وجود دارد.",
    shippingCost: "هزینه ارسال رفت و برگشت تعویض به عهده مشتری است.",
    noReturn: "مرجوعی و عودت وجه نداریم.",
  },
  inStoreHoldHours: 24,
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

/** Human-readable hours, e.g. "۰۹:۰۰ تا ۱۳:۳۰ و ۱۶:۳۰ تا ۲۲:۰۰". */
export function formatWorkingHours(hours: StoreHours): string {
  if (hours.shifts.length === 0) {
    return "تعطیل";
  }

  return hours.shifts
    .map(
      (shift) =>
        `${toPersianDigits(shift.opensAt)} تا ${toPersianDigits(shift.closesAt)}`,
    )
    .join(" و ");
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
  const now = `${hour}:${minute}`;

  return today.shifts.some(
    (shift) => now >= shift.opensAt && now < shift.closesAt,
  );
}

export type StoreOpenStatus = {
  isOpen: boolean;
  currentDayFa: string;
  todayHoursFa: string;
  nextStatusTextFa: string;
};

function findNextOpenDay(day: StoreDay): { hours: StoreHours; offset: number } | null {
  const todayIndex = storeConfig.workingHours.findIndex((hours) => hours.day === day);

  for (let offset = 1; offset <= 7; offset += 1) {
    const hours = storeConfig.workingHours[(todayIndex + offset) % 7];
    if (hours.shifts.length > 0) {
      return { hours, offset };
    }
  }

  return null;
}

/**
 * Deterministic store status. All wall-clock reads go through Asia/Tehran so
 * the result is identical on the server and in the browser for a given `now`.
 */
export function getStoreOpenStatus(date: Date = new Date()): StoreOpenStatus {
  const { day, hour, minute } = getTehranTimeParts(date);
  const today = getTodayHours(date);
  const todayHoursFa = formatWorkingHours(today);
  const clock = `${hour}:${minute}`;

  const activeShift = today.shifts.find(
    (shift) => clock >= shift.opensAt && clock < shift.closesAt,
  );

  if (activeShift) {
    return {
      isOpen: true,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: `امروز تا ساعت ${toPersianDigits(activeShift.closesAt)} باز است.`,
    };
  }

  const upcomingShift = today.shifts.find((shift) => clock < shift.opensAt);
  if (upcomingShift) {
    const isBeforeFirstShift = clock < (today.shifts[0]?.opensAt ?? "24:00");
    return {
      isOpen: false,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: isBeforeFirstShift
        ? `امروز ساعت ${toPersianDigits(upcomingShift.opensAt)} باز می‌شود.`
        : `اکنون در فاصله میان دو شیفت هستیم؛ ساعت ${toPersianDigits(upcomingShift.opensAt)} دوباره باز می‌شود.`,
    };
  }

  const nextOpen = findNextOpenDay(day);
  const nextDayLabel = nextOpen?.offset === 1 ? "فردا" : nextOpen?.hours.day;
  const nextOpeningTime = nextOpen?.hours.shifts[0]?.opensAt;

  if (!nextOpen || !nextDayLabel || !nextOpeningTime) {
    return {
      isOpen: false,
      currentDayFa: day,
      todayHoursFa,
      nextStatusTextFa: "برای اطلاع از ساعات کاری با فروشگاه تماس بگیرید.",
    };
  }

  return {
    isOpen: false,
    currentDayFa: day,
    todayHoursFa,
    nextStatusTextFa:
      today.shifts.length === 0
        ? `امروز تعطیل هستیم؛ ${nextDayLabel} ساعت ${toPersianDigits(nextOpeningTime)} باز می‌شود.`
        : `امروز بسته شد؛ ${nextDayLabel} ساعت ${toPersianDigits(nextOpeningTime)} باز می‌شود.`,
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

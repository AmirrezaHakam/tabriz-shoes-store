export const ADMIN_RESERVATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type AdminReservationStatus = (typeof ADMIN_RESERVATION_STATUSES)[number];

export function isAdminReservationStatus(value: unknown): value is AdminReservationStatus {
  return (
    typeof value === "string" &&
    (ADMIN_RESERVATION_STATUSES as readonly string[]).includes(value)
  );
}

export type AdminStats = {
  totalOrders: number;
  pendingReservations: number;
  lowStockVariants: number;
  totalRevenueIrt: number;
};

export type AdminReservationDTO = {
  id: string;
  variantId: string;
  customerName: string;
  customerPhone: string;
  preferredDate: string;
  status: string;
  createdAt: string;
  variant: {
    id: string;
    sku: string;
    size: number;
    storeStockQty: number;
    product: { title: string; skuCode: string };
    colorway: { name: string };
  };
};

export type AdminOrderDTO = {
  id: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: string;
  totalIrt: number;
  itemsCount: number;
  createdAt: string;
};

export type AdminVariantDTO = {
  id: string;
  productId: string;
  colorwayId: string;
  sku: string;
  size: number;
  stockQty: number;
  storeStockQty: number;
  product: {
    id: string;
    title: string;
    skuCode: string;
    audience: string;
    category: string;
    inStock: boolean;
  };
  colorway: {
    name: string;
    hexCode: string;
  };
};

export type AdminOverviewResponse = {
  stats: AdminStats;
  reservations: AdminReservationDTO[];
  orders: AdminOrderDTO[];
  variants: AdminVariantDTO[];
};

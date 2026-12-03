import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

function unauthorized() {
  return NextResponse.json({ error: "دسترسی غیرمجاز است." }, { status: 401 });
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated(request))) {
    return unauthorized();
  }

  try {
    const [
      totalOrders,
      pendingReservations,
      lowStockVariants,
      revenue,
      reservations,
      orders,
      variants,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.storeReservation.count({ where: { status: "PENDING" } }),
      prisma.variant.count({
        where: {
          OR: [{ stockQty: { lte: 2 } }, { storeStockQty: { lte: 1 } }],
        },
      }),
      prisma.order.aggregate({ _sum: { totalIrt: true } }),
      prisma.storeReservation.findMany({
        take: 30,
        orderBy: { createdAt: "desc" },
        include: {
          variant: {
            select: {
              id: true,
              sku: true,
              size: true,
              storeStockQty: true,
              product: { select: { title: true, skuCode: true } },
              colorway: { select: { name: true } },
            },
          },
        },
      }),
      prisma.order.findMany({
        take: 30,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerPhone: true,
          deliveryMethod: true,
          totalIrt: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      }),
      prisma.variant.findMany({
        orderBy: [{ productId: "asc" }, { size: "asc" }],
        select: {
          id: true,
          productId: true,
          colorwayId: true,
          sku: true,
          size: true,
          stockQty: true,
          storeStockQty: true,
          product: {
            select: {
              id: true,
              title: true,
              skuCode: true,
              audience: true,
              category: true,
              inStock: true,
            },
          },
          colorway: { select: { name: true, hexCode: true } },
        },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalOrders,
        pendingReservations,
        lowStockVariants,
        totalRevenueIrt: revenue._sum.totalIrt ?? 0,
      },
      reservations: reservations.map((reservation) => ({
        ...reservation,
        preferredDate: reservation.preferredDate.toISOString(),
        createdAt: reservation.createdAt.toISOString(),
      })),
      orders: orders.map((order) => ({
        id: order.id,
        trackingCode: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryMethod: order.deliveryMethod,
        totalIrt: order.totalIrt,
        itemsCount: order._count.items,
        createdAt: order.createdAt.toISOString(),
      })),
      variants,
    });
  } catch (error) {
    console.error("[GET /api/admin/overview]", error);
    return NextResponse.json(
      { error: "دریافت اطلاعات مدیریت ناموفق بود." },
      { status: 500 },
    );
  }
}

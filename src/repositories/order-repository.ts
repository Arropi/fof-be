import { and, asc, count, desc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { db } from "../config/database.js";
import {
  cart,
  log_product,
  order,
  order_detail,
  product,
  product_detail,
  product_sizing,
  user,
  type LogCreatedBy,
  type OrderStatus,
} from "../db/schema.js";
import type { CartItemWithProductRecord } from "./cart-repository.js";
import { generateRedeemCode, normalizeRedeemCode } from "../utils/redeem-code.js";
import { resolveR2PublicUrl } from "../utils/r2-url.js";
import { toIsoString } from "../utils/response.js";

export interface OrderItemResponse {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  product_price: number;
  thumbnail_url: string;
  long_sleeve: boolean;
  include_shirt: boolean;
  jersey_size: string;
  jersey_name: string;
  jersey_number: number;
  notes: string | null;
  quantity: number;
  size_additional_price: number;
  unit_price: number;
  subtotal: number;
}

export interface OrderLogResponse {
  id: number;
  order_id: number;
  created_by: LogCreatedBy;
  status: OrderStatus;
  created_at: string;
}

export interface OrderCustomerResponse {
  id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
}

export interface OrderFullResponse {
  id: number;
  user_id: number;
  redeem_code: string;
  status: OrderStatus;
  total_price: number;
  evidence_link: string | null;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
  customer?: OrderCustomerResponse;
  items: OrderItemResponse[];
  logs: OrderLogResponse[];
}

async function hydrateOrders(
  orderRows: Array<typeof order.$inferSelect>,
  includeCustomer = false,
): Promise<OrderFullResponse[]> {
  if (orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const userIds = Array.from(new Set(orderRows.map((o) => o.user_id)));

  const [detailRows, logRows, sizingRows, customerRows] = await Promise.all([
    db
      .select({
        id: order_detail.id,
        order_id: order_detail.order_id,
        product_id: order_detail.product_id,
        long_sleeve: order_detail.long_sleeve,
        include_shirt: order_detail.include_shirt,
        jersey_size: order_detail.jersey_size,
        jersey_name: order_detail.jersey_name,
        jersey_number: order_detail.jersey_number,
        notes: order_detail.notes,
        quantity: order_detail.quantity,
        product_name: product.name,
        product_price: product.price,
        thumbnail_url: product_detail.thumbnail_url,
      })
      .from(order_detail)
      .innerJoin(product, eq(order_detail.product_id, product.id))
      .leftJoin(product_detail, eq(product.id, product_detail.product_id))
      .where(inArray(order_detail.order_id, orderIds))
      .orderBy(asc(order_detail.id)),
    db
      .select()
      .from(log_product)
      .where(inArray(log_product.order_id, orderIds))
      .orderBy(asc(log_product.created_at), asc(log_product.id)),
    db
      .select({
        product_id: product_sizing.product_id,
        size: product_sizing.size,
        additional_price: product_sizing.additional_price,
      })
      .from(product_sizing),
    includeCustomer
      ? db
          .select({
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            phone_number: user.phone_number,
          })
          .from(user)
          .where(inArray(user.id, userIds))
      : Promise.resolve([]),
  ]);

  const sizingMap = new Map<string, number>();
  for (const s of sizingRows) {
    sizingMap.set(
      `${s.product_id}:${s.size.toUpperCase()}`,
      s.additional_price ?? 0,
    );
  }

  const itemsByOrderId = new Map<number, OrderItemResponse[]>();
  for (const row of detailRows) {
    const sizeAdditionalPrice =
      sizingMap.get(`${row.product_id}:${row.jersey_size.toUpperCase()}`) ?? 0;
    const unitPrice = row.product_price + sizeAdditionalPrice;
    const subtotal = unitPrice * row.quantity;

    const list = itemsByOrderId.get(row.order_id) ?? [];
    list.push({
      id: row.id,
      order_id: row.order_id,
      product_id: row.product_id,
      product_name: row.product_name,
      product_price: row.product_price,
      thumbnail_url: resolveR2PublicUrl(row.thumbnail_url ?? ""),
      long_sleeve: Boolean(row.long_sleeve),
      include_shirt: Boolean(row.include_shirt),
      jersey_size: row.jersey_size,
      jersey_name: row.jersey_name,
      jersey_number: row.jersey_number,
      notes: row.notes ?? null,
      quantity: row.quantity,
      size_additional_price: sizeAdditionalPrice,
      unit_price: unitPrice,
      subtotal,
    });
    itemsByOrderId.set(row.order_id, list);
  }

  const logsByOrderId = new Map<number, OrderLogResponse[]>();
  for (const l of logRows) {
    const list = logsByOrderId.get(l.order_id) ?? [];
    list.push({
      id: l.id,
      order_id: l.order_id,
      created_by: l.created_by,
      status: l.status,
      created_at: toIsoString(l.created_at),
    });
    logsByOrderId.set(l.order_id, list);
  }

  const customerMap = new Map<number, OrderCustomerResponse>();
  for (const c of customerRows) {
    customerMap.set(c.id, {
      id: c.id,
      full_name: c.full_name,
      email: c.email,
      phone_number: c.phone_number ?? null,
    });
  }

  return orderRows.map((o) => {
    const base: OrderFullResponse = {
      id: o.id,
      user_id: o.user_id,
      redeem_code: o.redeem_code,
      status: o.status,
      total_price: o.total_price,
      evidence_link: o.evidence_link ? resolveR2PublicUrl(o.evidence_link) : null,
      reject_reason: o.reject_reason ?? null,
      created_at: toIsoString(o.created_at),
      updated_at: toIsoString(o.updated_at),
      items: itemsByOrderId.get(o.id) ?? [],
      logs: logsByOrderId.get(o.id) ?? [],
    };

    if (includeCustomer) {
      base.customer = customerMap.get(o.user_id);
    }

    return base;
  });
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total_items: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
}

export interface PaginatedOrdersResult {
  orders: OrderFullResponse[];
  pagination: PaginationMeta;
}

const MAX_REDEEM_CODE_RETRIES = 5;

function isRedeemCodeUniqueCollision(error: unknown): boolean {
  const err = error as { message?: string; cause?: { message?: string } };
  const msg = `${err?.message || ""} ${err?.cause?.message || ""}`;
  return (
    msg.includes("UNIQUE constraint failed") && msg.includes("redeem_code")
  );
}

export async function checkoutCartToOrderRecord(params: {
  user_id: number;
  cart_items: CartItemWithProductRecord[];
  total_price: number;
  notes?: string;
  item_notes?: Record<string, string>;
}): Promise<OrderFullResponse> {
  const now = new Date();
  const cartIds = params.cart_items.map((item) => item.id);

  let createdOrderId: number | null = null;
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_REDEEM_CODE_RETRIES; attempt++) {
    const redeemCode = generateRedeemCode();
    try {
      createdOrderId = await db.transaction(async (tx) => {
        const [createdOrder] = await tx
          .insert(order)
          .values({
            user_id: params.user_id,
            status: "waiting_payment",
            total_price: params.total_price,
            redeem_code: redeemCode,
            created_at: now,
            updated_at: now,
          })
          .returning();

        await tx.insert(order_detail).values(
          params.cart_items.map((item) => ({
            order_id: createdOrder.id,
            product_id: item.product_id,
            long_sleeve: item.long_sleeve,
            include_shirt: item.include_shirt,
            jersey_size: item.jersey_size,
            jersey_name: item.jersey_name,
            jersey_number: item.jersey_number,
            notes:
              params.item_notes?.[String(item.id)]?.trim() ||
              params.notes?.trim() ||
              null,
            quantity: item.quantity,
          })),
        );

        await tx.insert(log_product).values({
          order_id: createdOrder.id,
          created_at: now,
          created_by: "user",
          status: "waiting_payment",
        });

        await tx
          .delete(cart)
          .where(
            and(eq(cart.user_id, params.user_id), inArray(cart.id, cartIds)),
          );

        return createdOrder.id;
      });
      break;
    } catch (error) {
      lastError = error;
      if (
        isRedeemCodeUniqueCollision(error) &&
        attempt < MAX_REDEEM_CODE_RETRIES
      ) {
        continue;
      }
      throw error;
    }
  }

  if (createdOrderId === null) {
    throw lastError ?? new Error("Failed to generate unique redeem code");
  }

  const hydrated = await findOrderById(createdOrderId, false);
  if (!hydrated) {
    throw new Error("Failed to load created order");
  }
  return hydrated;
}

export async function findOrdersByUserId(
  userId: number,
  statusFilter?: OrderStatus,
): Promise<OrderFullResponse[]> {
  const condition = statusFilter
    ? and(eq(order.user_id, userId), eq(order.status, statusFilter))
    : eq(order.user_id, userId);

  const rows = await db
    .select()
    .from(order)
    .where(condition)
    .orderBy(desc(order.created_at), desc(order.id));

  return hydrateOrders(rows, false);
}

export async function findAllOrdersForAdmin(params: {
  page: number;
  limit: number;
  status?: OrderStatus;
  search?: string;
}): Promise<PaginatedOrdersResult> {
  const conditions: SQL[] = [];

  if (params.status) {
    conditions.push(eq(order.status, params.status));
  }

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    const searchCondition = or(
      like(order.redeem_code, pattern),
      like(user.full_name, pattern),
      like(user.email, pattern),
      like(user.phone_number, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (params.page - 1) * params.limit;

  const [countResult, orderJoinRows] = await Promise.all([
    db
      .select({ total: count() })
      .from(order)
      .innerJoin(user, eq(order.user_id, user.id))
      .where(whereClause),
    db
      .select({ order })
      .from(order)
      .innerJoin(user, eq(order.user_id, user.id))
      .where(whereClause)
      .orderBy(desc(order.created_at), desc(order.id))
      .limit(params.limit)
      .offset(offset),
  ]);

  const totalItems = Number(countResult[0]?.total ?? 0);
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / params.limit);
  const rows = orderJoinRows.map((entry) => entry.order);
  const orders = await hydrateOrders(rows, true);

  return {
    orders,
    pagination: {
      page: params.page,
      limit: params.limit,
      total_items: totalItems,
      total_pages: totalPages,
      has_next_page: params.page < totalPages,
      has_prev_page: params.page > 1 && totalPages > 0,
    },
  };
}

export async function findOrderById(
  orderId: number,
  includeCustomer = false,
): Promise<OrderFullResponse | null> {
  const [found] = await db
    .select()
    .from(order)
    .where(eq(order.id, orderId))
    .limit(1);

  if (!found) return null;

  const hydrated = await hydrateOrders([found], includeCustomer);
  return hydrated[0] ?? null;
}

export async function findOrderByRedeemCode(
  redeemCode: string,
): Promise<OrderFullResponse | null> {
  const normalized = normalizeRedeemCode(redeemCode);
  const [found] = await db
    .select()
    .from(order)
    .where(eq(order.redeem_code, normalized))
    .limit(1);

  if (!found) return null;

  const hydrated = await hydrateOrders([found], true);
  return hydrated[0] ?? null;
}

export async function updateOrderPaymentProofRecord(params: {
  order_id: number;
  evidence_link: string;
}): Promise<OrderFullResponse> {
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(order)
      .set({
        evidence_link: params.evidence_link,
        status: "waiting_verification",
        reject_reason: null,
        updated_at: now,
      })
      .where(eq(order.id, params.order_id));

    await tx.insert(log_product).values({
      order_id: params.order_id,
      created_at: now,
      created_by: "user",
      status: "waiting_verification",
    });
  });

  const hydrated = await findOrderById(params.order_id, false);
  if (!hydrated) {
    throw new Error("Failed to load updated order");
  }
  return hydrated;
}

export async function updateOrderStatusWithLogRecord(params: {
  order_id: number;
  status: OrderStatus;
  created_by: LogCreatedBy;
  reject_reason?: string | null;
  include_customer?: boolean;
}): Promise<OrderFullResponse> {
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(order)
      .set({
        status: params.status,
        reject_reason:
          params.reject_reason !== undefined ? params.reject_reason : undefined,
        updated_at: now,
      })
      .where(eq(order.id, params.order_id));

    await tx.insert(log_product).values({
      order_id: params.order_id,
      created_at: now,
      created_by: params.created_by,
      status: params.status,
    });
  });

  const hydrated = await findOrderById(
    params.order_id,
    Boolean(params.include_customer),
  );
  if (!hydrated) {
    throw new Error("Failed to load updated order");
  }
  return hydrated;
}

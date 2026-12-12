import type { OrderStatus } from "../db/schema.js";
import { findCartByUserId } from "../repositories/cart-repository.js";
import { findUserById } from "../repositories/user-repository.js";
import {
  checkoutCartToOrderRecord,
  findAllOrdersForAdmin,
  findOrderById,
  findOrderByRedeemCode,
  findOrdersByUserId,
  updateOrderPaymentProofRecord,
  updateOrderStatusWithLogRecord,
  type OrderFullResponse,
  type PaginatedOrdersResult,
} from "../repositories/order-repository.js";
import { uploadPaymentProofToR2 } from "./storage-service.js";
import { AppError } from "../utils/app-error.js";

/**
 * User cancellation is strictly limited to `waiting_payment` and `waiting_verification`.
 */
const USER_CANCELLABLE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "waiting_payment",
  "waiting_verification",
]);

/**
 * Payment proof can be uploaded when order is `waiting_payment` or re-uploaded after `rejected`.
 */
const UPLOADABLE_PAYMENT_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "waiting_payment",
  "rejected",
]);

/**
 * Admin can only change order status AFTER the user has submitted payment (cannot modify `waiting_payment`).
 * Once `accepted` or `ready_for_pickup`, admin can directly complete (`completed`) the order.
 */
const ADMIN_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  waiting_payment: [],
  waiting_verification: ["accepted", "rejected", "cancelled"],
  accepted: ["ready_for_pickup", "completed", "cancelled"],
  ready_for_pickup: ["completed", "cancelled"],
  rejected: ["cancelled"],
  completed: [],
  cancelled: [],
};

export interface CheckoutInput {
  cart_ids?: number[];
  notes?: string;
  item_notes?: Record<string, string>;
}

export async function checkoutFromCartService(
  userId: number,
  input: CheckoutInput,
): Promise<OrderFullResponse> {
  const userRecord = await findUserById(userId);
  if (
    !userRecord ||
    !userRecord.full_name?.trim() ||
    !userRecord.phone_number?.trim()
  ) {
    throw new AppError(
      "Silakan lengkapi profil Anda (nama lengkap dan nomor WhatsApp) terlebih dahulu sebelum melakukan pemesanan.",
      400,
      "PROFILE_INCOMPLETE",
    );
  }

  const userCartItems = await findCartByUserId(userId);
  if (userCartItems.length === 0) {
    throw new AppError("Your cart is empty", 400, "CART_EMPTY");
  }

  let selectedItems = userCartItems;

  if (input.cart_ids && input.cart_ids.length > 0) {
    const requestedSet = new Set(input.cart_ids);
    selectedItems = userCartItems.filter((item) => requestedSet.has(item.id));

    if (selectedItems.length !== requestedSet.size) {
      throw new AppError(
        "One or more cart items were not found in your cart",
        404,
        "CART_ITEM_NOT_FOUND",
      );
    }
  }

  if (selectedItems.length === 0) {
    throw new AppError("No cart items selected for checkout", 400, "CART_EMPTY");
  }

  const totalPrice = selectedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0,
  );

  return checkoutCartToOrderRecord({
    user_id: userId,
    cart_items: selectedItems,
    total_price: totalPrice,
    notes: input.notes,
    item_notes: input.item_notes,
  });
}

export async function getUserOrdersService(
  userId: number,
  statusFilter?: OrderStatus,
): Promise<OrderFullResponse[]> {
  return findOrdersByUserId(userId, statusFilter);
}

export async function getOrderDetailService(
  orderId: number,
  requester: { id: number; role: "user" | "admin" },
): Promise<OrderFullResponse> {
  const isAdmin = requester.role === "admin";
  const found = await findOrderById(orderId, isAdmin);

  if (!found) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (!isAdmin && found.user_id !== requester.id) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  return found;
}

export async function uploadOrderPaymentProofService(params: {
  order_id: number;
  user_id: number;
  file: Express.Multer.File;
}): Promise<{
  order: OrderFullResponse;
  evidence_link: string;
}> {
  const existingOrder = await findOrderById(params.order_id, false);
  if (!existingOrder || existingOrder.user_id !== params.user_id) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (!UPLOADABLE_PAYMENT_STATUSES.has(existingOrder.status)) {
    throw new AppError(
      `Payment proof cannot be uploaded when order status is ${existingOrder.status}`,
      400,
      "INVALID_ORDER_STATUS",
    );
  }

  const uploaded = await uploadPaymentProofToR2({
    order_id: params.order_id,
    buffer: params.file.buffer,
    content_type: params.file.mimetype,
    original_name: params.file.originalname,
  });

  const updatedOrder = await updateOrderPaymentProofRecord({
    order_id: params.order_id,
    evidence_link: uploaded.url,
  });

  return {
    order: updatedOrder,
    evidence_link: uploaded.url,
  };
}

export async function cancelOrderByUserService(params: {
  order_id: number;
  user_id: number;
  reason?: string;
}): Promise<OrderFullResponse> {
  const existingOrder = await findOrderById(params.order_id, false);
  if (!existingOrder || existingOrder.user_id !== params.user_id) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (!USER_CANCELLABLE_STATUSES.has(existingOrder.status)) {
    throw new AppError(
      "Order can only be cancelled when status is waiting_payment or waiting_verification",
      400,
      "CANNOT_CANCEL_ORDER",
    );
  }

  return updateOrderStatusWithLogRecord({
    order_id: params.order_id,
    status: "cancelled",
    created_by: "user",
    reject_reason: params.reason?.trim() || existingOrder.reject_reason,
    include_customer: false,
  });
}

export async function getAdminOrdersService(params: {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  search?: string;
}): Promise<PaginatedOrdersResult> {
  const page = params.page && params.page >= 1 ? params.page : 1;
  const limit =
    params.limit && params.limit >= 1 && params.limit <= 100
      ? params.limit
      : 10;

  return findAllOrdersForAdmin({
    page,
    limit,
    status: params.status,
    search: params.search,
  });
}

export async function getAdminOrderByRedeemCodeService(
  redeemCode: string,
): Promise<OrderFullResponse> {
  const found = await findOrderByRedeemCode(redeemCode);
  if (!found) {
    throw new AppError("Order not found for this redeem code", 404, "ORDER_NOT_FOUND");
  }
  return found;
}

export async function updateOrderStatusByAdminService(params: {
  order_id: number;
  status: OrderStatus;
  reject_reason?: string;
}): Promise<OrderFullResponse> {
  const existingOrder = await findOrderById(params.order_id, true);
  if (!existingOrder) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (existingOrder.status === "waiting_payment") {
    throw new AppError(
      "Admin can only change order status after payment has been submitted",
      400,
      "ORDER_NOT_PAID",
    );
  }

  const allowedNextStatuses =
    ADMIN_ALLOWED_TRANSITIONS[existingOrder.status] ?? [];

  if (!allowedNextStatuses.includes(params.status)) {
    throw new AppError(
      `Invalid status transition from ${existingOrder.status} to ${params.status}`,
      400,
      "INVALID_STATUS_TRANSITION",
    );
  }

  if (params.status === "rejected" && !params.reject_reason?.trim()) {
    throw new AppError(
      "Field reject_reason is required when rejecting an order",
      400,
      "REJECT_REASON_REQUIRED",
    );
  }

  const nextRejectReason =
    params.status === "rejected"
      ? params.reject_reason!.trim()
      : params.status === "cancelled"
        ? params.reject_reason?.trim() || existingOrder.reject_reason
        : null;

  return updateOrderStatusWithLogRecord({
    order_id: params.order_id,
    status: params.status,
    created_by: "admin",
    reject_reason: nextRejectReason,
    include_customer: true,
  });
}

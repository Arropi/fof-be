import type { NextFunction, Response } from "express";
import type { OrderStatus } from "../db/schema.js";
import type { AuthenticatedRequest } from "../middleware/auth-middleware.js";
import type { UploadPaymentProofRequest } from "../middleware/upload-middleware.js";
import {
  cancelOrderByUserService,
  checkoutFromCartService,
  getAdminOrderByRedeemCodeService,
  getAdminOrdersService,
  getOrderDetailService,
  getUserOrdersService,
  updateOrderStatusByAdminService,
  uploadOrderPaymentProofService,
} from "../services/order-service.js";

type AuthUploadRequest = AuthenticatedRequest & UploadPaymentProofRequest;

export async function checkoutFromCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const order = await checkoutFromCartService(userId, req.body ?? {});
    res.status(201).json({
      message: "Order created from cart successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const statusFilter =
      typeof req.query.status === "string" && req.query.status.length > 0
        ? (req.query.status as OrderStatus)
        : undefined;

    const orders = await getUserOrdersService(userId, statusFilter);
    res.status(200).json({
      message: "Orders retrieved successfully",
      orders,
    });
  } catch (error) {
    next(error);
  }
}

export async function getOrderDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = Number(req.params.id);
    const order = await getOrderDetailService(orderId, {
      id: req.auth_user!.id,
      role: req.auth_user!.role,
    });
    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
}

export async function uploadOrderPaymentProof(
  req: AuthUploadRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = Number(req.params.id);
    const userId = req.auth_user!.id;
    const file = req.uploaded_file!;

    const result = await uploadOrderPaymentProofService({
      order_id: orderId,
      user_id: userId,
      file,
    });

    res.status(200).json({
      message: "Payment proof uploaded successfully",
      evidence_link: result.evidence_link,
      order: result.order,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelOrderByUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = Number(req.params.id);
    const userId = req.auth_user!.id;
    const reason =
      typeof req.body?.reason === "string" ? req.body.reason : undefined;

    const order = await cancelOrderByUserService({
      order_id: orderId,
      user_id: userId,
      reason,
    });

    res.status(200).json({
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdminOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page =
      typeof req.query.page === "string" && req.query.page.length > 0
        ? Number(req.query.page)
        : 1;
    const limit =
      typeof req.query.limit === "string" && req.query.limit.length > 0
        ? Number(req.query.limit)
        : 10;
    const statusFilter =
      typeof req.query.status === "string" && req.query.status.length > 0
        ? (req.query.status as OrderStatus)
        : undefined;
    const search =
      typeof req.query.search === "string" && req.query.search.trim().length > 0
        ? req.query.search.trim()
        : undefined;

    const result = await getAdminOrdersService({
      page,
      limit,
      status: statusFilter,
      search,
    });
    res.status(200).json({
      message: "Admin orders retrieved successfully",
      orders: result.orders,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdminOrderByRedeemCode(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const redeemCode = String(req.params.redeem_code || "");
    const order = await getAdminOrderByRedeemCodeService(redeemCode);
    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatusByAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = Number(req.params.id);
    const { status, reject_reason } = req.body;

    const order = await updateOrderStatusByAdminService({
      order_id: orderId,
      status,
      reject_reason,
    });

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
}

import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth-middleware.js";
import {
  addCartItemService,
  clearCartService,
  deleteCartItemService,
  getCartService,
  patchCartItemService,
  putCartItemService,
} from "../services/cart-service.js";

export async function getCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const summary = await getCartService(userId);
    res.status(200).json({
      message: "Cart retrieved successfully",
      ...summary,
    });
  } catch (error) {
    next(error);
  }
}

export async function addCartItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const result = await addCartItemService(userId, req.body);
    res.status(result.status).json({
      message: result.message,
      item: result.item,
    });
  } catch (error) {
    next(error);
  }
}

export async function putCartItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const cartId = Number(req.params.id);
    const item = await putCartItemService(userId, cartId, req.body);
    res.status(200).json({
      message: "Cart item updated successfully",
      item,
    });
  } catch (error) {
    next(error);
  }
}

export async function patchCartItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const cartId = Number(req.params.id);
    const item = await patchCartItemService(userId, cartId, req.body);
    res.status(200).json({
      message: "Cart item updated successfully",
      item,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCartItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const cartId = Number(req.params.id);
    const deleted = await deleteCartItemService(userId, cartId);
    res.status(200).json({
      message: "Cart item deleted successfully",
      item: deleted,
    });
  } catch (error) {
    next(error);
  }
}

export async function clearCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const result = await clearCartService(userId);
    res.status(200).json({
      message: "Cart cleared successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

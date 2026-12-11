import {
  clearCartByUserId,
  createOrIncrementCartItem,
  deleteCartItemRecord,
  findCartByUserId,
  findCartItemByIdForUser,
  updateCartItemRecord,
  type CartItemInput,
  type CartItemWithProductRecord,
  type PatchCartItemInput,
} from "../repositories/cart-repository.js";
import { findProductById } from "../repositories/product-repository.js";
import { AppError } from "../utils/app-error.js";

export interface CartSummaryResponse {
  items: CartItemWithProductRecord[];
  total_items: number;
  total_price: number;
}

export async function getCartService(
  userId: number,
): Promise<CartSummaryResponse> {
  const items = await findCartByUserId(userId);
  const total_items = items.reduce((acc, item) => acc + item.quantity, 0);
  const total_price = items.reduce((acc, item) => acc + item.subtotal, 0);

  return {
    items,
    total_items,
    total_price,
  };
}

export async function addCartItemService(
  userId: number,
  input: CartItemInput,
): Promise<{ item: CartItemWithProductRecord; status: number; message: string }> {
  const existingProduct = await findProductById(input.product_id);
  if (!existingProduct) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const { item, merged } = await createOrIncrementCartItem(userId, input);
  return {
    item,
    status: merged ? 200 : 201,
    message: merged
      ? "Cart item quantity updated successfully"
      : "Item added to cart successfully",
  };
}

export async function putCartItemService(
  userId: number,
  cartId: number,
  input: CartItemInput,
): Promise<CartItemWithProductRecord> {
  const existingProduct = await findProductById(input.product_id);
  if (!existingProduct) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const updated = await updateCartItemRecord(cartId, userId, input);
  if (!updated) {
    throw new AppError("Cart item not found", 404, "CART_ITEM_NOT_FOUND");
  }
  return updated;
}

export async function patchCartItemService(
  userId: number,
  cartId: number,
  input: PatchCartItemInput,
): Promise<CartItemWithProductRecord> {
  if (input.product_id !== undefined) {
    const existingProduct = await findProductById(input.product_id);
    if (!existingProduct) {
      throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
    }
  }

  const updated = await updateCartItemRecord(cartId, userId, input);
  if (!updated) {
    throw new AppError("Cart item not found", 404, "CART_ITEM_NOT_FOUND");
  }
  return updated;
}

export async function deleteCartItemService(
  userId: number,
  cartId: number,
): Promise<{ id: number }> {
  const existing = await findCartItemByIdForUser(cartId, userId);
  if (!existing) {
    throw new AppError("Cart item not found", 404, "CART_ITEM_NOT_FOUND");
  }

  await deleteCartItemRecord(cartId, userId);
  return { id: cartId };
}

export async function clearCartService(
  userId: number,
): Promise<{ deleted_count: number }> {
  const deleted_count = await clearCartByUserId(userId);
  return { deleted_count };
}

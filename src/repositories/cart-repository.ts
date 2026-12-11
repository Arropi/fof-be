import { and, asc, eq } from "drizzle-orm";
import { db } from "../config/database.js";
import {
  cart,
  product,
  product_detail,
  product_sizing,
} from "../db/schema.js";
import { resolveR2PublicUrl } from "../utils/r2-url.js";

export interface CartItemInput {
  product_id: number;
  long_sleeve: boolean;
  include_shirt: boolean;
  jersey_size: string;
  jersey_name: string;
  jersey_number: number;
  quantity: number;
}

export interface PatchCartItemInput {
  product_id?: number;
  long_sleeve?: boolean;
  include_shirt?: boolean;
  jersey_size?: string;
  jersey_name?: string;
  jersey_number?: number;
  quantity?: number;
}

export interface CartItemWithProductRecord {
  id: number;
  user_id: number;
  product_id: number;
  product_name: string;
  product_price: number;
  thumbnail_url: string;
  long_sleeve: boolean;
  include_shirt: boolean;
  jersey_size: string;
  jersey_name: string;
  jersey_number: number;
  quantity: number;
  size_additional_price: number;
  unit_price: number;
  subtotal: number;
}

async function hydrateCartRows(
  rows: Array<{
    id: number;
    user_id: number;
    product_id: number;
    long_sleeve: boolean;
    include_shirt: boolean;
    jersey_size: string;
    jersey_name: string;
    jersey_number: number;
    quantity: number;
    product_name: string;
    product_price: number;
    thumbnail_url: string | null;
  }>,
): Promise<CartItemWithProductRecord[]> {
  if (rows.length === 0) return [];

  const sizingRows = await db
    .select({
      product_id: product_sizing.product_id,
      size: product_sizing.size,
      additional_price: product_sizing.additional_price,
    })
    .from(product_sizing);

  const sizingMap = new Map<string, number>();
  for (const s of sizingRows) {
    sizingMap.set(
      `${s.product_id}:${s.size.toUpperCase()}`,
      s.additional_price ?? 0,
    );
  }

  return rows.map((row) => {
    const sizeAdditionalPrice =
      sizingMap.get(`${row.product_id}:${row.jersey_size.toUpperCase()}`) ?? 0;
    const unitPrice = row.product_price + sizeAdditionalPrice;
    const subtotal = unitPrice * row.quantity;

    return {
      id: row.id,
      user_id: row.user_id,
      product_id: row.product_id,
      product_name: row.product_name,
      product_price: row.product_price,
      thumbnail_url: resolveR2PublicUrl(row.thumbnail_url ?? ""),
      long_sleeve: Boolean(row.long_sleeve),
      include_shirt: Boolean(row.include_shirt),
      jersey_size: row.jersey_size,
      jersey_name: row.jersey_name,
      jersey_number: row.jersey_number,
      quantity: row.quantity,
      size_additional_price: sizeAdditionalPrice,
      unit_price: unitPrice,
      subtotal,
    };
  });
}

export async function findCartByUserId(
  userId: number,
): Promise<CartItemWithProductRecord[]> {
  const rows = await db
    .select({
      id: cart.id,
      user_id: cart.user_id,
      product_id: cart.product_id,
      long_sleeve: cart.long_sleeve,
      include_shirt: cart.include_shirt,
      jersey_size: cart.jersey_size,
      jersey_name: cart.jersey_name,
      jersey_number: cart.jersey_number,
      quantity: cart.quantity,
      product_name: product.name,
      product_price: product.price,
      thumbnail_url: product_detail.thumbnail_url,
    })
    .from(cart)
    .innerJoin(product, eq(cart.product_id, product.id))
    .leftJoin(product_detail, eq(product.id, product_detail.product_id))
    .where(eq(cart.user_id, userId))
    .orderBy(asc(cart.id));

  return hydrateCartRows(rows);
}

export async function findCartItemByIdForUser(
  cartId: number,
  userId: number,
): Promise<CartItemWithProductRecord | null> {
  const rows = await db
    .select({
      id: cart.id,
      user_id: cart.user_id,
      product_id: cart.product_id,
      long_sleeve: cart.long_sleeve,
      include_shirt: cart.include_shirt,
      jersey_size: cart.jersey_size,
      jersey_name: cart.jersey_name,
      jersey_number: cart.jersey_number,
      quantity: cart.quantity,
      product_name: product.name,
      product_price: product.price,
      thumbnail_url: product_detail.thumbnail_url,
    })
    .from(cart)
    .innerJoin(product, eq(cart.product_id, product.id))
    .leftJoin(product_detail, eq(product.id, product_detail.product_id))
    .where(and(eq(cart.id, cartId), eq(cart.user_id, userId)))
    .limit(1);

  const hydrated = await hydrateCartRows(rows);
  return hydrated[0] ?? null;
}

export async function findMatchingCartItem(
  userId: number,
  input: Omit<CartItemInput, "quantity">,
) {
  const [found] = await db
    .select()
    .from(cart)
    .where(
      and(
        eq(cart.user_id, userId),
        eq(cart.product_id, input.product_id),
        eq(cart.long_sleeve, input.long_sleeve),
        eq(cart.include_shirt, input.include_shirt),
        eq(cart.jersey_size, input.jersey_size),
        eq(cart.jersey_name, input.jersey_name),
        eq(cart.jersey_number, input.jersey_number),
      ),
    )
    .limit(1);

  return found ?? null;
}

export async function createOrIncrementCartItem(
  userId: number,
  input: CartItemInput,
): Promise<{ item: CartItemWithProductRecord; merged: boolean }> {
  const existing = await findMatchingCartItem(userId, input);

  if (existing) {
    await db
      .update(cart)
      .set({
        quantity: existing.quantity + input.quantity,
      })
      .where(eq(cart.id, existing.id));

    const hydrated = await findCartItemByIdForUser(existing.id, userId);
    if (!hydrated) throw new Error("Failed to load updated cart item");
    return { item: hydrated, merged: true };
  }

  const [created] = await db
    .insert(cart)
    .values({
      user_id: userId,
      product_id: input.product_id,
      long_sleeve: input.long_sleeve,
      include_shirt: input.include_shirt,
      jersey_size: input.jersey_size,
      jersey_name: input.jersey_name,
      jersey_number: input.jersey_number,
      quantity: input.quantity,
    })
    .returning();

  const hydrated = await findCartItemByIdForUser(created.id, userId);
  if (!hydrated) throw new Error("Failed to load created cart item");
  return { item: hydrated, merged: false };
}

export async function updateCartItemRecord(
  cartId: number,
  userId: number,
  updates: PatchCartItemInput,
): Promise<CartItemWithProductRecord | null> {
  const existing = await findCartItemByIdForUser(cartId, userId);
  if (!existing) return null;

  const patchValues: Partial<typeof cart.$inferInsert> = {};
  if (updates.product_id !== undefined) patchValues.product_id = updates.product_id;
  if (updates.long_sleeve !== undefined) patchValues.long_sleeve = updates.long_sleeve;
  if (updates.include_shirt !== undefined)
    patchValues.include_shirt = updates.include_shirt;
  if (updates.jersey_size !== undefined) patchValues.jersey_size = updates.jersey_size;
  if (updates.jersey_name !== undefined) patchValues.jersey_name = updates.jersey_name;
  if (updates.jersey_number !== undefined)
    patchValues.jersey_number = updates.jersey_number;
  if (updates.quantity !== undefined) patchValues.quantity = updates.quantity;

  if (Object.keys(patchValues).length > 0) {
    await db
      .update(cart)
      .set(patchValues)
      .where(and(eq(cart.id, cartId), eq(cart.user_id, userId)));
  }

  return findCartItemByIdForUser(cartId, userId);
}

export async function deleteCartItemRecord(
  cartId: number,
  userId: number,
): Promise<boolean> {
  const deleted = await db
    .delete(cart)
    .where(and(eq(cart.id, cartId), eq(cart.user_id, userId)))
    .returning({ id: cart.id });

  return deleted.length > 0;
}

export async function clearCartByUserId(userId: number): Promise<number> {
  const deleted = await db
    .delete(cart)
    .where(eq(cart.user_id, userId))
    .returning({ id: cart.id });

  return deleted.length;
}

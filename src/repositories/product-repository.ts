import { asc, eq } from "drizzle-orm";
import { db } from "../config/database.js";
import {
  product,
  product_detail,
  product_sizing,
} from "../db/schema.js";
import { resolveR2PublicUrl, resolveR2PublicUrls } from "../utils/r2-url.js";

export interface ProductSizingInput {
  size: string;
  additional_price?: number | null;
}

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  shirts: boolean;
  long_sleeve: boolean;
  thumbnail_url: string;
  image_url: string[];
  sizings?: ProductSizingInput[];
}

export interface PatchProductInput {
  name?: string;
  description?: string;
  price?: number;
  shirts?: boolean;
  long_sleeve?: boolean;
  thumbnail_url?: string;
  image_url?: string[];
  sizings?: ProductSizingInput[];
}

export interface ProductSummaryRecord {
  id: number;
  name: string;
  price: number;
  thumbnail_url: string;
  image_url: string[];
}

export interface ProductFullRecord {
  id: number;
  name: string;
  description: string;
  price: number;
  shirts: boolean;
  long_sleeve: boolean;
  thumbnail_url: string;
  image_url: string[];
  sizings: Array<{
    id: number;
    size: string;
    additional_price: number | null;
  }>;
}

export async function findAllProductsSummary(): Promise<ProductSummaryRecord[]> {
  const rows = await db
    .select({
      id: product.id,
      name: product.name,
      price: product.price,
      thumbnail_url: product_detail.thumbnail_url,
      image_url: product_detail.image_url,
    })
    .from(product)
    .leftJoin(product_detail, eq(product.id, product_detail.product_id))
    .orderBy(asc(product.id));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    price: row.price,
    thumbnail_url: resolveR2PublicUrl(row.thumbnail_url ?? ""),
    image_url: Array.isArray(row.image_url)
      ? resolveR2PublicUrls(row.image_url)
      : [],
  }));
}

export async function findProductById(
  id: number,
): Promise<ProductFullRecord | null> {
  const [prod] = await db
    .select()
    .from(product)
    .where(eq(product.id, id))
    .limit(1);

  if (!prod) return null;

  const [detail] = await db
    .select()
    .from(product_detail)
    .where(eq(product_detail.product_id, id))
    .limit(1);

  const sizings = await db
    .select({
      id: product_sizing.id,
      size: product_sizing.size,
      additional_price: product_sizing.additional_price,
    })
    .from(product_sizing)
    .where(eq(product_sizing.product_id, id))
    .orderBy(asc(product_sizing.id));

  return {
    id: prod.id,
    name: prod.name,
    description: prod.description,
    price: prod.price,
    shirts: Boolean(prod.shirts),
    long_sleeve: Boolean(prod.long_sleeve),
    thumbnail_url: resolveR2PublicUrl(detail?.thumbnail_url ?? ""),
    image_url: Array.isArray(detail?.image_url)
      ? resolveR2PublicUrls(detail.image_url)
      : [],
    sizings,
  };
}

export async function createProductRecord(
  input: CreateProductInput,
): Promise<ProductFullRecord> {
  const createdId = await db.transaction(async (tx) => {
    const [createdProduct] = await tx
      .insert(product)
      .values({
        name: input.name,
        description: input.description,
        price: input.price,
        shirts: input.shirts,
        long_sleeve: input.long_sleeve,
      })
      .returning();

    await tx.insert(product_detail).values({
      product_id: createdProduct.id,
      thumbnail_url: input.thumbnail_url,
      image_url: input.image_url,
    });

    if (input.sizings && input.sizings.length > 0) {
      await tx.insert(product_sizing).values(
        input.sizings.map((item) => ({
          product_id: createdProduct.id,
          size: item.size,
          additional_price: item.additional_price ?? null,
        })),
      );
    }

    return createdProduct.id;
  });

  const fullProduct = await findProductById(createdId);
  if (!fullProduct) {
    throw new Error("Failed to load created product");
  }
  return fullProduct;
}

export async function replaceProductRecord(
  id: number,
  input: CreateProductInput,
): Promise<ProductFullRecord | null> {
  const existing = await findProductById(id);
  if (!existing) return null;

  await db.transaction(async (tx) => {
    await tx
      .update(product)
      .set({
        name: input.name,
        description: input.description,
        price: input.price,
        shirts: input.shirts,
        long_sleeve: input.long_sleeve,
      })
      .where(eq(product.id, id));

    const [existingDetail] = await tx
      .select()
      .from(product_detail)
      .where(eq(product_detail.product_id, id))
      .limit(1);

    if (existingDetail) {
      await tx
        .update(product_detail)
        .set({
          thumbnail_url: input.thumbnail_url,
          image_url: input.image_url,
        })
        .where(eq(product_detail.id, existingDetail.id));
    } else {
      await tx.insert(product_detail).values({
        product_id: id,
        thumbnail_url: input.thumbnail_url,
        image_url: input.image_url,
      });
    }

    if (input.sizings !== undefined) {
      await tx
        .delete(product_sizing)
        .where(eq(product_sizing.product_id, id));

      if (input.sizings.length > 0) {
        await tx.insert(product_sizing).values(
          input.sizings.map((item) => ({
            product_id: id,
            size: item.size,
            additional_price: item.additional_price ?? null,
          })),
        );
      }
    }
  });

  return findProductById(id);
}

export async function patchProductRecord(
  id: number,
  input: PatchProductInput,
): Promise<ProductFullRecord | null> {
  const existing = await findProductById(id);
  if (!existing) return null;

  await db.transaction(async (tx) => {
    const productUpdates: Partial<typeof product.$inferInsert> = {};
    if (input.name !== undefined) productUpdates.name = input.name;
    if (input.description !== undefined)
      productUpdates.description = input.description;
    if (input.price !== undefined) productUpdates.price = input.price;
    if (input.shirts !== undefined) productUpdates.shirts = input.shirts;
    if (input.long_sleeve !== undefined)
      productUpdates.long_sleeve = input.long_sleeve;

    if (Object.keys(productUpdates).length > 0) {
      await tx
        .update(product)
        .set(productUpdates)
        .where(eq(product.id, id));
    }

    if (input.thumbnail_url !== undefined || input.image_url !== undefined) {
      const [existingDetail] = await tx
        .select()
        .from(product_detail)
        .where(eq(product_detail.product_id, id))
        .limit(1);

      if (existingDetail) {
        await tx
          .update(product_detail)
          .set({
            thumbnail_url:
              input.thumbnail_url ?? existingDetail.thumbnail_url,
            image_url: input.image_url ?? existingDetail.image_url,
          })
          .where(eq(product_detail.id, existingDetail.id));
      } else {
        await tx.insert(product_detail).values({
          product_id: id,
          thumbnail_url: input.thumbnail_url ?? "",
          image_url: input.image_url ?? [],
        });
      }
    }

    if (input.sizings !== undefined) {
      await tx
        .delete(product_sizing)
        .where(eq(product_sizing.product_id, id));

      if (input.sizings.length > 0) {
        await tx.insert(product_sizing).values(
          input.sizings.map((item) => ({
            product_id: id,
            size: item.size,
            additional_price: item.additional_price ?? null,
          })),
        );
      }
    }
  });

  return findProductById(id);
}

export async function deleteProductRecord(id: number): Promise<boolean> {
  const deleted = await db
    .delete(product)
    .where(eq(product.id, id))
    .returning({ id: product.id });

  return deleted.length > 0;
}

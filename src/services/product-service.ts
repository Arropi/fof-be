import {
  createProductRecord,
  deleteProductRecord,
  findAllProductsSummary,
  findProductById,
  patchProductRecord,
  replaceProductRecord,
  type CreateProductInput,
  type PatchProductInput,
  type ProductFullRecord,
  type ProductSummaryRecord,
} from "../repositories/product-repository.js";
import { deleteCacheByPattern } from "./cache-service.js";
import { AppError } from "../utils/app-error.js";

const PRODUCT_CACHE_PATTERN = "cache:products:*";

async function invalidateProductCache(): Promise<void> {
  await deleteCacheByPattern(PRODUCT_CACHE_PATTERN);
}

export async function getProductsService(): Promise<ProductSummaryRecord[]> {
  return findAllProductsSummary();
}

export async function getProductByIdService(
  id: number,
): Promise<ProductFullRecord> {
  const found = await findProductById(id);
  if (!found) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }
  return found;
}

export async function createProductService(
  input: CreateProductInput,
): Promise<ProductFullRecord> {
  const created = await createProductRecord(input);
  await invalidateProductCache();
  return created;
}

export async function putProductService(
  id: number,
  input: CreateProductInput,
): Promise<ProductFullRecord> {
  const updated = await replaceProductRecord(id, input);
  if (!updated) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }
  await invalidateProductCache();
  return updated;
}

export async function patchProductService(
  id: number,
  input: PatchProductInput,
): Promise<ProductFullRecord> {
  const updated = await patchProductRecord(id, input);
  if (!updated) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }
  await invalidateProductCache();
  return updated;
}

export async function deleteProductService(
  id: number,
): Promise<{ id: number; name: string }> {
  const existing = await findProductById(id);
  if (!existing) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  try {
    await deleteProductRecord(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("FOREIGN KEY constraint failed")) {
      throw new AppError(
        "Product cannot be deleted because it is referenced by existing orders",
        409,
        "PRODUCT_IN_USE",
      );
    }
    throw error;
  }

  await invalidateProductCache();
  return {
    id: existing.id,
    name: existing.name,
  };
}

import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  patchProduct,
  putProduct,
} from "../controllers/product-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import { cacheMiddleware } from "../middleware/cache-middleware.js";
import roleMiddleware from "../middleware/role-middleware.js";
import { CACHE_TTL } from "../services/cache-service.js";
import {
  createProductValidation,
  patchProductValidation,
  productIdParamValidation,
  putProductValidation,
} from "../validations/product-validation.js";

const router = Router();

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get list of products (cached with Redis)
 *     description: |
 *       Mengambil daftar seluruh product yang mengembalikan `id`, `name`, `price`, `thumbnail_url`, dan `image_url[]`.
 *       Response di-cache di Redis selama 1 jam (`X-Cache: HIT/MISS`) dan otomatis di-invalidate saat ada `POST`, `PUT`, `PATCH`, atau `DELETE` product.
 *     tags: [Product]
 *     responses:
 *       200:
 *         description: Products retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Products retrieved successfully
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ProductSummary'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 *   post:
 *     summary: Create a new product (Admin only)
 *     description: |
 *       Membuat product baru beserta `product_detail` (`thumbnail_url`, `image_url[]`) dan opsional `product_sizing`.
 *       Memerlukan token valid dengan `role === "admin"`.
 *     tags: [Product]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductCreateInput'
 *     responses:
 *       201:
 *         description: Product created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product created successfully
 *                 product:
 *                   $ref: '#/components/schemas/ProductDetail'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get("/", cacheMiddleware(CACHE_TTL.VERY_LONG, "products"), getProducts);
router.post(
  "/",
  authMiddleware,
  roleMiddleware,
  createProductValidation,
  createProduct,
);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get full product detail by ID (cached with Redis)
 *     description: |
 *       Mengambil detail lengkap sebuah product termasuk `description`, `shirts`, `long_sleeve`, `thumbnail_url`, `image_url[]`, dan `sizings[]`.
 *       Response di-cache di Redis selama 1 jam (`X-Cache: HIT/MISS`) dan otomatis di-invalidate saat product diperbarui/dihapus.
 *     tags: [Product]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Product retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product retrieved successfully
 *                 product:
 *                   $ref: '#/components/schemas/ProductDetail'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   put:
 *     summary: Replace an existing product (Admin only)
 *     description: |
 *       Mengubah seluruh field product dan detail gambar sesuai schema saat ini.
 *       Memerlukan token valid dengan `role === "admin"`.
 *     tags: [Product]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductCreateInput'
 *     responses:
 *       200:
 *         description: Product updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product updated successfully
 *                 product:
 *                   $ref: '#/components/schemas/ProductDetail'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   patch:
 *     summary: Partially update a product (Admin only)
 *     description: |
 *       Memperbarui sebagian field product, `product_detail`, atau `product_sizing`.
 *       Memerlukan token valid dengan `role === "admin"`.
 *     tags: [Product]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductPatchInput'
 *     responses:
 *       200:
 *         description: Product updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product updated successfully
 *                 product:
 *                   $ref: '#/components/schemas/ProductDetail'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   delete:
 *     summary: Delete a product (Admin only)
 *     description: |
 *       Menghapus product berdasarkan ID. Memerlukan token valid dengan `role === "admin"`.
 *     tags: [Product]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Product deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product deleted successfully
 *                 product:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     name:
 *                       type: string
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
router.get(
  "/:id",
  productIdParamValidation,
  cacheMiddleware(CACHE_TTL.VERY_LONG, "products"),
  getProductById,
);
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware,
  productIdParamValidation,
  putProductValidation,
  putProduct,
);
router.patch(
  "/:id",
  authMiddleware,
  roleMiddleware,
  productIdParamValidation,
  patchProductValidation,
  patchProduct,
);
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware,
  productIdParamValidation,
  deleteProduct,
);

export default router;

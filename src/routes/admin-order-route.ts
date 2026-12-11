import { Router } from "express";
import {
  getAdminOrderByRedeemCode,
  getAdminOrders,
  getOrderDetail,
  updateOrderStatusByAdmin,
} from "../controllers/order-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import roleMiddleware from "../middleware/role-middleware.js";
import {
  adminOrdersQueryValidation,
  adminUpdateOrderStatusValidation,
  orderIdParamValidation,
} from "../validations/order-validation.js";

const router = Router();

// All admin order routes require authentication AND role === "admin"
router.use(authMiddleware, roleMiddleware);

/**
 * @swagger
 * /admin/orders:
 *   get:
 *     summary: Get all orders with pagination and filtering (Admin only)
 *     tags: [Admin Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [waiting_payment, waiting_verification, accepted, ready_for_pickup, completed, rejected, cancelled]
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         description: Search by redeem_code, customer full_name, email, or phone_number
 *     responses:
 *       200:
 *         description: Admin orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get("/", adminOrdersQueryValidation, getAdminOrders);

/**
 * @swagger
 * /admin/orders/redeem/{redeem_code}:
 *   get:
 *     summary: Lookup order by redeem_code (Admin only)
 *     tags: [Admin Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: redeem_code
 *         required: true
 *         schema:
 *           type: string
 *         example: ISIP-7K4M-9P2X
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/redeem/:redeem_code", getAdminOrderByRedeemCode);

/**
 * @swagger
 * /admin/orders/{id}:
 *   get:
 *     summary: Get order detail by ID (Admin only)
 *     tags: [Admin Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/:id", orderIdParamValidation, getOrderDetail);

/**
 * @swagger
 * /admin/orders/{id}/status:
 *   patch:
 *     summary: Update order status (Admin only, only after payment submitted)
 *     description: |
 *       Mengubah status order oleh admin.
 *       Aturan transisi status:
 *       - `waiting_payment`: **Ditolak (`400 ORDER_NOT_PAID`)** — admin hanya boleh mengubah status setelah user mengunggah bukti pembayaran.
 *       - `waiting_verification` → `accepted`, `rejected` (wajib `reject_reason`), atau `cancelled`.
 *       - `accepted` → `ready_for_pickup`, **langsung `completed`**, atau `cancelled`.
 *       - `ready_for_pickup` → **`completed`** atau `cancelled`.
 *       - `rejected` → `cancelled`.
 *     tags: [Admin Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateOrderStatusInput'
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order status updated successfully
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.patch(
  "/:id/status",
  orderIdParamValidation,
  adminUpdateOrderStatusValidation,
  updateOrderStatusByAdmin,
);

export default router;

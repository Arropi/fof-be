import { Router } from "express";
import {
  cancelOrderByUser,
  checkoutFromCart,
  getOrderDetail,
  getUserOrders,
  uploadOrderPaymentProof,
} from "../controllers/order-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import { paymentProofUploadMiddleware } from "../middleware/upload-middleware.js";
import {
  cancelOrderValidation,
  checkoutValidation,
  orderIdParamValidation,
  orderStatusQueryValidation,
} from "../validations/order-validation.js";

const router = Router();

// All user order routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * /orders/checkout:
 *   post:
 *     summary: Checkout cart items into a new order
 *     description: |
 *       Membuat order baru dari isi cart user yang sedang login (`status: waiting_payment`), menyalin item ke `order_detail`, mencatat riwayat awal di `log_product`, lalu menghapus item yang di-checkout dari `cart`.
 *       Kirim body kosong `{}` untuk checkout seluruh cart, atau kirim `cart_ids` untuk memilih item tertentu.
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CheckoutInput'
 *     responses:
 *       201:
 *         description: Order created from cart successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order created from cart successfully
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.post("/checkout", checkoutValidation, checkoutFromCart);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get list of authenticated user's orders
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [waiting_payment, waiting_verification, accepted, ready_for_pickup, completed, rejected, cancelled]
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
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
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/", orderStatusQueryValidation, getUserOrders);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order detail by ID
 *     tags: [Order]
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
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/:id", orderIdParamValidation, getOrderDetail);

/**
 * @swagger
 * /orders/{id}/payment-proof:
 *   post:
 *     summary: Upload payment proof to Cloudflare R2 (max 2MB)
 *     description: |
 *       Mengunggah bukti pembayaran (JPEG, PNG, WEBP, atau PDF, maksimal **2MB**) ke Cloudflare R2.
 *       Setelah upload berhasil, `evidence_link` disimpan dan status order berubah menjadi `waiting_verification`.
 *       Hanya dapat dilakukan saat status order `waiting_payment` atau `rejected`.
 *     tags: [Order]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - proof
 *             properties:
 *               proof:
 *                 type: string
 *                 format: binary
 *                 description: Payment proof file (max 2MB, JPEG/PNG/WEBP/PDF; field name proof, evidence, or file)
 *     responses:
 *       200:
 *         description: Payment proof uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Payment proof uploaded successfully
 *                 evidence_link:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.post(
  "/:id/payment-proof",
  orderIdParamValidation,
  paymentProofUploadMiddleware,
  uploadOrderPaymentProof,
);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   patch:
 *     summary: Cancel order by user (only when waiting_payment or waiting_verification)
 *     description: |
 *       Membatalkan order oleh user pemilik order.
 *       Hanya diperbolehkan ketika status order masih `waiting_payment` atau `waiting_verification`.
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: Salah pilih ukuran jersey
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order cancelled successfully
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.patch(
  "/:id/cancel",
  orderIdParamValidation,
  cancelOrderValidation,
  cancelOrderByUser,
);

export default router;

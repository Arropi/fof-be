import { Router } from "express";
import {
  addCartItem,
  clearCart,
  deleteCartItem,
  getCart,
  patchCartItem,
  putCartItem,
} from "../controllers/cart-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import {
  cartIdParamValidation,
  createCartItemValidation,
  patchCartItemValidation,
  putCartItemValidation,
} from "../validations/cart-validation.js";

const router = Router();

// All cart routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * /cart:
 *   get:
 *     summary: Get current user's cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Cart retrieved successfully
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CartItem'
 *                 total_items:
 *                   type: integer
 *                   example: 2
 *                 total_price:
 *                   type: number
 *                   example: 360000
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *   post:
 *     summary: Add an item to cart
 *     description: |
 *       Menambahkan item ke keranjang user yang sedang login.
 *       Jika item dengan konfigurasi yang persis sama sudah ada di cart, `quantity` otomatis ditambahkan.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CartItemInput'
 *     responses:
 *       201:
 *         description: Item added to cart successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   $ref: '#/components/schemas/CartItem'
 *       200:
 *         description: Cart item quantity updated successfully (merged with existing identical item)
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   delete:
 *     summary: Clear all items from current user's cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Cart cleared successfully
 *                 deleted_count:
 *                   type: integer
 *                   example: 2
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/", getCart);
router.post("/", createCartItemValidation, addCartItem);
router.delete("/", clearCart);

/**
 * @swagger
 * /cart/{id}:
 *   put:
 *     summary: Replace a cart item
 *     tags: [Cart]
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
 *             $ref: '#/components/schemas/CartItemInput'
 *     responses:
 *       200:
 *         description: Cart item updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   $ref: '#/components/schemas/CartItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   patch:
 *     summary: Partially update a cart item (e.g. quantity, jersey_size, jersey_name)
 *     tags: [Cart]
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
 *             $ref: '#/components/schemas/CartItemPatchInput'
 *     responses:
 *       200:
 *         description: Cart item updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   $ref: '#/components/schemas/CartItem'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   delete:
 *     summary: Remove an item from cart
 *     tags: [Cart]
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
 *         description: Cart item deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 item:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/:id", cartIdParamValidation, putCartItemValidation, putCartItem);
router.patch(
  "/:id",
  cartIdParamValidation,
  patchCartItemValidation,
  patchCartItem,
);
router.delete("/:id", cartIdParamValidation, deleteCartItem);

export default router;

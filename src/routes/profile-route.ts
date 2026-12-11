import { Router } from "express";
import {
  getProfile,
  setProfilePassword,
  updateProfile,
} from "../controllers/profile-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import {
  setProfilePasswordValidation,
  updateProfileValidation,
} from "../validations/profile-validation.js";

const router = Router();

// Profile routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * /profile:
 *   get:
 *     summary: Get authenticated user profile
 *     description: Mengambil profil user yang sedang login (memanfaatkan Redis cache).
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Profile retrieved successfully
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *   patch:
 *     summary: Update authenticated user profile (full_name and phone_number only)
 *     description: |
 *       Memperbarui profil user yang sedang login. Hanya mengizinkan perubahan `full_name` dan `phone_number`.
 *       Untuk mengubah atau membuat password, gunakan `PUT /profile/set-password`.
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfilePatchInput'
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Profile updated successfully
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/", getProfile);
router.patch("/", updateProfileValidation, updateProfile);

/**
 * @swagger
 * /profile/set-password:
 *   put:
 *     summary: Set or change password with previous password validation
 *     description: |
 *       Mengubah password user yang sedang login dengan memvalidasi `current_password` terlebih dahulu.
 *       - Jika user sudah memiliki password, `current_password` wajib dikirim dan harus cocok dengan password sebelumnya (`400 CURRENT_PASSWORD_REQUIRED` / `INVALID_CURRENT_PASSWORD`).
 *       - Jika user login Google dan belum memiliki password (`need_password: true`), `current_password` tidak wajib dan setelah berhasil `need_password` menjadi `false`.
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfileSetPasswordInput'
 *     responses:
 *       200:
 *         description: Password updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Password updated successfully
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 need_password:
 *                   type: boolean
 *                   example: false
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.put("/set-password", setProfilePasswordValidation, setProfilePassword);

export default router;

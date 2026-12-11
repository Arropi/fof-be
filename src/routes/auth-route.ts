import { Router } from "express";
import {
  getMe,
  googleOAuthComplete,
  googleOAuthRedirect,
  login,
  logout,
  refreshSession,
  register,
  setPassword,
} from "../controllers/auth-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import {
  loginValidation,
  refreshSessionValidation,
  registerValidation,
  setPasswordValidation,
} from "../validations/auth-validation.js";

const router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register new user with email and password
 *     description: |
 *       Registrasi akun baru menggunakan email dan password (credentials) melalui BetterAuth.
 *       Mengembalikan user, session, access_token, refresh_token, dan `need_password: false`.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: athlete@example.com
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 example: secret1234
 *               confirm_password:
 *                 type: string
 *                 example: secret1234
 *               full_name:
 *                 type: string
 *                 example: Budi Santoso
 *               phone_number:
 *                 type: string
 *                 example: "081234567890"
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post("/register", registerValidation, register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user with email and password
 *     description: |
 *       Login menggunakan email dan password (credentials) melalui BetterAuth.
 *       Jika akun dibuat lewat Google dan belum memiliki password, endpoint mengembalikan error 400 dengan `error_code: PASSWORD_NOT_SET`.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: athlete@example.com
 *               password:
 *                 type: string
 *                 example: secret1234
 *     responses:
 *       200:
 *         description: Login successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post("/login", loginValidation, login);

/**
 * @swagger
 * /auth/google:
 *   get:
 *     summary: Start Google OAuth login via BetterAuth
 *     description: |
 *       Memulai alur Sign in with Google melalui BetterAuth.
 *       - Secara default mengembalikan JSON `{ message, auth_url }` + cookie state BetterAuth agar aman dipanggil via Axios (`withCredentials: true`) tanpa error CORS redirect. Frontend cukup melakukan `window.location.href = data.auth_url`.
 *       - Jika ingin langsung HTTP 302 redirect (mis. via link browser langsung), tambahkan query `?mode=redirect`.
 *       - Query `redirect_url` bisa diarahkan ke halaman frontend mana saja (mis. `http://localhost:3000/akun`), tidak harus `/auth/callback`.
 *       - Setelah user selesai login di Google, backend memproses callback internal `/auth/callback/google` lalu meneruskan ke `/auth/google/complete`, menyetel httpOnly cookies (`access_token` & `refresh_token`), dan me-redirect ke `redirect_url` tanpa membocorkan token di query URL.
 *     tags: [Authentication]
 *     parameters:
 *       - in: query
 *         name: redirect_url
 *         schema:
 *           type: string
 *           example: http://localhost:3000/
 *         description: Frontend destination URL after OAuth completes (e.g. base_url_fe/)
 *       - in: query
 *         name: mode
 *         schema:
 *           type: string
 *           enum: [json, redirect]
 *           default: json
 *         description: Use json (default, recommended for Axios) or redirect (302 direct browser redirect)
 *     responses:
 *       200:
 *         description: Google OAuth URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Google OAuth URL generated successfully
 *                 auth_url:
 *                   type: string
 *                   example: https://accounts.google.com/o/oauth2/v2/auth?...
 *       302:
 *         description: Redirect to Google OAuth consent screen (when mode=redirect)
 */
router.get("/google", googleOAuthRedirect);

/**
 * @swagger
 * /auth/google/complete:
 *   get:
 *     summary: Complete BetterAuth Google OAuth flow
 *     description: |
 *       Endpoint tujuan setelah BetterAuth memproses `/auth/callback/google`.
 *       Mengembalikan response konsisten snake_case dengan status `need_password` dan `account_linked`.
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Google OAuth completed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/google/complete", googleOAuthComplete);

/**
 * @swagger
 * /auth/set-password:
 *   post:
 *     summary: Set password for Google-authenticated user
 *     description: |
 *       Digunakan oleh user yang login lewat Google (`need_password: true`) untuk menambahkan password credentials.
 *       Setelah berhasil, `need_password` menjadi `false` dan user bisa login dengan `/auth/login`.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - new_password
 *             properties:
 *               new_password:
 *                 type: string
 *                 minLength: 8
 *                 example: newsecret1234
 *               confirm_password:
 *                 type: string
 *                 example: newsecret1234
 *     responses:
 *       200:
 *         description: Password set successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Password set successfully
 *                 need_password:
 *                   type: boolean
 *                   example: false
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post("/set-password", authMiddleware, setPasswordValidation, setPassword);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authenticated user retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Authenticated user retrieved successfully
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 session:
 *                   $ref: '#/components/schemas/UserSession'
 *                 need_password:
 *                   type: boolean
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/me", authMiddleware, getMe);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access session using refresh_token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refresh_token
 *             properties:
 *               refresh_token:
 *                 type: string
 *     responses:
 *       200:
 *         description: Session refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post("/refresh", refreshSessionValidation, refreshSession);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout current session
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Logout successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post("/logout", authMiddleware, logout);

export default router;

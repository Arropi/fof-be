import { Router } from "express";
import {
  createSponsor,
  deleteSponsor,
  getSponsors,
  updateSponsor,
} from "../controllers/sponsor-controller.js";
import authMiddleware from "../middleware/auth-middleware.js";
import { cacheMiddleware } from "../middleware/cache-middleware.js";
import roleMiddleware from "../middleware/role-middleware.js";
import { CACHE_TTL } from "../services/cache-service.js";
import {
  createSponsorValidation,
  sponsorIdParamValidation,
  updateSponsorValidation,
} from "../validations/sponsor-validation.js";

const router = Router();

/**
 * @swagger
 * /sponsors:
 *   get:
 *     summary: Get list of sponsors (cached with Redis)
 *     tags: [Sponsor]
 *     responses:
 *       200:
 *         description: Sponsors retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Sponsors retrieved successfully
 *                 sponsors:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Sponsor'
 *   post:
 *     summary: Create a new sponsor (Admin only)
 *     description: Membuat sponsor baru. Field `url_image` bersifat opsional (nullable). Memerlukan token dengan `role === "admin"`.
 *     tags: [Sponsor]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SponsorInput'
 *     responses:
 *       201:
 *         description: Sponsor created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Sponsor created successfully
 *                 sponsor:
 *                   $ref: '#/components/schemas/Sponsor'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get("/", cacheMiddleware(CACHE_TTL.VERY_LONG, "sponsors"), getSponsors);
router.post(
  "/",
  authMiddleware,
  roleMiddleware,
  createSponsorValidation,
  createSponsor,
);

/**
 * @swagger
 * /sponsors/{id}:
 *   put:
 *     summary: Update a sponsor (Admin only)
 *     description: Memperbarui sponsor. Field `url_image` bersifat opsional (nullable). Memerlukan token dengan `role === "admin"`.
 *     tags: [Sponsor]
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
 *             $ref: '#/components/schemas/SponsorInput'
 *     responses:
 *       200:
 *         description: Sponsor updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Sponsor updated successfully
 *                 sponsor:
 *                   $ref: '#/components/schemas/Sponsor'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *   delete:
 *     summary: Delete a sponsor (Admin only)
 *     tags: [Sponsor]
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
 *         description: Sponsor deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Sponsor deleted successfully
 *                 sponsor:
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
 */
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware,
  sponsorIdParamValidation,
  updateSponsorValidation,
  updateSponsor,
);
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware,
  sponsorIdParamValidation,
  deleteSponsor,
);

export default router;

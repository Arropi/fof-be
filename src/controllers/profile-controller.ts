import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth-middleware.js";
import {
  getProfileService,
  setProfilePasswordService,
  updateProfileService,
} from "../services/profile-service.js";

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const user = await getProfileService(userId);
    res.status(200).json({
      message: "Profile retrieved successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const { full_name, phone_number } = req.body;

    const user = await updateProfileService(userId, {
      full_name,
      phone_number,
    });

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function setProfilePassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const { current_password, new_password } = req.body;

    const result = await setProfilePasswordService(userId, {
      current_password,
      new_password,
    });

    res.status(200).json({
      message: "Password updated successfully",
      user: result.user,
      need_password: result.need_password,
    });
  } catch (error) {
    next(error);
  }
}

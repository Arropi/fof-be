import { hashPassword, verifyPassword } from "better-auth/crypto";
import {
  findAccountByUserAndProvider,
  findUserById,
  updateUserGoogleMetadata,
  updateUserPassword,
  upsertCredentialAccount,
} from "../repositories/user-repository.js";
import {
  CACHE_KEYS,
  CACHE_TTL,
  deleteCache,
  getOrSetCache,
  setCache,
} from "./cache-service.js";
import { AppError } from "../utils/app-error.js";
import {
  formatUserResponse,
  type SanitizedUserResponse,
} from "../utils/response.js";

export interface UpdateProfileInput {
  full_name?: string;
  phone_number?: string;
}

export interface SetProfilePasswordInput {
  current_password?: string;
  new_password: string;
}

export async function getProfileService(
  userId: number,
): Promise<SanitizedUserResponse> {
  return getOrSetCache(
    CACHE_KEYS.userById(userId),
    CACHE_TTL.MEDIUM,
    async () => {
      const userRecord = await findUserById(userId);
      if (!userRecord) {
        throw new AppError("User not found", 404, "USER_NOT_FOUND");
      }

      const credentialAccount = await findAccountByUserAndProvider(
        userId,
        "credential",
      );
      const hasPassword = Boolean(
        userRecord.password || credentialAccount?.password,
      );

      return formatUserResponse(userRecord, hasPassword);
    },
  );
}

export async function updateProfileService(
  userId: number,
  input: UpdateProfileInput,
): Promise<SanitizedUserResponse> {
  const existingUser = await findUserById(userId);
  if (!existingUser) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  const credentialAccount = await findAccountByUserAndProvider(
    userId,
    "credential",
  );
  const hasPassword = Boolean(
    existingUser.password || credentialAccount?.password,
  );

  const profileUpdates: { full_name?: string; phone_number?: string } = {};
  if (input.full_name !== undefined) {
    profileUpdates.full_name = input.full_name;
  }
  if (input.phone_number !== undefined) {
    profileUpdates.phone_number = input.phone_number;
  }

  const updatedUser = await updateUserGoogleMetadata(userId, profileUpdates);
  const formattedUser = formatUserResponse(updatedUser, hasPassword);

  await deleteCache(CACHE_KEYS.userById(userId));
  await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

  return formattedUser;
}

export async function setProfilePasswordService(
  userId: number,
  input: SetProfilePasswordInput,
): Promise<{
  user: SanitizedUserResponse;
  need_password: boolean;
}> {
  const existingUser = await findUserById(userId);
  if (!existingUser) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  const credentialAccount = await findAccountByUserAndProvider(
    userId,
    "credential",
  );
  const existingPasswordHash =
    existingUser.password || credentialAccount?.password || null;

  // When user already has a password, validate current_password strictly
  if (existingPasswordHash) {
    if (!input.current_password) {
      throw new AppError(
        "Field current_password is required",
        400,
        "CURRENT_PASSWORD_REQUIRED",
      );
    }

    const isCurrentValid = await verifyPassword({
      hash: existingPasswordHash,
      password: input.current_password,
    });

    if (!isCurrentValid) {
      throw new AppError(
        "Current password is incorrect",
        400,
        "INVALID_CURRENT_PASSWORD",
      );
    }

    if (input.current_password === input.new_password) {
      throw new AppError(
        "New password must be different from current password",
        400,
        "SAME_PASSWORD",
      );
    }
  }

  const hashedPassword = await hashPassword(input.new_password);
  await upsertCredentialAccount(userId, hashedPassword);
  const updatedUser = await updateUserPassword(userId, hashedPassword);

  const formattedUser = formatUserResponse(updatedUser, true);

  await deleteCache(CACHE_KEYS.userById(userId));
  await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

  return {
    user: formattedUser,
    need_password: false,
  };
}

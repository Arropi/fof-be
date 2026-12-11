import {
  createSponsorRecord,
  deleteSponsorRecord,
  findAllSponsors,
  findSponsorById,
  updateSponsorRecord,
  type SponsorInput,
  type SponsorRecord,
} from "../repositories/sponsor-repository.js";
import { deleteCacheByPattern } from "./cache-service.js";
import { AppError } from "../utils/app-error.js";

const SPONSOR_CACHE_PATTERN = "cache:sponsors:*";

async function invalidateSponsorCache(): Promise<void> {
  await deleteCacheByPattern(SPONSOR_CACHE_PATTERN);
}

export async function getSponsorsService(): Promise<SponsorRecord[]> {
  return findAllSponsors();
}

export async function createSponsorService(
  input: SponsorInput,
): Promise<SponsorRecord> {
  const created = await createSponsorRecord(input);
  await invalidateSponsorCache();
  return created;
}

export async function updateSponsorService(
  id: number,
  input: SponsorInput,
): Promise<SponsorRecord> {
  const updated = await updateSponsorRecord(id, input);
  if (!updated) {
    throw new AppError("Sponsor not found", 404, "SPONSOR_NOT_FOUND");
  }
  await invalidateSponsorCache();
  return updated;
}

export async function deleteSponsorService(
  id: number,
): Promise<{ id: number; name: string }> {
  const existing = await findSponsorById(id);
  if (!existing) {
    throw new AppError("Sponsor not found", 404, "SPONSOR_NOT_FOUND");
  }

  await deleteSponsorRecord(id);
  await invalidateSponsorCache();

  return {
    id: existing.id,
    name: existing.name,
  };
}

import { asc, eq } from "drizzle-orm";
import { db } from "../config/database.js";
import { sponsor } from "../db/schema.js";
import { resolveR2PublicUrl } from "../utils/r2-url.js";

export interface SponsorRecord {
  id: number;
  name: string;
  url_image: string | null;
}

export interface SponsorInput {
  name: string;
  url_image?: string | null;
}

export async function findAllSponsors(): Promise<SponsorRecord[]> {
  const rows = await db
    .select()
    .from(sponsor)
    .orderBy(asc(sponsor.id));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    url_image: row.url_image ? resolveR2PublicUrl(row.url_image) : null,
  }));
}

export async function findSponsorById(
  id: number,
): Promise<SponsorRecord | null> {
  const [found] = await db
    .select()
    .from(sponsor)
    .where(eq(sponsor.id, id))
    .limit(1);

  if (!found) return null;

  return {
    id: found.id,
    name: found.name,
    url_image: found.url_image ? resolveR2PublicUrl(found.url_image) : null,
  };
}

export async function createSponsorRecord(
  input: SponsorInput,
): Promise<SponsorRecord> {
  const [created] = await db
    .insert(sponsor)
    .values({
      name: input.name,
      url_image: input.url_image ?? null,
    })
    .returning();

  return {
    id: created.id,
    name: created.name,
    url_image: created.url_image ? resolveR2PublicUrl(created.url_image) : null,
  };
}

export async function updateSponsorRecord(
  id: number,
  input: SponsorInput,
): Promise<SponsorRecord | null> {
  const existing = await findSponsorById(id);
  if (!existing) return null;

  const [updated] = await db
    .update(sponsor)
    .set({
      name: input.name,
      url_image: input.url_image !== undefined ? input.url_image : null,
    })
    .where(eq(sponsor.id, id))
    .returning();

  return {
    id: updated.id,
    name: updated.name,
    url_image: updated.url_image ? resolveR2PublicUrl(updated.url_image) : null,
  };
}

export async function deleteSponsorRecord(id: number): Promise<boolean> {
  const deleted = await db
    .delete(sponsor)
    .where(eq(sponsor.id, id))
    .returning({ id: sponsor.id });

  return deleted.length > 0;
}

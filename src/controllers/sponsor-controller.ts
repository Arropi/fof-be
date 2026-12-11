import type { NextFunction, Request, Response } from "express";
import {
  createSponsorService,
  deleteSponsorService,
  getSponsorsService,
  updateSponsorService,
} from "../services/sponsor-service.js";

export async function getSponsors(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sponsors = await getSponsorsService();
    res.status(200).json({
      message: "Sponsors retrieved successfully",
      sponsors,
    });
  } catch (error) {
    next(error);
  }
}

export async function createSponsor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sponsor = await createSponsorService(req.body);
    res.status(201).json({
      message: "Sponsor created successfully",
      sponsor,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSponsor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const sponsor = await updateSponsorService(id, req.body);
    res.status(200).json({
      message: "Sponsor updated successfully",
      sponsor,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteSponsor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const sponsor = await deleteSponsorService(id);
    res.status(200).json({
      message: "Sponsor deleted successfully",
      sponsor,
    });
  } catch (error) {
    next(error);
  }
}

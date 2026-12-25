import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { StarfallDataStore } from '../services/dataStore.js';
import { updateProfileSchema } from '../validators/schemas.js';

export function createPlayerController(getStore: () => StarfallDataStore) {
  return {
    getMe: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const bundle = await getStore().getPlayerState(req.userId!);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const body = updateProfileSchema.parse(req.body);
        const updated = await getStore().updateProfile(req.userId!, body);
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  };
}

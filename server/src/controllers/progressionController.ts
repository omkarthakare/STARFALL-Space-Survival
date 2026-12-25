import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { StarfallDataStore } from '../services/dataStore.js';
import {
  claimMissionSchema,
  purchaseShipSchema,
  purchaseUpgradeSchema,
} from '../validators/schemas.js';

export function createProgressionController(getStore: () => StarfallDataStore) {
  return {
    purchaseShip: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { shipId } = purchaseShipSchema.parse(req.body);
        const updated = await getStore().purchaseShip(req.userId!, shipId);
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },

    selectShip: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { shipId } = purchaseShipSchema.parse(req.body);
        const updated = await getStore().selectShip(req.userId!, shipId);
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },

    purchaseUpgrade: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { upgradeType } = purchaseUpgradeSchema.parse(req.body);
        const updated = await getStore().purchaseUpgrade(req.userId!, upgradeType);
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },

    claimMission: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { missionType } = claimMissionSchema.parse(req.body);
        const updated = await getStore().claimMission(req.userId!, missionType);
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  };
}

import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import type { StarfallDataStore } from '../services/dataStore.js';
import { validateAndComputeSessionRewards } from '../utils/progression.js';
import { startSessionSchema, submitSessionSchema } from '../validators/schemas.js';

export function createSessionController(getStore: () => StarfallDataStore) {
  return {
    startSession: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { gameMode, shipId } = startSessionSchema.parse(req.body);
        const session = await getStore().startSession(req.userId!, gameMode, shipId);
        res.status(201).json({
          sessionId: session.id,
          gameMode: session.game_mode,
          shipId: session.ship_id,
          startedAt: session.started_at,
        });
      } catch (err) {
        next(err);
      }
    },

    submitSession: async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const body = submitSessionSchema.parse(req.body);
        const store = getStore();
        const session = await store.getSession(body.sessionId);

        if (!session) {
          throw new HttpError(404, 'Game session not found.');
        }
        if (session.player_id !== req.userId) {
          throw new HttpError(403, 'Forbidden: Session does not belong to authenticated pilot.');
        }
        if (session.status !== 'active') {
          throw new HttpError(409, 'Session has already been submitted.');
        }

        const elapsedSeconds = Math.max(
          1,
          Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000)
        );

        const check = validateAndComputeSessionRewards(body, elapsedSeconds);
        if (!check.valid) {
          await store.markSessionStatus(session.id, 'rejected');
          throw new HttpError(422, check.reason ?? 'Score validation failed.');
        }

        await store.markSessionStatus(session.id, 'completed');

        const result = await store.applyVerifiedRunRewards({
          userId: req.userId!,
          sessionId: session.id,
          gameMode: session.game_mode,
          shipId: session.ship_id,
          score: body.score,
          wave: body.wave,
          enemiesDestroyed: body.enemiesDestroyed,
          elitesDestroyed: body.elitesDestroyed,
          bossesDefeated: body.bossesDefeated,
          asteroidsDestroyed: body.asteroidsDestroyed,
          creditsAwarded: check.computedCredits,
          xpAwarded: check.computedXp,
        });

        res.json({
          accepted: true,
          sessionId: session.id,
          creditsAwarded: check.computedCredits,
          xpAwarded: check.computedXp,
          ...result,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

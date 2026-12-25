import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';
import { createLeaderboardController } from '../controllers/leaderboardController.js';
import { createPlayerController } from '../controllers/playerController.js';
import { createProgressionController } from '../controllers/progressionController.js';
import { createSessionController } from '../controllers/sessionController.js';
import { createAuthMiddleware, type TokenVerifier } from '../middleware/auth.js';
import { sessionSubmitLimiter } from '../middleware/rateLimit.js';
import type { StarfallDataStore } from '../services/dataStore.js';

export function buildApiRouter(
  getStore: () => StarfallDataStore,
  tokenVerifier?: TokenVerifier
): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(tokenVerifier);

  const playerCtrl = createPlayerController(getStore);
  const progCtrl = createProgressionController(getStore);
  const sessionCtrl = createSessionController(getStore);
  const leaderboardCtrl = createLeaderboardController(getStore);

  router.get('/health', getHealth);

  router.get('/leaderboard', leaderboardCtrl.list);

  router.get('/player/me', requireAuth, playerCtrl.getMe);
  router.patch('/player/profile', requireAuth, playerCtrl.updateProfile);

  router.post('/progression/ships/purchase', requireAuth, progCtrl.purchaseShip);
  router.post('/progression/ships/select', requireAuth, progCtrl.selectShip);
  router.post('/progression/upgrades/purchase', requireAuth, progCtrl.purchaseUpgrade);
  router.post('/progression/missions/claim', requireAuth, progCtrl.claimMission);

  router.post('/sessions/start', requireAuth, sessionCtrl.startSession);
  router.post('/sessions/submit', requireAuth, sessionSubmitLimiter, sessionCtrl.submitSession);

  return router;
}

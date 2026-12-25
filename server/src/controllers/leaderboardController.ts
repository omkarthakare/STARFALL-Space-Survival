import type { NextFunction, Request, Response } from 'express';
import type { StarfallDataStore } from '../services/dataStore.js';
import { leaderboardQuerySchema } from '../validators/schemas.js';

export function createLeaderboardController(getStore: () => StarfallDataStore) {
  return {
    list: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const query = leaderboardQuerySchema.parse(req.query);
        const { entries, total } = await getStore().getLeaderboard(query);
        const offset = (query.page - 1) * query.pageSize;

        res.json({
          entries: entries.map((entry, idx) => ({
            ...entry,
            rank: offset + idx + 1,
          })),
          total,
          page: query.page,
          pageSize: query.pageSize,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

import { Router } from 'express';

import prisma from '../api/db.js';
import { getSessionUsername } from '../api/session.js';

const router = Router();

/* GET /profile - the currently logged in user. */
router.get('/', function (req, res, next) {
  const username = getSessionUsername(req);

  if (!username) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  prisma.user
    .findUnique({ where: { username: username } })
    .then(function (user) {
      if (!user) {
        return res.status(401).json({ error: 'Not logged in' });
      }

      res.json({ user: { id: user.id, username: user.username } });
    })
    .catch(next);
});

export default router;

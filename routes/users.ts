import { Router } from 'express';

import prisma from '../api/db.js';
import { endSession, startSession } from '../api/session.js';

const router = Router();

/* GET users listing. */
router.get('/', function (req, res) {
  res.send('respond with a resource');
});

/* POST /users/login */
router.post('/login', function (req, res, next) {
  const username: string | undefined = req.body.username;
  const password: string | undefined = req.body.password;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  prisma.user
    .findUnique({ where: { username: username } })
    .then(function (user) {
      if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      startSession(res, user.username);

      res.json({
        message: 'Login successful',
        user: { username: user.username }
      });
    })
    .catch(next);
});

/* POST /users/logout */
router.post('/logout', function (req, res) {
  endSession(res);
  res.json({ message: 'Logged out' });
});

export default router;

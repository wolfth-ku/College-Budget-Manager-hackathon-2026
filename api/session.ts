import type { Request, Response } from 'express';

const COOKIE_NAME = 'session';

/* Store the logged-in username in a signed, httpOnly cookie. */
export function startSession(res: Response, username: string): void {
  res.cookie(COOKIE_NAME, username, { httpOnly: true, signed: true });
}

/* Remove the session cookie. */
export function endSession(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}

/* Username carried by the request's session cookie, or null. */
export function getSessionUsername(req: Request): string | null {
  const value = req.signedCookies ? req.signedCookies[COOKIE_NAME] : null;
  return typeof value === 'string' ? value : null;
}

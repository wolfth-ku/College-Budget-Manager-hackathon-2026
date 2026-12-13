import createError from 'http-errors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import logger from 'morgan';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';
import profileRouter from './routes/profile.js';

const app = express();

/* Compiled into dist/, so the real views/public folders sit one level up. */
app.set('views', path.join(__dirname, '..', 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(process.env.SESSION_SECRET || 'hackathon-secret'));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/profile', profileRouter);

/* catch 404 and forward to error handler */
app.use(function (req, res, next) {
  next(createError(404));
});

interface HttpError extends Error {
  status?: number;
}

/* error handler */
app.use(function (err: HttpError, req: Request, res: Response, next: NextFunction) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

export default app;

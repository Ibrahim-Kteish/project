import express from 'express';
import cors from 'cors';
import session from 'express-session';
import authRouter from "./routes/auth.js";
import pantryRouter from "./routes/pantry.js";
import ingredientsRouter from "./routes/ingredients.js";
import recipesRouter from "./routes/recipes.js";
import preferencesRouter from "./routes/preferences.js";
import favouritesRouter from "./routes/favourites.js";
import adminRouter from "./routes/admin.js";
import { assertAuthTokenConfig } from "./services/authToken.js";
export function createApp() {
    const sessionSecret = process.env.SESSION_SECRET;
    if (typeof sessionSecret !== 'string' || sessionSecret.length < 16) {
        throw new Error('SESSION_SECRET is not configured properly. Set it in server/.env (at least 16 characters) before starting the server.');
    }
    assertAuthTokenConfig();
    const app = express();
    app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }));
    app.use(express.json());
    app.use(session({
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 1000 * 60 * 60 * 24 * 7
        }
    }));
    app.get('/api/health', (_req, res) => {
        res.json({ status: 'ok' });
    });
    app.use('/api/auth', authRouter);
    app.use('/api/ingredients', ingredientsRouter);
    app.use('/api/pantry', pantryRouter);
    app.use('/api/recipes', recipesRouter);
    app.use('/api/preferences', preferencesRouter);
    app.use('/api/favourites', favouritesRouter);
    app.use('/api/admin', adminRouter);
    app.use((err, _req, res, _next) => {
        // Known body-parser failures are client errors, not server faults: report
        // them as 400/413 without dumping internals into the server log.
        const type = err?.type;
        if (type === 'entity.parse.failed') {
            res.status(400).json({ error: 'Request body must be valid JSON' });
            return;
        }
        if (type === 'entity.too.large') {
            res.status(413).json({ error: 'Request body is too large' });
            return;
        }
        console.error(err);
        res.status(500).json({ error: 'Something went wrong on the server' });
    });
    return app;
}

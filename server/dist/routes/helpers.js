import { SpoonacularError } from "../services/spoonacular.js";
export function requireSession(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Please log in' });
    }
    next();
}
export function respondToServiceError(res, err) {
    if (!(err instanceof SpoonacularError)) {
        console.error(err);
        res.status(500).json({ error: 'Something went wrong on the server' });
        return;
    }
    if (err.upstreamStatus === 402) {
        res.status(503).json({
            error: 'The recipe service quota is used up for today. Try again tomorrow.',
            quotaExhausted: true
        });
    }
    else if (err.upstreamStatus === 429) {
        res.status(429).json({ error: 'The recipe service is busy right now. Try again in a moment.' });
    }
    else if (err.upstreamStatus === 404) {
        res.status(404).json({ error: 'Recipe not found' });
    }
    else {
        res.status(502).json({
            error: 'Could not reach the recipe service. Check your connection or try again later.'
        });
    }
}

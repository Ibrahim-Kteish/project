import db from "../db.js";
import { authenticate } from "./requireAuth.js";
export async function requireAdmin(req, res, next) {
    try {
        const result = await authenticate(req);
        if (!result.ok) {
            const message = result.reason === 'suspended' ? 'Account suspended' : 'Please log in';
            return res.status(401).json({ error: message });
        }
        const [rows] = await db.query('SELECT user_id FROM admins WHERE user_id = ? LIMIT 1', [result.user.id]);
        if (rows.length === 0) {
            return res.status(403).json({ error: 'Administrator access required' });
        }
        req.authUser = result.user;
        next();
    }
    catch (err) {
        next(err);
        return;
    }
}

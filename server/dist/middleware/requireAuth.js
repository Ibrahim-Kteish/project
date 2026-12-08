import db from "../db.js";
import { verifyAuthToken } from "../services/authToken.js";
export function readCredential(req) {
    const header = req.headers.authorization;
    if (typeof header === 'string' && header.toLowerCase().startsWith('bearer')) {
        const token = header.slice(6).trim();
        const payload = token ? verifyAuthToken(token) : null;
        if (!payload) {
            return null;
        }
        return { id: payload.id, credentialVersion: payload.av };
    }
    if (req.session.userId) {
        return { id: req.session.userId, credentialVersion: req.session.authVersion ?? 0 };
    }
    return null;
}
export async function authenticate(req) {
    const credential = readCredential(req);
    if (!credential) {
        return { ok: false, reason: 'anonymous' };
    }
    const [rows] = await db.query('SELECT id, username, banned_at, auth_version FROM users WHERE id = ? LIMIT 1', [credential.id]);
    const row = rows[0];
    if (!row) {
        return { ok: false, reason: 'invalid' };
    }
    if (row.banned_at !== null) {
        return { ok: false, reason: 'suspended' };
    }
    if (row.auth_version !== credential.credentialVersion) {
        return { ok: false, reason: 'invalid' };
    }
    return { ok: true, user: { id: row.id, username: row.username } };
}
export async function requireAuth(req, res, next) {
    try {
        const result = await authenticate(req);
        if (!result.ok) {
            const message = result.reason === 'suspended' ? 'Account suspended' : 'Please log in';
            return res.status(401).json({ error: message });
        }
        req.authUser = result.user;
        next();
    }
    catch (err) {
        next(err);
    }
}

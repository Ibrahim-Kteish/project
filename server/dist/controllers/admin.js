import db from "../db.js";
import { normalizeName } from "../normalize.js";
export async function listUsers(_req, res) {
    const [rows] = await db.query(`SELECT u.id, u.username, a.user_id IS NOT NULL AS isAdmin, u.banned_at AS bannedAt, u.created_at AS createdAt
     FROM users u
     LEFT JOIN admins a ON a.user_id = u.id
     ORDER BY u.id ASC`);
    res.json({ users: rows });
}
export async function stats(_req, res) {
    const [rows] = await db.query(`SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM ingredients) AS ingredients,
       (SELECT COUNT(*) FROM pantry_items) AS pantryItems,
       (SELECT COUNT(*) FROM favourites) AS favourites,
       (SELECT COUNT(*) FROM admins) AS admins`);
    res.json({ stats: rows[0] });
}
export async function listIngredients(_req, res) {
    const [rows] = await db.query('SELECT id, name, is_staple FROM ingredients ORDER BY name ASC');
    res.json({
        ingredients: rows.map(row => ({ id: row.id, name: row.name, isStaple: row.is_staple }))
    });
}
export async function createIngredient(req, res) {
    const name = normalizeName(String((req.body ?? {}).name ?? ''));
    const [existing] = await db.query('SELECT id FROM ingredients WHERE name = ?', [name]);
    if (existing.length > 0) {
        return res.status(409).json({ error: 'That ingredient already exists' });
    }
    try {
        const [result] = await db.query('INSERT INTO ingredients (name, is_staple, parent_id) VALUES (?, 0, NULL)', [name]);
        res.status(201).json({ ingredient: { id: result.insertId, name, isStaple: 0 } });
    }
    catch (err) {
        if (err && err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'That ingredient already exists' });
        }
        throw err;
    }
}
export async function updateIngredient(req, res) {
    const id = Number(req.params.id);
    const name = normalizeName(String((req.body ?? {}).name ?? ''));
    const [rows] = await db.query('SELECT id, name, is_staple FROM ingredients WHERE id = ?', [id]);
    const ingredient = rows[0];
    if (!ingredient) {
        return res.status(404).json({ error: 'Ingredient not found' });
    }
    const [conflict] = await db.query('SELECT id FROM ingredients WHERE name = ? AND id <> ?', [name, id]);
    if (conflict.length > 0) {
        return res.status(409).json({ error: 'That ingredient already exists' });
    }
    await db.query('UPDATE ingredients SET name = ? WHERE id = ?', [name, id]);
    res.json({ ingredient: { id, name, isStaple: ingredient.is_staple } });
}
export async function deleteIngredient(req, res) {
    const id = Number(req.params.id);
    const [rows] = await db.query('SELECT id, name FROM ingredients WHERE id = ?', [id]);
    if (rows.length === 0) {
        return res.status(404).json({ error: 'Ingredient not found' });
    }
    const [counts] = await db.query(`SELECT
       (SELECT COUNT(*) FROM pantry_items WHERE ingredient_id = ?) AS pantry,
       (SELECT COUNT(*) FROM ingredient_aliases WHERE ingredient_id = ?) AS aliases,
       (SELECT COUNT(*) FROM ingredient_group_members WHERE ingredient_id = ?) AS groupMembers,
       (SELECT COUNT(*) FROM substitutions
         WHERE required_ingredient_id = ? OR substitute_ingredient_id = ?) AS substitutions,
       (SELECT COUNT(*) FROM user_exclusions WHERE ingredient_id = ?) AS exclusions,
       (SELECT COUNT(*) FROM ingredients WHERE parent_id = ?) AS children`, [id, id, id, id, id, id, id]);
    const usage = counts[0];
    if (usage.pantry > 0) {
        return res.status(409).json({ error: 'This ingredient is in users pantries and cannot be deleted' });
    }
    if (usage.aliases > 0) {
        return res.status(409).json({ error: 'This ingredient has aliases and cannot be deleted' });
    }
    if (usage.groupMembers > 0) {
        return res.status(409).json({ error: 'This ingredient belongs to ingredient groups and cannot be deleted' });
    }
    if (usage.substitutions > 0) {
        return res.status(409).json({ error: 'This ingredient is part of substitutions and cannot be deleted' });
    }
    if (usage.exclusions > 0) {
        return res.status(409).json({ error: 'This ingredient is excluded by users and cannot be deleted' });
    }
    if (usage.children > 0) {
        return res.status(409).json({ error: 'This ingredient has child ingredients and cannot be deleted' });
    }
    await db.query('DELETE FROM ingredients WHERE id = ?', [id]);
    res.json({ ok: true });
}

import db from "../db.js";
async function familySizes() {
    const [rows] = await db.query('SELECT id, name, parent_id AS parentId FROM ingredients');
    const children = new Map();
    for (const row of rows) {
        if (row.parentId === null)
            continue;
        const list = children.get(row.parentId);
        if (list) {
            list.push(row.id);
        }
        else {
            children.set(row.parentId, [row.id]);
        }
    }
    const sizes = new Map();
    function count(headId) {
        const cached = sizes.get(headId);
        if (cached !== undefined)
            return cached;
        sizes.set(headId, 0);
        let total = 1;
        for (const child of children.get(headId) ?? []) {
            total += count(child);
        }
        sizes.set(headId, total);
        return total;
    }
    for (const row of rows) {
        count(row.id);
    }
    return sizes;
}
export async function listRestrictions(_req, res) {
    const [ingredientRows] = await db.query(`SELECT r.ingredient_id AS targetId, r.kind, i.name, r.created_at AS createdAt
     FROM restricted_ingredients r
     JOIN ingredients i ON i.id = r.ingredient_id
     ORDER BY r.created_at ASC, r.ingredient_id ASC`);
    const [groupRows] = await db.query(`SELECT r.group_id AS targetId, g.name, g.tier, r.created_at AS createdAt,
            COUNT(m.ingredient_id) AS memberCount
     FROM restricted_groups r
     JOIN ingredient_groups g ON g.id = r.group_id
     LEFT JOIN ingredient_group_members m ON m.group_id = r.group_id
     GROUP BY r.group_id, g.name, g.tier, r.created_at
     ORDER BY r.created_at ASC, g.name ASC`);
    const sizes = await familySizes();
    const restrictions = [
        ...ingredientRows.map(row => ({
            kind: row.kind,
            targetId: row.targetId,
            name: row.name,
            coverage: row.kind === 'family' ? sizes.get(row.targetId) ?? 1 : 1,
            createdAt: row.createdAt
        })),
        ...groupRows.map(row => ({
            kind: 'group',
            targetId: row.targetId,
            name: row.name,
            coverage: row.memberCount,
            createdAt: row.createdAt
        }))
    ];
    res.json({ restrictions });
}
async function ingredientExists(id) {
    const [rows] = await db.query('SELECT id, name FROM ingredients WHERE id = ?', [id]);
    return rows[0] ?? null;
}
export async function createRestriction(req, res) {
    const { kind, ingredientId, groupId } = req.body ?? {};
    if (kind === 'group') {
        const [groups] = await db.query(`SELECT id FROM ingredient_groups WHERE id = ?`, [
            groupId
        ]);
        if (!groups[0]) {
            return res.status(404).json({ error: 'Ingredient group not found' });
        }
        try {
            await db.query('INSERT INTO restricted_groups (group_id) VALUES (?)', [groupId]);
        }
        catch (err) {
            if (err && err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'This ingredient group is already restricted' });
            }
            throw err;
        }
        const created = await loadCreatedGroup(groupId);
        return res.status(201).json({ restriction: created });
    }
    const ingredient = await ingredientExists(ingredientId);
    if (!ingredient) {
        return res.status(404).json({ error: 'Ingredient not found' });
    }
    try {
        await db.query('INSERT INTO restricted_ingredients (ingredient_id, kind) VALUES (?, ?)', [ingredient.id, kind]);
    }
    catch (err) {
        if (err && err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: kind === 'family'
                    ? 'This ingredient family is already restricted'
                    : 'This ingredient is already restricted'
            });
        }
        throw err;
    }
    const sizes = await familySizes();
    const restriction = {
        kind,
        targetId: ingredient.id,
        name: ingredient.name,
        coverage: kind === 'family' ? sizes.get(ingredient.id) ?? 1 : 1,
        createdAt: new Date()
    };
    res.status(201).json({ restriction });
}
export async function removeRestriction(req, res) {
    const kind = req.params.kind;
    const targetId = Number(req.params.targetId);
    if (kind === 'group') {
        const [result] = await db.query('DELETE FROM restricted_groups WHERE group_id = ?', [targetId]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Restriction not found' });
        }
        return res.json({ ok: true });
    }
    const [result] = await db.query('DELETE FROM restricted_ingredients WHERE ingredient_id = ? AND kind = ?', [targetId, kind]);
    if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Restriction not found' });
    }
    res.json({ ok: true });
}
export async function listIngredientGroups(_req, res) {
    const [rows] = await db.query(`SELECT g.id, g.name, g.tier, COUNT(m.ingredient_id) AS members
     FROM ingredient_groups g
     LEFT JOIN ingredient_group_members m ON m.group_id = g.id
     GROUP BY g.id, g.name, g.tier
     ORDER BY g.tier ASC, g.name ASC`);
    res.json({ groups: rows });
}
async function loadCreatedGroup(groupId) {
    const [rows] = await db.query(`SELECT r.group_id AS targetId, g.name, g.tier, r.created_at AS createdAt,
            COUNT(m.ingredient_id) AS memberCount
     FROM restricted_groups r
     JOIN ingredient_groups g ON g.id = r.group_id
     LEFT JOIN ingredient_group_members m ON m.group_id = r.group_id
     WHERE r.group_id = ?
     GROUP BY r.group_id, g.name, g.tier, r.created_at`, [groupId]);
    const row = rows[0];
    return {
        kind: 'group',
        targetId: row.targetId,
        name: row.name,
        coverage: row.memberCount,
        createdAt: row.createdAt
    };
}

import db from "../db.js";
import { normalizeName } from "../normalize.js";
import { parseQuantityInput, parseUnitInput, maxQuantity } from "../validation/pantry.js";
async function resolveIngredient(rawName) {
    const name = normalizeName(rawName);
    const [byName] = await db.query('SELECT id, name, is_staple FROM ingredients WHERE name = ?', [name]);
    if (byName[0]) {
        return { id: byName[0].id, name: byName[0].name, isStaple: byName[0].is_staple };
    }
    const [byAlias] = await db.query('SELECT i.id, i.name, i.is_staple FROM ingredient_aliases a JOIN ingredients i ON i.id = a.ingredient_id WHERE a.alias = ?', [name]);
    if (byAlias[0]) {
        return { id: byAlias[0].id, name: byAlias[0].name, isStaple: byAlias[0].is_staple };
    }
    const [result] = await db.query('INSERT INTO ingredients (name, is_staple, parent_id) VALUES (?, 0, NULL)', [name]);
    return { id: result.insertId, name, isStaple: 0, created: true };
}
export async function listItem(req, res) {
    const userId = req.authUser.id;
    const [rows] = await db.query(`SELECT p.id, p.ingredient_id AS ingredientId, p.quantity, p.unit,
            i.name, i.is_staple AS isStaple
     FROM pantry_items p
     JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.user_id = ?
     ORDER BY i.is_staple ASC, i.name ASC`, [userId]);
    const items = rows.map(row => ({
        ...row,
        quantity: row.quantity === null ? null : Number(row.quantity)
    }));
    res.json({ items });
}
export async function addItem(req, res) {
    const body = req.body ?? {};
    const quantity = parseQuantityInput(body.quantity);
    const unit = parseUnitInput(body.unit);
    const ingredient = await resolveIngredient(body.ingredientName);
    const userId = req.authUser.id;
    const [existingRows] = await db.query('SELECT id, quantity, unit FROM pantry_items WHERE user_id = ? AND ingredient_id = ?', [userId, ingredient.id]);
    const existing = existingRows[0];
    if (existing) {
        const incomingUnit = unit.unit;
        const sameUnit = (existing.unit ?? null) === incomingUnit;
        const canAddTogether = existing.quantity !== null && quantity.quantity !== null && sameUnit;
        return res.status(409).json({
            error: `${ingredient.name} is already in your pantry. Update its quantity instead.`,
            existing: {
                id: existing.id,
                quantity: existing.quantity === null ? null : Number(existing.quantity),
                unit: existing.unit
            },
            canAddTogether
        });
    }
    const [result] = await db.query('INSERT INTO pantry_items (user_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)', [userId, ingredient.id, quantity.quantity, unit.unit]);
    res.status(201).json({
        item: {
            id: result.insertId,
            ingredientId: ingredient.id,
            name: ingredient.name,
            isStaple: ingredient.isStaple,
            quantity: quantity.quantity,
            unit: unit.unit
        }
    });
}
export async function updateItem(req, res) {
    const itemId = Number(req.params.id);
    const userId = req.authUser.id;
    const [rows] = await db.query(`SELECT p.id, p.quantity, p.unit, i.name
     FROM pantry_items p JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.id = ? AND p.user_id = ?`, [itemId, userId]);
    const item = rows[0];
    if (!item) {
        return res.status(404).json({ error: 'Pantry item not found' });
    }
    const body = req.body ?? {};
    const hasQuantity = Object.hasOwn(body, 'quantity');
    const hasUnit = Object.hasOwn(body, 'unit');
    const mode = body.mode;
    let finalQuantity;
    let finalUnit;
    const incomingQuantity = hasQuantity ? parseQuantityInput(body.quantity) : null;
    const incomingUnit = hasUnit ? parseUnitInput(body.unit) : null;
    if (mode === 'add') {
        const addedQuantity = incomingQuantity.quantity;
        const nextUnit = incomingUnit ? incomingUnit.unit : item.unit;
        if (item.quantity === null) {
            finalQuantity = addedQuantity;
            finalUnit = nextUnit;
        }
        else if (nextUnit !== item.unit) {
            return res.status(409).json({
                error: `Cannot combine different units. Existing entry is measured in ${item.unit ?? 'no unit'}.`
            });
        }
        else {
            finalQuantity = Number(item.quantity) + addedQuantity;
            finalUnit = item.unit;
        }
        if (finalQuantity > maxQuantity) {
            return res.status(400).json({ error: 'Combined quantity exceeds the maximum of 99,999,999' });
        }
    }
    else {
        finalQuantity = incomingQuantity ? incomingQuantity.quantity : item.quantity;
        finalUnit = incomingUnit ? incomingUnit.unit : item.unit;
    }
    if (finalQuantity === 0) {
        return res.status(409).json({
            error: `Setting ${item.name} to 0 marks it out of stock. Confirm removal instead.`,
            zeroQuantityRemoval: true
        });
    }
    finalQuantity = finalQuantity === null ? null : Math.round(Number(finalQuantity) * 100) / 100;
    await db.query('UPDATE pantry_items SET quantity = ?, unit = ? WHERE id = ? AND user_id = ?', [
        finalQuantity,
        finalUnit,
        itemId,
        userId
    ]);
    const [updatedRows] = await db.query(`SELECT p.id, p.ingredient_id AS ingredientId, p.quantity, p.unit,
            i.name, i.is_staple AS isStaple
     FROM pantry_items p JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.id = ? AND p.user_id = ?`, [itemId, userId]);
    const updated = updatedRows[0];
    res.json({
        item: {
            ...updated,
            quantity: updated.quantity === null ? null : Number(updated.quantity)
        }
    });
}
export async function removeItem(req, res) {
    const itemId = Number(req.params.id);
    const userId = req.authUser.id;
    const [result] = await db.query('DELETE FROM pantry_items WHERE id = ? AND user_id = ?', [itemId, userId]);
    if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Pantry item not found' });
    }
    res.json({ ok: true });
}

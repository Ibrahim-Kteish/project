import db from "../db.js";
import { canonicalize } from "./matching.js";
import { ancestors } from "./attraction.js";
const dietFlags = {
    vegetarian: 'vegetarian',
    vegan: 'vegan',
    gluten_free: 'glutenFree',
    dairy_free: 'dairyFree'
};
export const ALLOWED_DIETS = Object.keys(dietFlags);
export async function loadPreferences(userId) {
    const [dietRows] = await db.query('SELECT diet FROM user_diets WHERE user_id = ?', [userId]);
    const [exclusionRows] = await db.query(`SELECT e.ingredient_id AS ingredientId, i.name
     FROM user_exclusions e
     JOIN ingredients i ON i.id = e.ingredient_id
     WHERE e.user_id = ?`, [userId]);
    return {
        diets: dietRows.map(row => row.diet),
        exclusions: exclusionRows.map(row => ({ ingredientId: row.ingredientId, name: row.name }))
    };
}
export function passesDietaryFilters(recipe, preferences, matcherData) {
    for (const diet of preferences.diets) {
        const flag = dietFlags[diet];
        if (flag === undefined || recipe[flag] !== true) {
            return false;
        }
    }
    if (preferences.exclusions.length > 0) {
        const excludedIds = new Set(preferences.exclusions.map(row => row.ingredientId));
        for (const ingredient of recipe.extendedIngredients ?? []) {
            const row = canonicalize(ingredient.name, matcherData);
            if (!row)
                continue;
            if (excludedIds.has(row.id))
                return false;
            for (const ancestorId of ancestors(row.id, matcherData)) {
                if (excludedIds.has(ancestorId))
                    return false;
            }
        }
    }
    return true;
}

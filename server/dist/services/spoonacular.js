import { readFile } from 'node:fs/promises';
import { cached } from "./cache.js";
const apiKey = process.env.SPOONACULAR_API_KEY;
const baseUrl = 'https://api.spoonacular.com';
const fixturesDir = new URL('../../scripts/fixtures/', import.meta.url);
const fixturesEnabled = process.env.SPOONACULAR_FIXTURES === '1';
const searchTtlMs = 60 * 60 * 1000;
const detailTtlMs = 24 * 60 * 60 * 1000;
export class SpoonacularError extends Error {
    upstreamStatus;
    constructor(upstreamStatus, message) {
        super(message);
        this.upstreamStatus = upstreamStatus;
    }
}
async function loadFixture(fileName) {
    const path = new URL(fileName, fixturesDir);
    return JSON.parse(await readFile(path, 'utf8'));
}
async function liveGet(path) {
    let response;
    try {
        response = await fetch(`${baseUrl}${path}`, { headers: { 'x-api-key': apiKey } });
    }
    catch {
        throw new SpoonacularError(0, 'The recipe service could not be reached');
    }
    if (!response.ok) {
        throw new SpoonacularError(response.status, `The recipe service responded with status ${response.status}`);
    }
    return response.json();
}
export function isFixtureMode() {
    return fixturesEnabled;
}
export const spoonacular = {
    async searchByIngredients(ingredientNames) {
        if (!Array.isArray(ingredientNames) || ingredientNames.length === 0) {
            throw new SpoonacularError(0, 'No ingredients supplied');
        }
        if (fixturesEnabled) {
            return loadFixture('findByIngredients.json');
        }
        const selected = ingredientNames.slice(0, 20);
        const key = `search:${selected.slice().sort().join(',')}`;
        const query = encodeURIComponent(selected.join(','));
        return cached(key, searchTtlMs, async () => (await liveGet(`/recipes/findByIngredients?ingredients=${query}&number=20&ranking=2&ignorePantry=false`)));
    },
    async getInformationBulk(recipeIds) {
        if (fixturesEnabled) {
            const all = await loadFixture('informationBulk.json');
            const wanted = new Set(recipeIds.map(String));
            return all.filter(recipe => wanted.has(String(recipe.id)));
        }
        return cached(`bulk:${recipeIds.join(',')}`, detailTtlMs, async () => (await liveGet(`/recipes/informationBulk?ids=${recipeIds.join(',')}&includeNutrition=true`)));
    },
    async getInformation(recipeId) {
        if (fixturesEnabled) {
            const all = await loadFixture('informationBulk.json');
            const found = all.find(recipe => String(recipe.id) === String(recipeId));
            if (!found) {
                throw new SpoonacularError(404, 'Recipe is not present in the fixtures');
            }
            return found;
        }
        return cached(`info:${recipeId}`, detailTtlMs, async () => (await liveGet(`/recipes/${recipeId}/information?includeNutrition=true`)));
    }
};

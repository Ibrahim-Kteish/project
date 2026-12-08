import { canonicalize } from "./matching.js";
import { normalizeName } from "../normalize.js";
function ancestorChainOf(id, matcherData) {
    const chain = new Set();
    let current = id;
    for (let depth = 0; depth < 8; depth += 1) {
        const row = matcherData.byId.get(current);
        if (!row || row.parentId === null)
            break;
        chain.add(row.parentId);
        current = row.parentId;
    }
    return chain;
}
export function ancestors(id, matcherData) {
    return ancestorChainOf(id, matcherData);
}
export function ingredientMatchesAttraction(row, attractionRow, matcherData) {
    if (!row)
        return false;
    if (row.id === attractionRow.id)
        return true;
    return ancestorChainOf(row.id, matcherData).has(attractionRow.id);
}
export function familyRelated(rowA, rowB, matcherData) {
    if (!rowA || !rowB)
        return false;
    if (rowA.id === rowB.id)
        return true;
    const chainA = ancestorChainOf(rowA.id, matcherData);
    const chainB = ancestorChainOf(rowB.id, matcherData);
    if (chainA.has(rowB.id) || chainB.has(rowA.id))
        return true;
    for (const id of chainA) {
        if (chainB.has(id))
            return true;
    }
    return false;
}
function tokenBasedMatch(recipeIngredientName, attractionName) {
    const recipeTokens = normalizeName(recipeIngredientName).split(' ').filter(Boolean);
    const attractionTokens = normalizeName(attractionName).split(' ').filter(Boolean);
    if (recipeTokens.length === 0 || attractionTokens.length === 0)
        return false;
    const contains = (smaller, larger) => smaller.every(token => larger.includes(token));
    return contains(attractionTokens, recipeTokens) || contains(recipeTokens, attractionTokens);
}
function containsTokenSequence(haystackTokens, needleTokens) {
    if (needleTokens.length === 0 || haystackTokens.length < needleTokens.length)
        return false;
    for (let start = 0; start <= haystackTokens.length - needleTokens.length; start += 1) {
        let matched = true;
        for (let offset = 0; offset < needleTokens.length; offset += 1) {
            if (haystackTokens[start + offset] !== needleTokens[offset]) {
                matched = false;
                break;
            }
        }
        if (matched)
            return true;
    }
    return false;
}
function childTitleNames(attractionRow, matcherData) {
    const names = [];
    for (const row of matcherData.byId.values()) {
        if (row.id === attractionRow.id)
            continue;
        if (ancestorChainOf(row.id, matcherData).has(attractionRow.id)) {
            names.push(normalizeName(row.name));
        }
    }
    return names;
}
function titleFeature(attractionRow, attractionName, matcherData, recipeTitle) {
    const haystack = normalizeName(recipeTitle).split(' ').filter(Boolean);
    if (haystack.length === 0)
        return false;
    if (containsTokenSequence(haystack, normalizeName(attractionName).split(' ')))
        return true;
    if (attractionRow) {
        for (const childName of childTitleNames(attractionRow, matcherData)) {
            if (containsTokenSequence(haystack, childName.split(' ')))
                return true;
        }
    }
    return false;
}
export function detectAttraction(evaluation, attractionName, matcherData) {
    const attractionRow = canonicalize(attractionName, matcherData);
    const recipe = evaluation.recipe;
    let position = null;
    const entryList = recipe.extendedIngredients ?? [];
    for (let index = 0; index < entryList.length; index += 1) {
        const ingredient = entryList[index];
        const row = canonicalize(ingredient.name, matcherData);
        const matched = row
            ? attractionRow !== null && ingredientMatchesAttraction(row, attractionRow, matcherData)
            : tokenBasedMatch(ingredient.name, attractionName);
        if (matched) {
            position = index + 1;
            break;
        }
    }
    const titleHit = titleFeature(attractionRow, attractionName, matcherData, recipe.title);
    const presence = position !== null;
    const featuring = presence && (titleHit || position <= 3);
    return {
        presence,
        position,
        titleHit,
        featuring
    };
}

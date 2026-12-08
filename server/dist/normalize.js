const pluralExceptions = new Set(['molasses', 'oats', 'couscous', 'asparagus', 'grits']);
function singularizeWord(word) {
    if (word.length < 4 || pluralExceptions.has(word)) {
        return word;
    }
    if (word.endsWith('ies'))
        return `${word.slice(0, -3)}y`;
    if (word.endsWith('sses') || word.endsWith('ses') || word.endsWith('oes'))
        return word.slice(0, -2);
    if (word.endsWith('xes') || word.endsWith('zes') || word.endsWith('ches') || word.endsWith('shes')) {
        return word.slice(0, -2);
    }
    if (word.endsWith('s') && !word.endsWith('ss'))
        return word.slice(0, -1);
    return word;
}
export function normalizeName(value) {
    const cleaned = String(value ?? '')
        .toLowerCase()
        .replace(/[^a-z\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!cleaned)
        return '';
    return cleaned
        .split(' ')
        .map(word => singularizeWord(word))
        .join(' ');
}

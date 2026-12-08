const entries = new Map();
export async function cached(key, ttlMs, loader) {
    const now = Date.now();
    const hit = entries.get(key);
    if (hit && hit.expires > now) {
        return hit.value;
    }
    const value = await loader();
    entries.set(key, { value, expires: now + ttlMs });
    return value;
}

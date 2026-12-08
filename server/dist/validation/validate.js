export function validateBody(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            res.status(400).json({ error: result.error.issues[0].message });
            return;
        }
        next();
    };
}
export function validateParams(schema, status) {
    return (req, res, next) => {
        const result = schema.safeParse(params(req));
        if (!result.success) {
            res.status(status).json({ error: result.error.issues[0].message });
            return;
        }
        next();
    };
}
function params(req) {
    return req.params;
}

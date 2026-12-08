import { z } from 'zod';
import { ALLOWED_DIETS } from "../services/dietary.js";
export const updateSchema = z.unknown().superRefine((body, ctx) => {
    const source = (body ?? {});
    if (!Array.isArray(source.diets) || !Array.isArray(source.exclusions)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Diets and exclusions must be arrays' });
        return;
    }
    for (const diet of source.diets) {
        if (!ALLOWED_DIETS.includes(diet)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Unsupported dietary preference' });
            return;
        }
    }
    const seen = [];
    for (const id of source.exclusions) {
        const numeric = Number(id);
        if (!Number.isInteger(numeric) || seen.includes(numeric)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Exclusions must be unique ingredient ids' });
            return;
        }
        seen.push(numeric);
    }
});

import { z } from 'zod';
import { normalizeName } from "../normalize.js";
import { usernameField } from "./auth.js";
export const ingredientBodySchema = z.unknown().superRefine((body, ctx) => {
    const source = (body ?? {});
    const name = normalizeName(String(source.name ?? ''));
    if (!name) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingredient name is required' });
        return;
    }
    if (name.length > 100) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingredient name is too long' });
    }
});
export const ingredientParams = z.object({
    id: z
        .string()
        .refine(value => Number.isInteger(Number(value)) && Number(value) > 0, {
        message: 'Ingredient not found'
    })
});
export const userParams = z.object({
    id: z
        .string()
        .refine(value => Number.isInteger(Number(value)) && Number(value) > 0, {
        message: 'User not found'
    })
});
export const userUpdateSchema = z.object({
    username: usernameField
        .refine(value => value.trim().length <= 50, { message: 'Username is too long' })
});
export const resetPasswordSchema = z.object({
    newPassword: z
        .string({
        required_error: 'New password is required',
        invalid_type_error: 'New password is required'
    })
        .refine(value => value.length >= 6, { message: 'New password needs at least 6 characters' })
});
function restrictionTargetIdField() {
    return z.number({
        required_error: 'A restriction target is required',
        invalid_type_error: 'A restriction target is required'
    }).int().positive({ message: 'Restriction target id must be a positive number' });
}
export const restrictionBodySchema = z.discriminatedUnion('kind', [
    z.object({
        kind: z.literal('ingredient', {
            errorMap: () => ({ message: 'Restriction kind must be ingredient, family, or group' })
        }),
        ingredientId: restrictionTargetIdField()
    }),
    z.object({
        kind: z.literal('family', {
            errorMap: () => ({ message: 'Restriction kind must be ingredient, family, or group' })
        }),
        ingredientId: restrictionTargetIdField()
    }),
    z.object({
        kind: z.literal('group', {
            errorMap: () => ({ message: 'Restriction kind must be ingredient, family, or group' })
        }),
        groupId: restrictionTargetIdField()
    })
]);
export const restrictionParams = z.object({
    kind: z.enum(['ingredient', 'family', 'group'], {
        errorMap: () => ({ message: 'Restriction not found' })
    }),
    targetId: z
        .string()
        .refine(value => Number.isInteger(Number(value)) && Number(value) > 0, {
        message: 'Restriction not found'
    })
});

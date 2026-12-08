import { z } from 'zod';
import { normalizeName } from "../normalize.js";
const allowedUnits = ['g', 'kg', 'ml', 'l', 'piece', 'tsp', 'tbsp', 'cup', 'pinch'];
const allowedUnitSet = new Set(allowedUnits);
export const maxQuantity = 99999999;
const rangeMessage = 'Quantity must be a number between 0 and 99,999,999';
const unitMessage = 'Unsupported unit. Choose from: g, kg, ml, l, piece, tsp, tbsp, cup, pinch';
const zeroMessage = 'A quantity of 0 means out of stock. Add the ingredient with a positive amount, or leave the quantity empty.';
export function parseQuantityInput(value) {
    if (value === undefined || value === null || value === '') {
        return { valid: true, quantity: null };
    }
    const number = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isFinite(number) || number < 0 || number > maxQuantity) {
        return { valid: false, quantity: null };
    }
    return { valid: true, quantity: Math.round(number * 100) / 100 };
}
export function parseUnitInput(value) {
    if (value === undefined || value === null || value === '') {
        return { valid: true, unit: null };
    }
    const unit = String(value).trim().toLowerCase();
    if (!allowedUnitSet.has(unit)) {
        return { valid: false, unit: null };
    }
    return { valid: true, unit };
}
export const createSchema = z.unknown().superRefine((body, ctx) => {
    const source = (body ?? {});
    const quantity = parseQuantityInput(source.quantity);
    if (!quantity.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: rangeMessage });
        return;
    }
    if (quantity.quantity === 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: zeroMessage });
        return;
    }
    const unit = parseUnitInput(source.unit);
    if (!unit.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: unitMessage });
        return;
    }
    const name = normalizeName(String(source.ingredientName ?? ''));
    if (!name) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingredient name is required' });
        return;
    }
    if (name.length > 100) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Ingredient name is too long' });
        return;
    }
});
export const updateSchema = z.unknown().superRefine((body, ctx) => {
    const source = (body ?? {});
    const hasQuantity = Object.hasOwn(source, 'quantity');
    const hasUnit = Object.hasOwn(source, 'unit');
    const mode = source.mode;
    if (mode !== undefined && mode !== 'add' && mode !== 'replace') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Unsupported mode' });
        return;
    }
    if (mode === 'add' && (!hasQuantity || source.quantity === null || source.quantity === '')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'A quantity is required to add together' });
        return;
    }
    if (hasQuantity) {
        const quantity = parseQuantityInput(source.quantity);
        if (!quantity.valid) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: rangeMessage });
            return;
        }
    }
    if (hasUnit) {
        const unit = parseUnitInput(source.unit);
        if (!unit.valid) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: unitMessage });
            return;
        }
    }
});
export const updateParams = z.object({
    id: z
        .string()
        .refine(value => Number.isInteger(Number(value)), { message: 'Pantry item not found' })
});
export const removeParams = z.object({
    id: z
        .string()
        .refine(value => Number.isInteger(Number(value)) && Number(value) > 0, {
        message: 'Pantry item not found'
    })
});

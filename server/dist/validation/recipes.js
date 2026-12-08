import { z } from 'zod';
export const detailParams = z.object({
    id: z
        .string()
        .refine(value => Number.isInteger(Number(value)), { message: 'Recipe not found' })
});

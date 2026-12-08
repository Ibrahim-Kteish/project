import { z } from 'zod';
const requiredMessage = 'Username and password are required';
const lengthMessage = 'Username needs at least 3 characters and password at least 6 characters';
export const usernameField = z
    .string({ required_error: requiredMessage, invalid_type_error: requiredMessage })
    .refine(value => value.length > 0, { message: requiredMessage })
    .refine(value => value.trim().length > 0, { message: requiredMessage })
    .refine(value => value.trim().length >= 3, { message: lengthMessage })
    .refine(value => value.trim().length <= 50, {
    message: 'Username needs at most 50 characters'
})
    .refine(value => /^[\p{L}\p{N}_.\- ]+$/u.test(value.trim()), {
    message: 'Username may only contain letters, numbers, spaces, dots, hyphens and underscores'
});
const passwordField = z
    .string({ required_error: requiredMessage, invalid_type_error: requiredMessage })
    .refine(value => value.length > 0, { message: requiredMessage })
    .refine(value => value.length >= 6, { message: lengthMessage })
    .refine(value => value.length <= 100, {
    message: 'Password needs at most 100 characters'
});
export const registerSchema = z.object({
    username: usernameField,
    password: passwordField
});
export const loginSchema = z.object({
    username: usernameField,
    password: passwordField
});
export const passwordChangeSchema = z
    .object({
    currentPassword: z
        .string({ required_error: 'Current password is required', invalid_type_error: 'Current password is required' })
        .refine(value => value.length > 0, { message: 'Current password is required' }),
    newPassword: passwordField,
    confirmPassword: z
        .string({
        required_error: 'Password confirmation is required',
        invalid_type_error: 'Password confirmation is required'
    })
        .refine(value => value.length > 0, { message: 'Password confirmation is required' })
})
    .refine(data => data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword']
});

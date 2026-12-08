import { Router } from 'express';
import { search } from "../controllers/ingredients.js";
const router = Router();
router.get('/search', search);
export default router;

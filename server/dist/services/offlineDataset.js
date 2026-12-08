export const OFFLINE_NOTICE = 'Offline demo mode — the recipe service is unreachable or out of quota, showing built-in fallback recipes.';
export const offlineRecipes = [
    {
        id: 900001,
        title: 'Garlic Butter Rice',
        image: null,
        readyInMinutes: 25,
        servings: 2,
        vegetarian: true,
        vegan: false,
        glutenFree: true,
        dairyFree: false,
        dishTypes: ['side dish', 'dinner'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'basmati rice', original: '250 g basmati rice, rinsed', amount: 250, unit: 'g', meta: [], measures: { metric: { amount: 250, unitShort: 'g' } } },
            { name: 'butter', original: '30 g butter', amount: 30, unit: 'g', meta: [], measures: { metric: { amount: 30, unitShort: 'g' } } },
            { name: 'garlic', original: '2 cloves garlic, minced', amount: 2, unit: 'cloves', meta: [], measures: { metric: { amount: 2, unitShort: 'cloves' } } },
            { name: 'salt', original: 'a pinch of salt', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 5, unitShort: 'g' } } },
            { name: 'parsley', original: '1 tbsp chopped parsley', amount: 1, unit: 'tbsp', meta: ['optional'], measures: { metric: { amount: 5, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Cook the rice in plenty of salted water until fluffy, then drain.' },
                    { number: 2, step: 'Melt the butter in a pan, add the garlic and cook until fragrant.' },
                    { number: 3, step: 'Fold in the rice and parsley, season with salt and serve.' }
                ]
            }
        ]
    },
    {
        id: 900002,
        title: 'Pasta Aglio e Olio',
        image: null,
        readyInMinutes: 20,
        servings: 2,
        vegetarian: true,
        vegan: true,
        glutenFree: false,
        dairyFree: true,
        dishTypes: ['main course', 'dinner'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'spaghetti', original: '200 g spaghetti', amount: 200, unit: 'g', meta: [], measures: { metric: { amount: 200, unitShort: 'g' } } },
            { name: 'olive oil', original: '4 tbsp olive oil', amount: 4, unit: 'tbsps', meta: [], measures: { metric: { amount: 60, unitShort: 'ml' } } },
            { name: 'garlic', original: '3 cloves garlic, sliced', amount: 3, unit: 'cloves', meta: [], measures: { metric: { amount: 3, unitShort: 'cloves' } } },
            { name: 'salt', original: 'salt for the pasta water', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 5, unitShort: 'g' } } },
            { name: 'black pepper', original: 'ground black pepper', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 2, unitShort: 'g' } } },
            { name: 'parmesan', original: '2 tbsp grated parmesan', amount: 2, unit: 'tbsps', meta: ['optional'], measures: { metric: { amount: 15, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Boil the spaghetti in salted water until just al dente, reserving a cup of pasta water.' },
                    { number: 2, step: 'Warm the olive oil with the sliced garlic until golden, never brown.' },
                    { number: 3, step: 'Toss the drained pasta into the oil with a splash of pasta water and plenty of black pepper.' }
                ]
            }
        ]
    },
    {
        id: 900003,
        title: 'Saturday Morning Pancakes',
        image: null,
        readyInMinutes: 20,
        servings: 3,
        vegetarian: true,
        vegan: false,
        glutenFree: false,
        dairyFree: false,
        dishTypes: ['breakfast', 'brunch'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'all-purpose flour', original: '150 g flour', amount: 150, unit: 'g', meta: [], measures: { metric: { amount: 150, unitShort: 'g' } } },
            { name: 'milk', original: '200 ml milk', amount: 200, unit: 'ml', meta: [], measures: { metric: { amount: 200, unitShort: 'ml' } } },
            { name: 'egg', original: '1 egg', amount: 1, unit: '', meta: [], measures: { metric: { amount: 1, unitShort: '' } } },
            { name: 'sugar', original: '1 tbsp sugar', amount: 1, unit: 'tbsp', meta: [], measures: { metric: { amount: 15, unitShort: 'g' } } },
            { name: 'butter', original: '20 g butter for frying', amount: 20, unit: 'g', meta: [], measures: { metric: { amount: 20, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Whisk flour, milk, egg and sugar into a smooth batter.' },
                    { number: 2, step: 'Melt butter in a pan and cook small pancakes on medium heat until golden on both sides.' }
                ]
            }
        ]
    },
    {
        id: 900004,
        title: 'Tomato Omelette',
        image: null,
        readyInMinutes: 15,
        servings: 1,
        vegetarian: true,
        vegan: false,
        glutenFree: true,
        dairyFree: true,
        dishTypes: ['lunch', 'brunch', 'morning meal'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'egg', original: '2 eggs', amount: 2, unit: '', meta: [], measures: { metric: { amount: 2, unitShort: '' } } },
            { name: 'tomato', original: '1 tomato, diced', amount: 1, unit: '', meta: [], measures: { metric: { amount: 120, unitShort: 'g' } } },
            { name: 'olive oil', original: '1 tbsp olive oil', amount: 1, unit: 'tbsp', meta: [], measures: { metric: { amount: 15, unitShort: 'ml' } } },
            { name: 'black pepper', original: 'a pinch of black pepper', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 2, unitShort: 'g' } } },
            { name: 'salt', original: 'a pinch of salt', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 5, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Beat the eggs with salt and pepper, then fold in the diced tomato.' },
                    { number: 2, step: 'Heat the olive oil and cook the omelette on medium heat until just set.' }
                ]
            }
        ]
    },
    {
        id: 900005,
        title: 'Honey Yogurt Bowl',
        image: null,
        readyInMinutes: 5,
        servings: 1,
        vegetarian: true,
        vegan: false,
        glutenFree: true,
        dairyFree: false,
        dishTypes: ['dessert', 'breakfast'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'greek yogurt', original: '200 g greek yogurt', amount: 200, unit: 'g', meta: [], measures: { metric: { amount: 200, unitShort: 'g' } } },
            { name: 'honey', original: '1 tbsp honey', amount: 1, unit: 'tbsp', meta: [], measures: { metric: { amount: 20, unitShort: 'g' } } },
            { name: 'oats', original: '2 tbsp toasted oats', amount: 2, unit: 'tbsps', meta: ['optional'], measures: { metric: { amount: 15, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Spoon the yogurt into a bowl, drizzle with honey and scatter the oats on top.' }
                ]
            }
        ]
    },
    {
        id: 900006,
        title: 'Skillet Chicken with Butter Onion Sauce',
        image: null,
        readyInMinutes: 30,
        servings: 2,
        vegetarian: false,
        vegan: false,
        glutenFree: true,
        dairyFree: false,
        dishTypes: ['main course', 'dinner'],
        sourceUrl: null,
        extendedIngredients: [
            { name: 'chicken breast', original: '300 g chicken breast', amount: 300, unit: 'g', meta: [], measures: { metric: { amount: 300, unitShort: 'g' } } },
            { name: 'yellow onion', original: '1 yellow onion, sliced', amount: 1, unit: '', meta: [], measures: { metric: { amount: 110, unitShort: 'g' } } },
            { name: 'butter', original: '40 g butter', amount: 40, unit: 'g', meta: [], measures: { metric: { amount: 40, unitShort: 'g' } } },
            { name: 'garlic', original: '1 clove garlic', amount: 1, unit: 'cloves', meta: [], measures: { metric: { amount: 1, unitShort: 'cloves' } } },
            { name: 'olive oil', original: '1 tbsp olive oil', amount: 1, unit: 'tbsp', meta: [], measures: { metric: { amount: 15, unitShort: 'ml' } } },
            { name: 'salt', original: 'salt to taste', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 5, unitShort: 'g' } } },
            { name: 'black pepper', original: 'a pinch of black pepper for seasoning', amount: 1, unit: 'tsp', meta: [], measures: { metric: { amount: 2, unitShort: 'g' } } }
        ],
        analyzedInstructions: [
            {
                name: '',
                steps: [
                    { number: 1, step: 'Sear the seasoned chicken in olive oil until golden and cooked through, then rest it.' },
                    { number: 2, step: 'In the same pan, soften the onion in butter with the garlic and a pinch of salt.' },
                    { number: 3, step: 'Return the chicken to the pan, coat it in the buttered onions and serve.' }
                ]
            }
        ]
    }
];
export function offlineRecipeById(id) {
    return offlineRecipes.find(recipe => recipe.id === id) ?? null;
}

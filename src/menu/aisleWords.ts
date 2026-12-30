import { nameWords } from './match.ts'
import type { Aisle } from './types.ts'

/** Words that place an ingredient, tried in this order: "chicken stock" is found as stock before it is found as chicken. */
const WORDS: [Aisle, string][] = [
  ['frozen', 'frozen, ice cream'],
  ['pantry', 'stock, paste, sauce, tinned, canned, can, dried, powder, ground cumin, ground coriander, ground cinnamon, ground ginger, coconut milk, coconut cream, peanut butter, vinegar, oil, flour, sugar, salt, black pepper, white pepper, peppercorn, rice, pasta, spaghetti, penne, lasagne, noodle, lentil, chickpea, kidney bean, black bean, passata, honey, syrup, mustard, mayonnaise, ketchup, curry, cumin, paprika, cinnamon, turmeric, oregano, nutmeg, cayenne, vanilla, baking, yeast, cornflour, cornstarch, oat, quinoa, couscous, breadcrumb, nut, almond, cashew, walnut, seed, raisin, chocolate, cocoa, olive, caper, wine, water, spice, seasoning, jam'],
  ['fish', 'fish, salmon, tuna, prawn, shrimp, cod, barramundi, snapper, squid, mussel, anchovy, trout'],
  ['meat', 'chicken, beef, pork, lamb, mince, turkey, bacon, ham, sausage, chorizo, steak, veal, duck, prosciutto, pancetta, salami'],
  ['dairy', 'milk, butter, cheese, cream, yoghurt, yogurt, egg, parmesan, mozzarella, feta, cheddar, ricotta, halloumi, ghee'],
  ['bakery', 'bread, roll, bun, tortilla, wrap, pita, naan, baguette, sourdough, ciabatta'],
  ['veg', 'onion, garlic, tomato, potato, carrot, celery, capsicum, pepper, zucchini, courgette, eggplant, aubergine, broccoli, cauliflower, cabbage, spinach, kale, lettuce, rocket, cucumber, mushroom, pumpkin, squash, leek, shallot, scallion, ginger, chilli, chili, avocado, corn, pea, bean, beetroot, fennel, asparagus, bok choy, lemon, lime, orange, apple, banana, berry, strawberry, blueberry, mango, pineapple, basil, parsley, coriander, cilantro, mint, thyme, rosemary, dill, chive, sage, herb, salad, sprout'],
]
const PLACES = WORDS.map(([aisle, words]): [Aisle, string[]] => [aisle, words.split(', ').map((w) => ' ' + nameWords(w).join(' ') + ' ')])

/** The aisle an ingredient is most likely in; `other` when nothing in its name says. */
export function likelyAisle(name: string): Aisle {
  const words = ' ' + nameWords(name).join(' ') + ' '
  return PLACES.find(([, all]) => all.some((w) => words.includes(w)))?.[0] ?? 'other'
}

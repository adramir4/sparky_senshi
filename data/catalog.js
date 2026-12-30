/* ==========================================================================
   Sparky Senshi — Offline Reference Catalog
   Foods (macros + micros), Starter Recipes, Exercises, Routines,
   Lab Reference Ranges, Fasting Presets, Cycle Symptoms & Quotes
   ========================================================================== */

(function (global) {
  'use strict';

  /* ==================== FOODS DATABASE (per 100g) ====================
     Fields: id, name, category, keys[], cal, p, c, f, fi, sugar, sodium(mg),
             potassium(mg), iron(mg), calcium(mg), vitC(mg), defaultUnit, unitGrams{}
  */
  const FOODS_DB = [
    // Proteins
    { id: 'f_chicken_breast', name: 'Chicken Breast (Cooked, Lean)', category: 'Protein', keys: ['chicken breast', 'chicken', 'poultry'], cal: 165, p: 31, c: 0, f: 3.6, fi: 0, sugar: 0, sodium: 74, potassium: 256, iron: 1.0, calcium: 15, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, piece: 150, breast: 170, cup: 140 } },
    { id: 'f_chicken_thigh', name: 'Chicken Thigh (Boneless)', category: 'Protein', keys: ['chicken thigh'], cal: 209, p: 26, c: 0, f: 10.9, fi: 0, sugar: 0, sodium: 84, potassium: 240, iron: 1.3, calcium: 12, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, piece: 115 } },
    { id: 'f_turkey', name: 'Lean Turkey Breast', category: 'Protein', keys: ['turkey', 'turkey breast', 'ground turkey'], cal: 148, p: 29, c: 0, f: 3.2, fi: 0, sugar: 0, sodium: 99, potassium: 249, iron: 1.1, calcium: 14, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, cup: 140 } },
    { id: 'f_beef_lean', name: 'Lean Beef (90/10)', category: 'Protein', keys: ['beef', 'ground beef', 'steak', 'lean beef'], cal: 196, p: 26, c: 0, f: 10, fi: 0, sugar: 0, sodium: 72, potassium: 318, iron: 2.6, calcium: 18, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, patty: 113, piece: 150 } },
    { id: 'f_salmon', name: 'Atlantic Salmon Fillet', category: 'Protein', keys: ['salmon', 'sake'], cal: 208, p: 20, c: 0, f: 13, fi: 0, sugar: 0, sodium: 59, potassium: 363, iron: 0.8, calcium: 9, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, fillet: 150, piece: 150 } },
    { id: 'f_tuna', name: 'Tuna (Canned in Water)', category: 'Protein', keys: ['tuna', 'canned tuna'], cal: 116, p: 25.5, c: 0, f: 0.8, fi: 0, sugar: 0, sodium: 247, potassium: 237, iron: 1.3, calcium: 11, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, can: 140 } },
    { id: 'f_shrimp', name: 'Shrimp (Cooked)', category: 'Protein', keys: ['shrimp', 'prawns'], cal: 99, p: 24, c: 0.2, f: 0.3, fi: 0, sugar: 0, sodium: 111, potassium: 259, iron: 0.5, calcium: 70, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, piece: 12, cup: 145 } },
    { id: 'f_white_fish', name: 'Cod / White Fish Fillet', category: 'Protein', keys: ['cod', 'tilapia', 'white fish', 'fish'], cal: 105, p: 23, c: 0, f: 1.2, fi: 0, sugar: 0, sodium: 78, potassium: 413, iron: 0.5, calcium: 16, vitC: 1, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, fillet: 140 } },
    { id: 'f_egg', name: 'Whole Egg', category: 'Protein', keys: ['egg', 'eggs', 'whole egg'], cal: 143, p: 12.6, c: 0.7, f: 9.5, fi: 0, sugar: 0.4, sodium: 142, potassium: 138, iron: 1.8, calcium: 56, vitC: 0, defaultUnit: 'egg', unitGrams: { egg: 50, piece: 50, large: 50, g: 1 } },
    { id: 'f_egg_white', name: 'Liquid Egg Whites', category: 'Protein', keys: ['egg white', 'egg whites'], cal: 52, p: 10.9, c: 0.7, f: 0.2, fi: 0, sugar: 0.7, sodium: 166, potassium: 163, iron: 0.1, calcium: 7, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, egg: 33, cup: 243, tbsp: 15 } },
    { id: 'f_tofu_firm', name: 'Firm Tofu', category: 'Protein', keys: ['tofu', 'firm tofu', 'extra firm tofu'], cal: 96, p: 11, c: 2.3, f: 5.4, fi: 1.0, sugar: 0.6, sodium: 14, potassium: 176, iron: 2.7, calcium: 350, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, block: 350, cup: 150, piece: 85 } },
    { id: 'f_tempeh', name: 'Tempeh', category: 'Protein', keys: ['tempeh'], cal: 193, p: 20.3, c: 7.6, f: 10.8, fi: 5.5, sugar: 0, sodium: 9, potassium: 412, iron: 2.7, calcium: 111, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, block: 225 } },
    { id: 'f_edamame', name: 'Edamame (Shelled)', category: 'Protein', keys: ['edamame'], cal: 121, p: 11.9, c: 8.9, f: 5.2, fi: 5.2, sugar: 2.2, sodium: 6, potassium: 436, iron: 2.3, calcium: 63, vitC: 6, defaultUnit: 'g', unitGrams: { g: 1, cup: 155 } },
    { id: 'f_whey', name: 'Whey / Plant Protein Powder', category: 'Protein', keys: ['whey', 'protein powder', 'protein scoop', 'plant protein', 'casein'], cal: 385, p: 78, c: 9, f: 4.5, fi: 1.5, sugar: 3, sodium: 220, potassium: 400, iron: 2.0, calcium: 350, vitC: 0, defaultUnit: 'scoop', unitGrams: { scoop: 32, g: 1, tbsp: 10 } },
    { id: 'f_greek_yogurt', name: 'Greek Yogurt (0% Nonfat)', category: 'Dairy', keys: ['greek yogurt', 'nonfat greek yogurt', 'skyr', 'yogurt'], cal: 59, p: 10.2, c: 3.6, f: 0.4, fi: 0, sugar: 3.2, sodium: 36, potassium: 141, iron: 0.1, calcium: 110, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 225, tbsp: 15, oz: 28.35 } },
    { id: 'f_cottage_cheese', name: 'Low-Fat Cottage Cheese (2%)', category: 'Dairy', keys: ['cottage cheese'], cal: 82, p: 11.1, c: 4.3, f: 2.3, fi: 0, sugar: 4.1, sodium: 308, potassium: 125, iron: 0.1, calcium: 103, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 225, tbsp: 15 } },
    { id: 'f_cheese', name: 'Cheddar / Mozzarella Cheese', category: 'Dairy', keys: ['cheese', 'cheddar', 'mozzarella', 'parmesan'], cal: 330, p: 24, c: 2, f: 25, fi: 0, sugar: 0.5, sodium: 620, potassium: 98, iron: 0.4, calcium: 720, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, slice: 28, oz: 28.35, tbsp: 8 } },
    { id: 'f_soy_milk', name: 'Unsweetened Soy Milk', category: 'Dairy', keys: ['soy milk', 'soymilk'], cal: 33, p: 3.3, c: 1.6, f: 1.6, fi: 0.5, sugar: 0.4, sodium: 45, potassium: 120, iron: 0.4, calcium: 120, vitC: 0, defaultUnit: 'ml', unitGrams: { ml: 1, cup: 240, g: 1 } },
    { id: 'f_almond_milk', name: 'Unsweetened Almond Milk', category: 'Dairy', keys: ['almond milk'], cal: 15, p: 0.6, c: 0.6, f: 1.2, fi: 0.4, sugar: 0, sodium: 65, potassium: 35, iron: 0.3, calcium: 185, vitC: 0, defaultUnit: 'ml', unitGrams: { ml: 1, cup: 240, g: 1 } },
    { id: 'f_oat_milk', name: 'Oat Milk', category: 'Dairy', keys: ['oat milk'], cal: 48, p: 1.2, c: 6.7, f: 1.9, fi: 0.8, sugar: 3.0, sodium: 42, potassium: 150, iron: 0.3, calcium: 140, vitC: 0, defaultUnit: 'ml', unitGrams: { ml: 1, cup: 240, g: 1 } },
    { id: 'f_milk_2', name: 'Milk (2%)', category: 'Dairy', keys: ['milk', '2% milk', 'whole milk', 'skim milk'], cal: 50, p: 3.4, c: 4.8, f: 2.0, fi: 0, sugar: 4.8, sodium: 44, potassium: 150, iron: 0, calcium: 125, vitC: 0, defaultUnit: 'ml', unitGrams: { ml: 1, cup: 244, g: 1 } },

    // Carbs, Grains & Legumes
    { id: 'f_white_rice', name: 'Cooked White Rice', category: 'Carbs', keys: ['cooked rice', 'white rice', 'jasmine rice', 'sushi rice', 'rice'], cal: 130, p: 2.7, c: 28.2, f: 0.3, fi: 0.4, sugar: 0.1, sodium: 1, potassium: 35, iron: 0.2, calcium: 10, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 158, bowl: 180 } },
    { id: 'f_brown_rice', name: 'Cooked Brown Rice', category: 'Carbs', keys: ['brown rice'], cal: 112, p: 2.6, c: 23.5, f: 0.9, fi: 1.8, sugar: 0.4, sodium: 5, potassium: 79, iron: 0.5, calcium: 10, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 195 } },
    { id: 'f_quinoa', name: 'Cooked Quinoa', category: 'Carbs', keys: ['quinoa'], cal: 120, p: 4.4, c: 21.3, f: 1.9, fi: 2.8, sugar: 0.9, sodium: 7, potassium: 172, iron: 1.5, calcium: 17, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 185 } },
    { id: 'f_oats', name: 'Rolled Oats (Dry)', category: 'Carbs', keys: ['oats', 'oatmeal', 'rolled oats'], cal: 379, p: 13.2, c: 67.7, f: 6.5, fi: 10.1, sugar: 1.0, sodium: 6, potassium: 362, iron: 4.3, calcium: 52, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 80, tbsp: 6 } },
    { id: 'f_pasta', name: 'Cooked Pasta / Udon / Soba', category: 'Carbs', keys: ['pasta', 'udon', 'soba', 'ramen', 'noodles'], cal: 138, p: 4.8, c: 27.5, f: 0.8, fi: 1.6, sugar: 0.6, sodium: 6, potassium: 44, iron: 1.2, calcium: 7, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 160, pack: 200 } },
    { id: 'f_bread', name: 'Sourdough / Whole Grain Bread', category: 'Carbs', keys: ['bread', 'sourdough', 'toast', 'whole wheat bread'], cal: 255, p: 9.5, c: 48, f: 3.2, fi: 4.5, sugar: 4.0, sodium: 450, potassium: 180, iron: 3.0, calcium: 80, vitC: 0, defaultUnit: 'slice', unitGrams: { slice: 35, piece: 35, g: 1 } },
    { id: 'f_tortilla', name: 'Tortilla Wrap', category: 'Carbs', keys: ['tortilla', 'wrap'], cal: 295, p: 8, c: 49, f: 7.5, fi: 4.0, sugar: 2.0, sodium: 580, potassium: 120, iron: 2.5, calcium: 110, vitC: 0, defaultUnit: 'piece', unitGrams: { piece: 50, wrap: 50, g: 1 } },
    { id: 'f_sweet_potato', name: 'Sweet Potato (Baked)', category: 'Carbs', keys: ['sweet potato'], cal: 86, p: 1.6, c: 20.1, f: 0.1, fi: 3.0, sugar: 4.2, sodium: 55, potassium: 337, iron: 0.6, calcium: 30, vitC: 2.4, defaultUnit: 'g', unitGrams: { g: 1, piece: 130, cup: 150 } },
    { id: 'f_potato', name: 'Potato (Boiled / Baked)', category: 'Carbs', keys: ['potato', 'potatoes'], cal: 77, p: 2.0, c: 17.5, f: 0.1, fi: 2.2, sugar: 0.8, sodium: 6, potassium: 421, iron: 0.8, calcium: 12, vitC: 19.7, defaultUnit: 'g', unitGrams: { g: 1, piece: 150, cup: 150 } },
    { id: 'f_beans', name: 'Black Beans / Lentils / Chickpeas', category: 'Carbs', keys: ['beans', 'black beans', 'lentils', 'chickpeas', 'kidney beans', 'garbanzo'], cal: 127, p: 8.7, c: 22.8, f: 0.5, fi: 7.6, sugar: 0.3, sodium: 2, potassium: 355, iron: 2.1, calcium: 27, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 172, can: 250 } },
    { id: 'f_granola', name: 'Protein Granola', category: 'Carbs', keys: ['granola'], cal: 460, p: 14, c: 58, f: 17, fi: 7.5, sugar: 14, sodium: 180, potassium: 310, iron: 3.1, calcium: 65, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, cup: 110, tbsp: 10 } },

    // Vegetables
    { id: 'f_broccoli', name: 'Broccoli', category: 'Vegetables', keys: ['broccoli'], cal: 34, p: 2.8, c: 6.6, f: 0.4, fi: 2.6, sugar: 1.7, sodium: 33, potassium: 316, iron: 0.7, calcium: 47, vitC: 89.2, defaultUnit: 'g', unitGrams: { g: 1, cup: 91 } },
    { id: 'f_spinach', name: 'Spinach / Kale / Leafy Greens', category: 'Vegetables', keys: ['spinach', 'kale', 'arugula', 'lettuce', 'greens', 'bok choy'], cal: 23, p: 2.9, c: 3.6, f: 0.4, fi: 2.2, sugar: 0.4, sodium: 79, potassium: 558, iron: 2.7, calcium: 99, vitC: 28.1, defaultUnit: 'g', unitGrams: { g: 1, cup: 30, handful: 30 } },
    { id: 'f_carrots', name: 'Carrots', category: 'Vegetables', keys: ['carrot', 'carrots'], cal: 41, p: 0.9, c: 9.6, f: 0.2, fi: 2.8, sugar: 4.7, sodium: 69, potassium: 320, iron: 0.3, calcium: 33, vitC: 5.9, defaultUnit: 'g', unitGrams: { g: 1, piece: 61, cup: 128 } },
    { id: 'f_bell_pepper', name: 'Bell Pepper', category: 'Vegetables', keys: ['bell pepper', 'pepper', 'peppers'], cal: 31, p: 1.0, c: 6.0, f: 0.3, fi: 2.1, sugar: 4.2, sodium: 4, potassium: 211, iron: 0.4, calcium: 7, vitC: 127.7, defaultUnit: 'g', unitGrams: { g: 1, piece: 120, cup: 149 } },
    { id: 'f_tomato', name: 'Tomatoes', category: 'Vegetables', keys: ['tomato', 'tomatoes', 'cherry tomatoes'], cal: 18, p: 0.9, c: 3.9, f: 0.2, fi: 1.2, sugar: 2.6, sodium: 5, potassium: 237, iron: 0.3, calcium: 10, vitC: 13.7, defaultUnit: 'g', unitGrams: { g: 1, piece: 123, cup: 180 } },
    { id: 'f_cucumber', name: 'Cucumber', category: 'Vegetables', keys: ['cucumber'], cal: 15, p: 0.7, c: 3.6, f: 0.1, fi: 0.5, sugar: 1.7, sodium: 2, potassium: 147, iron: 0.3, calcium: 16, vitC: 2.8, defaultUnit: 'g', unitGrams: { g: 1, piece: 200, cup: 104 } },
    { id: 'f_mushrooms', name: 'Mushrooms / Shiitake', category: 'Vegetables', keys: ['mushroom', 'mushrooms', 'shiitake'], cal: 22, p: 3.1, c: 3.3, f: 0.3, fi: 1.0, sugar: 2.0, sodium: 5, potassium: 318, iron: 0.5, calcium: 3, vitC: 2.1, defaultUnit: 'g', unitGrams: { g: 1, cup: 70 } },
    { id: 'f_asparagus', name: 'Asparagus / Green Beans', category: 'Vegetables', keys: ['asparagus', 'green beans', 'peas'], cal: 25, p: 2.2, c: 4.5, f: 0.2, fi: 2.2, sugar: 1.9, sodium: 3, potassium: 205, iron: 2.1, calcium: 24, vitC: 6.0, defaultUnit: 'g', unitGrams: { g: 1, cup: 130 } },
    { id: 'f_onion', name: 'Onion / Scallion', category: 'Vegetables', keys: ['onion', 'scallion', 'green onion'], cal: 40, p: 1.1, c: 9.3, f: 0.1, fi: 1.7, sugar: 4.2, sodium: 4, potassium: 146, iron: 0.2, calcium: 23, vitC: 7.4, defaultUnit: 'g', unitGrams: { g: 1, piece: 110, tbsp: 10 } },

    // Fruits
    { id: 'f_banana', name: 'Banana', category: 'Fruit', keys: ['banana', 'bananas'], cal: 89, p: 1.1, c: 22.8, f: 0.3, fi: 2.6, sugar: 12.2, sodium: 1, potassium: 358, iron: 0.3, calcium: 5, vitC: 8.7, defaultUnit: 'piece', unitGrams: { piece: 118, banana: 118, g: 1 } },
    { id: 'f_apple', name: 'Apple', category: 'Fruit', keys: ['apple', 'apples'], cal: 52, p: 0.3, c: 13.8, f: 0.2, fi: 2.4, sugar: 10.4, sodium: 1, potassium: 107, iron: 0.1, calcium: 6, vitC: 4.6, defaultUnit: 'piece', unitGrams: { piece: 182, g: 1 } },
    { id: 'f_berries', name: 'Mixed Berries (Blueberry / Strawberry)', category: 'Fruit', keys: ['berries', 'mixed berries', 'strawberries', 'blueberries', 'raspberries'], cal: 50, p: 0.8, c: 12.0, f: 0.3, fi: 4.0, sugar: 7.5, sodium: 1, potassium: 130, iron: 0.4, calcium: 15, vitC: 35, defaultUnit: 'g', unitGrams: { g: 1, cup: 145 } },
    { id: 'f_orange', name: 'Orange / Citrus', category: 'Fruit', keys: ['orange', 'citrus', 'mandarin', 'mango'], cal: 49, p: 0.9, c: 12.5, f: 0.2, fi: 2.4, sugar: 9.0, sodium: 0, potassium: 181, iron: 0.1, calcium: 40, vitC: 53.2, defaultUnit: 'piece', unitGrams: { piece: 140, g: 1 } },

    // Fats, Nuts & Pantry
    { id: 'f_avocado', name: 'Avocado', category: 'Fats', keys: ['avocado'], cal: 160, p: 2.0, c: 8.5, f: 14.7, fi: 6.7, sugar: 0.7, sodium: 7, potassium: 485, iron: 0.6, calcium: 12, vitC: 10.0, defaultUnit: 'g', unitGrams: { g: 1, half: 75, piece: 150 } },
    { id: 'f_olive_oil', name: 'Extra Virgin Olive Oil', category: 'Fats', keys: ['olive oil', 'oil', 'avocado oil', 'sesame oil'], cal: 884, p: 0, c: 0, f: 100, fi: 0, sugar: 0, sodium: 2, potassium: 1, iron: 0.6, calcium: 1, vitC: 0, defaultUnit: 'tbsp', unitGrams: { tbsp: 14, tsp: 4.5, g: 1, ml: 0.92 } },
    { id: 'f_butter', name: 'Butter / Ghee', category: 'Fats', keys: ['butter', 'ghee'], cal: 717, p: 0.9, c: 0.1, f: 81.1, fi: 0, sugar: 0.1, sodium: 11, potassium: 24, iron: 0, calcium: 24, vitC: 0, defaultUnit: 'tbsp', unitGrams: { tbsp: 14, tsp: 4.7, g: 1 } },
    { id: 'f_peanut_butter', name: 'Peanut / Almond Butter', category: 'Fats', keys: ['peanut butter', 'almond butter', 'tahini'], cal: 595, p: 22, c: 20, f: 50, fi: 7.5, sugar: 7.0, sodium: 150, potassium: 650, iron: 2.0, calcium: 60, vitC: 0, defaultUnit: 'tbsp', unitGrams: { tbsp: 16, tsp: 5.3, g: 1 } },
    { id: 'f_almonds', name: 'Almonds / Mixed Nuts', category: 'Fats', keys: ['almonds', 'nuts', 'walnuts', 'cashews', 'peanuts'], cal: 590, p: 21, c: 21, f: 50, fi: 10, sugar: 4.4, sodium: 1, potassium: 705, iron: 3.7, calcium: 264, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, oz: 28.35, handful: 28 } },
    { id: 'f_chia', name: 'Chia / Flax Seeds', category: 'Fats', keys: ['chia', 'chia seeds', 'flax', 'hemp seeds', 'sesame seeds'], cal: 490, p: 17, c: 42, f: 31, fi: 34, sugar: 0, sodium: 16, potassium: 407, iron: 7.7, calcium: 631, vitC: 1.6, defaultUnit: 'tbsp', unitGrams: { tbsp: 12, tsp: 4, g: 1 } },
    { id: 'f_miso', name: 'Miso Paste', category: 'Pantry', keys: ['miso', 'miso paste'], cal: 199, p: 11.7, c: 26.5, f: 6.0, fi: 5.4, sugar: 6.2, sodium: 3728, potassium: 210, iron: 2.5, calcium: 57, vitC: 0, defaultUnit: 'tbsp', unitGrams: { tbsp: 17, tsp: 5.7, g: 1 } },
    { id: 'f_soy_sauce', name: 'Soy Sauce / Tamari', category: 'Pantry', keys: ['soy sauce', 'tamari', 'shoyu'], cal: 53, p: 8.1, c: 4.9, f: 0.6, fi: 0.8, sugar: 0.4, sodium: 5493, potassium: 435, iron: 1.5, calcium: 33, vitC: 0, defaultUnit: 'tbsp', unitGrams: { tbsp: 16, tsp: 5.3, ml: 1, g: 1 } },
    { id: 'f_honey', name: 'Honey / Maple Syrup', category: 'Pantry', keys: ['honey', 'maple syrup', 'syrup'], cal: 304, p: 0.3, c: 82.4, f: 0, fi: 0.2, sugar: 82, sodium: 4, potassium: 52, iron: 0.4, calcium: 6, vitC: 0.5, defaultUnit: 'tbsp', unitGrams: { tbsp: 21, tsp: 7, g: 1 } },
    { id: 'f_matcha', name: 'Matcha Powder', category: 'Pantry', keys: ['matcha', 'cocoa', 'cacao'], cal: 290, p: 24, c: 38, f: 6, fi: 30, sugar: 0, sodium: 10, potassium: 1600, iron: 10, calcium: 240, vitC: 60, defaultUnit: 'tsp', unitGrams: { tsp: 2, tbsp: 6, g: 1 } },
    { id: 'f_dark_choc', name: 'Dark Chocolate (70–85%)', category: 'Snacks', keys: ['dark chocolate', 'chocolate'], cal: 598, p: 7.8, c: 46, f: 43, fi: 11, sugar: 24, sodium: 20, potassium: 715, iron: 11.9, calcium: 73, vitC: 0, defaultUnit: 'g', unitGrams: { g: 1, square: 10, oz: 28.35 } },
    { id: 'f_protein_bar', name: 'High-Protein Bar', category: 'Snacks', keys: ['protein bar'], cal: 340, p: 34, c: 36, f: 11, fi: 14, sugar: 3, sodium: 340, potassium: 210, iron: 1.8, calcium: 180, vitC: 0, defaultUnit: 'bar', unitGrams: { bar: 60, piece: 60, g: 1 } },
    { id: 'f_coffee_latte', name: 'Iced Matcha / Protein Latte', category: 'Beverages', keys: ['latte', 'iced latte', 'matcha latte', 'coffee'], cal: 45, p: 3.0, c: 5.5, f: 1.2, fi: 0.5, sugar: 3.5, sodium: 40, potassium: 160, iron: 0.3, calcium: 120, vitC: 2, defaultUnit: 'cup', unitGrams: { cup: 300, ml: 1, g: 1 } }
  ];

  /* ==================== STARTER RECIPES ==================== */
  const STARTER_RECIPES = [
    {
      id: 'rec_starlight_yogurt',
      name: 'Starlight Greek Yogurt & Berry Bowl',
      servings: 1,
      notes: 'High-protein morning staple with chia fiber.',
      ingredients: [
        { name: 'Greek Yogurt (0% Nonfat)', grams: 200, cal: 118, p: 20.4, c: 7.2, f: 0.8, fi: 0, sodium: 72, sugar: 6.4, potassium: 282, iron: 0.2, calcium: 220, vitC: 0 },
        { name: 'Mixed Berries (Blueberry / Strawberry)', grams: 80, cal: 40, p: 0.6, c: 9.6, f: 0.2, fi: 3.2, sodium: 1, sugar: 6.0, potassium: 104, iron: 0.3, calcium: 12, vitC: 28 },
        { name: 'Protein Granola', grams: 25, cal: 115, p: 3.5, c: 14.5, f: 4.3, fi: 1.9, sodium: 45, sugar: 3.5, potassium: 78, iron: 0.8, calcium: 16, vitC: 0 },
        { name: 'Chia / Flax Seeds', grams: 12, cal: 59, p: 2.0, c: 5.0, f: 3.7, fi: 4.1, sodium: 2, sugar: 0, potassium: 49, iron: 0.9, calcium: 76, vitC: 0.2 }
      ]
    },
    {
      id: 'rec_senshi_tofu_bowl',
      name: 'Special Grade Tofu, Egg & Rice Bowl',
      servings: 1,
      notes: 'Balanced post-workout Japanese-inspired bowl.',
      ingredients: [
        { name: 'Firm Tofu', grams: 150, cal: 144, p: 16.5, c: 3.5, f: 8.1, fi: 1.5, sodium: 21, sugar: 0.9, potassium: 264, iron: 4.1, calcium: 525, vitC: 0 },
        { name: 'Whole Egg', grams: 100, cal: 143, p: 12.6, c: 0.7, f: 9.5, fi: 0, sodium: 142, sugar: 0.4, potassium: 138, iron: 1.8, calcium: 56, vitC: 0 },
        { name: 'Cooked White Rice', grams: 150, cal: 195, p: 4.1, c: 42.3, f: 0.5, fi: 0.6, sodium: 2, sugar: 0.2, potassium: 53, iron: 0.3, calcium: 15, vitC: 0 },
        { name: 'Edamame (Shelled)', grams: 40, cal: 48, p: 4.8, c: 3.6, f: 2.1, fi: 2.1, sodium: 2, sugar: 0.9, potassium: 174, iron: 0.9, calcium: 25, vitC: 2.4 }
      ]
    },
    {
      id: 'rec_matcha_shake',
      name: 'Limitless Iced Matcha Protein Shake',
      servings: 1,
      notes: 'Fast 35g protein & clean energy.',
      ingredients: [
        { name: 'Whey / Plant Protein Powder', grams: 32, cal: 123, p: 25.0, c: 2.9, f: 1.4, fi: 0.5, sodium: 70, sugar: 1.0, potassium: 128, iron: 0.6, calcium: 112, vitC: 0 },
        { name: 'Unsweetened Soy Milk', grams: 300, cal: 99, p: 9.9, c: 4.8, f: 4.8, fi: 1.5, sodium: 135, sugar: 1.2, potassium: 360, iron: 1.2, calcium: 360, vitC: 0 },
        { name: 'Matcha Powder', grams: 4, cal: 12, p: 1.0, c: 1.5, f: 0.2, fi: 1.2, sodium: 0, sugar: 0, potassium: 64, iron: 0.4, calcium: 10, vitC: 2.4 }
      ]
    },
    {
      id: 'rec_salmon_power_plate',
      name: 'Celestial Salmon & Sweet Potato Plate',
      servings: 1,
      notes: 'Omega-3 rich recovery dinner.',
      ingredients: [
        { name: 'Atlantic Salmon Fillet', grams: 160, cal: 333, p: 32.0, c: 0, f: 20.8, fi: 0, sodium: 94, sugar: 0, potassium: 581, iron: 1.3, calcium: 14, vitC: 0 },
        { name: 'Sweet Potato (Baked)', grams: 180, cal: 155, p: 2.9, c: 36.2, f: 0.2, fi: 5.4, sodium: 99, sugar: 7.6, potassium: 607, iron: 1.1, calcium: 54, vitC: 4.3 },
        { name: 'Broccoli', grams: 120, cal: 41, p: 3.4, c: 7.9, f: 0.5, fi: 3.1, sodium: 40, sugar: 2.0, potassium: 379, iron: 0.8, calcium: 56, vitC: 107 }
      ]
    }
  ];

  /* ==================== EXERCISE LIBRARY (40+ EXERCISES) ==================== */
  const EXERCISES_DB = [
    // Chest
    { id: 'ex_bench_press', name: 'Barbell Bench Press', muscle: 'Chest', equipment: 'Barbell', type: 'strength', cue: 'Retract shoulder blades, drive feet into floor, touch mid-chest cleanly.' },
    { id: 'ex_db_incline', name: 'Incline Dumbbell Press', muscle: 'Chest', equipment: 'Dumbbell', type: 'strength', cue: '30° bench angle, lower with 2-second control, press smoothly over upper chest.' },
    { id: 'ex_pushups', name: 'Push-Ups (Floor or Incline)', muscle: 'Chest', equipment: 'Bodyweight', type: 'strength', cue: 'Brace core in straight line, elbows at ~45°, full chest lockout.' },
    { id: 'ex_cable_fly', name: 'Cable Chest Fly', muscle: 'Chest', equipment: 'Cable', type: 'strength', cue: 'Soft elbow bend, squeeze hands together across sternum.' },
    // Back
    { id: 'ex_pullups', name: 'Pull-Ups / Assisted Pull-Ups', muscle: 'Back', equipment: 'Bodyweight', type: 'strength', cue: 'Lead with chest toward bar, depress shoulders away from ears.' },
    { id: 'ex_lat_pulldown', name: 'Lat Pulldown', muscle: 'Back', equipment: 'Cable', type: 'strength', cue: 'Pull elbows down toward ribs, slight lean back, pause at collarbone.' },
    { id: 'ex_bb_row', name: 'Barbell / Dumbbell Bent-Over Row', muscle: 'Back', equipment: 'Dumbbell', type: 'strength', cue: 'Hinge hips back with flat spine, row toward lower ribs.' },
    { id: 'ex_cable_row', name: 'Seated Cable Row', muscle: 'Back', equipment: 'Cable', type: 'strength', cue: 'Tall posture, squeeze shoulder blades together without swinging torso.' },
    { id: 'ex_face_pull', name: 'Face Pulls', muscle: 'Back', equipment: 'Cable', type: 'strength', cue: 'Pull rope to forehead while externally rotating thumbs backward.' },
    { id: 'ex_wall_angels', name: 'Standing Wall Angels', muscle: 'Back', equipment: 'Bodyweight', type: 'mobility', cue: 'Back & ribs flush against wall, glide arms overhead slowly.' },
    // Legs & Glutes
    { id: 'ex_back_squat', name: 'Barbell Back Squat', muscle: 'Legs', equipment: 'Barbell', type: 'strength', cue: 'Brace 360° core, knees track over toes, drive smoothly out of hole.' },
    { id: 'ex_goblet_squat', name: 'Goblet Squat', muscle: 'Legs', equipment: 'Dumbbell', type: 'strength', cue: 'Hold dumbbell vertically at chest, sink upright between knees.' },
    { id: 'ex_rdl', name: 'Romanian Deadlift (RDL)', muscle: 'Glutes', equipment: 'Barbell', type: 'strength', cue: 'Soft knees, push hips far back, feel deep hamstring stretch, snap glutes.' },
    { id: 'ex_hip_thrust', name: 'Barbell Hip Thrust', muscle: 'Glutes', equipment: 'Barbell', type: 'strength', cue: 'Ribs tucked, chin down, full glute lockout with 1s pause at top.' },
    { id: 'ex_bulgarian', name: 'Bulgarian Split Squat', muscle: 'Legs', equipment: 'Dumbbell', type: 'strength', cue: 'Slight forward torso lean for glutes or tall torso for quads.' },
    { id: 'ex_plie_squat', name: 'Standing Plié Squat + Relevé', muscle: 'Legs', equipment: 'Bodyweight', type: 'strength', cue: 'Wide turnout, vertical spine, rise onto balls of feet at the top.' },
    { id: 'ex_wall_sit', name: 'Isometric Wall Sit', muscle: 'Legs', equipment: 'Bodyweight', type: 'timed', cue: 'Thighs parallel to floor, press heels firmly, calm steady breathing.' },
    { id: 'ex_leg_press', name: 'Leg Press', muscle: 'Legs', equipment: 'Machine', type: 'strength', cue: 'Keep lower back glued to pad, control eccentric without locking knees hard.' },
    { id: 'ex_calf_raise', name: 'Standing Calf Raise', muscle: 'Legs', equipment: 'Bodyweight', type: 'strength', cue: 'Full stretch at bottom, 2-second peak squeeze on balls of feet.' },
    // Shoulders
    { id: 'ex_ohp', name: 'Overhead Press', muscle: 'Shoulders', equipment: 'Dumbbell', type: 'strength', cue: 'Glutes & abs braced, press straight overhead without arching lower back.' },
    { id: 'ex_lat_raise', name: 'Lateral Raises', muscle: 'Shoulders', equipment: 'Dumbbell', type: 'strength', cue: 'Lead with elbows slightly forward in scapular plane to shoulder height.' },
    { id: 'ex_rear_delt', name: 'Rear Delt Fly', muscle: 'Shoulders', equipment: 'Dumbbell', type: 'strength', cue: 'Hinge forward and sweep arms wide with pinkies soft.' },
    // Arms
    { id: 'ex_bicep_curl', name: 'Dumbbell Bicep Curl', muscle: 'Arms', equipment: 'Dumbbell', type: 'strength', cue: 'Pin elbows to sides, curl smoothly with supination, slow lower.' },
    { id: 'ex_hammer_curl', name: 'Hammer Curls', muscle: 'Arms', equipment: 'Dumbbell', type: 'strength', cue: 'Neutral thumb-up grip, zero shoulder swing.' },
    { id: 'ex_tricep_pushdown', name: 'Cable Tricep Pushdown', muscle: 'Arms', equipment: 'Cable', type: 'strength', cue: 'Keep upper arms locked at ribs, fully extend wrists down and apart.' },
    { id: 'ex_oh_tricep', name: 'Overhead Tricep Extension', muscle: 'Arms', equipment: 'Dumbbell', type: 'strength', cue: 'Deep stretch behind head, keep elbows narrow.' },
    // Core & Balance
    { id: 'ex_plank', name: 'Forearm Plank', muscle: 'Core', equipment: 'Bodyweight', type: 'timed', cue: 'Posterior pelvic tilt, squeeze glutes, pull elbows toward toes.' },
    { id: 'ex_deadbug', name: 'Dead Bug', muscle: 'Core', equipment: 'Bodyweight', type: 'strength', cue: 'Keep lower back pressed firmly into floor as opposite limbs extend.' },
    { id: 'ex_standing_march', name: 'Standing Hollow Overhead March', muscle: 'Core', equipment: 'Bodyweight', type: 'strength', cue: 'Arms tall overhead, ribs knit down, lift knee cleanly with 2s hold.' },
    { id: 'ex_t_balance', name: 'Single-Leg T-Balance (Arabesque)', muscle: 'Core', equipment: 'Bodyweight', type: 'strength', cue: 'Hinge smoothly into level horizontal T, lock standing glute, breathe.' },
    { id: 'ex_hanging_leg_raise', name: 'Hanging Knee / Leg Raise', muscle: 'Core', equipment: 'Bodyweight', type: 'strength', cue: 'Curl pelvis upward toward ribs instead of swinging legs.' },
    // Cardio & Conditioning
    { id: 'ex_incline_walk', name: 'Incline Treadmill Walk', muscle: 'Cardio', equipment: 'Cardio', type: 'cardio', cue: 'Zone 2 aerobic base; brisk pace without holding handrails.' },
    { id: 'ex_run', name: 'Outdoor / Treadmill Run', muscle: 'Cardio', equipment: 'Cardio', type: 'cardio', cue: 'Relaxed shoulders, quick cadence, steady nasal/rhythmic breathing.' },
    { id: 'ex_cycling', name: 'Stationary / Outdoor Cycling', muscle: 'Cardio', equipment: 'Cardio', type: 'cardio', cue: 'Smooth pedal stroke, maintain target cadence.' },
    { id: 'ex_jump_rope', name: 'Jump Rope / Shadow Boxing', muscle: 'Cardio', equipment: 'Bodyweight', type: 'cardio', cue: 'Light rebounds on balls of feet, relaxed wrists.' },
    { id: 'ex_kettlebell_swing', name: 'Kettlebell Swings', muscle: 'Full Body', equipment: 'Kettlebell', type: 'strength', cue: 'Crisp hip hinge snap—arms are ropes, glutes drive the bell.' }
  ];

  /* ==================== STARTER WORKOUT ROUTINES ==================== */
  const STARTER_ROUTINES = [
    {
      id: 'rt_senshi_standing',
      name: 'Limitless Senshi · Standing Grace & Core',
      tag: 'Zero Equipment · 25m',
      exercises: [
        { exerciseId: 'ex_plie_squat', targetSets: 3, targetReps: 15, defaultWeight: 0, restSec: 60 },
        { exerciseId: 'ex_wall_angels', targetSets: 3, targetReps: 12, defaultWeight: 0, restSec: 45 },
        { exerciseId: 'ex_standing_march', targetSets: 3, targetReps: 16, defaultWeight: 0, restSec: 45 },
        { exerciseId: 'ex_t_balance', targetSets: 3, targetReps: 10, defaultWeight: 0, restSec: 60 },
        { exerciseId: 'ex_calf_raise', targetSets: 3, targetReps: 20, defaultWeight: 0, restSec: 45 }
      ]
    },
    {
      id: 'rt_upper_power',
      name: 'Upper Body Power & Sculpt',
      tag: 'Strength · 45m',
      exercises: [
        { exerciseId: 'ex_db_incline', targetSets: 3, targetReps: 10, defaultWeight: 30, restSec: 90 },
        { exerciseId: 'ex_lat_pulldown', targetSets: 3, targetReps: 10, defaultWeight: 85, restSec: 90 },
        { exerciseId: 'ex_ohp', targetSets: 3, targetReps: 10, defaultWeight: 25, restSec: 75 },
        { exerciseId: 'ex_cable_row', targetSets: 3, targetReps: 12, defaultWeight: 75, restSec: 75 },
        { exerciseId: 'ex_lat_raise', targetSets: 3, targetReps: 15, defaultWeight: 12, restSec: 60 },
        { exerciseId: 'ex_bicep_curl', targetSets: 2, targetReps: 12, defaultWeight: 15, restSec: 60 }
      ]
    },
    {
      id: 'rt_lower_glutes',
      name: 'Lower Body & Glute Strength',
      tag: 'Strength · 50m',
      exercises: [
        { exerciseId: 'ex_goblet_squat', targetSets: 4, targetReps: 10, defaultWeight: 45, restSec: 120 },
        { exerciseId: 'ex_rdl', targetSets: 3, targetReps: 10, defaultWeight: 95, restSec: 120 },
        { exerciseId: 'ex_hip_thrust', targetSets: 3, targetReps: 12, defaultWeight: 115, restSec: 90 },
        { exerciseId: 'ex_bulgarian', targetSets: 3, targetReps: 10, defaultWeight: 25, restSec: 90 },
        { exerciseId: 'ex_calf_raise', targetSets: 3, targetReps: 15, defaultWeight: 25, restSec: 60 }
      ]
    },
    {
      id: 'rt_full_body_express',
      name: 'Full-Body Express Circuit',
      tag: 'Dumbbell · 30m',
      exercises: [
        { exerciseId: 'ex_goblet_squat', targetSets: 3, targetReps: 12, defaultWeight: 35, restSec: 60 },
        { exerciseId: 'ex_pushups', targetSets: 3, targetReps: 12, defaultWeight: 0, restSec: 60 },
        { exerciseId: 'ex_bb_row', targetSets: 3, targetReps: 12, defaultWeight: 30, restSec: 60 },
        { exerciseId: 'ex_kettlebell_swing', targetSets: 3, targetReps: 15, defaultWeight: 30, restSec: 60 },
        { exerciseId: 'ex_plank', targetSets: 3, targetReps: 45, defaultWeight: 0, restSec: 45 }
      ]
    }
  ];

  /* ==================== LAB BIOMARKER REFERENCE RANGES ==================== */
  const LAB_BIOMARKERS = [
    { id: 'lab_glucose', name: 'Fasting Glucose', unit: 'mg/dL', min: 70, max: 99, category: 'Metabolic' },
    { id: 'lab_hba1c', name: 'HbA1c', unit: '%', min: 4.0, max: 5.6, category: 'Metabolic' },
    { id: 'lab_vitd', name: 'Vitamin D (25-OH)', unit: 'ng/mL', min: 30, max: 100, category: 'Vitamins' },
    { id: 'lab_b12', name: 'Vitamin B12', unit: 'pg/mL', min: 300, max: 900, category: 'Vitamins' },
    { id: 'lab_ferritin', name: 'Ferritin', unit: 'ng/mL', min: 30, max: 150, category: 'Iron' },
    { id: 'lab_iron', name: 'Serum Iron', unit: 'µg/dL', min: 60, max: 170, category: 'Iron' },
    { id: 'lab_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', min: 0, max: 100, category: 'Lipids' },
    { id: 'lab_hdl', name: 'HDL Cholesterol', unit: 'mg/dL', min: 50, max: 120, category: 'Lipids' },
    { id: 'lab_trig', name: 'Triglycerides', unit: 'mg/dL', min: 0, max: 150, category: 'Lipids' },
    { id: 'lab_tsh', name: 'TSH (Thyroid)', unit: 'mIU/L', min: 0.4, max: 4.0, category: 'Thyroid' },
    { id: 'lab_crp', name: 'hs-CRP', unit: 'mg/L', min: 0, max: 1.0, category: 'Inflammation' },
    { id: 'lab_hgb', name: 'Hemoglobin', unit: 'g/dL', min: 12.0, max: 16.5, category: 'CBC' }
  ];

  /* ==================== FASTING PRESETS & STAGES ==================== */
  const FASTING_PRESETS = [
    { id: '14_10', label: '14:10 Gentle', hours: 14 },
    { id: '16_8', label: '16:8 Classic', hours: 16 },
    { id: '18_6', label: '18:6 Deep', hours: 18 },
    { id: '20_4', label: '20:4 Warrior', hours: 20 },
    { id: '24_0', label: '24h Reset', hours: 24 }
  ];

  const FASTING_STAGES = [
    { minHours: 0, name: 'Digesting / Fed', color: 'var(--text-muted)', desc: 'Blood sugar & insulin stabilizing after your last meal.' },
    { minHours: 4, name: 'Post-Absorptive', color: 'var(--cyan)', desc: 'Insulin drops; body begins tapping liver glycogen stores.' },
    { minHours: 12, name: 'Fat-Burning Shift', color: 'var(--mint)', desc: 'Glycogen depletes; lipolysis & fat oxidation accelerate.' },
    { minHours: 16, name: 'Light Ketosis', color: 'var(--violet)', desc: 'Ketone production rises; cellular cleanup signals ramp up.' },
    { minHours: 20, name: 'Deep Autophagy Zone', color: 'var(--gold)', desc: 'Elevated autophagy & metabolic resilience window.' }
  ];

  /* ==================== MOODS, CYCLE SYMPTOMS & QUOTES ==================== */
  const MOOD_OPTIONS = [
    { id: 'radiant', label: 'Radiant', emoji: '✨' },
    { id: 'focused', label: 'Focused', emoji: '⚡' },
    { id: 'calm', label: 'Calm', emoji: '🌙' },
    { id: 'tired', label: 'Tired', emoji: '☁️' },
    { id: 'stressed', label: 'Stressed', emoji: '🌀' },
    { id: 'sore', label: 'Sore', emoji: '🔥' }
  ];

  const CYCLE_SYMPTOMS = [
    'Cramps', 'Fatigue', 'Headache', 'Bloating', 'Cravings',
    'Mood Swings', 'Tender', 'Clear Skin', 'High Energy', 'Insomnia', 'Backache'
  ];

  const SENSHI_QUOTES = [
    '“Relax—you’re already the strongest in this room. Let’s just make the silhouette match.”',
    '“Six Eyes don’t miss a single gram or a single rep. Keep stacking clean days.”',
    '“Hydrate, hit your protein floor, and let Special Grade consistency do the work.”',
    '“Slow down that tempo. Anyone can rush—real Limitless energy stays composed.”',
    '“You showed up even on a low-energy day? That’s how real momentum is built.”',
    '“Domain Expansion: Quiet Discipline. Log the meal, finish the set, shatter this week’s boss.”'
  ];

  /* ==================== SENSEI PERSONA VOICE LINES ==================== */
  const SENSEI_VOICES = {
    velvet: {
      id: 'velvet',
      name: 'Limitless',
      badge: 'Six Eyes · Limitless',
      greeting: '“Back already? Good. Let’s see how effortlessly sharp we’re making today.”',
      general: [
        '“Relax—you’re already the strongest in this room. Let’s just make the silhouette match.”',
        '“Six Eyes don’t miss a single gram or a single rep. Keep impressing me, Senshi.”',
        '“Unclench your jaw, drop your shoulders, drink your water. Poise is half the power.”',
        '“Careful… keeping a streak this clean is seriously unfair to everyone else.”',
        '“Slow, controlled, unbothered. Real Special Grade energy never rushes a rep.”',
        '“Hit your protein floor first, then do whatever you want with the rest of your calories.”',
        '“You don’t need a perfect day—you just need one clean win right now.”',
        '“Low energy isn’t an excuse to vanish; it’s a chance to show how clean your baseline is.”',
        '“Every glass of water and every tracked meal chips another crack into this week’s boss.”',
        '“Eight hours of sleep is basically Reverse Cursed Technique. Don’t skimp on recovery.”',
        '“Look at your consistency stacking up quietly. That’s how transformations actually happen.”',
        '“Pause at the top of the rep for two calm seconds—control beats momentum every time.”',
        '“Check your posture right now. Crown tall, ribs soft, aura completely untouchable.”',
        '“Fiber, protein, hydration—three quiet habits that make everything else look effortless.”',
        '“Don’t overthink the whole week. Win this next meal, win this next set.”',
        '“You logged in even when today got busy? Respect. Most people fold way before here.”',
        '“Smooth tempo, steady breath, zero panic. Let everyone else wonder how you stay so composed.”',
        '“If a craving hits late tonight, pair it with protein and zero guilt. Balance wins long-term.”',
        '“Your future self is already thanking you for the habits you’re locking in tonight.”',
        '“Treat your body like a Special Grade vessel—fuel it well, train it smart, let it rest.”',
        '“One ten-minute walk or three clean sets still counts. Never underestimate momentum.”',
        '“Numbers are just data, not judgment. Read the trend, adjust calmly, keep moving.”',
        '“Hydration check: take four big sips right now before you scroll another inch.”',
        '“Domain Expansion: Quiet Discipline. Show up cleanly today and claim your reward.”'
      ],
      lowProtein: '“Still short on protein today—grab 30g+ cleanly and watch your recovery jump.”',
      proteinHit: '“Protein target locked in. That’s Special Grade discipline right there.”',
      lowWater: '“Hydration is falling behind pace. Grab 500 ml right now while you’re thinking about it.”',
      workoutDone: '“Post-workout glow looks sharp on you. That weekly boss didn’t stand a chance.”',
      fastingActive: '“Holding your fasting window this smoothly? Quiet restraint really suits you.”',
      bossLowHp: '“Look at that weekly curse trembling—one more clean habit and its domain shatters.”',
      bossDefeated: '“Exorcised in pure starlight. Watching you win never gets old—go claim your bounty.”'
    },
    tease: {
      id: 'tease',
      name: 'Playful',
      badge: 'Sharp & Confident',
      greeting: '“Alright, prodigy—show me what we’re working with today.”',
      general: [
        '“Wait, you thought a little fatigue was going to stop you? Not a chance. Let’s move.”',
        '“Half-assing isn’t really our brand, is it? Give me one clean win right now.”',
        '“Look at those macros lining up. Almost as sharp as me—almost.”',
        '“Drink your water before I revoke your Special Grade license.”',
        '“Ten minutes of movement beats zero minutes of overthinking. Pick a routine and go.”',
        '“You’re one high-protein meal away from turning today into a highlight reel.”',
        '“Posture check! Sit tall like you actually own the leaderboard.”',
        '“Skip the all-or-nothing mindset—stack two solid habits and call it a victory.”',
        '“The weekly boss is laughing right now. Go drop 220 DMG on its head.”',
        '“Sleep is free performance enhancement. Go to bed on time tonight, prodigy.”',
        '“Log the snack too—data works best when you don’t hide the plot twists.”',
        '“That consistency streak is starting to look dangerously impressive.”',
        '“Grab a glass of water, stretch your shoulders, and reset your focus.”',
        '“Easy reps build confidence; controlled reps build strength. Lock in.”'
      ],
      lowProtein: '“Protein’s lagging behind. Don’t make me lecture you—grab a shake or yogurt bowl.”',
      proteinHit: '“Boom. Protein locked in. Zero notes.”',
      lowWater: '“Go chug a glass of water. Yes, right now.”',
      workoutDone: '“Clean session! That boss HP bar is hurting.”',
      fastingActive: '“Fasting timer ticking like clockwork. Easy work.”',
      bossLowHp: '“Finish it! One more hit and it’s stardust.”',
      bossDefeated: '“Total blowout victory. You made that look way too easy.”'
    },
    calm: {
      id: 'calm',
      name: 'Calm Tactical',
      badge: 'Focused & Grounded',
      greeting: '“Steady focus, clear data. Let’s make today’s inputs count.”',
      general: [
        '“Small consistent inputs compound faster than sporadic intensity.”',
        '“Protect your sleep, hit your protein floor, and let the trend line do the talking.”',
        '“Every logged meal and rep sharpens your self-awareness.”',
        '“Aim for 80% consistency across the month rather than 100% perfection for three days.”',
        '“Hydration and electrolytes support both training output and afternoon focus.”',
        '“Prioritize clean technique and controlled eccentrics over rushing through sets.”',
        '“Review your 14-day averages rather than reacting to a single day’s scale fluctuation.”',
        '“Pair carbohydrates around training windows and protein evenly across meals.”',
        '“A short recovery walk or mobility session keeps momentum alive on rest days.”',
        '“Consistent bedtimes improve appetite regulation, mood, and workout recovery.”',
        '“Track objectively without judgment—awareness alone drives better choices.”',
        '“Anchor one easy habit right now: water, meds, or planning your next meal.”'
      ],
      lowProtein: '“You still have room to close your protein target cleanly today.”',
      proteinHit: '“Daily protein goal met — strong recovery foundation.”',
      lowWater: '“Hydration is below pace; a 500 ml glass will bring you back on track.”',
      workoutDone: '“Solid training session logged. Prioritize electrolytes and rest.”',
      fastingActive: '“Fasting window progressing smoothly.”',
      bossLowHp: '“Weekly milestone boss is nearly cleared—stay consistent.”',
      bossDefeated: '“Weekly boss cleared! Great consistency across your habits.”'
    }
  };

  /* ==================== WEEKLY BOSS ROSTER (WITH ARTWORK) ==================== */
  const WEEKLY_BOSSES = [
    {
      id: 'boss_slump',
      name: 'Slump-Grade Cursed Phantom',
      grade: 'Grade 1 Curse',
      element: 'Gravity & Inertia',
      maxHp: 1100,
      rewardYen: 300,
      image: 'assets/boss-slump.jpg',
      taunt: '“Why train or cook when scrolling on the couch feels so easy?”',
      senseiQuip: '“Ugh, an inertia curse? Boring. Hit two sessions and your protein floor and I’ll let you vaporize it yourself.”',
      defeatLine: 'Hollow Purple Finisher! Posture tall, energy electric, curse reduced to glittering dust.'
    },
    {
      id: 'boss_eclipse',
      name: 'Eclipse Void-Wraith',
      grade: 'Semi-Special Grade',
      element: 'Lunar Cravings & Drift',
      maxHp: 1250,
      rewardYen: 350,
      image: 'assets/boss-eclipse.jpg',
      taunt: '“Skip your water, stay up too late, forget your macros just once…”',
      senseiQuip: '“Look at it hiding behind an eclipse. Keep your hydration and sleep sharp—it hates when you glow.”',
      defeatLine: 'Moonlight Prism Shatter! Your consistency just turned its shadow realm into stardust.'
    },
    {
      id: 'boss_chimera',
      name: 'Celestial Spiral Chimera',
      grade: 'Special Grade Trial',
      element: 'Starlight Chaos',
      maxHp: 1450,
      rewardYen: 450,
      image: 'assets/boss-chimera.jpg',
      taunt: '“Let’s see if your discipline survives a full Special Grade domain.”',
      senseiQuip: '“Now this one’s actually fun. Combine workouts, clean fuel, and recovery—show it why you’re untouchable.”',
      defeatLine: 'Absolute Special Grade Triumph! Even Six Eyes had to smirk at how effortlessly you cleared that.'
    }
  ];

  /* ==================== STARTER CHARACTER INSPIRATIONS & REMINDERS ==================== */
  const STARTER_INSPIRATIONS = [
    {
      id: 'inspo_sensei',
      name: 'Six-Eyes Mentor',
      archetype: 'Effortless Confidence · Limitless',
      image: 'assets/coach-sensei.jpg',
      reminder: 'Move like you’re already the strongest in the room—calm breath, sharp focus, zero rushing.',
      cue: 'Pre-Workout & Posture Check',
      pinned: true
    },
    {
      id: 'inspo_senshi',
      name: 'Starlight Guardian (Senshi Vibe)',
      archetype: 'Grace · Poise · Luminous Energy',
      image: 'assets/inspo-senshi.jpg',
      reminder: 'Hydrate, nourish with high-protein fuel, and protect your sleep like it’s your transformation ritual.',
      cue: 'Morning & Evening Glow-Up',
      pinned: false
    }
  ];

  /* ==================== REWARD SHOP ITEMS ==================== */
  const STARTER_REWARDS = [
    { id: 'rew_matcha', name: 'Specialty Iced Matcha / Latte Run', cost: 250, icon: '🍵', note: 'Earned with pure consistency.' },
    { id: 'rew_anime', name: 'Guilt-Free 2-Episode Anime Binge', cost: 200, icon: '✨', note: 'Cozy recovery session.' },
    { id: 'rew_spa', name: 'Celestial Skincare & Sheet Mask Night', cost: 350, icon: '🌙', note: 'Full Special Grade glow-up ritual.' },
    { id: 'rew_boba', name: 'Boba or Artisanal Bakery Treat', cost: 400, icon: '🧋', note: 'Savor every bite—zero guilt.' },
    { id: 'rew_splurge', name: 'New Activewear / Beauty Upgrade ($25)', cost: 900, icon: '💎', note: 'Real-life trophy unlocked by boss clears.' }
  ];

  /* ==================== MILESTONE ONE-LINER EVENTS & STARTERS ==================== */
  const ONE_LINER_EVENTS = [
    { id: 'workout_complete', label: 'Workout Complete', icon: '⚡', color: 'cyan' },
    { id: 'boss_defeated', label: 'Boss Defeated', icon: '⚔', color: 'crimson' },
    { id: 'complete_day', label: 'Complete Day', icon: '🌟', color: 'gold' },
    { id: 'protein_hit', label: 'Protein Goal Hit', icon: '🥩', color: 'mint' },
    { id: 'water_hit', label: 'Hydration Goal', icon: '💧', color: 'cyan' },
    { id: 'fast_complete', label: 'Fast Completed', icon: '🌙', color: 'violet' },
    { id: 'meds_all_done', label: 'All Meds Taken', icon: '💊', color: 'mint' },
    { id: 'hype', label: 'Anytime Hype', icon: '✦', color: 'violet' }
  ];

  const STARTER_ONE_LINERS = [
    // ⚡ Workout Complete
    { id: 'ol_v2_wk_1', event: 'workout_complete', text: "[bouncy, amused] Look at you—actually finished the set without negotiating with me. Good. Now don't waste the pump." },
    { id: 'ol_v2_wk_2', event: 'workout_complete', text: "[low, breathy, close] Oh, you thought I wasn't watching that last rep? Cute. Clean form. Come claim your rest." },
    // ⚔ Boss Defeated
    { id: 'ol_v2_boss_1', event: 'boss_defeated', text: "[bright, teasing] Oh, that was the threat? Honestly, I expected more drama from you—and from them." },
    { id: 'ol_v2_boss_2', event: 'boss_defeated', text: "[cold, controlled] Target's down. Don't celebrate yet; keep your guard up until the timer hits zero." },
    // 🌟 Complete Day
    { id: 'ol_v2_day_1', event: 'complete_day', text: "[warm mentor, smiling] Every box ticked, zero excuses. You're making this look dangerously easy." },
    { id: 'ol_v2_day_2', event: 'complete_day', text: "[low, sensual, unhurried] Full sweep. You know how good it feels to earn the night—so actually enjoy it." },
    // 🥩 Protein Goal Hit
    { id: 'ol_v2_pro_1', event: 'protein_hit', text: "[cocky, inside-joke] Numbers don't lie, and neither did that scale. Tissue's got what it needs to rebuild." },
    { id: 'ol_v2_pro_2', event: 'protein_hit', text: "[coach, grounded] Fuel's in. Now give your body a reason to use it." },
    // 💧 Hydration Goal
    { id: 'ol_v2_wat_1', event: 'water_hit', text: "[laid-back, teasing] Look who remembered to drink something besides spite. Keep that streak breathing." },
    { id: 'ol_v2_wat_2', event: 'water_hit', text: "[quiet, close] Clear and steady. Good—stay sharp for me." },
    // 🌙 Fast Completed
    { id: 'ol_v2_fast_1', event: 'fast_complete', text: "[low, breathy, deadly serious] Discipline held through the quiet hours. That's the part nobody else sees." },
    { id: 'ol_v2_fast_2', event: 'fast_complete', text: "[bright, amused] You survived the clock. Breakfast—or your next move—is yours." },
    // 💊 All Meds Taken
    { id: 'ol_v2_med_1', event: 'meds_all_done', text: "[warm, assured] Handled like a pro. No drama, no skipped steps." },
    { id: 'ol_v2_med_2', event: 'meds_all_done', text: "[low, intimate] Good. Everything in its right place—now let's get back to work." },
    // ✦ Anytime Hype
    { id: 'ol_v2_hype_1', event: 'hype', text: "[whimsical, chaotic] Hey. Blink twice if you're stalling, or just move—I've got all evening." },
    { id: 'ol_v2_hype_2', event: 'hype', text: "[cocky, mentor] You already know the answer; you just want to hear me say you can do it. Fine. Do it." }
  ];

  global.SPARKY_CATALOG = {
    FOODS_DB,
    STARTER_RECIPES,
    EXERCISES_DB,
    STARTER_ROUTINES,
    LAB_BIOMARKERS,
    FASTING_PRESETS,
    FASTING_STAGES,
    MOOD_OPTIONS,
    CYCLE_SYMPTOMS,
    SENSHI_QUOTES,
    SENSEI_VOICES,
    WEEKLY_BOSSES,
    STARTER_INSPIRATIONS,
    STARTER_REWARDS,
    ONE_LINER_EVENTS,
    STARTER_ONE_LINERS
  };
})(window);

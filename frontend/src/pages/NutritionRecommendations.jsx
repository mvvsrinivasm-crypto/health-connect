import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Apple, HeartPulse, Activity, ShieldAlert, CheckCircle2, AlertTriangle, 
  Search, Sparkles, Utensils, Flame, ShieldCheck, Info, Calendar, Filter, 
  Scale, ChefHat, Target, Sliders, Sun, Coffee, Moon, Clock, Dumbbell, 
  ChevronDown, ChevronRight, X, Droplet, Heart, Thermometer, Stethoscope, 
  ArrowRight, Compass, Check, AlertCircle, RefreshCw
} from 'lucide-react';
import { getNutritionRecommendations } from '../api/nutrition';
import { getMyHealthRecords } from '../api/health_records';
import SkeletonLoader from '../components/SkeletonLoader';
import { useToast } from '../components/Toast';

// ── Master Recommended Foods Dataset ──────────────────────────────────────────
const MASTER_RECOMMENDED_FOODS = [
  {
    id: 1,
    name: 'Oats (Rolled)',
    category: 'Grains & Cereals',
    gi_index: 'Low',
    description: 'Rich in beta-glucan soluble fiber. Helps lower cholesterol and control blood sugar.',
    calories_per_100g: 389,
    protein_g: 16.9,
    carbs_g: 66.3,
    fats_g: 6.9,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 2,
    name: 'Spinach & Leafy Greens',
    category: 'Vegetables',
    gi_index: 'Low',
    description: 'Packed with nitrates and potassium which may support healthy blood pressure.',
    calories_per_100g: 23,
    protein_g: 2.9,
    carbs_g: 3.6,
    fats_g: 0.4,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 3,
    name: 'Moong Dal (Yellow Lentils)',
    category: 'Legumes & Pulses',
    gi_index: 'Low',
    description: 'High-protein legume suitable for balanced meals with easy digestibility.',
    calories_per_100g: 347,
    protein_g: 24.0,
    carbs_g: 63.0,
    fats_g: 1.2,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 4,
    name: 'Almonds (Unsalted)',
    category: 'Nuts & Seeds',
    gi_index: 'Low',
    description: 'Rich in heart-healthy monounsaturated fats, vitamin E, and magnesium.',
    calories_per_100g: 579,
    protein_g: 21.2,
    carbs_g: 21.6,
    fats_g: 49.9,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 5,
    name: 'Greek Yogurt (Plain)',
    category: 'Dairy',
    gi_index: 'Low',
    description: 'Protein-rich dairy option with gut-friendly probiotics that support satiety.',
    calories_per_100g: 59,
    protein_g: 10.0,
    carbs_g: 3.6,
    fats_g: 0.4,
    diet_type: ['veg', 'non_veg', 'eggetarian']
  },
  {
    id: 6,
    name: 'Garlic',
    category: 'Herbs & Spices',
    gi_index: 'Low',
    description: 'Contains allicin, an active compound that supports cardiovascular wellness.',
    calories_per_100g: 149,
    protein_g: 6.4,
    carbs_g: 33.1,
    fats_g: 0.5,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 7,
    name: 'Chickpeas (Chana)',
    category: 'Legumes & Pulses',
    gi_index: 'Low',
    description: 'Complex-carbohydrate and plant protein-rich legume supporting sustained energy.',
    calories_per_100g: 364,
    protein_g: 19.0,
    carbs_g: 61.0,
    fats_g: 6.0,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 8,
    name: 'Flaxseeds (Ground)',
    category: 'Nuts & Seeds',
    gi_index: 'Low',
    description: 'Prime plant source of alpha-linolenic acid (Omega-3) and dietary lignans.',
    calories_per_100g: 534,
    protein_g: 18.3,
    carbs_g: 28.9,
    fats_g: 42.2,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 9,
    name: 'Apples',
    category: 'Fruits',
    gi_index: 'Low',
    description: 'Provides soluble dietary fiber including pectin for steady glucose absorption.',
    calories_per_100g: 52,
    protein_g: 0.3,
    carbs_g: 13.8,
    fats_g: 0.2,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  },
  {
    id: 10,
    name: 'Fresh Paneer',
    category: 'Dairy',
    gi_index: 'Low',
    description: 'Protein and calcium-rich fresh vegetarian curd cheese with low carbohydrate content.',
    calories_per_100g: 265,
    protein_g: 18.0,
    carbs_g: 3.2,
    fats_g: 20.8,
    diet_type: ['veg', 'non_veg', 'eggetarian']
  },
  {
    id: 11,
    name: 'Tofu (Firm)',
    category: 'Plant Protein',
    gi_index: 'Low',
    description: 'Complete plant protein made from organic soybeans, low in saturated fat.',
    calories_per_100g: 144,
    protein_g: 15.0,
    carbs_g: 3.9,
    fats_g: 8.0,
    diet_type: ['veg', 'non_veg', 'vegan', 'eggetarian']
  }
];

// ── Master Restricted Foods Dataset ───────────────────────────────────────────
const MASTER_RESTRICTED_FOODS = [
  {
    id: 101,
    name: 'Carbonated Soft Drinks & Soda',
    category: 'Sugary Beverages',
    guidance: 'Avoid when recommended',
    risk_reason: 'High in liquid fructose which spikes blood sugar and triggers liver fat deposition without providing satiety.',
    calories: '140 kcal / can'
  },
  {
    id: 102,
    name: 'Commercial Potato Chips & Crisps',
    category: 'High-Sodium Foods',
    guidance: 'Limit',
    risk_reason: 'Elevated sodium and oxidized trans-fats that impair arterial elasticity and elevate resting blood pressure.',
    calories: '536 kcal / 100g'
  },
  {
    id: 103,
    name: 'Deep Fried Samosas & Pakoras',
    category: 'Deep Fried Foods',
    guidance: 'Reduce',
    risk_reason: 'High caloric density and reused frying oil lipids that promote systemic inflammation and arterial plaque.',
    calories: '308 kcal / piece'
  },
  {
    id: 104,
    name: 'Refined White Flour (Maida) Pastries',
    category: 'Refined Carbohydrates',
    guidance: 'Limit',
    risk_reason: 'Stripped of fiber, causing rapid postprandial glucose surges and elevated insulin demands.',
    calories: '410 kcal / serving'
  },
  {
    id: 105,
    name: 'Commercial Candy & Milk Chocolate',
    category: 'High Sugar',
    guidance: 'Avoid when recommended',
    risk_reason: 'Concentrated sucrose and saturated dairy fats which compromise metabolic flexibility.',
    calories: '535 kcal / 100g'
  },
  {
    id: 106,
    name: 'Processed Sausages & Cured Meats',
    category: 'Processed Foods',
    guidance: 'Reduce',
    risk_reason: 'Contain sodium nitrates and excess saturated fats associated with cardiovascular stress.',
    calories: '346 kcal / 100g'
  }
];

// ── Master 7-Meal Clinical Schedules per Diet & Goal ─────────────────────────
const SEVEN_MEAL_PLANS = {
  veg: {
    weight_loss: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Lemon Water with Soaked Chia', desc: '1 glass warm water with half fresh lemon juice and 1 tsp soaked chia seeds to stimulate digestive enzymes.', kcal: 45, p: 1.5, c: 5, f: 2.5 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Rolled Oats Porridge with Greek Yogurt & Apple', desc: '1 cup rolled oats cooked in water, folded into 100g non-fat Greek yogurt, topped with sliced apple and cinnamon.', kcal: 340, p: 16, c: 54, f: 6 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Soaked Almonds & Green Tea', desc: '6 soaked almonds with skin removed alongside 1 cup unsweetened antioxidant-rich green tea.', kcal: 95, p: 3.5, c: 3, f: 8 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Yellow Moong Dal, Steamed Spinach & Multigrain Roti', desc: '1 large bowl yellow moong dal, 1 bowl steamed garlic palak, 2 multigrain rotis, and fresh cucumber slices.', kcal: 430, p: 21, c: 68, f: 7 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Dry Roasted Makhana & Sprouts', desc: '1 cup black-pepper roasted fox nuts (makhana) with 3 tbsp steamed moong sprouts.', kcal: 130, p: 5, c: 22, f: 2 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Sautéed Tofu with Broccoli & Vegetable Broth', desc: '150g firm tofu cubes pan-seared with broccoli, zucchini, bell peppers, and 1 bowl clear vegetable broth.', kcal: 360, p: 24, c: 18, f: 16 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Chamomile Herbal Infusion', desc: 'Calming chamomile or peppermint tea without added sugars for restorative sleep.', kcal: 10, p: 0, c: 2, f: 0 }
    ],
    maintenance: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Fenugreek (Methi) Water', desc: 'Methi seeds infused overnight in warm water to support gut balance and insulin sensitivity.', kcal: 25, p: 1, c: 4, f: 0.5 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Paneer & Sprouted Moong Poha', desc: '1.5 cups flattened rice cooked with turmeric, green peas, carrots, and 60g diced fresh paneer.', kcal: 390, p: 18, c: 56, f: 12 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Greek Yogurt with Fresh Berries', desc: '150g plain Greek yogurt with blueberries and 1 tsp raw flaxseed powder.', kcal: 150, p: 12, c: 16, f: 3.5 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Rajma / Chana Masala with Brown Rice & Curd', desc: '1 bowl slow-cooked kidney beans, 1 cup cooked brown rice, garden salad, and 1 bowl fresh curd.', kcal: 510, p: 23, c: 78, f: 11 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Mixed Nuts & Herbal Tea', desc: 'Handful of unsalted almonds, walnuts, and pumpkin seeds with cardamom tea.', kcal: 180, p: 6, c: 8, f: 15 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Moong Dal Khichdi & Mixed Vegetable Sabzi', desc: '1 bowl wholesome dal khichdi finished with 1 tsp cold-pressed ghee and green beans sabzi.', kcal: 450, p: 18, c: 68, f: 11 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Golden Turmeric Almond Milk', desc: '1 small cup warm almond milk with pure turmeric and black pepper for cellular recovery.', kcal: 65, p: 2, c: 6, f: 3.5 }
    ],
    weight_gain: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Banana & Soaked Dry Fruits', desc: '1 ripe banana + 8 soaked almonds and 2 dried figs (anjeer).', kcal: 180, p: 4, c: 38, f: 4 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Nutty Peanut Butter Oats & Paneer Toast', desc: 'Oats bowl with 2 tbsp peanut butter, chia seeds, and milk + 2 whole wheat paneer toasts.', kcal: 620, p: 28, c: 80, f: 22 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Greek Yogurt Smoothie with Walnuts', desc: 'Blended Greek yogurt with seasonal mango/banana and crushed walnuts.', kcal: 280, p: 14, c: 34, f: 10 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Paneer Makhani, Dal Tadka, 3 Rotis & Rice', desc: '150g paneer in light gravy, 1 bowl yellow dal, 3 rotis with ghee, 1 cup steamed rice, and curd.', kcal: 780, p: 34, c: 96, f: 28 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Roasted Chickpeas & Banana Shake', desc: '1 bowl roasted chana alongside fresh banana-milk shake.', kcal: 320, p: 14, c: 54, f: 6 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Tofu Vegetable Pulao with Dal Fry', desc: '1.5 cups aromatic vegetable pulao with 120g sautéed tofu and 1 bowl thick dal fry.', kcal: 580, p: 28, c: 76, f: 17 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Full Cream Milk with Ashwagandha & Nutmeg', desc: '1 cup warm milk with nutmeg for deep sleep and anabolic regeneration.', kcal: 160, p: 8, c: 12, f: 9 }
    ]
  },
  non_veg: {
    weight_loss: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Apple Cider Vinegar & Cinnamon Water', desc: '1 glass warm water with 1 tbsp raw apple cider vinegar and a dash of cinnamon.', kcal: 20, p: 0.2, c: 3, f: 0 },
      { time: '08:30 AM', meal: 'Breakfast', title: '3 Egg Whites + 1 Whole Egg Scramble with Spinach', desc: 'Soft scramble with spinach, tomatoes, and mushrooms + 1 slice toasted sourdough bread.', kcal: 310, p: 26, c: 16, f: 12 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Sliced Cucumber with Boiled Egg', desc: '1 hard-boiled egg seasoned with black pepper and fresh cucumber slices.', kcal: 90, p: 7, c: 2, f: 6 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Grilled Herb Chicken Breast with Quinoa & Steamed Greens', desc: '160g chicken breast marinated in herbs, 1/2 cup quinoa, and steamed broccoli & carrots.', kcal: 440, p: 46, c: 30, f: 11 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Boiled Egg White Salad & Green Tea', desc: '2 chopped egg whites with lime juice, pepper, and 1 cup antioxidant green tea.', kcal: 75, p: 8, c: 2, f: 2 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Pan-Seared Fish Fillet with Asparagus & Veg Broth', desc: '160g white fish / salmon pan-seared in cold-pressed olive oil with asparagus.', kcal: 360, p: 38, c: 8, f: 16 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Chamomile or Ginger Infusion', desc: 'Digestive herbal infusion without milk or sugar.', kcal: 10, p: 0, c: 2, f: 0 }
    ],
    maintenance: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Lemon Chia Infusion', desc: 'Warm water with lemon and hydrated chia seeds for hydration balance.', kcal: 40, p: 1.5, c: 4, f: 2 },
      { time: '08:30 AM', meal: 'Breakfast', title: '2 Poached Eggs on Avocado Toast', desc: '2 farm eggs over 2 slices whole wheat sourdough with 1/4 ripe avocado and microgreens.', kcal: 410, p: 20, c: 34, f: 18 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Greek Yogurt & Mixed Walnuts', desc: '150g Greek yogurt with 4 walnut halves and honey drizzle.', kcal: 160, p: 12, c: 12, f: 7 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Homestyle Chicken Curry with 2 Rotis & Rice', desc: '150g lean chicken breast curry, 2 multigrain rotis, 1/2 cup brown rice, and onion salad.', kcal: 540, p: 42, c: 56, f: 14 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Chicken Tikka Skewers & Mint Chutney', desc: '100g tandoori chicken tikka with homemade mint-coriander yogurt chutney.', kcal: 180, p: 22, c: 6, f: 5 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Grilled Salmon with Sweet Potato Mash & Greens', desc: '150g salmon fillet with 1/2 cup sweet potato mash and sautéed green beans.', kcal: 470, p: 36, c: 36, f: 17 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Spiced Almond Milk', desc: 'Warm unsweetened almond milk with a pinch of cardamom and nutmeg.', kcal: 50, p: 1.5, c: 4, f: 3 }
    ],
    weight_gain: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Dry Fruits & Banana', desc: '1 banana with 6 almonds, 2 walnuts, and 2 dates.', kcal: 220, p: 4, c: 44, f: 6 },
      { time: '08:30 AM', meal: 'Breakfast', title: '4 Egg Omelette with Cheddar & 2 Whole Wheat Toasts', desc: '3 whole eggs + 1 white with cheddar cheese, sautéed mushrooms, and 2 buttered toasts.', kcal: 590, p: 36, c: 38, f: 28 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Whey Protein Smoothie with Peanut Butter', desc: '1 scoop whey protein blended with milk, 1 banana, and 1 tbsp peanut butter.', kcal: 360, p: 32, c: 34, f: 11 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Chicken Breast Curry (200g), Rice, 3 Rotis & Curd', desc: '200g tender chicken curry, 1.5 cups steamed rice, 3 rotis with ghee, and 1 bowl curd.', kcal: 830, p: 58, c: 92, f: 24 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Boiled Egg Sandwich & Milkshake', desc: '2 boiled egg sandwich with whole wheat bread and fresh mango/banana shake.', kcal: 390, p: 21, c: 52, f: 12 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Grilled Salmon / Mutton Chops with Brown Rice', desc: '200g grilled salmon with 1 cup brown rice and stir-fried vegetables.', kcal: 650, p: 48, c: 54, f: 24 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Milk with Pure Honey', desc: '1 glass warm milk with 1 tsp raw honey.', kcal: 170, p: 8, c: 18, f: 7 }
    ]
  },
  vegan: {
    weight_loss: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Lemon Water with Soaked Chia', desc: 'Hydrating morning detox with lemon juice and soaked chia seeds.', kcal: 45, p: 1.5, c: 5, f: 2.5 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Tofu Scramble with Spinach & Whole Grain Toast', desc: '150g crumbled firm tofu scrambled with turmeric, onions, spinach, and 1 slice toast.', kcal: 320, p: 22, c: 26, f: 13 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Crispy Roasted Pumpkin Seeds & Apple', desc: '1 medium apple with 2 tbsp dry roasted pumpkin seeds.', kcal: 140, p: 5, c: 22, f: 5 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Chickpea & Quinoa Buddha Bowl', desc: '1 bowl cooked chickpeas, 1/2 cup cooked quinoa, avocado slices, and tahini lemon dressing.', kcal: 450, p: 20, c: 66, f: 12 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Hummus with Fresh Carrot & Cucumber Sticks', desc: '3 tbsp homemade chickpea hummus with raw vegetable crudités.', kcal: 140, p: 5, c: 16, f: 7 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Spicy Lentil & Sweet Potato Soup with Green Salad', desc: 'Hearty red lentil and vegetable stew served with a crisp green salad.', kcal: 360, p: 19, c: 62, f: 5 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Chamomile Blossom Infusion', desc: 'Zero calorie pure chamomile tea for restful sleep.', kcal: 5, p: 0, c: 1, f: 0 }
    ],
    maintenance: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Ginger Mint Water', desc: 'Fresh crushed ginger and mint leaves steeped in warm water.', kcal: 15, p: 0.5, c: 3, f: 0 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Chia Seed & Soy Milk Pudding with Blueberries', desc: 'Chia seeds soaked in unsweetened soy milk topped with fresh blueberries & almonds.', kcal: 360, p: 16, c: 38, f: 16 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Roasted Edamame & Green Tea', desc: '1/2 cup dry-roasted edamame beans rich in complete plant protein.', kcal: 150, p: 14, c: 10, f: 5 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Tofu Brown Rice Biryani with Cucumber Salad', desc: '1.5 cups aromatic soya and tofu biryani cooked with whole spices and lemon salad.', kcal: 520, p: 26, c: 78, f: 13 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Guacamole with Baked Whole Grain Chips', desc: 'Fresh avocado guacamole with baked multigrain lavash crackers.', kcal: 190, p: 4, c: 22, f: 11 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Black Bean & Mushroom Chilli with 2 Rotis', desc: 'Rich black bean chili with sautéed mushrooms, bell peppers, and 2 rotis.', kcal: 460, p: 22, c: 72, f: 8 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Almond Milk with Turmeric', desc: 'Unsweetened almond milk with turmeric and cinnamon.', kcal: 60, p: 1.5, c: 5, f: 3.5 }
    ],
    weight_gain: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Banana & Mixed Nuts Trail Mix', desc: '1 large banana with cashews, almonds, and dried cranberries.', kcal: 260, p: 6, c: 46, f: 8 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Peanut Butter Oatmeal Bowl with Chia & Hemp', desc: 'Rolled oats in soy milk with 2 tbsp peanut butter, hemp seeds, and sliced banana.', kcal: 610, p: 24, c: 84, f: 22 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Plant Protein Shake with Almond Butter', desc: 'Pea protein isolate blended with oat milk and 1 tbsp almond butter.', kcal: 320, p: 28, c: 24, f: 12 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Tempeh & Chickpea Curry with Brown Rice & 2 Rotis', desc: '150g marinated tempeh, chickpea curry, 1.5 cups brown rice, and avocado.', kcal: 780, p: 38, c: 98, f: 26 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Avocado Toast with Spiced Roasted Chickpeas', desc: '2 sourdough slices with smashed avocado and crunchy cumin chickpeas.', kcal: 350, p: 12, c: 42, f: 16 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Thick Lentil & Vegetable Stew with Baked Sweet Potato', desc: 'Hearty lentil stew with 1 large baked sweet potato drizzled in extra virgin olive oil.', kcal: 560, p: 24, c: 88, f: 14 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Soy Milk with Pure Vanilla & Maple', desc: '1 cup soy milk with pure vanilla extract and 1 tsp maple syrup.', kcal: 140, p: 8, c: 14, f: 5 }
    ]
  },
  eggetarian: {
    weight_loss: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Lemon Chia Infusion', desc: 'Hydrating warm water with lemon juice and soaked chia seeds.', kcal: 45, p: 1.5, c: 5, f: 2.5 },
      { time: '08:30 AM', meal: 'Breakfast', title: '2 Boiled Eggs + 1 Multigrain Toast & Spinach', desc: '2 whole hard-boiled eggs with black pepper and sautéed garlic spinach on toast.', kcal: 310, p: 20, c: 20, f: 14 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Green Apple & 5 Soaked Almonds', desc: '1 crisp green apple with soaked almonds.', kcal: 110, p: 3, c: 20, f: 4 },
      { time: '01:30 PM', meal: 'Lunch', title: '3 Egg White Curry with Moong Dal & 2 Rotis', desc: '3 egg whites in light tomato-onion gravy with 1 bowl moong dal and 2 rotis.', kcal: 440, p: 28, c: 58, f: 9 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Roasted Bengal Gram (Chana) & Green Tea', desc: '1/2 cup crunchy dry roasted chana with unsweetened green tea.', kcal: 130, p: 7, c: 20, f: 2.5 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Egg White Bhurji with Bell Peppers & Clear Veg Soup', desc: 'Scramble of 3 egg whites with onions, tomatoes, peppers, and clear broth.', kcal: 320, p: 22, c: 18, f: 10 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Chamomile Herbal Infusion', desc: 'Herbal tea for relaxation and restful metabolic rest.', kcal: 10, p: 0, c: 2, f: 0 }
    ],
    maintenance: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Warm Methi Seed Water', desc: 'Methi water to promote glycemic control and digestive balance.', kcal: 25, p: 1, c: 4, f: 0.5 },
      { time: '08:30 AM', meal: 'Breakfast', title: 'Vegetable Omelette with 2 Whole Wheat Toasts', desc: '2 whole eggs omelette with diced peppers, tomatoes, and mushrooms + 2 toasts.', kcal: 390, p: 22, c: 34, f: 16 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Greek Yogurt with Seasonal Berries', desc: '150g Greek yogurt with fresh berries and crushed flaxseeds.', kcal: 150, p: 12, c: 16, f: 4 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Egg Curry (2 Eggs) with Brown Rice & Dal', desc: '2 whole egg curry with 1/2 cup brown rice, 1 bowl dal, and cucumber raita.', kcal: 530, p: 28, c: 64, f: 16 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Boiled Sprouts & Egg Salad', desc: '1 boiled egg chopped with steamed sprouted moong, lemon, and chaat masala.', kcal: 180, p: 14, c: 18, f: 6 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Paneer & Egg White Stir-Fry with Multigrain Roti', desc: '80g fresh paneer + 2 egg whites stir-fried with vegetables + 2 rotis.', kcal: 460, p: 30, c: 46, f: 16 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Golden Turmeric Milk', desc: '1 cup warm milk with turmeric and black pepper.', kcal: 70, p: 3, c: 6, f: 3.5 }
    ],
    weight_gain: [
      { time: '06:30 AM', meal: 'Early Morning', title: 'Banana & Soaked Almonds Trail', desc: '1 ripe banana with 8 almonds and 2 dried figs.', kcal: 210, p: 4, c: 42, f: 5 },
      { time: '08:30 AM', meal: 'Breakfast', title: '4 Egg Omelette with Cheese & Peanut Butter Toast', desc: '3 whole eggs + 1 white with cheddar cheese, 2 toasts with peanut butter, and milk.', kcal: 640, p: 38, c: 50, f: 29 },
      { time: '11:00 AM', meal: 'Mid-Morning', title: 'Protein Shake with Banana & Oats', desc: '1 scoop whey protein blended with milk, 1/4 cup oats, and 1 banana.', kcal: 340, p: 32, c: 40, f: 5 },
      { time: '01:30 PM', meal: 'Lunch', title: 'Egg Curry (3 Eggs), Paneer Sabzi, 3 Rotis & Rice', desc: '3 egg curry, 100g paneer sabzi, 3 rotis with ghee, rice, and curd.', kcal: 810, p: 48, c: 88, f: 28 },
      { time: '05:00 PM', meal: 'Evening Snack', title: 'Egg Mayo Sandwich & Banana Shake', desc: 'Whole wheat egg salad sandwich alongside fresh banana shake.', kcal: 380, p: 18, c: 52, f: 12 },
      { time: '08:00 PM', meal: 'Dinner', title: 'Egg Biryani (3 Eggs) with Dal Tadka & Raita', desc: '1.5 cups egg biryani, 1 bowl dal tadka, and onion-tomato raita.', kcal: 620, p: 34, c: 78, f: 18 },
      { time: '10:00 PM', meal: 'Bedtime', title: 'Warm Full Cream Milk with Honey', desc: '1 cup full cream milk with 1 tsp raw honey.', kcal: 170, p: 8, c: 18, f: 7 }
    ]
  }
};

const NutritionRecommendations = () => {
  const [data, setData] = useState(null);
  const [healthRecords, setHealthRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [planGenerated, setPlanGenerated] = useState(true);

  // Modals state
  const [showRecommendedModal, setShowRecommendedModal] = useState(false);
  const [showRestrictedModal, setShowRestrictedModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { showToast } = useToast();

  // Personalization settings
  const [dietType, setDietType] = useState('veg');
  const [fitnessGoal, setFitnessGoal] = useState('weight_loss');
  const [activityLevel, setActivityLevel] = useState(1.375);
  const [selectedAllergies, setSelectedAllergies] = useState([]);
  const [selectedDislikes, setSelectedDislikes] = useState([]);

  // Form parameters
  const [userWeight, setUserWeight] = useState(65);
  const [userHeight, setUserHeight] = useState(170);
  const [userAge, setUserAge] = useState(28);
  const [userGender, setUserGender] = useState('male');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [nutritionRes, recordsRes] = await Promise.allSettled([
        getNutritionRecommendations(),
        getMyHealthRecords()
      ]);

      if (nutritionRes.status === 'fulfilled') {
        setData(nutritionRes.value);
        const vs = nutritionRes.value?.vitals_summary;
        if (vs) {
          if (vs.weight) setUserWeight(vs.weight);
          if (vs.height) setUserHeight(vs.height);
          if (vs.bmi_category === 'underweight') setFitnessGoal('weight_gain');
          else if (['overweight', 'obese'].includes(vs.bmi_category)) setFitnessGoal('weight_loss');
          else setFitnessGoal('maintenance');
        }
      }

      if (recordsRes.status === 'fulfilled' && Array.isArray(recordsRes.value)) {
        setHealthRecords(recordsRes.value);
        if (recordsRes.value.length > 0) {
          const latest = recordsRes.value[0];
          if (latest.weight_kg) setUserWeight(latest.weight_kg);
          if (latest.height_cm) setUserHeight(latest.height_cm);
        }
      }
    } catch (err) {
      setError('Failed to load nutrition and health record data.');
    } finally {
      setLoading(false);
    }
  };

  const latestHealthRecord = useMemo(() => {
    if (healthRecords && healthRecords.length > 0) return healthRecords[0];
    return null;
  }, [healthRecords]);

  const hasHealthRecords = Boolean(data?.has_records || latestHealthRecord);

  // Derived BMI
  const heightM = userHeight > 0 ? userHeight / 100 : 1.7;
  const liveBmi = userWeight > 0 && userHeight > 0 ? (userWeight / (heightM * heightM)).toFixed(1) : '22.0';

  let bmiBadgeColor = 'bg-[#E6F5F3] text-[#0F766E] border-[#CFE7DC]';
  let bmiCategoryLabel = 'Normal weight';
  if (parseFloat(liveBmi) < 18.5) {
    bmiBadgeColor = 'bg-[#FFF4E5] text-[#D97706] border-amber-200';
    bmiCategoryLabel = 'Underweight';
  } else if (parseFloat(liveBmi) >= 25 && parseFloat(liveBmi) < 30) {
    bmiBadgeColor = 'bg-[#FFF4E5] text-[#D97706] border-amber-200';
    bmiCategoryLabel = 'Overweight';
  } else if (parseFloat(liveBmi) >= 30) {
    bmiBadgeColor = 'bg-[#FDECEC] text-[#DC4C4C] border-rose-200';
    bmiCategoryLabel = 'Obese';
  }

  // BMR & TDEE Calculations
  const bmr = userGender === 'male'
    ? Math.round(10 * userWeight + 6.25 * userHeight - 5 * userAge + 5)
    : Math.round(10 * userWeight + 6.25 * userHeight - 5 * userAge - 161);
  const tdee = Math.round(bmr * activityLevel);

  let calcTargetCalories = tdee;
  if (fitnessGoal === 'weight_loss') calcTargetCalories = Math.max(1200, Math.round(tdee - 450));
  else if (fitnessGoal === 'weight_gain' || fitnessGoal === 'muscle_building') calcTargetCalories = Math.round(tdee + 450);
  else if (fitnessGoal === 'wellness') calcTargetCalories = tdee;

  const proteinPct = (fitnessGoal === 'weight_loss' || fitnessGoal === 'muscle_building') ? 30 : 25;
  const fatPct = 25;
  const carbsPct = 100 - proteinPct - fatPct;

  const proteinGrams = Math.round((calcTargetCalories * (proteinPct / 100)) / 4);
  const carbsGrams = Math.round((calcTargetCalories * (carbsPct / 100)) / 4);
  const fatGrams = Math.round((calcTargetCalories * (fatPct / 100)) / 9);

  // Daily water target: roughly 35ml per kg + activity compensation
  const waterTargetLiters = (Math.max(2.2, (userWeight * 0.035) + (activityLevel > 1.4 ? 0.5 : 0))).toFixed(1);

  // Selected schedule
  const activeGoalKey = ['weight_loss', 'maintenance', 'weight_gain'].includes(fitnessGoal) 
    ? fitnessGoal 
    : (fitnessGoal === 'muscle_building' ? 'weight_gain' : 'maintenance');

  const selectedMealPlan = SEVEN_MEAL_PLANS[dietType]?.[activeGoalKey] || SEVEN_MEAL_PLANS.veg.weight_loss;
  const totalMealPlanCalories = selectedMealPlan.reduce((sum, item) => sum + item.kcal, 0);

  // Trigger Plan Generation
  const handleGeneratePlan = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setPlanGenerated(true);
      showToast('Your personalized clinical diet plan has been generated!', 'success');
      const el = document.getElementById('generated-diet-plan-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 600);
  };

  const toggleAllergy = (item) => {
    setSelectedAllergies(prev => 
      prev.includes(item) ? prev.filter(a => a !== item) : [...prev, item]
    );
  };

  const toggleDislike = (item) => {
    setSelectedDislikes(prev => 
      prev.includes(item) ? prev.filter(d => d !== item) : [...prev, item]
    );
  };

  // Filtered Food Datasets for Modals
  const categories = ['all', 'Grains & Cereals', 'Vegetables', 'Legumes & Pulses', 'Nuts & Seeds', 'Dairy', 'Fruits', 'Plant Protein', 'Herbs & Spices'];

  const filteredRecommended = useMemo(() => {
    return MASTER_RECOMMENDED_FOODS.filter(food => {
      const matchesSearch = food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            food.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            food.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || food.category === selectedCategory;
      const matchesDiet = !food.diet_type || food.diet_type.includes(dietType);
      return matchesSearch && matchesCategory && matchesDiet;
    });
  }, [searchTerm, selectedCategory, dietType]);

  const filteredRestricted = useMemo(() => {
    return MASTER_RESTRICTED_FOODS.filter(food => {
      return food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             food.risk_reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
             food.category.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SkeletonLoader type="dashboard" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-bold text-red-600 mb-4">{error}</h2>
        <button onClick={fetchInitialData} className="btn-primary px-6 py-2">Retry</button>
      </div>
    );
  }

  return (
    <div className="py-8 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 bg-[#F3F8F6] page-enter">

      {/* ── 1. Top Hero Section ── */}
      <section className="bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#164E63] rounded-3xl p-8 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold text-[#DCEFE9]">
              <Sparkles className="w-4 h-4 text-[#34D399]" />
              <span>Smart Community Healthcare Platform</span>
            </div>
            
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Your Personalized Diet Plan
            </h1>
            
            <p className="text-base sm:text-lg text-[#DCEFE9] max-w-2xl font-normal leading-relaxed">
              AI-powered nutrition recommendations based on your health records, lifestyle and wellness goals.
            </p>

            {/* Information Chips */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-white text-xs font-medium border border-white/15 backdrop-blur-sm">
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                Based on Health Records
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-white text-xs font-medium border border-white/15 backdrop-blur-sm">
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                AI-Powered Recommendations
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-white text-xs font-medium border border-white/15 backdrop-blur-sm">
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                Personalized Nutrition
              </span>
            </div>
          </div>

          {/* Right Side Visual Panel */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-md h-56 sm:h-64 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl relative group">
              <img 
                src="/images/nutrition_superfoods.jpg" 
                alt="Personalized Healthy Nutrition Superfoods" 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#102A43]/80 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-semibold text-white/90 bg-[#102A43]/60 backdrop-blur-sm px-3 py-1 rounded-lg border border-white/10">
                  Nutrient-Dense Clinical Superfoods
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Health Profile Summary Card ── */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D8E8E2] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8E8E2] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center">
                <Activity className="w-5 h-5 text-[#0F8A5F]" />
              </div>
              <h2 className="text-2xl font-bold text-[#16302B]">Your Health Profile</h2>
            </div>
            <p className="text-xs sm:text-sm text-[#526B65]">
              {latestHealthRecord?.event_title ? (
                <span>Recorded during <strong className="text-[#16302B]">{latestHealthRecord.event_title}</strong></span>
              ) : (
                <span>Based on your latest health camp record</span>
              )}
              {data?.last_checkup_date && (
                <span className="ml-1 text-[#0F766E] font-medium">
                  • {new Date(data.last_checkup_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8A5F]" />
              Verified Health Record
            </span>
          </div>
        </div>

        {/* Vitals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* BMI */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">BMI</span>
              <Scale className="w-4 h-4 text-[#0F8A5F]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">{liveBmi}</p>
            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${bmiBadgeColor}`}>
              {bmiCategoryLabel}
            </span>
          </div>

          {/* Blood Pressure */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">Blood Pressure</span>
              <HeartPulse className="w-4 h-4 text-[#0F766E]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">
              {latestHealthRecord?.blood_pressure || (data?.vitals_summary?.bp_systolic ? `${data.vitals_summary.bp_systolic}/${data.vitals_summary.bp_diastolic || 80}` : 'Not recorded')}
            </p>
            <span className="text-[10px] text-[#526B65]">mmHg</span>
          </div>

          {/* Heart Rate */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">Heart Rate</span>
              <Activity className="w-4 h-4 text-[#0F766E]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">
              {latestHealthRecord?.heart_rate ? `${latestHealthRecord.heart_rate} bpm` : 'Not recorded'}
            </p>
            <span className="text-[10px] text-[#526B65]">Pulse rate</span>
          </div>

          {/* Blood Glucose */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">Blood Glucose</span>
              <Droplet className="w-4 h-4 text-[#2563EB]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">
              {latestHealthRecord?.blood_sugar || data?.vitals_summary?.blood_sugar_fasting || 'Not recorded'}
            </p>
            <span className="text-[10px] text-[#526B65]">mg/dL</span>
          </div>

          {/* Weight */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">Weight</span>
              <Scale className="w-4 h-4 text-[#0F8A5F]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">{userWeight ? `${userWeight} kg` : 'Not recorded'}</p>
            <span className="text-[10px] text-[#526B65]">Measured body mass</span>
          </div>

          {/* Height */}
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#526B65] uppercase tracking-wider">Height</span>
              <Target className="w-4 h-4 text-[#0F8A5F]" />
            </div>
            <p className="text-2xl font-black text-[#16302B]">{userHeight ? `${userHeight} cm` : 'Not recorded'}</p>
            <span className="text-[10px] text-[#526B65]">Stature measurement</span>
          </div>
        </div>

        {/* Clinical Observations / Notes (if present on record) */}
        {latestHealthRecord?.notes && (
          <div className="bg-[#E6F5F3] p-4 rounded-2xl border border-[#CFE7DC] flex items-start space-x-3">
            <Stethoscope className="w-5 h-5 text-[#0F766E] flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-[#0F766E] uppercase tracking-wider">Attending Clinician Observations</h4>
              <p className="text-xs sm:text-sm text-[#16302B] mt-0.5">{latestHealthRecord.notes}</p>
            </div>
          </div>
        )}
      </section>

      {/* ── 3. AI + Health Record Connection: "How Your Plan Is Created" Flow ── */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D8E8E2] shadow-sm space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1">
          <span className="text-[11px] font-bold text-[#0F8A5F] uppercase tracking-widest">End-to-End Clinical Flow</span>
          <h3 className="text-xl sm:text-2xl font-bold text-[#16302B]">How Your Plan Is Created</h3>
          <p className="text-xs text-[#526B65]">Your diet plan is personalized using your latest health information.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
          {[
            { step: '1', title: 'Health Checkup', desc: 'Screening attended at community camp', icon: Stethoscope },
            { step: '2', title: 'Health Data Recorded', desc: 'Vitals, BMI, and staff observations logged', icon: Activity },
            { step: '3', title: 'AI Nutrition Analysis', desc: 'Caloric & macronutrient metabolic engine', icon: Sparkles },
            { step: '4', title: 'Personalized Diet Plan', desc: '7-meal clinical timeline calculated', icon: Utensils },
            { step: '5', title: 'Food Recommendations', desc: 'Nutrient-rich foods and foods to limit', icon: Apple }
          ].map((item, idx) => {
            const StepIcon = item.icon;
            return (
              <div key={idx} className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] text-center relative flex flex-col items-center justify-between">
                <div className="w-8 h-8 rounded-full bg-[#E8F6EF] text-[#08704C] font-black text-xs flex items-center justify-center mb-2 border border-[#A9D8C7]">
                  {item.step}
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[#16302B]">{item.title}</h4>
                  <p className="text-[11px] text-[#526B65] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 4. Personalize Your Plan & AI Generation Section ── */}
      <section className="bg-white rounded-3xl p-6 sm:p-10 border border-[#D8E8E2] shadow-sm space-y-10">
        
        {/* Header with Dark Navy Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#164E63] p-6 sm:p-8 rounded-2xl text-white shadow-md">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#34D399]">
              <Sparkles className="w-4 h-4" />
              <span>AI Personalized Nutrition</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Personalize Your Plan</h2>
            <p className="text-xs sm:text-sm text-[#DCEFE9] leading-relaxed">
              Our AI analyzes your latest health information, nutritional needs and wellness goals to create a personalized diet plan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white/10 border border-white/20 px-6 py-3.5 rounded-2xl text-center backdrop-blur-sm">
              <span className="text-[10px] font-bold text-[#34D399] uppercase tracking-widest block mb-0.5">Target Daily Intake</span>
              <span className="text-3xl font-black text-white">{calcTargetCalories} <span className="text-xs font-normal text-[#DCEFE9]">kcal/day</span></span>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={isGenerating}
              className="w-full sm:w-auto bg-[#0F8A5F] hover:bg-[#08704C] text-white font-extrabold text-sm px-6 py-4 rounded-xl transition shadow-lg flex items-center justify-center gap-2 group"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Analyzing Health Data...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#34D399] group-hover:scale-110 transition-transform" />
                  <span>Generate My Diet Plan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inputs Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Preferences Col (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Primary Goal */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-[#16302B]">Primary Health & Wellness Goal</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'weight_loss', label: 'Weight Loss' },
                  { id: 'maintenance', label: 'Maintain Weight' },
                  { id: 'weight_gain', label: 'Weight Gain' },
                  { id: 'wellness', label: 'Improve Wellness' },
                  { id: 'muscle_building', label: 'Muscle Building' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setFitnessGoal(opt.id)}
                    className={`py-3 px-3.5 rounded-2xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 ${
                      fitnessGoal === opt.id
                        ? 'bg-[#E8F6EF] text-[#08704C] border-2 border-[#0F8A5F] shadow-sm'
                        : 'bg-[#F8FCFA] text-[#526B65] border border-[#D8E8E2] hover:bg-[#E8F6EF]/50'
                    }`}
                  >
                    {opt.label}
                    {fitnessGoal === opt.id && <Check className="w-3.5 h-3.5 text-[#0F8A5F]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Diet Preference */}
            <div className="space-y-3">
              <label className="block text-sm font-bold text-[#16302B]">Dietary Preference</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'veg', label: 'Vegetarian' },
                  { id: 'non_veg', label: 'Non-Vegetarian' },
                  { id: 'eggetarian', label: 'Eggetarian' },
                  { id: 'vegan', label: 'Vegan' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setDietType(opt.id)}
                    className={`py-3 px-3 rounded-2xl text-xs font-bold transition-all text-center ${
                      dietType === opt.id
                        ? 'bg-[#E8F6EF] text-[#08704C] border-2 border-[#0F8A5F] shadow-sm'
                        : 'bg-[#F8FCFA] text-[#526B65] border border-[#D8E8E2] hover:bg-[#E8F6EF]/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Food Allergies / Dislikes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#526B65]">Allergies / Intolerances (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {['Gluten', 'Dairy', 'Peanuts', 'Soy', 'Shellfish'].map(item => (
                    <button
                      key={item}
                      onClick={() => toggleAllergy(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        selectedAllergies.includes(item)
                          ? 'bg-[#0F8A5F] text-white shadow-sm'
                          : 'bg-[#F8FCFA] text-[#526B65] border border-[#D8E8E2]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#526B65]">Foods to Exclude (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {['Bitter Gourd', 'Mushroom', 'Eggplant', 'Spicy'].map(item => (
                    <button
                      key={item}
                      onClick={() => toggleDislike(item)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        selectedDislikes.includes(item)
                          ? 'bg-[#0F766E] text-white shadow-sm'
                          : 'bg-[#F8FCFA] text-[#526B65] border border-[#D8E8E2]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Body Parameters Card (5 cols) */}
          <div className="lg:col-span-5 bg-[#F8FCFA] p-6 sm:p-8 rounded-2xl border border-[#D8E8E2] space-y-5">
            <div className="flex items-center justify-between border-b border-[#D8E8E2] pb-3">
              <h3 className="text-base font-bold text-[#16302B]">Body Parameters & Activity</h3>
              <span className="text-[10px] font-semibold text-[#0F766E] bg-[#E6F5F3] px-2.5 py-0.5 rounded-md">Vitals Synced</span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#526B65]">Weight (kg)</label>
                <input 
                  type="number" 
                  value={userWeight} 
                  onChange={(e) => setUserWeight(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-[#CFE0DA] rounded-xl px-3.5 py-2.5 text-sm text-[#16302B] font-semibold outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15 transition" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#526B65]">Height (cm)</label>
                <input 
                  type="number" 
                  value={userHeight} 
                  onChange={(e) => setUserHeight(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-[#CFE0DA] rounded-xl px-3.5 py-2.5 text-sm text-[#16302B] font-semibold outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15 transition" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#526B65]">Age</label>
                <input 
                  type="number" 
                  value={userAge} 
                  onChange={(e) => setUserAge(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-white border border-[#CFE0DA] rounded-xl px-3.5 py-2.5 text-sm text-[#16302B] font-semibold outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15 transition" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#526B65]">Gender</label>
                <select 
                  value={userGender} 
                  onChange={(e) => setUserGender(e.target.value)}
                  className="w-full bg-white border border-[#CFE0DA] rounded-xl px-3.5 py-2.5 text-sm text-[#16302B] font-semibold outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15 transition appearance-none"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#526B65]">Activity Level</label>
              <div className="relative">
                <select 
                  value={activityLevel} 
                  onChange={(e) => setActivityLevel(parseFloat(e.target.value))}
                  className="w-full bg-white border border-[#CFE0DA] rounded-xl px-3.5 py-2.5 text-sm text-[#16302B] font-semibold outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15 transition appearance-none pr-10"
                >
                  <option value={1.2}>Sedentary (Little or no exercise)</option>
                  <option value={1.375}>Lightly Active (Exercise 1-3 days/week)</option>
                  <option value={1.55}>Moderately Active (Exercise 3-5 days/week)</option>
                  <option value={1.725}>Very Active (Intense training 6-7 days/week)</option>
                </select>
                <ChevronDown className="absolute right-3.5 top-3 w-4 h-4 text-[#7A918B] pointer-events-none" />
              </div>
            </div>

            <div className="pt-3 border-t border-[#D8E8E2] flex items-center justify-between text-xs">
              <div>
                <span className="text-[#526B65]">Basal Metabolic Rate:</span>
                <span className="font-bold text-[#16302B] ml-1.5">{bmr} kcal</span>
              </div>
              <div>
                <span className="text-[#526B65]">TDEE:</span>
                <span className="font-bold text-[#16302B] ml-1.5">{tdee} kcal</span>
              </div>
            </div>

          </div>

        </div>

      </section>

      {/* ── 5. Generated Diet Plan & Macro Section ── */}
      <section id="generated-diet-plan-section" className="bg-white rounded-3xl p-6 sm:p-10 border border-[#D8E8E2] shadow-sm space-y-10">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D8E8E2] pb-6">
          <div>
            <span className="text-xs font-bold text-[#0F8A5F] uppercase tracking-wider block mb-1">Custom Nutritional Plan</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#16302B]">Your Personalized Diet Plan</h2>
            <p className="text-xs sm:text-sm text-[#526B65] mt-1">Calculated from your verified health screening vitals and daily expenditure targets.</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 bg-[#E8F6EF] text-[#08704C] rounded-full text-xs font-bold border border-[#A9D8C7] shadow-sm">
              7-Meal Daily Blueprint Active
            </span>
          </div>
        </div>

        {/* Nutritional Targets Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <div className="bg-[#F8FCFA] p-4 rounded-2xl border border-[#D8E8E2] text-center">
            <span className="text-[10px] font-bold text-[#526B65] uppercase tracking-wider block">Daily Calories</span>
            <span className="text-2xl font-black text-[#102A43]">{calcTargetCalories}</span>
            <span className="text-[10px] text-[#7A918B] block">kcal/day</span>
          </div>

          <div className="bg-[#E8F6EF] p-4 rounded-2xl border border-[#A9D8C7] text-center">
            <span className="text-[10px] font-bold text-[#08704C] uppercase tracking-wider block">Protein Target</span>
            <span className="text-2xl font-black text-[#08704C]">{proteinGrams}g</span>
            <span className="text-[10px] text-[#08704C]/80 block">{proteinPct}% of total</span>
          </div>

          <div className="bg-[#EEF4FF] p-4 rounded-2xl border border-blue-200 text-center">
            <span className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider block">Carbohydrates</span>
            <span className="text-2xl font-black text-[#2563EB]">{carbsGrams}g</span>
            <span className="text-[10px] text-[#2563EB]/80 block">{carbsPct}% of total</span>
          </div>

          <div className="bg-[#E6F5F3] p-4 rounded-2xl border border-[#CFE7DC] text-center">
            <span className="text-[10px] font-bold text-[#0F766E] uppercase tracking-wider block">Healthy Fats</span>
            <span className="text-2xl font-black text-[#0F766E]">{fatGrams}g</span>
            <span className="text-[10px] text-[#0F766E]/80 block">{fatPct}% of total</span>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-[#F0F8F5] p-4 rounded-2xl border border-[#A9D8C7] text-center">
            <span className="text-[10px] font-bold text-[#0F8A5F] uppercase tracking-wider block">Water Intake</span>
            <span className="text-2xl font-black text-[#08704C]">{waterTargetLiters} L</span>
            <span className="text-[10px] text-[#526B65] block">Hydration target</span>
          </div>
        </div>

        {/* 7-Meal Structured Timeline */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#16302B] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#0F8A5F]" />
              Structured 7-Meal Timeline
            </h3>
            <span className="text-xs text-[#526B65]">Total: ~{totalMealPlanCalories} kcal</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {selectedMealPlan.map((item, idx) => (
              <div 
                key={idx} 
                className="bg-white rounded-2xl p-5 border border-[#D8E8E2] hover:border-[#0F8A5F] hover:shadow-md transition-all flex flex-col justify-between h-full group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-block px-2.5 py-0.5 bg-[#E8F6EF] text-[#08704C] rounded-md text-[10px] font-bold uppercase tracking-wider border border-[#A9D8C7]">
                      {item.meal}
                    </span>
                    <span className="text-xs font-semibold text-[#526B65] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0F8A5F]" />
                      {item.time}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-[#16302B] leading-snug group-hover:text-[#0F8A5F] transition-colors mb-2">
                    {item.title}
                  </h4>

                  <p className="text-xs text-[#526B65] leading-relaxed mb-4">
                    {item.desc}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-1 pt-3 border-t border-[#D8E8E2] text-center text-xs">
                  <div>
                    <span className="block text-[10px] text-[#7A918B] font-bold uppercase">Kcal</span>
                    <span className="font-extrabold text-[#16302B]">{item.kcal}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#7A918B] font-bold uppercase">Pro</span>
                    <span className="font-extrabold text-[#08704C]">{item.p}g</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#7A918B] font-bold uppercase">Carb</span>
                    <span className="font-extrabold text-[#2563EB]">{item.c}g</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#7A918B] font-bold uppercase">Fat</span>
                    <span className="font-extrabold text-[#0F766E]">{item.f}g</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── 6. AI Explanation: "Why These Recommendations?" ── */}
        <div className="bg-[#F8FCFA] p-6 sm:p-8 rounded-2xl border border-[#D8E8E2] space-y-4">
          <div className="flex items-center space-x-2.5 text-[#102A43]">
            <ShieldCheck className="w-6 h-6 text-[#0F8A5F]" />
            <h3 className="text-lg font-bold text-[#16302B]">Why These Recommendations?</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-[#0F8A5F] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#16302B]">Glycemic Control & Soluble Fiber</h4>
                <p className="text-xs text-[#526B65] mt-1 leading-relaxed">
                  Your plan emphasizes high-fiber whole oats and legumes to moderate blood sugar response and support sustained insulin sensitivity.
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-[#0F766E] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#16302B]">Potassium & DASH Diet Alignment</h4>
                <p className="text-xs text-[#526B65] mt-1 leading-relaxed">
                  Leafy greens and unsalted seeds supply dietary nitrates and potassium to support normal vascular tone and blood pressure balance.
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-[#0F8A5F] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#16302B]">Calculated Lean Protein Threshold</h4>
                <p className="text-xs text-[#526B65] mt-1 leading-relaxed">
                  Your protein target of {proteinGrams}g is tailored directly to your weight ({userWeight}kg) and selected activity level to preserve metabolic tissue.
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#D8E8E2] flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-[#2563EB] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#16302B]">Cellular Hydration Recommendation</h4>
                <p className="text-xs text-[#526B65] mt-1 leading-relaxed">
                  A target of {waterTargetLiters} liters/day accounts for metabolic turnover, electrolyte balance, and your chosen physical movement tier.
                </p>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* ── 7. Compact Interactive Section: Food Recommendations (Recommended & Restricted Cards) ── */}
      <section className="bg-white rounded-3xl p-6 sm:p-10 border border-[#D8E8E2] shadow-sm space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[#16302B]">Food Recommendations</h2>
          <p className="text-sm text-[#526B65]">Explore foods that fit your personalized nutrition plan.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Recommended Foods */}
          <div 
            onClick={() => { setShowRecommendedModal(true); setSearchTerm(''); setSelectedCategory('all'); }}
            className="group cursor-pointer bg-gradient-to-br from-[#E8F6EF] to-white p-6 sm:p-8 rounded-2xl border-2 border-[#A9D8C7] hover:border-[#0F8A5F] hover:shadow-lg transition-all flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0F8A5F] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Apple className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#16302B] group-hover:text-[#08704C] transition-colors">
                  Recommended Foods
                </h3>
                <p className="text-xs sm:text-sm text-[#526B65] mt-1 leading-relaxed">
                  Foods that may fit your nutrition plan. Explore nutrient-dense whole grains, legumes, greens, and plant proteins.
                </p>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-between text-xs font-extrabold text-[#08704C]">
              <span>Explore 11+ Nutritious Choices</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>

          {/* Card 2: Restricted Foods */}
          <div 
            onClick={() => { setShowRestrictedModal(true); setSearchTerm(''); }}
            className="group cursor-pointer bg-gradient-to-br from-[#FFF4E5] to-white p-6 sm:p-8 rounded-2xl border-2 border-amber-200 hover:border-amber-400 hover:shadow-lg transition-all flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#D97706] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <AlertTriangle className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#16302B] group-hover:text-[#D97706] transition-colors">
                  Restricted Foods
                </h3>
                <p className="text-xs sm:text-sm text-[#526B65] mt-1 leading-relaxed">
                  Foods to limit or avoid based on your nutrition recommendations. View foods that may spike glucose or blood pressure.
                </p>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-between text-xs font-extrabold text-[#D97706]">
              <span>View Foods to Limit</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </div>
      </section>

      {/* ── 8. Empty Health Record State (if no checkup attended yet) ── */}
      {!hasHealthRecords && (
        <section className="bg-white rounded-3xl p-8 sm:p-12 border-2 border-dashed border-[#D8E8E2] text-center max-w-2xl mx-auto space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center mx-auto">
            <Stethoscope className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-[#16302B]">Complete a Health Checkup First</h3>
            <p className="text-sm text-[#526B65] max-w-md mx-auto leading-relaxed">
              Your personalized diet plan will be generated using information from your latest health assessment.
            </p>
          </div>
          <div className="pt-2">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 bg-[#0F8A5F] hover:bg-[#08704C] text-white font-bold text-sm px-6 py-3 rounded-xl transition shadow-md"
            >
              <span>View Health Camps</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      )}

      {/* ── 9. Safety / Medical Disclaimer ── */}
      <footer className="pt-4 pb-8 text-center max-w-3xl mx-auto">
        <p className="text-xs text-[#7A918B] leading-relaxed">
          Nutrition recommendations are generated from your available health information and are intended for wellness guidance. They do not replace advice from a qualified healthcare professional.
        </p>
      </footer>

      {/* ════════════════════════════════════════════════════════════════════════
          MODAL: RECOMMENDED FOODS LIST
         ════════════════════════════════════════════════════════════════════════ */}
      {showRecommendedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#D8E8E2]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 sm:p-8 border-b border-[#D8E8E2] flex items-start justify-between bg-gradient-to-r from-[#E8F6EF]/50 to-white">
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#0F8A5F] uppercase tracking-wider">Clinical Food Database</span>
                <h3 className="text-2xl font-black text-[#16302B]">Recommended Foods</h3>
                <p className="text-xs sm:text-sm text-[#526B65]">Foods selected based on your personalized nutrition plan.</p>
              </div>
              <button 
                onClick={() => setShowRecommendedModal(false)}
                className="p-2 rounded-xl text-[#526B65] hover:text-[#16302B] hover:bg-[#F3F8F6] transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Controls: Search & Category Filter */}
            <div className="p-6 border-b border-[#D8E8E2] bg-[#F8FCFA] flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#7A918B]" />
                <input 
                  type="text" 
                  placeholder="Search foods..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs sm:text-sm bg-white border border-[#CFE0DA] focus:outline-none focus:border-[#0F8A5F] focus:ring-2 focus:ring-[#0F8A5F]/15"
                />
              </div>

              <div className="flex-shrink-0">
                <select 
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm bg-white border border-[#CFE0DA] font-semibold text-[#16302B] focus:outline-none focus:border-[#0F8A5F]"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat === 'all' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRecommended.length > 0 ? (
                  filteredRecommended.map(food => (
                    <div 
                      key={food.id} 
                      className="p-5 rounded-2xl bg-[#F8FCFA] border border-[#D8E8E2] hover:border-[#0F8A5F] hover:bg-white hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-[10px] uppercase font-bold text-[#0F8A5F] tracking-wider">{food.category}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#E8F6EF] text-[#08704C] border border-[#A9D8C7]">
                            GI: {food.gi_index}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-[#16302B] mb-1.5">{food.name}</h4>
                        <p className="text-xs text-[#526B65] leading-relaxed mb-4">{food.description}</p>
                      </div>

                      <div className="grid grid-cols-4 gap-1 pt-3 border-t border-[#D8E8E2] text-center text-xs">
                        <div>
                          <span className="block text-[10px] text-[#7A918B] font-bold">Kcal</span>
                          <span className="font-extrabold text-[#16302B]">{food.calories_per_100g}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#7A918B] font-bold">Pro</span>
                          <span className="font-extrabold text-[#08704C]">{food.protein_g}g</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#7A918B] font-bold">Carb</span>
                          <span className="font-extrabold text-[#2563EB]">{food.carbs_g}g</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#7A918B] font-bold">Fat</span>
                          <span className="font-extrabold text-[#0F766E]">{food.fats_g}g</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center text-[#7A918B] text-sm">
                    No recommended foods match your search criteria.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-6 border-t border-[#D8E8E2] bg-[#F8FCFA] flex justify-end">
              <button 
                onClick={() => setShowRecommendedModal(false)}
                className="px-6 py-2.5 rounded-xl bg-[#0F8A5F] hover:bg-[#08704C] text-white font-bold text-xs transition shadow-sm"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          MODAL: RESTRICTED FOODS (FOODS TO LIMIT)
         ════════════════════════════════════════════════════════════════════════ */}
      {showRestrictedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102A43]/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="bg-white w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#D8E8E2]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 sm:p-8 border-b border-[#D8E8E2] flex items-start justify-between bg-gradient-to-r from-[#FFF4E5]/50 to-white">
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#D97706] uppercase tracking-wider">Clinical Guidance</span>
                <h3 className="text-2xl font-black text-[#16302B]">Foods to Limit</h3>
                <p className="text-xs sm:text-sm text-[#526B65]">Foods that may not fit your current nutrition recommendations.</p>
              </div>
              <button 
                onClick={() => setShowRestrictedModal(false)}
                className="p-2 rounded-xl text-[#526B65] hover:text-[#16302B] hover:bg-[#F3F8F6] transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 sm:p-6 border-b border-[#D8E8E2] bg-[#F8FCFA]">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-[#7A918B]" />
                <input 
                  type="text" 
                  placeholder="Search foods to limit..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs sm:text-sm bg-white border border-[#CFE0DA] focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15"
                />
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-4">
              <div className="space-y-3">
                {filteredRestricted.length > 0 ? (
                  filteredRestricted.map(item => (
                    <div 
                      key={item.id} 
                      className="p-4 sm:p-5 rounded-2xl bg-[#FFF4E5]/40 border border-amber-200/80 flex items-start space-x-3.5"
                    >
                      <div className="p-2 bg-amber-100 rounded-xl flex-shrink-0 mt-0.5 text-[#D97706]">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-[#D97706] uppercase tracking-wider">{item.category}</span>
                          <span className="text-xs font-bold text-[#D97706] px-2.5 py-0.5 bg-amber-50 rounded-md border border-amber-200">
                            {item.guidance}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-[#16302B]">{item.name}</h4>
                        <p className="text-xs text-[#526B65] leading-relaxed">{item.risk_reason}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center text-[#7A918B] text-sm">
                    No restricted foods match your search criteria.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-6 border-t border-[#D8E8E2] bg-[#F8FCFA] flex justify-end">
              <button 
                onClick={() => setShowRestrictedModal(false)}
                className="px-6 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#b45d03] text-white font-bold text-xs transition shadow-sm"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default NutritionRecommendations;

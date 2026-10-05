"""
Nutrition & Food Recommendation Engine for HealthConnect.
Analyzes patient vitals (BMI, BP, Blood Sugar) to provide clinical diet recommendations,
macro targets, and filtered food suggestions.
"""

# Food Database with nutritional details and clinical tags
FOOD_DATABASE = [
    {
        "id": "food_1",
        "name": "Oats (Rolled)",
        "category": "Grains & Cereals",
        "calories_per_100g": 389,
        "protein_g": 16.9,
        "carbs_g": 66.3,
        "fat_g": 6.9,
        "fiber_g": 10.6,
        "gi_index": "Low",
        "sodium_mg": 2,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["high_fiber", "low_gi", "heart_healthy"],
        "suitable_for": ["diabetes", "hypertension", "overweight", "normal"],
        "avoid_for": [],
        "description": "Rich in beta-glucan soluble fiber. Helps lower cholesterol and control blood sugar."
    },
    {
        "id": "food_2",
        "name": "Spinach & Leafy Greens",
        "category": "Vegetables",
        "calories_per_100g": 23,
        "protein_g": 2.9,
        "carbs_g": 3.6,
        "fat_g": 0.4,
        "fiber_g": 2.2,
        "gi_index": "Low",
        "sodium_mg": 79,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["high_fiber", "low_sodium", "low_calorie", "rich_nitrates"],
        "suitable_for": ["hypertension", "diabetes", "overweight", "normal"],
        "avoid_for": [],
        "description": "Packed with nitrates and potassium which natural relax blood vessels and lower BP."
    },
    {
        "id": "food_3",
        "name": "Moong Dal (Yellow Lentils)",
        "category": "Legumes & Pulses",
        "calories_per_100g": 347,
        "protein_g": 24.0,
        "carbs_g": 63.0,
        "fat_g": 1.2,
        "fiber_g": 16.0,
        "gi_index": "Low",
        "sodium_mg": 15,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["high_protein", "low_fat", "low_gi"],
        "suitable_for": ["diabetes", "hypertension", "overweight", "underweight", "normal"],
        "avoid_for": [],
        "description": "Easy to digest, high protein legume excellent for stabilizing post-meal glucose."
    },
    {
        "id": "food_4",
        "name": "Almonds (Unsalted)",
        "category": "Nuts & Seeds",
        "calories_per_100g": 579,
        "protein_g": 21.2,
        "carbs_g": 21.6,
        "fat_g": 49.9,
        "fiber_g": 12.5,
        "gi_index": "Low",
        "sodium_mg": 1,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["healthy_fats", "magnesium_rich", "low_gi"],
        "suitable_for": ["diabetes", "hypertension", "normal", "underweight"],
        "avoid_for": [],
        "description": "Rich in healthy monounsaturated fats and magnesium which supports insulin sensitivity."
    },
    {
        "id": "food_5",
        "name": "Bitter Gourd (Karela)",
        "category": "Vegetables",
        "calories_per_100g": 17,
        "protein_g": 1.0,
        "carbs_g": 3.7,
        "fat_g": 0.2,
        "fiber_g": 2.8,
        "gi_index": "Very Low",
        "sodium_mg": 5,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["hypoglycemic", "low_calorie", "detox"],
        "suitable_for": ["diabetes", "overweight"],
        "avoid_for": [],
        "description": "Contains active insulin-like compound Polypeptide-p that reduces blood glucose levels."
    },
    {
        "id": "food_6",
        "name": "Greek Yogurt (Plain)",
        "category": "Dairy",
        "calories_per_100g": 59,
        "protein_g": 10.0,
        "carbs_g": 3.6,
        "fat_g": 0.4,
        "fiber_g": 0.0,
        "gi_index": "Low",
        "sodium_mg": 36,
        "diet_type": ["veg", "eggetarian", "non_veg"],
        "tags": ["probiotic", "high_protein", "calcium_rich"],
        "suitable_for": ["diabetes", "hypertension", "underweight", "normal"],
        "avoid_for": [],
        "description": "Probiotic-rich protein source that improves gut health and helps control appetite."
    },
    {
        "id": "food_7",
        "name": "Garlic",
        "category": "Herbs & Spices",
        "calories_per_100g": 149,
        "protein_g": 6.4,
        "carbs_g": 33.1,
        "fat_g": 0.5,
        "fiber_g": 2.1,
        "gi_index": "Low",
        "sodium_mg": 17,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["antioxidant", "cardioprotective", "allicin"],
        "suitable_for": ["hypertension", "diabetes", "normal"],
        "avoid_for": [],
        "description": "Allicin in raw garlic relaxes smooth muscle cells in arterial walls, lowering blood pressure."
    },
    {
        "id": "food_8",
        "name": "Chickpeas (Chana)",
        "category": "Legumes & Pulses",
        "calories_per_100g": 364,
        "protein_g": 19.0,
        "carbs_g": 61.0,
        "fat_g": 6.0,
        "fiber_g": 17.0,
        "gi_index": "Low",
        "sodium_mg": 24,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["high_fiber", "sustained_energy", "complex_carbs"],
        "suitable_for": ["diabetes", "overweight", "normal"],
        "avoid_for": [],
        "description": "Complex carbs digestible over several hours preventing sugar spikes."
    },
    {
        "id": "food_9",
        "name": "Flaxseeds (Ground)",
        "category": "Nuts & Seeds",
        "calories_per_100g": 534,
        "protein_g": 18.3,
        "carbs_g": 28.9,
        "fat_g": 42.2,
        "fiber_g": 27.3,
        "gi_index": "Low",
        "sodium_mg": 30,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["omega_3", "high_fiber", "lignans"],
        "suitable_for": ["hypertension", "diabetes", "overweight"],
        "avoid_for": [],
        "description": "Highest plant source of Alpha-Linolenic Acid (Omega-3) which reduces vascular inflammation."
    },
    {
        "id": "food_10",
        "name": "Apples",
        "category": "Fruits",
        "calories_per_100g": 52,
        "protein_g": 0.3,
        "carbs_g": 13.8,
        "fat_g": 0.2,
        "fiber_g": 2.4,
        "gi_index": "Low",
        "sodium_mg": 1,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["pectin_fiber", "antioxidants", "low_gi"],
        "suitable_for": ["diabetes", "hypertension", "overweight", "normal"],
        "avoid_for": [],
        "description": "Rich in pectin fiber and quercetin, slowing sugar absorption into the bloodstream."
    },
    {
        "id": "food_11",
        "name": "Boiled Eggs / Egg Whites",
        "category": "Poultry & Eggs",
        "calories_per_100g": 155,
        "protein_g": 13.0,
        "carbs_g": 1.1,
        "fat_g": 11.0,
        "fiber_g": 0.0,
        "gi_index": "Very Low",
        "sodium_mg": 124,
        "diet_type": ["eggetarian", "non_veg"],
        "tags": ["high_protein", "zero_carbs", "bioavailable"],
        "suitable_for": ["diabetes", "overweight", "underweight", "normal"],
        "avoid_for": [],
        "description": "Gold standard bioavailable protein. Egg whites are zero-fat and ideal for muscle repair."
    },
    {
        "id": "food_12",
        "name": "Grilled Chicken Breast",
        "category": "Poultry & Eggs",
        "calories_per_100g": 165,
        "protein_g": 31.0,
        "carbs_g": 0.0,
        "fat_g": 3.6,
        "fiber_g": 0.0,
        "gi_index": "Zero",
        "sodium_mg": 74,
        "diet_type": ["non_veg"],
        "tags": ["lean_protein", "zero_carbs", "muscle_building"],
        "suitable_for": ["diabetes", "overweight", "underweight", "normal"],
        "avoid_for": [],
        "description": "Ultra-lean high protein source essential for muscle preservation during weight loss or surplus gain."
    },
    {
        "id": "food_13",
        "name": "Fresh Paneer (Cottage Cheese)",
        "category": "Dairy",
        "calories_per_100g": 265,
        "protein_g": 18.0,
        "carbs_g": 3.2,
        "fat_g": 20.0,
        "fiber_g": 0.0,
        "gi_index": "Low",
        "sodium_mg": 18,
        "diet_type": ["veg", "eggetarian", "non_veg"],
        "tags": ["high_protein", "calcium_rich", "slow_digesting_casein"],
        "suitable_for": ["underweight", "normal", "diabetes"],
        "avoid_for": [],
        "description": "Rich in casein protein and calcium. Excellent vegetarian protein source for muscle maintenance."
    },
    {
        "id": "food_14",
        "name": "Tofu (Firm)",
        "category": "Plant Protein",
        "calories_per_100g": 144,
        "protein_g": 15.0,
        "carbs_g": 3.9,
        "fat_g": 8.0,
        "fiber_g": 2.3,
        "gi_index": "Low",
        "sodium_mg": 14,
        "diet_type": ["veg", "vegan", "eggetarian", "non_veg"],
        "tags": ["plant_protein", "isoflavones", "heart_healthy"],
        "suitable_for": ["diabetes", "hypertension", "overweight", "normal"],
        "avoid_for": [],
        "description": "Complete soy protein with all 9 essential amino acids and zero cholesterol."
    },
    {
        "id": "food_15",
        "name": "Grilled Fish / Salmon",
        "category": "Seafood",
        "calories_per_100g": 206,
        "protein_g": 22.0,
        "carbs_g": 0.0,
        "fat_g": 12.0,
        "fiber_g": 0.0,
        "gi_index": "Zero",
        "sodium_mg": 60,
        "diet_type": ["non_veg"],
        "tags": ["omega_3_epa_dha", "cardioprotective", "lean_protein"],
        "suitable_for": ["hypertension", "diabetes", "overweight", "normal"],
        "avoid_for": [],
        "description": "Packed with EPA & DHA Omega-3 fatty acids which lower triglycerides and arterial stiffness."
    }
]

UNHEALTHY_FOODS_DATABASE = [
    {
        "id": "avoid_1",
        "name": "Salty Pickles & Papads",
        "category": "Condiments",
        "risk_reason": "Extremely high sodium content. Triggers water retention and severe BP spikes.",
        "flagged_for": ["hypertension"]
    },
    {
        "id": "avoid_2",
        "name": "Sugary Beverages & Soft Drinks",
        "category": "Beverages",
        "risk_reason": "High fructose corn syrup causing rapid blood sugar surges and insulin resistance.",
        "flagged_for": ["diabetes", "overweight"]
    },
    {
        "id": "avoid_3",
        "name": "Deep Fried Snacks (Samosa, Pakora)",
        "category": "Fried Snacks",
        "risk_reason": "Trans fats and high calorie density exacerbating arterial plaque and weight gain.",
        "flagged_for": ["hypertension", "overweight", "diabetes"]
    },
    {
        "id": "avoid_4",
        "name": "Refined White Bread & Maida Products",
        "category": "Refined Grains",
        "risk_reason": "High Glycemic Index (GI > 70) stripped of fiber, causing quick glucose spikes.",
        "flagged_for": ["diabetes", "overweight"]
    },
    {
        "id": "avoid_5",
        "name": "Processed Meats & Canned Soups",
        "category": "Processed Foods",
        "risk_reason": "Preserved with high sodium and nitrates linked to hypertension.",
        "flagged_for": ["hypertension"]
    }
]

class NutritionEngine:
    @staticmethod
    def classify_bmi(bmi):
        if bmi is None:
            return "unknown", "Vitals missing"
        if bmi < 18.5:
            return "underweight", "Underweight (BMI < 18.5)"
        elif 18.5 <= bmi < 25.0:
            return "normal", "Normal Weight (BMI 18.5 - 24.9)"
        elif 25.0 <= bmi < 30.0:
            return "overweight", "Overweight (BMI 25.0 - 29.9)"
        else:
            return "obese", "Obese (BMI >= 30.0)"

    @staticmethod
    def classify_bp(systolic, diastolic):
        if systolic is None or diastolic is None:
            return "unknown", "BP reading missing"
        
        if systolic < 120 and diastolic < 80:
            return "normal", "Normal Blood Pressure (<120/80 mmHg)"
        elif 120 <= systolic <= 129 and diastolic < 80:
            return "elevated", "Elevated Blood Pressure (120-129/<80 mmHg)"
        elif (130 <= systolic <= 139) or (80 <= diastolic <= 89):
            return "hypertension_stage1", "Hypertension Stage 1 (130-139 / 80-89 mmHg)"
        else:
            return "hypertension_stage2", "Hypertension Stage 2 (≥140 / ≥90 mmHg)"

    @staticmethod
    def classify_sugar(fasting, random):
        # Prefers fasting sugar if available, falls back to random
        if fasting is not None:
            if fasting < 100:
                return "normal", "Normal Fasting Glucose (<100 mg/dL)"
            elif 100 <= fasting <= 125:
                return "prediabetes", "Pre-diabetic Fasting Glucose (100-125 mg/dL)"
            else:
                return "diabetes", "Diabetic Range Fasting Glucose (≥126 mg/dL)"
        elif random is not None:
            if random < 140:
                return "normal", "Normal Random Glucose (<140 mg/dL)"
            elif 140 <= random <= 199:
                return "prediabetes", "Pre-diabetic Random Glucose (140-199 mg/dL)"
            else:
                return "diabetes", "Diabetic Range Random Glucose (≥200 mg/dL)"
        return "unknown", "Blood sugar reading missing"

    @classmethod
    def generate_recommendations(cls, vitals):
        """
        Input: dict with bmi, bp_systolic, bp_diastolic, blood_sugar_fasting, blood_sugar_random, weight, height
        Output: Full dietary assessment dict.
        """
        bmi = vitals.get("bmi")
        bp_sys = vitals.get("bp_systolic")
        bp_dia = vitals.get("bp_diastolic")
        bs_fasting = vitals.get("blood_sugar_fasting")
        bs_random = vitals.get("blood_sugar_random")
        weight = vitals.get("weight") or 65.0

        bmi_cat, bmi_desc = cls.classify_bmi(bmi)
        bp_cat, bp_desc = cls.classify_bp(bp_sys, bp_dia)
        sugar_cat, sugar_desc = cls.classify_sugar(bs_fasting, bs_random)

        is_hypertensive = bp_cat in ["elevated", "hypertension_stage1", "hypertension_stage2"]
        is_diabetic = sugar_cat in ["prediabetes", "diabetes"]
        is_overweight = bmi_cat in ["overweight", "obese"]
        is_underweight = bmi_cat == "underweight"

        # Determine Caloric Targets & Macro Split
        # Base maintenance estimation: 30 kcal per kg body weight
        base_calories = int(weight * 30)
        
        if is_overweight:
            target_calories = max(1400, base_calories - 400)
            goal_desc = "Weight Management & Caloric Deficit"
            carb_pct, protein_pct, fat_pct = 45, 30, 25
        elif is_underweight:
            target_calories = base_calories + 400
            goal_desc = "Caloric Surplus & Muscle Mass Gain"
            carb_pct, protein_pct, fat_pct = 55, 25, 20
        elif is_diabetic:
            target_calories = base_calories
            goal_desc = "Low Glycemic Index & Glucose Control"
            carb_pct, protein_pct, fat_pct = 40, 30, 30
        elif is_hypertensive:
            target_calories = base_calories
            goal_desc = "DASH Diet & Sodium Control"
            carb_pct, protein_pct, fat_pct = 50, 25, 25
        else:
            target_calories = base_calories
            goal_desc = "Balanced Maintenance & Vitality"
            carb_pct, protein_pct, fat_pct = 50, 25, 25

        macro_targets = {
            "daily_calories_kcal": target_calories,
            "goal": goal_desc,
            "carbs_pct": carb_pct,
            "protein_pct": protein_pct,
            "fat_pct": fat_pct,
            "carbs_g": int((target_calories * (carb_pct / 100.0)) / 4),
            "protein_g": int((target_calories * (protein_pct / 100.0)) / 4),
            "fat_g": int((target_calories * (fat_pct / 100.0)) / 9),
            "fiber_g": 35 if (is_diabetic or is_overweight) else 28,
            "max_sodium_mg": 1500 if is_hypertensive else 2300
        }

        # Filter Foods
        recommended_foods = []
        for food in FOOD_DATABASE:
            # Match suitability
            suits = False
            if "normal" in food["suitable_for"]:
                suits = True
            if is_diabetic and "diabetes" in food["suitable_for"]:
                suits = True
            if is_hypertensive and "hypertension" in food["suitable_for"]:
                suits = True
            if is_overweight and "overweight" in food["suitable_for"]:
                suits = True
            if is_underweight and "underweight" in food["suitable_for"]:
                suits = True
            
            if suits:
                recommended_foods.append(food)

        # Flag Unhealthy Foods
        foods_to_avoid = []
        for item in UNHEALTHY_FOODS_DATABASE:
            flagged = False
            if is_hypertensive and "hypertension" in item["flagged_for"]:
                flagged = True
            if is_diabetic and "diabetes" in item["flagged_for"]:
                flagged = True
            if is_overweight and "overweight" in item["flagged_for"]:
                flagged = True
            if flagged or (not is_hypertensive and not is_diabetic and not is_overweight):
                foods_to_avoid.append(item)

        # Generate Clinical Health Tips
        health_tips = []
        if is_hypertensive:
            health_tips.append("Follow DASH diet guidelines: Limit total daily sodium intake below 1500mg (less than 1/2 tsp salt).")
            health_tips.append("Increase potassium & magnesium intake with dark leafy greens and seeds to naturally lower arterial pressure.")
        if is_diabetic:
            health_tips.append("Choose carbohydrates with Glycemic Index (GI) < 55. Pair complex carbs with lean protein to blunt glucose spikes.")
            health_tips.append("Eat a fiber-rich salad or steamed vegetables before primary carb-dense meals.")
        if is_overweight:
            health_tips.append("Maintain a 400-500 kcal daily deficit. Prioritize protein intake (25-30%) to preserve lean body mass.")
            health_tips.append("Drink 500ml of water 30 minutes before major meals to enhance satiety.")
        if not is_hypertensive and not is_diabetic and not is_overweight:
            health_tips.append("Maintain a colorful, fiber-rich whole-food diet with adequate hydration (2.5-3L daily).")
            health_tips.append("Include 30 minutes of moderate cardiovascular activity 5 days a week.")

        return {
            "vitals_summary": {
                "bmi": bmi,
                "bmi_category": bmi_cat,
                "bmi_description": bmi_desc,
                "bp_systolic": bp_sys,
                "bp_diastolic": bp_dia,
                "bp_category": bp_cat,
                "bp_description": bp_desc,
                "blood_sugar_fasting": bs_fasting,
                "blood_sugar_random": bs_random,
                "sugar_category": sugar_cat,
                "sugar_description": sugar_desc,
                "risk_flags": {
                    "hypertension": is_hypertensive,
                    "diabetes": is_diabetic,
                    "overweight": is_overweight,
                    "underweight": is_underweight
                }
            },
            "macro_targets": macro_targets,
            "recommended_foods": recommended_foods,
            "foods_to_avoid": foods_to_avoid,
            "health_tips": health_tips
        }

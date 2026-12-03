import random
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class HealthDataGenerator:
    """
    Robot Framework library for generating health-profile test data:
    blood groups, height/weight, BMI and allergy flags.

    Values are plausible screening-form data for testing, not medical advice.

    Examples:
    | ${blood}= | Generate Blood Group |
    | ${profile}= | Generate Health Profile |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    # O+ is the most common group; weight the draw accordingly.
    BLOOD_GROUP_WEIGHTS = [20, 5, 15, 3, 8, 2, 35, 12]
    COMMON_ALLERGIES = [
        "None", "None", "None",
        "Peanuts", "Penicillin", "Dust", "Pollen",
        "Seafood", "Lactose", "Aspirin",
    ]
    CHRONIC_CONDITIONS = [
        "None", "None", "None", "None",
        "Diabetes", "Hypertension", "Asthma",
    ]

    @keyword("Generate Blood Group")
    def generate_blood_group(self) -> str:
        """
        Generates a random blood group (weighted toward common groups).

        Returns:
            Blood group string (e.g. ``O+``).

        Example:
        | ${blood}= | Generate Blood Group |
        """
        return random.choices(self.BLOOD_GROUPS, weights=self.BLOOD_GROUP_WEIGHTS, k=1)[0]

    @keyword("Generate Height Cm")
    def generate_height_cm(self, min_cm: int = 150, max_cm: int = 200) -> int:
        """
        Generates a random height in centimeters.

        Args:
            min_cm: Lower bound.
            max_cm: Upper bound.

        Returns:
            Height integer.

        Example:
        | ${height}= | Generate Height Cm |
        """
        return random.randint(int(min_cm), int(max_cm))

    @keyword("Generate Weight Kg")
    def generate_weight_kg(self, min_kg: int = 45, max_kg: int = 120) -> int:
        """
        Generates a random weight in kilograms.

        Args:
            min_kg: Lower bound.
            max_kg: Upper bound.

        Returns:
            Weight integer.

        Example:
        | ${weight}= | Generate Weight Kg |
        """
        return random.randint(int(min_kg), int(max_kg))

    @keyword("Calculate BMI")
    def calculate_bmi(self, height_cm, weight_kg) -> float:
        """
        Calculates BMI from height and weight.

        Args:
            height_cm: Height in centimeters.
            weight_kg: Weight in kilograms.

        Returns:
            BMI float rounded to 1 decimal.

        Example:
        | ${bmi}= | Calculate BMI | 175 | 70 |
        """
        meters = float(height_cm) / 100.0
        if meters <= 0:
            raise ValueError("height_cm must be positive.")
        return round(float(weight_kg) / (meters ** 2), 1)

    @keyword("Generate Health Profile")
    def generate_health_profile(self) -> dict:
        """
        Generates a complete health profile dictionary with a
        consistent height/weight/BMI triple.

        Returns:
            Dictionary with blood_group, height_cm, weight_kg, bmi,
            allergy, chronic_condition and smoker.

        Example:
        | ${profile}= | Generate Health Profile |
        """
        height = self.generate_height_cm()
        weight = self.generate_weight_kg()
        bmi = self.calculate_bmi(height, weight)
        return {
            "blood_group": self.generate_blood_group(),
            "height_cm": height,
            "weight_kg": weight,
            "bmi": bmi,
            "bmi_category": self.get_bmi_category(bmi),
            "allergy": random.choice(self.COMMON_ALLERGIES),
            "chronic_condition": random.choice(self.CHRONIC_CONDITIONS),
            "smoker": random.choice([True, False]),
        }

    @keyword("Get BMI Category")
    def get_bmi_category(self, bmi) -> str:
        """
        Returns the WHO BMI category for a BMI value.

        Args:
            bmi: BMI number.

        Returns:
            Underweight, Normal, Overweight or Obese.

        Example:
        | ${cat}= | Get BMI Category | 22.5 |
        """
        value = float(bmi)
        if value < 18.5:
            return "Underweight"
        if value < 25.0:
            return "Normal"
        if value < 30.0:
            return "Overweight"
        return "Obese"

    @keyword("Generate Vaccination Record")
    def generate_vaccination_record(self) -> dict:
        """
        Generates a vaccination record (vaccine, dose, date, center, batch).

        Returns:
            Dictionary with vaccine, brand, dose_number, date,
            center and batch_no.

        Example:
        | ${record}= | Generate Vaccination Record |
        """
        from datetime import datetime, timedelta
        vaccines = [("Pfizer-BioNTech", "Comirnaty"), ("AstraZeneca", "Vaxzevria"),
                    ("Moderna", "Spikevax"), ("Johnson & Johnson", "Janssen")]
        centers = ["Al Olaya PHC", "King Fahd Hospital", "Drive-through Vaccination Center",
                   "Al Malaz Health Center", "Prince Sultan Hospital"]
        name, brand = random.choice(vaccines)
        days_ago = random.randint(30, 900)
        return {
            "vaccine": name,
            "brand": brand,
            "dose_number": random.randint(1, 3),
            "date": (datetime.now() - timedelta(days=days_ago)).strftime("%Y-%m-%d"),
            "center": random.choice(centers),
            "batch_no": "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ0123456789", k=8)),
        }

    @keyword("Generate Prescription")
    def generate_prescription(self) -> dict:
        """
        Generates an e-prescription dictionary (Wasfaty-style) with
        standard strengths and frequencies.

        Returns:
            Dictionary with medication, strength, frequency, duration_days,
            refills, quantity, doctor and date.

        Example:
        | ${rx}= | Generate Prescription |
        """
        from datetime import datetime
        from Libraries.Variables.Names import english_first_names, english_last_names
        medications = [
            ("Amoxicillin", "500mg"), ("Paracetamol", "500mg"),
            ("Ibuprofen", "400mg"), ("Omeprazole", "20mg"),
            ("Metformin", "500mg"), ("Atorvastatin", "20mg"),
            ("Loratadine", "10mg"), ("Salbutamol Inhaler", "100mcg"),
        ]
        frequencies = {"Once daily": 1, "Twice daily": 2,
                       "Three times daily": 3, "As needed": 1}
        name, strength = random.choice(medications)
        frequency = random.choice(list(frequencies.keys()))
        duration = random.randint(3, 30)
        return {
            "medication": name,
            "strength": strength,
            "frequency": frequency,
            "duration_days": duration,
            "refills": random.randint(0, 3),
            "quantity": frequencies[frequency] * duration,
            "doctor": f"Dr. {random.choice(english_first_names)} {random.choice(english_last_names)}",
            "date": datetime.now().strftime("%Y-%m-%d"),
        }

    @keyword("Generate Lab Result")
    def generate_lab_result(self) -> dict:
        """
        Generates a lab panel with values flagged against simplified
        adult reference ranges (documented in each test entry).

        Returns:
            Dictionary with tests (name, unit, value, low, high, flag)
            and abnormal_count.

        Example:
        | ${lab}= | Generate Lab Result |
        """
        panels = [
            {"name": "Hemoglobin", "unit": "g/dL", "low": 12.0, "high": 17.5},
            {"name": "WBC", "unit": "x10^9/L", "low": 4.5, "high": 11.0},
            {"name": "Platelets", "unit": "x10^9/L", "low": 150.0, "high": 450.0},
            {"name": "Fasting Glucose", "unit": "mg/dL", "low": 70.0, "high": 99.0},
            {"name": "Total Cholesterol", "unit": "mg/dL", "low": 125.0, "high": 200.0},
        ]
        results = []
        for panel in panels:
            span = panel["high"] - panel["low"]
            if random.random() < 0.7:
                value = round(random.uniform(panel["low"], panel["high"]), 1)
            elif random.choice([True, False]):
                value = round(panel["high"] + random.uniform(0.1, span * 0.3), 1)
            else:
                value = round(max(panel["low"] - random.uniform(0.1, span * 0.3), 0.1), 1)
            flag = "Normal" if panel["low"] <= value <= panel["high"] else ("High" if value > panel["high"] else "Low")
            results.append({**panel, "value": value, "flag": flag})
        return {"tests": results,
                "abnormal_count": sum(1 for r in results if r["flag"] != "Normal")}

    @keyword("Generate Vision Result")
    def generate_vision_result(self) -> dict:
        """
        Generates a Snellen vision test result for each eye.

        Returns:
            Dictionary with left and right values (6/6 .. 6/60 scale).

        Example:
        | ${vision}= | Generate Vision Result |
        """
        scale = ["6/6", "6/9", "6/12", "6/18", "6/24", "6/36", "6/60"]
        weights = [55, 15, 10, 8, 5, 4, 3]
        return {
            "left": random.choices(scale, weights=weights, k=1)[0],
            "right": random.choices(scale, weights=weights, k=1)[0],
        }

    @keyword("Calculate Due Date")
    def calculate_due_date(self, lmp_date: str, format: str = 'yyyy-mm-dd') -> str:
        """
        Calculates the estimated delivery date with Naegele's rule
        (LMP + 7 days - 3 months + 1 year).

        Args:
            lmp_date: Last menstrual period date (YYYY-MM-DD).
            format: Output format.

        Returns:
            EDD string.

        Example:
        | ${edd}= | Calculate Due Date | 2026-01-15 |
        """
        from datetime import datetime as _dt, timedelta
        import calendar
        from Libraries.Variables.Date import FORMATS
        try:
            lmp = _dt.strptime(str(lmp_date).strip(), "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for lmp_date.") from exc
        total_months = (lmp.year + 1) * 12 + (lmp.month - 1) - 3
        year, month0 = divmod(total_months, 12)
        month = month0 + 1
        day = min(lmp.day, calendar.monthrange(year, month)[1])
        edd = _dt(year, month, day) + timedelta(days=7)
        return edd.strftime(FORMATS.get(str(format).lower(), "%Y-%m-%d"))

    @keyword("Generate Vitals")
    def generate_vitals(self) -> dict:
        """
        Generates a vital-signs panel flagged against standard adult
        ranges (AHA blood pressure categories).

        Returns:
            Dictionary with systolic, diastolic, bp_category, heart_rate,
            spo2, temperature_c and flags.

        Example:
        | ${vitals}= | Generate Vitals |
        """
        systolic = random.randint(100, 170)
        diastolic = random.randint(60, 105)
        if systolic < 120 and diastolic < 80:
            bp_category = "Normal"
        elif systolic < 130 and diastolic < 80:
            bp_category = "Elevated"
        elif systolic < 140 or diastolic < 90:
            bp_category = "Hypertension Stage 1"
        else:
            bp_category = "Hypertension Stage 2"
        heart_rate = random.randint(55, 110)
        spo2 = random.randint(93, 100)
        temperature = round(random.uniform(36.0, 38.5), 1)
        return {
            "systolic": systolic,
            "diastolic": diastolic,
            "bp_category": bp_category,
            "heart_rate": heart_rate,
            "heart_rate_flag": "Normal" if 60 <= heart_rate <= 100 else "Abnormal",
            "spo2": spo2,
            "spo2_flag": "Normal" if spo2 >= 95 else "Low",
            "temperature_c": temperature,
            "temperature_flag": "Normal" if 36.1 <= temperature <= 37.2 else "Abnormal",
        }

    @keyword("Generate Pain Score")
    def generate_pain_score(self) -> dict:
        """
        Generates a 0-10 pain score with the standard category bands
        (0 None, 1-3 Mild, 4-6 Moderate, 7-10 Severe).

        Returns:
            Dictionary with score and category keys.

        Example:
        | ${pain}= | Generate Pain Score |
        """
        score = random.randint(0, 10)
        if score == 0:
            category = "None"
        elif score <= 3:
            category = "Mild"
        elif score <= 6:
            category = "Moderate"
        else:
            category = "Severe"
        return {"score": score, "category": category}

    @keyword("Calculate QSOFA")
    def calculate_qsofa(self, respiratory_rate, gcs: int, systolic_bp) -> dict:
        """
        Calculates the quick-SOFA sepsis screening score (1 point each for
        respiratory rate >= 22/min, GCS < 15, systolic BP <= 100 mmHg;
        score >= 2 flags high risk).

        Args:
            respiratory_rate: Breaths per minute.
            gcs: Glasgow Coma Scale total (3-15).
            systolic_bp: Systolic blood pressure in mmHg.

        Returns:
            Dictionary with score (0-3) and risk (Low/High) keys.

        Example:
        | ${qsofa}= | Calculate QSOFA | 24 | 15 | 95 |
        """
        points = 0
        if int(respiratory_rate) >= 22:
            points += 1
        if int(gcs) < 15:
            points += 1
        if float(systolic_bp) <= 100:
            points += 1
        return {"score": points, "risk": "High" if points >= 2 else "Low"}

    @keyword("Categorize Blood Pressure")
    def categorize_blood_pressure(self, systolic, diastolic) -> dict:
        """
        Categorizes blood pressure per AHA 2017 bands (Normal <120 and <80;
        Elevated 120-129 and <80; Stage 1 130-139 or 80-89;
        Stage 2 >=140 or >=90; Crisis >180 or >120).

        Args:
            systolic: Systolic pressure in mmHg.
            diastolic: Diastolic pressure in mmHg.

        Returns:
            Dictionary with systolic, diastolic and category keys.

        Example:
        | ${bp}= | Categorize Blood Pressure | 135 | 85 |
        """
        sys_mm = int(systolic)
        dia_mm = int(diastolic)
        if sys_mm > 180 or dia_mm > 120:
            category = "Hypertensive Crisis"
        elif sys_mm >= 140 or dia_mm >= 90:
            category = "Hypertension Stage 2"
        elif sys_mm >= 130 or dia_mm >= 80:
            category = "Hypertension Stage 1"
        elif sys_mm >= 120:
            category = "Elevated"
        else:
            category = "Normal"
        return {"systolic": sys_mm, "diastolic": dia_mm, "category": category}

    @keyword("Calculate BSA")
    def calculate_bsa(self, height_cm, weight_kg, method: str = "mosteller") -> dict:
        """
        Calculates body surface area: Mosteller (sqrt(height_cm x
        weight_kg / 3600)) or DuBois (0.007184 x W^0.425 x H^0.725).

        Args:
            height_cm: Height in centimetres.
            weight_kg: Weight in kilograms.
            method: ``mosteller`` (default) or ``dubois``.

        Returns:
            Dictionary with bsa_m2 and method keys.

        Example:
        | ${bsa}= | Calculate BSA | 170 | 70 |
        """
        height = float(height_cm)
        weight = float(weight_kg)
        if height <= 0 or weight <= 0:
            raise ValueError("height_cm and weight_kg must be positive.")
        kind = str(method).strip().lower()
        if kind == "mosteller":
            value = (height * weight / 3600.0) ** 0.5
        elif kind == "dubois":
            value = 0.007184 * (weight ** 0.425) * (height ** 0.725)
        else:
            raise ValueError("method must be 'mosteller' or 'dubois'.")
        return {"bsa_m2": round(value, 4), "method": kind}

    @keyword("Calculate Ideal Weight")
    def calculate_ideal_weight(self, height_cm, sex: str = "male") -> dict:
        """
        Calculates ideal body weight with the Devine formula
        (male 50 + 2.3/in over 5ft; female 45.5 + 2.3/in over 5ft;
        heights under 5ft return the base weight).

        Args:
            height_cm: Height in centimetres.
            sex: ``male`` (default) or ``female``.

        Returns:
            Dictionary with height_cm, sex and ideal_weight_kg keys.

        Example:
        | ${ibw}= | Calculate Ideal Weight | 178 | male |
        """
        height_in = float(height_cm) / 2.54
        kind = str(sex).strip().lower()
        if kind == "male":
            base = 50.0
        elif kind == "female":
            base = 45.5
        else:
            raise ValueError("sex must be 'male' or 'female'.")
        return {"height_cm": round(float(height_cm), 1), "sex": kind,
                "ideal_weight_kg": round(base + 2.3 * max(height_in - 60.0, 0.0), 2)}

    @keyword("Calculate APGAR")
    def calculate_apgar(self, appearance, pulse, grimace, activity, respiration) -> dict:
        """
        Scores the newborn APGAR assessment (5 criteria, 0-2 points each):
        7-10 normal, 4-6 fairly low, 0-3 critically low.

        Args:
            appearance: Skin color score 0-2.
            pulse: Heart rate score 0-2.
            grimace: Reflex irritability score 0-2.
            activity: Muscle tone score 0-2.
            respiration: Breathing score 0-2.

        Returns:
            Dictionary with score (0-10) and category keys.

        Example:
        | ${apgar}= | Calculate APGAR | 2 | 2 | 1 | 2 | 2 |
        """
        scores = [int(appearance), int(pulse), int(grimace), int(activity), int(respiration)]
        if any(s < 0 or s > 2 for s in scores):
            raise ValueError("Each APGAR component must be 0-2.")
        total = sum(scores)
        if total >= 7:
            category = "Normal"
        elif total >= 4:
            category = "Fairly Low"
        else:
            category = "Critically Low"
        return {"score": total, "category": category}

    @keyword("Calculate GCS")
    def calculate_gcs(self, eye, verbal, motor) -> dict:
        """
        Totals the Glasgow Coma Scale (eye 1-4, verbal 1-5, motor 1-6):
        13-15 mild, 9-12 moderate, 3-8 severe brain injury.

        Args:
            eye: Eye response 1-4.
            verbal: Verbal response 1-5.
            motor: Motor response 1-6.

        Returns:
            Dictionary with total (3-15) and severity keys.

        Example:
        | ${gcs}= | Calculate GCS | 4 | 5 | 6 |
        """
        eye_score, verbal_score, motor_score = int(eye), int(verbal), int(motor)
        if not 1 <= eye_score <= 4:
            raise ValueError("eye must be 1-4.")
        if not 1 <= verbal_score <= 5:
            raise ValueError("verbal must be 1-5.")
        if not 1 <= motor_score <= 6:
            raise ValueError("motor must be 1-6.")
        total = eye_score + verbal_score + motor_score
        if total >= 13:
            severity = "Mild"
        elif total >= 9:
            severity = "Moderate"
        else:
            severity = "Severe"
        return {"eye": eye_score, "verbal": verbal_score, "motor": motor_score,
                "total": total, "severity": severity}

    @keyword("Calculate BMR")
    def calculate_bmr(self, weight_kg, height_cm, age, sex: str = "male") -> dict:
        """
        Basal metabolic rate via Mifflin-St Jeor (men 10w + 6.25h
        - 5a + 5; women 10w + 6.25h - 5a - 161).

        Args:
            weight_kg: Weight in kilograms.
            height_cm: Height in centimetres.
            age: Age in years.
            sex: ``male`` (default) or ``female``.

        Returns:
            Dictionary with bmr_kcal_per_day and inputs.

        Example:
        | ${bmr}= | Calculate BMR | 70 | 178 | 30 | male |
        """
        weight, height, years = float(weight_kg), float(height_cm), int(age)
        kind = str(sex).strip().lower()
        if weight <= 0 or height <= 0 or years < 0:
            raise ValueError("weight/height must be positive and age >= 0.")
        if kind == "male":
            value = 10 * weight + 6.25 * height - 5 * years + 5
        elif kind == "female":
            value = 10 * weight + 6.25 * height - 5 * years - 161
        else:
            raise ValueError("sex must be 'male' or 'female'.")
        return {"bmr_kcal_per_day": round(value, 1), "weight_kg": weight,
                "height_cm": height, "age": years, "sex": kind}

    @keyword("Calculate Drug Remaining")
    def calculate_drug_remaining(self, initial_dose, half_life_hours, elapsed_hours) -> dict:
        """
        Remaining drug after exponential decay (half-life kinetics:
        remaining = initial x 0.5^(elapsed / half-life)).

        Args:
            initial_dose: Starting dose (mg).
            half_life_hours: Elimination half-life in hours.
            elapsed_hours: Elapsed time in hours.

        Returns:
            Dictionary with remaining_mg and eliminated_percent keys.

        Example:
        | ${dose}= | Calculate Drug Remaining | 100 | 6 | 6 |
        """
        initial, half_life, elapsed = float(initial_dose), float(half_life_hours), float(elapsed_hours)
        if initial < 0 or half_life <= 0 or elapsed < 0:
            raise ValueError("initial/elapsed must be >= 0 and half-life > 0.")
        remaining = round(initial * (0.5 ** (elapsed / half_life)), 4)
        eliminated = round((1.0 - remaining / initial) * 100.0, 2) if initial else 0.0
        return {"initial_dose_mg": initial, "half_life_hours": half_life,
                "elapsed_hours": elapsed, "remaining_mg": remaining,
                "eliminated_percent": eliminated}

    @keyword("Get Pregnancy Trimester")
    def get_pregnancy_trimester(self, week: int) -> dict:
        """
        Maps a gestational week to its trimester (1-13 first,
        14-27 second, 28-42 third).

        Args:
            week: Gestational week 1-42.

        Returns:
            Dictionary with week and trimester keys.

        Example:
        | ${tri}= | Get Pregnancy Trimester | 20 |
        """
        value = int(week)
        if not 1 <= value <= 42:
            raise ValueError("week must be 1-42.")
        if value <= 13:
            trimester = "First"
        elif value <= 27:
            trimester = "Second"
        else:
            trimester = "Third"
        return {"week": value, "trimester": trimester}

    BLOOD_COMPATIBILITY = {
        "O-": {"donate": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
               "receive": ["O-"]},
        "O+": {"donate": ["O+", "A+", "B+", "AB+"],
               "receive": ["O-", "O+"]},
        "A-": {"donate": ["A-", "A+", "AB-", "AB+"],
               "receive": ["O-", "A-"]},
        "A+": {"donate": ["A+", "AB+"],
               "receive": ["O-", "O+", "A-", "A+"]},
        "B-": {"donate": ["B-", "B+", "AB-", "AB+"],
               "receive": ["O-", "B-"]},
        "B+": {"donate": ["B+", "AB+"],
               "receive": ["O-", "O+", "B-", "B+"]},
        "AB-": {"donate": ["AB-", "AB+"],
                "receive": ["O-", "A-", "B-", "AB-"]},
        "AB+": {"donate": ["AB+"],
                "receive": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]},
    }

    @keyword("Get Blood Compatibility")
    def get_blood_compatibility(self, blood_group: str) -> dict:
        """
        Red-cell transfusion compatibility (O- universal donor,
        AB+ universal recipient).

        Args:
            blood_group: ABO/Rh group (e.g. ``A+``).

        Returns:
            Dictionary with blood_group, can_donate_to and
            can_receive_from keys.

        Example:
        | ${compat}= | Get Blood Compatibility | A+ |
        """
        group = str(blood_group).strip().upper()
        if group not in self.BLOOD_COMPATIBILITY:
            raise ValueError(f"Unknown blood group '{blood_group}'.")
        entry = self.BLOOD_COMPATIBILITY[group]
        return {"blood_group": group,
                "can_donate_to": list(entry["donate"]),
                "can_receive_from": list(entry["receive"])}

    @keyword("Calculate Heart Rate Zones")
    def calculate_heart_rate_zones(self, age, resting_hr, intensity: float = 0.7) -> dict:
        """
        Karvonen target heart rate ((220 - age - resting) x intensity
        + resting; zones reported for 50/60/70/80/85% intensities).

        Args:
            age: Age in years.
            resting_hr: Resting heart rate in bpm.
            intensity: Target intensity 0.1-1.0 (default 0.7).

        Returns:
            Dictionary with hr_max, target and zones keys.

        Example:
        | ${zones}= | Calculate Heart Rate Zones | 30 | 60 |
        """
        years, rest, level = int(age), int(resting_hr), float(intensity)
        if years < 1 or rest < 1 or not 0.1 <= level <= 1.0:
            raise ValueError("age/resting_hr must be positive, intensity 0.1-1.0.")
        hr_max = 220 - years
        reserve = hr_max - rest
        if reserve < 1:
            raise ValueError("resting_hr must be below 220 - age.")
        zones = {f"{int(p * 100)}%": round(reserve * p + rest, 1)
                 for p in (0.5, 0.6, 0.7, 0.8, 0.85)}
        return {"age": years, "resting_hr": rest, "hr_max": hr_max,
                "intensity": level, "target": zones[f"{int(level * 100)}%"]
                if f"{int(level * 100)}%" in zones else round(reserve * level + rest, 1),
                "zones": zones}

    @keyword("Calculate Macro Calories")
    def calculate_macro_calories(self, protein_g, carbs_g, fat_g) -> dict:
        """
        Food energy via Atwater factors (protein 4, carbs 4,
        fat 9 kcal/g).

        Args:
            protein_g: Protein grams.
            carbs_g: Carbohydrate grams.
            fat_g: Fat grams.

        Returns:
            Dictionary with grams, calories per macro and total_kcal.

        Example:
        | ${kcal}= | Calculate Macro Calories | 10 | 20 | 10 |
        """
        protein, carbs, fat = float(protein_g), float(carbs_g), float(fat_g)
        if protein < 0 or carbs < 0 or fat < 0:
            raise ValueError("macro grams must not be negative.")
        protein_kcal, carbs_kcal, fat_kcal = protein * 4.0, carbs * 4.0, fat * 9.0
        return {"protein_g": protein, "carbs_g": carbs, "fat_g": fat,
                "protein_kcal": protein_kcal, "carbs_kcal": carbs_kcal,
                "fat_kcal": fat_kcal,
                "total_kcal": round(protein_kcal + carbs_kcal + fat_kcal, 1)}

    @keyword("Calculate MAP")
    def calculate_map(self, systolic, diastolic) -> dict:
        """
        Mean arterial pressure ((systolic + 2 x diastolic) / 3):
        below 70 low, 70-100 normal, above 100 high.

        Args:
            systolic: Systolic pressure in mmHg.
            diastolic: Diastolic pressure in mmHg.

        Returns:
            Dictionary with map and category keys.

        Example:
        | ${map}= | Calculate MAP | 120 | 80 |
        """
        sys_mm, dia_mm = float(systolic), float(diastolic)
        if sys_mm <= 0 or dia_mm <= 0 or dia_mm > sys_mm:
            raise ValueError("Require 0 < diastolic <= systolic.")
        value = round((sys_mm + 2.0 * dia_mm) / 3.0, 1)
        if value < 70.0:
            category = "Low"
        elif value <= 100.0:
            category = "Normal"
        else:
            category = "High"
        return {"systolic": sys_mm, "diastolic": dia_mm,
                "map": value, "category": category}

    @keyword("Calculate Shock Index")
    def calculate_shock_index(self, heart_rate, systolic_bp) -> dict:
        """
        Shock index (heart rate / systolic BP); >= 0.9 flags
        concern per the common emergency threshold.

        Args:
            heart_rate: Heart rate in bpm.
            systolic_bp: Systolic pressure in mmHg.

        Returns:
            Dictionary with index and flag (Normal/Concern) keys.

        Example:
        | ${si}= | Calculate Shock Index | 110 | 100 |
        """
        heart, systolic = float(heart_rate), float(systolic_bp)
        if heart <= 0 or systolic <= 0:
            raise ValueError("heart_rate and systolic_bp must be positive.")
        index = round(heart / systolic, 2)
        return {"heart_rate": heart, "systolic_bp": systolic,
                "shock_index": index,
                "flag": "Concern" if index >= 0.9 else "Normal"}

    @keyword("Categorize Fasting Glucose")
    def categorize_fasting_glucose(self, glucose_mg_dl) -> dict:
        """
        Fasting glucose per ADA cutoffs (mg/dL): below 100 normal,
        100-125 prediabetes, 126+ diabetes.

        Args:
            glucose_mg_dl: Fasting glucose value.

        Returns:
            Dictionary with value, unit and category keys.

        Example:
        | ${g}= | Categorize Fasting Glucose | 110 |
        """
        value = float(glucose_mg_dl)
        if value <= 0:
            raise ValueError("glucose must be positive.")
        if value < 100.0:
            category = "Normal"
        elif value <= 125.0:
            category = "Prediabetes"
        else:
            category = "Diabetes"
        return {"glucose_mg_dl": value, "unit": "mg/dL", "category": category}

    @keyword("Categorize LDL")
    def categorize_ldl(self, ldl_mg_dl) -> dict:
        """
        LDL cholesterol per ATP III bands (mg/dL): <100 optimal,
        100-129 near optimal, 130-159 borderline high,
        160-189 high, 190+ very high.

        Args:
            ldl_mg_dl: LDL cholesterol value.

        Returns:
            Dictionary with value, unit and category keys.

        Example:
        | ${ldl}= | Categorize LDL | 145 |
        """
        value = float(ldl_mg_dl)
        if value <= 0:
            raise ValueError("LDL must be positive.")
        if value < 100.0:
            category = "Optimal"
        elif value < 130.0:
            category = "Near Optimal"
        elif value < 160.0:
            category = "Borderline High"
        elif value < 190.0:
            category = "High"
        else:
            category = "Very High"
        return {"ldl_mg_dl": value, "unit": "mg/dL", "category": category}

    @keyword("Calculate Creatinine Clearance")
    def calculate_creatinine_clearance(self, age, weight_kg,
                                       serum_creatinine, sex: str = "male") -> dict:
        """
        Creatinine clearance via Cockcroft-Gault
        (((140 - age) x weight [x 0.85 if female]) / (72 x Scr)).

        Args:
            age: Age in years.
            weight_kg: Weight in kilograms.
            serum_creatinine: Serum creatinine in mg/dL.
            sex: ``male`` (default) or ``female``.

        Returns:
            Dictionary with clearance_ml_min and inputs.

        Example:
        | ${crcl}= | Calculate Creatinine Clearance | 60 | 70 | 1.0 |
        """
        years, weight, scr = int(age), float(weight_kg), float(serum_creatinine)
        kind = str(sex).strip().lower()
        if years < 18 or weight <= 0 or scr <= 0:
            raise ValueError("Require age >= 18, weight > 0, creatinine > 0.")
        if kind not in ("male", "female"):
            raise ValueError("sex must be 'male' or 'female'.")
        clearance = (140 - years) * weight / (72.0 * scr)
        if kind == "female":
            clearance *= 0.85
        return {"clearance_ml_min": round(clearance, 1), "age": years,
                "weight_kg": weight, "serum_creatinine_mg_dl": scr,
                "sex": kind}

    RULE_OF_NINES = {
        "head": 9.0, "anterior_torso": 18.0,
        "posterior_torso": 18.0, "left_arm": 9.0, "right_arm": 9.0,
        "left_leg": 18.0, "right_leg": 18.0, "perineum": 1.0,
    }

    @keyword("Calculate Burn Area")
    def calculate_burn_area(self, areas) -> dict:
        """
        Burn extent via the Wallace rule of nines (head/neck 9,
        each arm 9, each leg 18, torso front/back 18 each,
        perineum 1; sums to 100).

        Args:
            areas: List of burned regions (e.g. ``["head", "left_arm"]``).

        Returns:
            Dictionary with areas, tbsa_percent and severity keys
            (minor <10, moderate 10-20, major >20).

        Example:
        | ${burn}= | Calculate Burn Area | head,left_arm |
        """
        if isinstance(areas, str):
            parts = [a.strip().lower().replace(" ", "_") for a in areas.split(",")]
        else:
            parts = [str(a).strip().lower().replace(" ", "_") for a in list(areas)]
        unknown = [a for a in parts if a not in self.RULE_OF_NINES]
        if unknown or not parts:
            raise ValueError(f"Unknown burn region(s): {unknown or parts}. "
                             f"Valid: {', '.join(sorted(self.RULE_OF_NINES))}.")
        total = round(sum(self.RULE_OF_NINES[a] for a in parts), 1)
        if total < 10.0:
            severity = "Minor"
        elif total <= 20.0:
            severity = "Moderate"
        else:
            severity = "Major"
        return {"areas": parts, "tbsa_percent": total, "severity": severity}

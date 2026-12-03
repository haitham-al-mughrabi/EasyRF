import random
from datetime import datetime, timedelta
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.HealthDataGenerator import HealthDataGenerator
from Libraries.Utilities.AppointmentDataGenerator import AppointmentDataGenerator


@library(doc_format='ROBOT')
class ClinicDataGenerator:
    """
    Robot Framework library for clinic-operations test data:
    visits with triage priority, referrals, pre-authorizations,
    vaccine dose schedules and lab delta checks.

    Dose intervals follow the standard schedules (Hepatitis B 0/1/6
    months, HPV 0/2/6 months, Flu annual); lab delta flags use a
    20% default threshold.

    Examples:
    | ${visit}= | Generate Clinic Visit |
    | ${referral}= | Generate Referral |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    COMPLAINTS = {
        "Chest discomfort": "Emergency",
        "Abdominal pain": "Urgent",
        "Dizziness": "Urgent",
        "Fever and cough": "Routine",
        "Headache": "Routine",
        "Back pain": "Routine",
        "Skin rash": "Routine",
        "Sore throat": "Routine",
    }
    PROCEDURES = ["MRI Scan", "CT Scan", "Colonoscopy", "Physiotherapy (10 sessions)",
                  "Minor Surgery", "Lab Panel"]
    DOSE_SCHEDULES_MONTHS = {
        "Hepatitis B": [0, 1, 6],
        "HPV": [0, 2, 6],
        "Flu": [0],
    }

    def __init__(self):
        self.identity = IdentityGenerator()
        self.health = HealthDataGenerator()
        self.appointments = AppointmentDataGenerator()

    @keyword("Generate Clinic Visit")
    def generate_clinic_visit(self, complaint: str = None) -> dict:
        """
        Generates a clinic visit with triage priority and vitals.

        Args:
            complaint: Presenting complaint (random when omitted).

        Returns:
            Dictionary with visit_id, patient, complaint, priority,
            vitals and status.

        Example:
        | ${visit}= | Generate Clinic Visit |
        """
        chosen = complaint or random.choice(list(self.COMPLAINTS.keys()))
        if chosen not in self.COMPLAINTS:
            raise ValueError(f"Unknown complaint '{complaint}'.")
        return {
            "visit_id": f"VST-{''.join(random.choices('0123456789', k=6))}",
            "patient": self.identity.generate_random_person(),
            "complaint": chosen,
            "priority": self.COMPLAINTS[chosen],
            "vitals": self.health.generate_vitals(),
            "status": "Checked-in",
        }

    @keyword("Generate Referral")
    def generate_referral(self, to_specialty: str = None) -> dict:
        """
        Generates a specialist referral with a 30-day validity window.

        Args:
            to_specialty: Target specialty (random when omitted).

        Returns:
            Dictionary with referral_id, from_specialty, to_specialty,
            referring_doctor, reason, valid_until and status.

        Example:
        | ${referral}= | Generate Referral | to_specialty=Cardiology |
        """
        specialties = self.appointments.get_specialties()
        target = to_specialty or random.choice(specialties)
        if target not in specialties:
            raise ValueError(f"Unknown specialty '{to_specialty}'.")
        doctor = self.identity.generate_random_full_name()
        return {
            "referral_id": f"RFR-{''.join(random.choices('0123456789', k=6))}",
            "from_specialty": "General Medicine",
            "to_specialty": target,
            "referring_doctor": f"Dr. {doctor}",
            "reason": "Further evaluation requested.",
            "valid_until": (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
            "status": "Issued",
        }

    @keyword("Generate Pre Authorization")
    def generate_pre_authorization(self, procedure: str = None) -> dict:
        """
        Generates an insurance pre-authorization decision.

        Args:
            procedure: Procedure name (random when omitted).

        Returns:
            Dictionary with auth_code, procedure, requested_amount,
            approved_amount, status and currency.

        Example:
        | ${pa}= | Generate Pre Authorization |
        """
        chosen = procedure or random.choice(self.PROCEDURES)
        requested = round(random.uniform(500.0, 8000.0), 2)
        roll = random.random()
        if roll < 0.6:
            approved, status = requested, "Approved"
        elif roll < 0.9:
            approved, status = round(requested * random.uniform(0.5, 0.9), 2), "Partially Approved"
        else:
            approved, status = 0.0, "Rejected"
        return {
            "auth_code": f"PA-{''.join(random.choices('0123456789', k=6))}",
            "procedure": chosen,
            "requested_amount": requested,
            "approved_amount": approved,
            "status": status,
            "currency": "SAR",
        }

    @keyword("Generate Dose Schedule")
    def generate_dose_schedule(self, vaccine: str = "Hepatitis B",
                               start_date: str = None) -> dict:
        """
        Generates a vaccine dose schedule from the standard intervals.

        Args:
            vaccine: Hepatitis B (0/1/6 months), HPV (0/2/6) or Flu (single).
            start_date: First-dose date YYYY-MM-DD (today when omitted).

        Returns:
            Dictionary with vaccine, start_date and doses
            (dose_no, due_date, status).

        Example:
        | ${sched}= | Generate Dose Schedule | vaccine=HPV |
        """
        if vaccine not in self.DOSE_SCHEDULES_MONTHS:
            raise ValueError(f"Unknown vaccine '{vaccine}'. Valid: {', '.join(self.DOSE_SCHEDULES_MONTHS.keys())}.")
        import calendar as _cal
        try:
            start = datetime.strptime(str(start_date), "%Y-%m-%d") if start_date else datetime.now()
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD' for start_date.") from exc
        doses = []
        for number, offset in enumerate(self.DOSE_SCHEDULES_MONTHS[vaccine], start=1):
            total = start.year * 12 + (start.month - 1) + offset
            year, month0 = divmod(total, 12)
            month = month0 + 1
            due = datetime(year, month, min(start.day, _cal.monthrange(year, month)[1]))
            doses.append({"dose_no": number, "due_date": due.strftime("%Y-%m-%d"),
                          "status": "Scheduled"})
        return {"vaccine": vaccine, "start_date": start.strftime("%Y-%m-%d"), "doses": doses}

    @keyword("Check Lab Delta")
    def check_lab_delta(self, test_name: str, previous, current,
                        threshold_percent: float = 20.0) -> dict:
        """
        Delta-checks two consecutive lab results against a change threshold.

        Args:
            test_name: Test name (e.g. Fasting Glucose).
            previous: Previous value.
            current: Current value.
            threshold_percent: Flag threshold on absolute change.

        Returns:
            Dictionary with test_name, previous, current, change_percent
            and flagged keys.

        Example:
        | ${delta}= | Check Lab Delta | Fasting Glucose | 95 | 120 |
        """
        old, new = float(previous), float(current)
        if old == 0:
            raise ValueError("previous must not be zero.")
        change = round((new - old) / abs(old) * 100.0, 1)
        return {"test_name": str(test_name), "previous": old, "current": new,
                "change_percent": change,
                "flagged": abs(change) >= float(threshold_percent)}

    @keyword("Generate Hospital")
    def generate_hospital(self, city: str = None) -> dict:
        """
        Generates a major Saudi hospital (stable public names, for
        referrals/admissions testing).

        Args:
            city: Filter by city (Riyadh, Jeddah, Dammam or Mecca).

        Returns:
            Dictionary with name, city and sector (public/private) keys.

        Example:
        | ${hospital}= | Generate Hospital |
        """
        hospitals = [
            ("King Saud Medical City", "Riyadh", "public"),
            ("King Fahd Medical City", "Riyadh", "public"),
            ("King Faisal Specialist Hospital", "Riyadh", "public"),
            ("Prince Sultan Military Medical City", "Riyadh", "public"),
            ("King Khalid University Hospital", "Riyadh", "public"),
            ("Dr. Sulaiman Al Habib Hospital", "Riyadh", "private"),
            ("Dallah Hospital", "Riyadh", "private"),
            ("Al Hammadi Hospital", "Riyadh", "private"),
            ("King Abdulaziz University Hospital", "Jeddah", "public"),
            ("King Fahad Armed Forces Hospital", "Jeddah", "public"),
            ("Saudi German Hospital", "Jeddah", "private"),
            ("Al Mouwasat Hospital", "Dammam", "private"),
            ("King Fahd Hospital of the University", "Dammam", "public"),
            ("Al Noor Specialist Hospital", "Mecca", "public"),
        ]
        pool = hospitals if city is None else [h for h in hospitals if h[1] == str(city).strip().title()]
        if not pool:
            raise ValueError(f"No listed hospital in '{city}'.")
        name, town, sector = random.choice(pool)
        return {"name": name, "city": town, "sector": sector}

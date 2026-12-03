import random
from typing import List
from robot.api.deco import keyword, library
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator
from Libraries.Utilities.DateTimeGenerator import DateTimeGenerator


@library(doc_format='ROBOT')
class EmploymentDataGenerator:
    """
    Robot Framework library for generating employment test data:
    job titles (English + Arabic), departments, employment types,
    employee IDs and experience bands.

    Stdlib only, no extra dependencies.

    Examples:
    | ${title}= | Generate Job Title | language=ar |
    | ${emp}= | Generate Employee Record |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    JOB_TITLES_EN = [
        "Software Engineer", "QA Engineer", "Test Automation Engineer",
        "Product Manager", "Project Manager", "Business Analyst",
        "Data Analyst", "HR Specialist", "Accountant", "Sales Executive",
        "Customer Support Representative", "Network Engineer",
        "System Administrator", "UI Designer", "DevOps Engineer",
        "Technical Writer", "Operations Supervisor", "Branch Manager",
        "Receptionist", "Driver",
    ]
    JOB_TITLES_AR = [
        "مهندس برمجيات", "مهندس ضمان الجودة", "مهندس أتمتة اختبار",
        "مدير منتج", "مدير مشروع", "محلل أعمال",
        "محلل بيانات", "أخصائي موارد بشرية", "محاسب", "مندوب مبيعات",
        "ممثل خدمة عملاء", "مهندس شبكات",
        "مسؤول أنظمة", "مصمم واجهات", "مهندس ديف أوبس",
        "كاتب تقني", "مشرف عمليات", "مدير فرع",
        "موظف استقبال", "سائق",
    ]
    DEPARTMENTS = [
        "Engineering", "Quality Assurance", "Human Resources", "Finance",
        "Sales", "Customer Support", "Marketing", "Operations",
        "Information Technology", "Legal",
    ]
    EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Temporary", "Remote"]
    CONTRACT_DURATIONS_MONTHS = [3, 6, 12, 24, 36]

    @keyword("Generate Job Title")
    def generate_job_title(self, language: str = "en") -> str:
        """
        Generates a random job title.

        Args:
            language: ``en`` for English, ``ar`` for Arabic.

        Returns:
            Job title string.

        Example:
        | ${title}= | Generate Job Title | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            return random.choice(self.JOB_TITLES_AR)
        if normalized == "en":
            return random.choice(self.JOB_TITLES_EN)
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate Department")
    def generate_department(self) -> str:
        """
        Generates a random department name.

        Returns:
            Department string.

        Example:
        | ${dept}= | Generate Department |
        """
        return random.choice(self.DEPARTMENTS)

    @keyword("Generate Employment Type")
    def generate_employment_type(self) -> str:
        """
        Generates a random employment type.

        Returns:
            Employment type string.

        Example:
        | ${type}= | Generate Employment Type |
        """
        return random.choice(self.EMPLOYMENT_TYPES)

    @keyword("Generate Employee ID")
    def generate_employee_id(self, prefix: str = "EMP") -> str:
        """
        Generates an employee ID (prefix + 6 digits).

        Args:
            prefix: ID prefix.

        Returns:
            Employee ID string.

        Example:
        | ${eid}= | Generate Employee ID |
        """
        return f"{prefix}{''.join(random.choices('0123456789', k=6))}"

    @keyword("Generate Years Of Experience")
    def generate_years_of_experience(self, min_years: int = 0, max_years: int = 20) -> int:
        """
        Generates random years of experience.

        Args:
            min_years: Lower bound.
            max_years: Upper bound.

        Returns:
            Years integer.

        Example:
        | ${exp}= | Generate Years Of Experience | min_years=2 |
        """
        return random.randint(int(min_years), int(max_years))

    @keyword("Generate Employee Record")
    def generate_employee_record(self, language: str = "en") -> dict:
        """
        Generates a complete employee record dictionary.

        Args:
            language: ``en`` or ``ar`` job title language.

        Returns:
            Dictionary with employee_id, job_title, department,
            employment_type and years_of_experience (plus
            contract_duration_months for Contract type).

        Example:
        | ${emp}= | Generate Employee Record |
        """
        employment_type = self.generate_employment_type()
        record = {
            "employee_id": self.generate_employee_id(),
            "job_title": self.generate_job_title(language=language),
            "department": self.generate_department(),
            "employment_type": employment_type,
            "years_of_experience": self.generate_years_of_experience(),
        }
        if employment_type == "Contract":
            record["contract_duration_months"] = random.choice(self.CONTRACT_DURATIONS_MONTHS)
        return record

    @keyword("Generate Multiple Job Titles")
    def generate_multiple_job_titles(self, count=5, language: str = "en") -> List[str]:
        """
        Generates multiple job titles (duplicates allowed).

        Args:
            count: How many titles to generate.
            language: ``en`` or ``ar``.

        Returns:
            List of job title strings.

        Example:
        | @{titles}= | Generate Multiple Job Titles | count=10 | language=ar |
        """
        return [self.generate_job_title(language=language) for _ in range(int(count))]

    @keyword("Generate Payslip")
    def generate_payslip(self, basic_salary=None) -> dict:
        """
        Generates a consistent monthly payslip (housing 25% + transport 10%
        of basic, deductions at the given rate, net = gross - deductions).

        Args:
            basic_salary: Basic salary (random 5000-40000 when omitted).

        Returns:
            Dictionary with basic, allowances, gross, deductions, net
            and currency — net always reconciles.

        Example:
        | ${payslip}= | Generate Payslip |
        """
        basic = round(float(basic_salary), 2) if basic_salary is not None else float(random.randint(5000, 40000))
        housing = round(basic * 0.25, 2)
        transport = round(basic * 0.10, 2)
        gross = round(basic + housing + transport, 2)
        deductions = round(gross * 0.0975, 2)
        return {
            "basic": basic,
            "housing_allowance": housing,
            "transport_allowance": transport,
            "gross": gross,
            "deductions": deductions,
            "net": round(gross - deductions, 2),
            "currency": "SAR",
        }

    @keyword("Generate Offer Letter")
    def generate_offer_letter(self, language: str = "en") -> dict:
        """
        Generates a job offer letter dictionary with a future start date.

        Args:
            language: ``en`` or ``ar`` job title language.

        Returns:
            Dictionary with offer_id, position, department, salary,
            currency, start_date, benefits and probation_months.

        Example:
        | ${offer}= | Generate Offer Letter |
        """
        dates = FutureDateGenerator()
        return {
            "offer_id": f"OFR-{''.join(random.choices('0123456789', k=6))}",
            "position": self.generate_job_title(language=language),
            "department": self.generate_department(),
            "salary": float(random.randint(8000, 30000)),
            "currency": "SAR",
            "start_date": dates.generate_future_date(unit="days", amount=random.randint(14, 60)),
            "benefits": random.sample(
                ["Medical Insurance", "Annual Flight Tickets", "Housing Allowance",
                 "Transport Allowance", "Annual Bonus", "Education Allowance"],
                k=random.randint(2, 4)),
            "probation_months": random.choice([3, 6]),
        }

    @keyword("Generate Attendance Record")
    def generate_attendance_record(self, employee_id: str = None) -> dict:
        """
        Generates an attendance record (past weekday, check-in/out,
        late flag with minutes).

        Args:
            employee_id: Employee ID (random EMP-XXXXXX when omitted).

        Returns:
            Dictionary with employee_id, date, check_in, check_out,
            late, minutes_late and status.

        Example:
        | ${att}= | Generate Attendance Record |
        """
        dates = DateTimeGenerator()
        record_date = dates.generate_past_date(days_back=1, max_days_back=30)
        if random.random() < 0.08:
            return {
                "employee_id": employee_id or self.generate_employee_id(),
                "date": record_date,
                "check_in": None,
                "check_out": None,
                "late": False,
                "minutes_late": 0,
                "status": "Absent",
            }
        check_in_minutes = random.randint(7 * 60 + 30, 9 * 60 + 30)
        work_minutes = random.randint(8 * 60, 9 * 60 + 30)
        check_in = f"{check_in_minutes // 60:02d}:{check_in_minutes % 60:02d}"
        check_out_minutes = check_in_minutes + work_minutes
        check_out = f"{check_out_minutes // 60:02d}:{check_out_minutes % 60:02d}"
        late_after = 8 * 60 + 15
        late = check_in_minutes > late_after
        return {
            "employee_id": employee_id or self.generate_employee_id(),
            "date": record_date,
            "check_in": check_in,
            "check_out": check_out,
            "late": late,
            "minutes_late": max(check_in_minutes - late_after, 0) if late else 0,
            "status": "Late" if late else "Present",
        }

    @keyword("Calculate End Of Service")
    def calculate_end_of_service(self, monthly_salary, years_of_service) -> float:
        """
        Calculates Saudi end-of-service award (Labor Law Article 84):
        half a month's wage per year for the first 5 years plus
        a full month per additional year.

        Args:
            monthly_salary: Monthly salary.
            years_of_service: Years of service (fractions allowed).

        Returns:
            Award amount float rounded to 2 decimals.

        Example:
        | ${eos}= | Calculate End Of Service | 10000 | 7 |
        """
        salary = float(monthly_salary)
        years = float(years_of_service)
        if years < 0:
            raise ValueError("years_of_service must not be negative.")
        first_five = min(years, 5.0) * 0.5
        beyond_five = max(years - 5.0, 0.0) * 1.0
        return round((first_five + beyond_five) * salary, 2)

    @keyword("Calculate Annual Leave")
    def calculate_annual_leave(self, years_of_service) -> int:
        """
        Returns the Saudi statutory annual leave balance (Labor Law
        Article 109): 21 days, or 30 days after 5 years of service.

        Args:
            years_of_service: Years of service.

        Returns:
            Leave days integer (21 or 30).

        Example:
        | ${leave}= | Calculate Annual Leave | 6 |
        """
        return 30 if float(years_of_service) >= 5 else 21

    @keyword("Calculate Notice Period")
    def calculate_notice_period(self, paid_monthly: bool = True) -> int:
        """
        Returns the Saudi statutory notice period (Labor Law Article 75):
        60 days for monthly-paid workers, 30 days otherwise.

        Args:
            paid_monthly: Whether the worker is paid monthly.

        Returns:
            Notice days integer (60 or 30).

        Example:
        | ${notice}= | Calculate Notice Period |
        """
        return 60 if paid_monthly else 30

    @keyword("Calculate Overtime Pay")
    def calculate_overtime_pay(self, hourly_rate, overtime_hours, multiplier: float = 1.5) -> dict:
        """
        Prices overtime hours (Saudi Labor Law: overtime at 150%).

        Args:
            hourly_rate: Normal hourly rate.
            overtime_hours: Overtime hours worked.
            multiplier: Overtime multiplier (default 1.5).

        Returns:
            Dictionary with overtime_hours, multiplier and overtime_pay keys.

        Example:
        | ${ot}= | Calculate Overtime Pay | 100 | 2 |
        """
        rate = round(float(hourly_rate), 2)
        hours = float(overtime_hours)
        factor = float(multiplier)
        if rate < 0 or hours < 0 or factor < 1:
            raise ValueError("rate/hours must be >= 0 and multiplier >= 1.")
        return {"hourly_rate": rate, "overtime_hours": hours, "multiplier": factor,
                "overtime_pay": round(rate * hours * factor, 2), "currency": "SAR"}

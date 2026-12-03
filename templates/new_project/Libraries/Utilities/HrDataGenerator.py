import random
from robot.api.deco import keyword, library
from Libraries.Utilities.EmploymentDataGenerator import EmploymentDataGenerator
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.DateTimeGenerator import DateTimeGenerator
from Libraries.Utilities.FutureDateGenerator import FutureDateGenerator


@library(doc_format='ROBOT')
class HrDataGenerator:
    """
    Robot Framework library for HR-operations test data:
    onboarding checklists, probation reviews, leave requests with
    working-day counts, salary reviews and teams.

    Examples:
    | ${checklist}= | Generate Onboarding Checklist |
    | ${leave}= | Generate Leave Request | leave_type=Annual |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    ONBOARDING_TASKS = [
        "Submit ID documents", "Sign employment contract",
        "Open bank account for payroll", "Collect laptop and access card",
        "Complete safety training", "Set up email and HR portal",
        "Meet the team", "Agree probation goals",
    ]
    TASK_OWNERS = ["HR", "IT", "Manager", "Employee"]
    LEAVE_TYPES = ["Annual", "Sick", "Unpaid", "Emergency", "Hajj"]

    def __init__(self):
        self.employment = EmploymentDataGenerator()
        self.identity = IdentityGenerator()
        self.dates = DateTimeGenerator()
        self.future = FutureDateGenerator()

    @keyword("Generate Onboarding Checklist")
    def generate_onboarding_checklist(self, task_count: int = 6) -> dict:
        """
        Generates an onboarding checklist with owners, due offsets and
        a reconciled progress percentage.

        Args:
            task_count: How many tasks to include.

        Returns:
            Dictionary with employee_id, employee_name, tasks and progress_percent.

        Example:
        | ${checklist}= | Generate Onboarding Checklist |
        """
        person = self.identity.generate_random_person()
        chosen = random.sample(self.ONBOARDING_TASKS, min(int(task_count), len(self.ONBOARDING_TASKS)))
        tasks = []
        for title in chosen:
            roll = random.random()
            status = "Completed" if roll < 0.15 else ("In Progress" if roll < 0.4 else "Pending")
            tasks.append({
                "task": title,
                "owner": random.choice(self.TASK_OWNERS),
                "due_in_days": random.randint(1, 14),
                "status": status,
            })
        done = sum(1 for t in tasks if t["status"] == "Completed")
        return {
            "employee_id": self.employment.generate_employee_id(),
            "employee_name": person["full_name"],
            "tasks": tasks,
            "progress_percent": round(done / len(tasks) * 100.0, 1) if tasks else 0.0,
        }

    @keyword("Generate Probation Review")
    def generate_probation_review(self) -> dict:
        """
        Generates a probation review (rating 1-5 with Pass/Extend/Fail outcome).

        Returns:
            Dictionary with employee_id, reviewer, rating, outcome,
            review_date and comments.

        Example:
        | ${review}= | Generate Probation Review |
        """
        rating = random.choices([1, 2, 3, 4, 5], weights=[3, 7, 20, 40, 30], k=1)[0]
        outcome = "Pass" if rating >= 3 else ("Extend" if rating == 2 else "Fail")
        reviewer = self.identity.generate_random_full_name()
        return {
            "employee_id": self.employment.generate_employee_id(),
            "reviewer": reviewer,
            "rating": rating,
            "outcome": outcome,
            "review_date": self.dates.generate_past_date(days_back=1, max_days_back=90),
            "comments": f"Performance rated {rating}/5 against probation goals.",
        }

    @keyword("Generate Leave Request")
    def generate_leave_request(self, leave_type: str = None) -> dict:
        """
        Generates a leave request with working days counted
        (Friday/Saturday excluded).

        Args:
            leave_type: Annual, Sick, Unpaid, Emergency or Hajj.

        Returns:
            Dictionary with request_id, type, start_date, end_date,
            working_days and status.

        Example:
        | ${leave}= | Generate Leave Request | leave_type=Annual |
        """
        from datetime import datetime as _dt, timedelta as _td
        chosen = leave_type or random.choice(self.LEAVE_TYPES)
        if chosen not in self.LEAVE_TYPES:
            raise ValueError(f"Invalid leave_type '{leave_type}'. Valid: {', '.join(self.LEAVE_TYPES)}.")
        duration = random.randint(10, 15) if chosen == "Hajj" else random.randint(1, 10)
        start = _dt.now() + _td(days=random.randint(1, 60))
        end = start + _td(days=duration - 1)
        working = 0
        day = start
        while day <= end:
            if day.weekday() not in (4, 5):
                working += 1
            day += _td(days=1)
        return {
            "request_id": f"LVR-{''.join(random.choices('0123456789', k=6))}",
            "employee_id": self.employment.generate_employee_id(),
            "type": chosen,
            "start_date": start.strftime("%Y-%m-%d"),
            "end_date": end.strftime("%Y-%m-%d"),
            "calendar_days": duration,
            "working_days": working,
            "status": "Pending Approval",
        }

    @keyword("Generate Salary Review")
    def generate_salary_review(self) -> dict:
        """
        Generates a salary review with a reconciled new salary.

        Returns:
            Dictionary with current_salary, raise_percent, new_salary,
            effective_date and currency.

        Example:
        | ${review}= | Generate Salary Review |
        """
        current = float(random.randint(8000, 30000))
        raise_pct = round(random.uniform(3.0, 15.0), 1)
        return {
            "current_salary": current,
            "raise_percent": raise_pct,
            "new_salary": round(current * (1.0 + raise_pct / 100.0), 2),
            "effective_date": self.future.generate_future_date(unit="days", amount=random.randint(30, 90)),
            "currency": "SAR",
        }

    @keyword("Generate Team")
    def generate_team(self, department: str = None, size: int = 5) -> dict:
        """
        Generates a team with manager and member records.

        Args:
            department: Department name (random when omitted).
            size: Number of members excluding the manager.

        Returns:
            Dictionary with department, manager and members.

        Example:
        | ${team}= | Generate Team | size=4 |
        """
        dept = department or self.employment.generate_department()
        manager_name = self.identity.generate_random_full_name()
        members = []
        for _ in range(max(int(size), 1)):
            members.append({
                "name": self.identity.generate_random_full_name(),
                "title": self.employment.generate_job_title(),
                "employee_id": self.employment.generate_employee_id(),
            })
        return {
            "department": dept,
            "manager": {
                "name": manager_name,
                "title": "Manager",
                "employee_id": self.employment.generate_employee_id(),
            },
            "members": members,
            "size": len(members) + 1,
        }

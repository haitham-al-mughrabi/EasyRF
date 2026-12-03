import random
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.EmploymentDataGenerator import EmploymentDataGenerator
from Libraries.Utilities.EducationDataGenerator import EducationDataGenerator
from Libraries.Utilities.TextDataGenerator import TextDataGenerator
from Libraries.Utilities.DateTimeGenerator import DateTimeGenerator


@library(doc_format='ROBOT')
class JobApplicationDataGenerator:
    """
    Robot Framework library for generating job-application test data:
    applicant + education + cover letter + salary expectation in one call.

    Examples:
    | ${app}= | Generate Job Application |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    STATUSES = ["Applied", "Under Review", "Shortlisted"]

    def __init__(self):
        self.identity = IdentityGenerator()
        self.employment = EmploymentDataGenerator()
        self.education = EducationDataGenerator()
        self.text = TextDataGenerator()

    @keyword("Generate Job Application")
    def generate_job_application(self, language: str = "en") -> dict:
        """
        Generates a complete job application dictionary.

        Args:
            language: ``en`` or ``ar`` name/title language.

        Returns:
            Dictionary with application_id, position, applicant, education,
            years_of_experience, expected_salary, cover_letter and status.

        Example:
        | ${app}= | Generate Job Application | language=ar |
        """
        position = self.employment.generate_job_title(language=language)
        experience = self.employment.generate_years_of_experience(max_years=15)
        base_salary = 6000 + experience * 1200 + random.randint(0, 3000)
        cover_letter = self.text.generate_lorem_paragraph(
            language=language, sentences=random.randint(3, 5))
        return {
            "application_id": f"APP-{''.join(random.choices('0123456789', k=6))}",
            "position": position,
            "applicant": self.identity.generate_random_person(language=language),
            "education": self.education.generate_education_record(),
            "years_of_experience": experience,
            "expected_salary": base_salary,
            "currency": "SAR",
            "cover_letter": cover_letter,
            "status": random.choice(self.STATUSES),
        }

    @keyword("Generate Interview")
    def generate_interview(self, round_number: int = 1) -> dict:
        """
        Generates an interview slot (future weekday, interviewer, round).

        Args:
            round_number: Hiring round (1-3).

        Returns:
            Dictionary with interview_id, round, interviewer, date, time,
            duration_minutes and type.

        Example:
        | ${interview}= | Generate Interview | round_number=2 |
        """
        dates = DateTimeGenerator()
        rnd = int(round_number)
        if rnd < 1:
            raise ValueError("round_number must be at least 1.")
        interviewer = self.identity.generate_random_person(language="en")
        return {
            "interview_id": f"INT-{''.join(random.choices('0123456789', k=6))}",
            "round": rnd,
            "round_name": ["Screening", "Technical", "Final"][min(rnd, 3) - 1],
            "interviewer": f"{interviewer['full_name']} ({interviewer['email']})",
            "date": dates.generate_weekday_date(),
            "time": f"{random.randint(9, 16):02d}:{random.choice(['00', '30'])}",
            "duration_minutes": 60 if rnd > 1 else 30,
            "type": random.choice(["Onsite", "Video call"]),
        }

    @keyword("Generate References")
    def generate_references(self, count: int = 2) -> list:
        """
        Generates professional references (name, title, company,
        relationship, phone and email).

        Args:
            count: Number of references.

        Returns:
            List of reference dictionaries.

        Example:
        | @{refs}= | Generate References |
        """
        from Libraries.Utilities.CompanyGenerator import CompanyGenerator
        companies = CompanyGenerator()
        relations = ["Former Manager", "Colleague", "Professor", "Client"]
        references = []
        for _ in range(max(int(count), 1)):
            person = self.identity.generate_random_person()
            references.append({
                "name": person["full_name"],
                "title": self.employment.generate_job_title(),
                "company": companies.generate_company_name(),
                "relationship": random.choice(relations),
                "phone": person["mobile"],
                "email": person["email"],
            })
        return references

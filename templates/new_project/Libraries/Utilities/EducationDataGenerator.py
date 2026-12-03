import random
from datetime import datetime
from typing import List, Optional
from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class EducationDataGenerator:
    """
    Robot Framework library for generating education test data:
    Saudi universities, degrees, majors, GPAs and graduation years.

    Stdlib only, no extra dependencies.

    Examples:
    | ${uni}= | Generate University |
    | ${gpa}= | Generate GPA |
    | ${record}= | Generate Education Record |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    SAUDI_UNIVERSITIES = [
        "King Saud University",
        "King Abdulaziz University",
        "King Fahd University of Petroleum and Minerals",
        "Princess Nourah University",
        "Imam Mohammad Ibn Saud Islamic University",
        "King Khalid University",
        "Taibah University",
        "Umm Al-Qura University",
        "King Faisal University",
        "Prince Sultan University",
        "Effat University",
        "KAUST",
        "Saudi Electronic University",
    ]
    DEGREES = ["Diploma", "Bachelor", "Master", "PhD"]
    MAJORS = [
        "Computer Science", "Information Systems", "Software Engineering",
        "Business Administration", "Accounting", "Finance", "Marketing",
        "Electrical Engineering", "Mechanical Engineering", "Civil Engineering",
        "Medicine", "Nursing", "Pharmacy", "Law", "English Literature",
        "Mathematics", "Human Resources", "Data Science", "Cybersecurity",
    ]
    STUDY_MODES = ["Full-time", "Part-time", "Online", "Evening"]

    @keyword("Generate University")
    def generate_university(self) -> str:
        """
        Generates a random Saudi university name.

        Returns:
            University name string.

        Example:
        | ${uni}= | Generate University |
        """
        return random.choice(self.SAUDI_UNIVERSITIES)

    @keyword("Generate Degree")
    def generate_degree(self, level: str = None) -> str:
        """
        Generates a random degree level.

        Args:
            level: Force a level (Diploma, Bachelor, Master, PhD) or omit for random.

        Returns:
            Degree string.

        Example:
        | ${degree}= | Generate Degree |
        """
        if level is None:
            return random.choice(self.DEGREES)
        normalized = str(level).strip().capitalize()
        if normalized == "Phd":
            normalized = "PhD"
        if normalized not in self.DEGREES:
            raise ValueError(f"Invalid degree '{level}'. Valid: {', '.join(self.DEGREES)}.")
        return normalized

    @keyword("Generate Major")
    def generate_major(self) -> str:
        """
        Generates a random field of study.

        Returns:
            Major string.

        Example:
        | ${major}= | Generate Major |
        """
        return random.choice(self.MAJORS)

    @keyword("Generate GPA")
    def generate_gpa(self, scale: float = 5.0, min_gpa: float = None) -> float:
        """
        Generates a random GPA (Saudi 5.0 scale by default).

        Args:
            scale: GPA scale (5.0 or 4.0).
            min_gpa: Lower bound (defaults to 60% of the scale).

        Returns:
            GPA float.

        Example:
        | ${gpa}= | Generate GPA | scale=4.0 |
        """
        scale_value = float(scale)
        if scale_value not in (4.0, 5.0):
            raise ValueError("scale must be 4.0 or 5.0.")
        low = float(min_gpa) if min_gpa is not None else round(scale_value * 0.6, 2)
        if not 0 <= low <= scale_value:
            raise ValueError(f"min_gpa must be between 0 and {scale_value}.")
        return round(random.uniform(low, scale_value), 2)

    @keyword("Convert GPA")
    def convert_gpa(self, gpa: float, from_scale: float = 5.0,
                    to_scale: float = 4.0) -> dict:
        """
        Converts a GPA between 5.0 and 4.0 scales (proportional:
        4.5/5.0 becomes 3.6/4.0, i.e. 90%).

        Args:
            gpa: GPA value on the source scale.
            from_scale: Source scale (5.0 or 4.0).
            to_scale: Target scale (5.0 or 4.0).

        Returns:
            Dictionary with gpa, from_scale, to_scale and percent keys.

        Example:
        | ${conv}= | Convert GPA | 4.5 |
        """
        source, target = float(from_scale), float(to_scale)
        if source not in (4.0, 5.0) or target not in (4.0, 5.0):
            raise ValueError("scales must be 4.0 or 5.0.")
        value = float(gpa)
        if not 0 <= value <= source:
            raise ValueError(f"gpa must be between 0 and {source}.")
        converted = round(value / source * target, 2)
        return {"gpa": value, "from_scale": source, "to_scale": target,
                "converted": converted, "percent": round(value / source * 100.0, 1)}

    SAUDI_GRADES = [
        (95.0, "A+"), (90.0, "A"), (85.0, "B+"), (80.0, "B"),
        (75.0, "C+"), (70.0, "C"), (65.0, "D+"), (60.0, "D"),
    ]

    @keyword("Classify Saudi Grade")
    def classify_saudi_grade(self, percent) -> dict:
        """
        Maps a percentage to the Saudi university letter grade
        (A+ from 95, A 90, B+ 85, B 80, C+ 75, C 70, D+ 65,
        D 60, F below 60).

        Args:
            percent: Score 0-100.

        Returns:
            Dictionary with percent and grade keys.

        Example:
        | ${grade}= | Classify Saudi Grade | 87 |
        """
        score = float(percent)
        if not 0 <= score <= 100:
            raise ValueError("percent must be 0-100.")
        for bound, grade in self.SAUDI_GRADES:
            if score >= bound:
                return {"percent": score, "grade": grade}
        return {"percent": score, "grade": "F"}

    @keyword("Generate Graduation Year")
    def generate_graduation_year(self, years_back: int = 15) -> int:
        """
        Generates a random graduation year up to this year.

        Args:
            years_back: How far back the range extends.

        Returns:
            Year integer.

        Example:
        | ${year}= | Generate Graduation Year |
        """
        current = datetime.now().year
        return random.randint(current - int(years_back), current)

    @keyword("Generate Student ID")
    def generate_student_id(self, prefix: str = "STD") -> str:
        """
        Generates a student ID (prefix + admission year + serial).

        Args:
            prefix: ID prefix.

        Returns:
            Student ID string.

        Example:
        | ${sid}= | Generate Student ID |
        """
        year = random.randint(datetime.now().year - 10, datetime.now().year)
        serial = "".join(random.choices("0123456789", k=5))
        return f"{prefix}{year}{serial}"

    @keyword("Generate Education Record")
    def generate_education_record(self, gpa_scale: float = 5.0) -> dict:
        """
        Generates a complete education record dictionary.

        Args:
            gpa_scale: GPA scale (5.0 or 4.0).

        Returns:
            Dictionary with university, degree, major, gpa, graduation_year,
            study_mode and student_id.

        Example:
        | ${record}= | Generate Education Record |
        """
        graduation_year = self.generate_graduation_year()
        return {
            "university": self.generate_university(),
            "degree": self.generate_degree(),
            "major": self.generate_major(),
            "gpa": self.generate_gpa(scale=gpa_scale),
            "gpa_scale": float(gpa_scale),
            "graduation_year": graduation_year,
            "study_mode": random.choice(self.STUDY_MODES),
            "student_id": self.generate_student_id(),
        }

    @keyword("Generate Multiple Majors")
    def generate_multiple_majors(self, count=3) -> List[str]:
        """
        Generates multiple distinct majors.

        Args:
            count: How many majors to generate.

        Returns:
            List of major strings.

        Example:
        | @{majors}= | Generate Multiple Majors | count=5 |
        """
        target = min(int(count), len(self.MAJORS))
        return random.sample(self.MAJORS, target)

    @keyword("Generate Transcript")
    def generate_transcript(self, course_count: int = 6) -> dict:
        """
        Generates a transcript with courses and a consistent cumulative GPA
        (Saudi 5.0 scale: A+ 5.0, A 4.75, B+ 4.5, B 4.0, C+ 3.5, C 3.0,
        D+ 2.5, D 2.0, F 1.0).

        Args:
            course_count: Number of courses.

        Returns:
            Dictionary with courses (code, title, credits, grade, points)
            plus total_credits and gpa.

        Example:
        | ${transcript}= | Generate Transcript |
        """
        grade_points = {"A+": 5.0, "A": 4.75, "B+": 4.5, "B": 4.0,
                        "C+": 3.5, "C": 3.0, "D+": 2.5, "D": 2.0, "F": 1.0}
        titles = ["Calculus", "Programming", "Statistics", "Physics", "Writing",
                  "Ethics", "Databases", "Networks", "Economics", "Chemistry",
                  "Algebra", "Electronics"]
        prefixes = ["CS", "BA", "EN", "MA", "PH", "EC"]
        chosen = random.sample(titles, min(int(course_count), len(titles)))
        courses = []
        for title in chosen:
            grade = random.choice(list(grade_points.keys()))
            credits = random.randint(2, 4)
            courses.append({
                "code": f"{random.choice(prefixes)}{random.randint(101, 499)}",
                "title": title,
                "credits": credits,
                "grade": grade,
                "points": grade_points[grade],
            })
        total_credits = sum(c["credits"] for c in courses)
        gpa = round(sum(c["points"] * c["credits"] for c in courses) / total_credits, 2)
        return {"courses": courses, "total_credits": total_credits, "gpa": gpa,
                "gpa_scale": 5.0}

    @keyword("Generate IELTS Score")
    def generate_ielts_score(self) -> dict:
        """
        Generates an IELTS result with the official rounding rule
        (mean ending .25 rounds up to the half band, .75 to the whole band).

        Returns:
            Dictionary with listening, reading, writing, speaking
            (0.5 steps) and overall band.

        Example:
        | ${ielts}= | Generate IELTS Score |
        """
        import math
        bands = [round(random.uniform(4.0, 9.0) * 2) / 2.0 for _ in range(4)]
        overall = math.floor(sum(bands) / 4.0 * 2.0 + 0.5) / 2.0
        return {
            "listening": bands[0],
            "reading": bands[1],
            "writing": bands[2],
            "speaking": bands[3],
            "overall": overall,
        }

    @keyword("Generate TOEFL Score")
    def generate_toefl_score(self) -> dict:
        """
        Generates a TOEFL iBT result (4 sections 0-30, total = sum).

        Returns:
            Dictionary with reading, listening, speaking, writing
            and total (0-120).

        Example:
        | ${toefl}= | Generate TOEFL Score |
        """
        sections = {name: random.randint(0, 30)
                    for name in ("reading", "listening", "speaking", "writing")}
        sections["total"] = sum(sections.values())
        return sections

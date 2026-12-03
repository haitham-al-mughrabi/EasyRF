import random
import uuid
from datetime import datetime, timedelta
from robot.api.deco import keyword, library
from Libraries.Utilities.IdentityGenerator import IdentityGenerator
from Libraries.Utilities.DateTimeGenerator import DateTimeGenerator


@library(doc_format='ROBOT')
class AppointmentDataGenerator:
    """
    Robot Framework library for generating clinic/service appointment
    test data (Mawid-style): specialty, doctor, weekday date, time slot,
    clinic and patient.

    Examples:
    | ${appt}= | Generate Appointment | city=Jeddah |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    SPECIALTIES_EN = [
        "General Medicine", "Cardiology", "Dermatology", "Pediatrics",
        "Orthopedics", "Dental", "Ophthalmology", "ENT",
    ]
    SPECIALTIES_AR = [
        "طب عام", "قلبية", "جلدية", "أطفال",
        "عظام", "أسنان", "عيون", "أنف وأذن وحنجرة",
    ]
    CLINIC_NAMES = [
        "Al Noor Medical Center", "Al Shifa Clinic", "Dar Al Afia Hospital",
        "Al Rajhi Medical Complex", "Seha Clinic", "Al Amal Health Center",
    ]
    STATUSES = ["Scheduled", "Confirmed", "Checked-in"]

    def __init__(self):
        self.identity = IdentityGenerator()
        self.dates = DateTimeGenerator()

    @keyword("Generate Appointment")
    def generate_appointment(self, city: str = None, language: str = "en") -> dict:
        """
        Generates a complete appointment on a future weekday with a
        09:00-16:30 time slot.

        Args:
            city: City name recorded on the appointment.
            language: ``en`` or ``ar`` specialty/doctor language.

        Returns:
            Dictionary with appointment_id, specialty, doctor, date, time,
            clinic, city, patient and status.

        Example:
        | ${appt}= | Generate Appointment | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            specialty = random.choice(self.SPECIALTIES_AR)
            doctor = f"د. {self.identity.generate_random_full_name(language='ar')}"
        elif normalized == "en":
            specialty = random.choice(self.SPECIALTIES_EN)
            doctor = f"Dr. {self.identity.generate_random_full_name(language='en')}"
        else:
            raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")
        hour = random.randint(9, 16)
        minute = random.choice(["00", "30"])
        return {
            "appointment_id": f"APT-{''.join(random.choices('0123456789', k=6))}",
            "specialty": specialty,
            "doctor": doctor,
            "date": self.dates.generate_weekday_date(),
            "time": f"{hour:02d}:{minute}",
            "clinic": random.choice(self.CLINIC_NAMES),
            "city": city or "Riyadh",
            "patient": self.identity.generate_random_person(language=normalized),
            "status": random.choice(self.STATUSES),
        }

    @keyword("Get Specialties")
    def get_specialties(self, language: str = "en") -> list:
        """
        Returns the supported specialty names.

        Args:
            language: ``en`` or ``ar``.

        Returns:
            List of specialty names.

        Example:
        | @{specs}= | Get Specialties | language=ar |
        """
        normalized = str(language).strip().lower()
        if normalized == "ar":
            return list(self.SPECIALTIES_AR)
        if normalized == "en":
            return list(self.SPECIALTIES_EN)
        raise ValueError(f"Unsupported language '{language}'. Use 'en' or 'ar'.")

    @keyword("Generate ICS Invite")
    def generate_ics_invite(self, language: str = "en") -> dict:
        """
        Generates an iCalendar (ICS) VEVENT invite for a random appointment
        (30-minute slot).

        Args:
            language: ``en`` or ``ar`` appointment language.

        Returns:
            Dictionary with appointment and ics (multi-line string).

        Example:
        | ${invite}= | Generate ICS Invite |
        """
        appointment = self.generate_appointment(language=language)
        start = datetime.strptime(f"{appointment['date']} {appointment['time']}", "%Y-%m-%d %H:%M")
        end = start + timedelta(minutes=30)
        lines = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "BEGIN:VEVENT",
            f"UID:{uuid.uuid4()}@easyrf",
            f"DTSTAMP:{datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}",
            f"DTSTART:{start.strftime('%Y%m%dT%H%M%S')}",
            f"DTEND:{end.strftime('%Y%m%dT%H%M%S')}",
            f"SUMMARY:{appointment['specialty']} appointment",
            f"LOCATION:{appointment['clinic']}",
            "END:VEVENT",
            "END:VCALENDAR",
        ]
        return {"appointment": appointment, "ics": "\n".join(lines)}

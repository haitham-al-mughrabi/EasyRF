import random
from robot.api.deco import keyword, library
from Libraries.Utilities.TextDataGenerator import TextDataGenerator


@library(doc_format='ROBOT')
class SupportTicketDataGenerator:
    """
    Robot Framework library for generating helpdesk ticket test data:
    ticket IDs, categories, priorities with SLA hours, and subjects.

    SLA hours follow a documented sample policy
    (Critical 4h, High 8h, Medium 24h, Low 72h) — adjust to your policy.

    Examples:
    | ${ticket}= | Generate Support Ticket |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    CATEGORIES = ["Billing", "Technical", "Account", "Delivery", "Refund", "General"]
    PRIORITY_SLA_HOURS = {"Critical": 4, "High": 8, "Medium": 24, "Low": 72}
    SUBJECT_LEADERS = ["Problem with", "Issue in", "Question about", "Help needed for"]
    SUBJECT_TOPICS = ["payment", "login", "an order", "delivery",
                      "an invoice", "my account", "a refund", "registration"]

    def __init__(self):
        self.text = TextDataGenerator()

    @keyword("Generate Support Ticket")
    def generate_support_ticket(self, priority: str = None) -> dict:
        """
        Generates a complete support ticket dictionary.

        Args:
            priority: Force a priority (Critical/High/Medium/Low) or omit for random.

        Returns:
            Dictionary with ticket_id, category, priority, sla_hours,
            subject, description and status.

        Example:
        | ${ticket}= | Generate Support Ticket | priority=High |
        """
        chosen = priority or random.choice(list(self.PRIORITY_SLA_HOURS.keys()))
        if chosen not in self.PRIORITY_SLA_HOURS:
            raise ValueError(f"Invalid priority '{priority}'. Valid: {', '.join(self.PRIORITY_SLA_HOURS.keys())}.")
        category = random.choice(self.CATEGORIES)
        subject = (f"{random.choice(self.SUBJECT_LEADERS)} "
                   f"{random.choice(self.SUBJECT_TOPICS)} "
                   f"#{random.randint(1000, 99999)}")
        return {
            "ticket_id": f"TKT-{''.join(random.choices('0123456789', k=6))}",
            "category": category,
            "priority": chosen,
            "sla_hours": self.PRIORITY_SLA_HOURS[chosen],
            "subject": subject,
            "description": self.text.generate_lorem_paragraph(sentences=2),
            "status": "Open",
        }

    @keyword("Get Ticket Priorities")
    def get_ticket_priorities(self) -> dict:
        """
        Returns the priority -> SLA hours mapping.

        Returns:
            Dictionary of priorities to SLA hours.

        Example:
        | ${sla}= | Get Ticket Priorities |
        """
        return dict(self.PRIORITY_SLA_HOURS)

    @keyword("Generate CSAT")
    def generate_csat(self) -> dict:
        """
        Generates a CSAT satisfaction rating (1-5, weighted positive).

        Returns:
            Dictionary with score and label (Very Unsatisfied .. Very Satisfied).

        Example:
        | ${csat}= | Generate CSAT |
        """
        labels = {1: "Very Unsatisfied", 2: "Unsatisfied", 3: "Neutral",
                  4: "Satisfied", 5: "Very Satisfied"}
        score = random.choices([1, 2, 3, 4, 5], weights=[3, 5, 12, 30, 50], k=1)[0]
        return {"score": score, "label": labels[score]}

    @keyword("Generate NPS")
    def generate_nps(self) -> dict:
        """
        Generates a Net Promoter Score response with the standard
        promoter/passive/detractor category.

        Returns:
            Dictionary with score (0-10) and category keys.

        Example:
        | ${nps}= | Generate NPS |
        """
        score = random.randint(0, 10)
        category = "Promoter" if score >= 9 else ("Passive" if score >= 7 else "Detractor")
        return {"score": score, "category": category}

    @keyword("Check SLA Breach")
    def check_sla_breach(self, created_datetime: str, sla_hours) -> dict:
        """
        Checks whether a ticket breached its SLA as of now.

        Args:
            created_datetime: ``YYYY-MM-DD HH:MM`` creation timestamp.
            sla_hours: SLA allowance in hours.

        Returns:
            Dictionary with breached (bool), elapsed_hours and
            remaining_hours (negative when breached).

        Example:
        | ${sla}= | Check SLA Breach | 2026-01-01 08:00 | 24 |
        """
        from datetime import datetime as _dt
        try:
            created = _dt.strptime(str(created_datetime).strip(), "%Y-%m-%d %H:%M")
        except ValueError as exc:
            raise ValueError("Use 'YYYY-MM-DD HH:MM' format.") from exc
        elapsed = round((_dt.now() - created).total_seconds() / 3600.0, 2)
        allowance = float(sla_hours)
        return {
            "breached": elapsed > allowance,
            "elapsed_hours": elapsed,
            "remaining_hours": round(allowance - elapsed, 2),
        }

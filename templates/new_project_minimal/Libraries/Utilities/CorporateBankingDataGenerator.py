import calendar
import random
from datetime import datetime, timedelta
from robot.api.deco import keyword, library
from Libraries.Variables.Names import english_first_names, english_last_names
from Libraries.Utilities.IBANLibrary import IBANLibrary
from Libraries.Utilities.FinancialDataGenerator import FinancialDataGenerator


@library(doc_format='ROBOT')
class CorporateBankingDataGenerator:
    """
    Robot Framework library for corporate-banking test data:
    standing-order calendars, WPS-style salary batches, balanced
    ledger entries, KYC risk tiers and loan rescheduling.

    Exchange rates below are documented samples (USD/SAR 3.75 is the
    official peg); money always reconciles.

    Examples:
    | ${sched}= | Generate Standing Order Schedule |
    | ${batch}= | Generate Salary Batch |
    """

    ROBOT_LIBRARY_SCOPE = 'GLOBAL'
    ROBOT_LIBRARY_VERSION = '1.0.0'

    # Sample FX table vs SAR (USD peg is official; others are samples).
    SAMPLE_FX_RATES = {
        "SAR": 1.0,
        "USD": 3.75,
        "AED": 1.0211,
        "EUR": 4.07,
        "GBP": 4.76,
        "INR": 0.045,
        "PKR": 0.0135,
    }

    def __init__(self):
        self.iban_lib = IBANLibrary()
        self.financial = FinancialDataGenerator()

    @staticmethod
    def _add_months(moment: datetime, months: int) -> datetime:
        """Add months with month-end clamping."""
        total = moment.year * 12 + (moment.month - 1) + int(months)
        year, month0 = divmod(total, 12)
        month = month0 + 1
        return moment.replace(year=year, month=month,
                              day=min(moment.day, calendar.monthrange(year, month)[1]))

    @keyword("Generate Standing Order Schedule")
    def generate_standing_order_schedule(self, frequency: str = "Monthly",
                                         occurrences: int = 6, amount=None) -> dict:
        """
        Generates standing-order executions (weekly/monthly/quarterly).

        Args:
            frequency: Weekly, Monthly or Quarterly.
            occurrences: Number of executions.
            amount: Amount per execution (random 100-5000 when omitted).

        Returns:
            Dictionary with iban, bank, amount, frequency, executions,
            next_execution and count.

        Example:
        | ${sched}= | Generate Standing Order Schedule |
        """
        frequencies = {"Weekly": None, "Monthly": None, "Quarterly": None}
        chosen = str(frequency).strip().capitalize()
        if chosen not in frequencies:
            raise ValueError(f"Invalid frequency '{frequency}'. Use Weekly, Monthly or Quarterly.")
        iban = self.iban_lib.generate_saudi_iban()
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        dates = []
        for i in range(1, max(int(occurrences), 1) + 1):
            if chosen == "Weekly":
                dates.append(today + timedelta(weeks=i))
            elif chosen == "Monthly":
                dates.append(self._add_months(today, i))
            else:
                dates.append(self._add_months(today, 3 * i))
        formatted = [d.strftime("%Y-%m-%d") for d in dates]
        return {
            "standing_order_id": f"SO-{''.join(random.choices('0123456789', k=6))}",
            "iban": iban,
            "bank": self.iban_lib.get_saudi_bank_name(iban[4:6]),
            "amount": round(float(amount), 2) if amount is not None else round(random.uniform(100.0, 5000.0), 2),
            "currency": "SAR",
            "frequency": chosen,
            "executions": formatted,
            "next_execution": formatted[0],
            "count": len(formatted),
        }

    @keyword("Generate Salary Batch")
    def generate_salary_batch(self, employee_count: int = 10) -> dict:
        """
        Generates a simplified WPS-style salary batch with reconciled totals.

        Args:
            employee_count: Number of employees.

        Returns:
            Dictionary with batch_id, period, employees (name, iban, bank,
            salary), total_amount, records (pipe-delimited lines) and currency.

        Example:
        | ${batch}= | Generate Salary Batch |
        """
        employees = []
        for _ in range(max(int(employee_count), 1)):
            iban = self.iban_lib.generate_saudi_iban()
            employees.append({
                "name": f"{random.choice(english_first_names)} {random.choice(english_last_names)}",
                "iban": iban,
                "bank": self.iban_lib.get_saudi_bank_name(iban[4:6]),
                "salary": float(random.randint(4000, 30000)),
            })
        total = round(sum(e["salary"] for e in employees), 2)
        return {
            "batch_id": f"WPS-{datetime.now().strftime('%Y%m')}-{''.join(random.choices('0123456789', k=4))}",
            "period": datetime.now().strftime("%Y-%m"),
            "employees": employees,
            "total_amount": total,
            "records": [f"{e['iban']}|{e['salary']:.2f}|{e['name']}" for e in employees],
            "count": len(employees),
            "currency": "SAR",
        }

    @keyword("Post Ledger Entries")
    def post_ledger_entries(self, amount, debit_account: str = "Cash",
                            credit_account: str = "Revenue",
                            currency: str = "SAR") -> dict:
        """
        Posts a balanced double-entry (debits equal credits) with a SAR
        equivalent at the sample FX table.

        Args:
            amount: Transaction amount in the given currency.
            debit_account: Account debited.
            credit_account: Account credited.
            currency: ISO currency code from the sample table.

        Returns:
            Dictionary with entries, balanced (always True), currency,
            fx_rate and sar_equivalent.

        Example:
        | ${entry}= | Post Ledger Entries | 1000 | currency=USD |
        """
        code = str(currency).strip().upper()
        if code not in self.SAMPLE_FX_RATES:
            raise ValueError(f"Unsupported currency '{currency}'. Valid: {', '.join(sorted(self.SAMPLE_FX_RATES.keys()))}.")
        value = round(float(amount), 2)
        sar = round(value * self.SAMPLE_FX_RATES[code], 2)
        return {
            "entries": [
                {"account": debit_account, "debit": sar, "credit": 0.0},
                {"account": credit_account, "debit": 0.0, "credit": sar},
            ],
            "balanced": True,
            "currency": code,
            "fx_rate": self.SAMPLE_FX_RATES[code],
            "sar_equivalent": sar,
        }

    @keyword("Assess KYC Risk")
    def assess_kyc_risk(self, score=None) -> dict:
        """
        Maps a risk score to a tier with review cadence
        (sample model: Low <40 / Medium <70 / High).

        Args:
            score: Risk score 0-100 (random when omitted).

        Returns:
            Dictionary with score, tier, review_months and
            enhanced_due_diligence flag.

        Example:
        | ${kyc}= | Assess KYC Risk |
        """
        value = round(float(score), 1) if score is not None else round(random.uniform(0, 100), 1)
        if not 0 <= value <= 100:
            raise ValueError("score must be between 0 and 100.")
        if value < 40:
            tier, months = "Low", 36
        elif value < 70:
            tier, months = "Medium", 12
        else:
            tier, months = "High", 6
        return {"score": value, "tier": tier, "review_months": months,
                "enhanced_due_diligence": tier == "High"}

    @keyword("Reschedule Loan")
    def reschedule_loan(self, remaining, annual_rate: float, current_payment,
                        new_years: int) -> dict:
        """
        Reschedules a loan balance over a new term (new payment via the
        standard amortization formula).

        Args:
            remaining: Outstanding principal.
            annual_rate: Annual rate percent.
            current_payment: Current monthly payment (for comparison).
            new_years: New remaining term in years.

        Returns:
            Dictionary with old/new monthly payments, new total and difference.

        Example:
        | ${re}= | Reschedule Loan | 100000 | 6.0 | 1933 | 7 |
        """
        offer = self.financial.generate_loan_offer(amount=remaining, annual_rate=annual_rate,
                                                   years=new_years)
        return {
            "old_monthly_payment": round(float(current_payment), 2),
            "new_monthly_payment": offer["monthly_payment"],
            "new_total": offer["total_paid"],
            "difference": round(offer["monthly_payment"] - float(current_payment), 2),
            "currency": "SAR",
        }

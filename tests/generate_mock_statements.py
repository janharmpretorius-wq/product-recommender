#!/usr/bin/env python3
"""
Mock Bank Statement Generator
==============================
Generates 12 .txt + 12 .pdf mock South African business bank statements
for OCR and cost-comparison testing.

Profiles:
  A: Thabo's Hardware & Tools CC       — Typical SME (matches DEFAULT_INPUTS)
  B: Sunrise Fresh Produce (Pty) Ltd   — High-Activity Retailer

Fee data sourced from: src/data/bankPricing.ts
calculateMonthlyCost() inputs are embedded in each statement for QA.

Output: tests/mock-statements/
"""

import os
import math
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm, mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table,
    TableStyle, HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_LEFT, TA_RIGHT, TA_CENTER

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mock-statements")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# ─── BANK CONFIGURATIONS ──────────────────────────────────────────────────────
# All fee values sourced from src/data/bankPricing.ts (March 2026)

BANKS = {
    "fnb": {
        "name": "FIRST NATIONAL BANK",
        "division": "Business Banking",
        "short": "FNB",
        "account_name": "Gold Business Account",
        "brand_color": colors.HexColor("#009a44"),
        "text_color": colors.white,
        "accounts": {"A": "62 4591 8823 4", "B": "62 4591 8823 5"},
        "branch": "Sandton City Business Banking",
        "branch_code": "250655",
        "swift": "FIRNZAJJ",
        "monthly_fee": 195.00,
        "eft_fee": 7.50,
        "cash_per_1000": 7.00,
        "cash_min": 15.00,
        "atm_base": 7.50,
        "atm_per_100": 2.50,
        "debit_fee": 5.50,
        "sms_fee": 0.50,
        "fee_labels": {
            "monthly": "Monthly Account Fee",
            "eft": "Electronic Payment Fee",
            "cash": "Cash Deposit Fee",
            "atm": "ATM Cash Withdrawal Fee",
            "debit": "Debit Order Service Fee",
            "sms": "SMS Notification Fee",
        },
        "eft_prefix": "EFT Payment —",
        "cash_desc": "Cash Deposit — Branch Teller",
        "atm_prefix": "FNB ATM Cash Withdrawal",
        "debit_prefix": "DebiCheck —",
        "card_prefix": "Card Purchase —",
        "credit_prefix": "EFT Credit —",
    },
    "capitec": {
        "name": "CAPITEC BANK LIMITED",
        "division": "Business Banking",
        "short": "CAPITEC",
        "account_name": "Business Account",
        "brand_color": colors.HexColor("#007ac2"),
        "text_color": colors.white,
        "accounts": {"A": "1348290456", "B": "1348290457"},
        "branch": "Midrand Business Banking Centre",
        "branch_code": "470010",
        "swift": "CABLZAJJ",
        "monthly_fee": 150.00,
        "eft_fee": 5.00,
        "cash_per_1000": 9.00,
        "cash_min": 9.00,
        "atm_base": 5.00,
        "atm_per_100": 1.90,
        "debit_fee": 4.50,
        "sms_fee": 0.00,
        "fee_labels": {
            "monthly": "Monthly Administration Fee",
            "eft": "Internet Payment Fee",
            "cash": "Cash Deposit Fee",
            "atm": "ATM Withdrawal Fee",
            "debit": "DebiCheck Mandate Fee",
            "sms": None,
        },
        "eft_prefix": "Internet Payment —",
        "cash_desc": "Cash Deposit — In-Branch",
        "atm_prefix": "Capitec ATM Withdrawal",
        "debit_prefix": "DebiCheck —",
        "card_prefix": "Card Purchase —",
        "credit_prefix": "Payment Received —",
    },
    "absa": {
        "name": "ABSA BANK LIMITED",
        "division": "Business Banking",
        "short": "ABSA",
        "account_name": "Business Current Account",
        "brand_color": colors.HexColor("#dc0032"),
        "text_color": colors.white,
        "accounts": {"A": "4078233561", "B": "4078233562"},
        "branch": "Midrand Business Centre",
        "branch_code": "632005",
        "swift": "ABSAZAJJ",
        "monthly_fee": 220.00,
        "eft_fee": 8.00,
        "cash_per_1000": 8.00,
        "cash_min": 16.00,
        "atm_base": 8.00,
        "atm_per_100": 2.80,
        "debit_fee": 6.00,
        "sms_fee": 0.60,
        "fee_labels": {
            "monthly": "Monthly Service Fee",
            "eft": "Electronic Payment Fee",
            "cash": "Cash Deposit Fee",
            "atm": "ATM Cash Withdrawal Fee",
            "debit": "Debit Order Fee",
            "sms": "SMS Alert Fee",
        },
        "eft_prefix": "Electronic Payment —",
        "cash_desc": "Cash Deposit — Teller",
        "atm_prefix": "ABSA ATM Cash Withdrawal",
        "debit_prefix": "Debit Order —",
        "card_prefix": "Point of Sale —",
        "credit_prefix": "EFT Credit —",
    },
    "nedbank": {
        "name": "NEDBANK LIMITED",
        "division": "Business Banking",
        "short": "NEDBANK",
        "account_name": "Business Current Account",
        "brand_color": colors.HexColor("#007b40"),
        "text_color": colors.white,
        "accounts": {"A": "1234567890", "B": "1234567891"},
        "branch": "Midrand Square Business Hub",
        "branch_code": "198765",
        "swift": "NEDSZAJJ",
        "monthly_fee": 195.00,
        "eft_fee": 7.50,
        "cash_per_1000": 7.50,
        "cash_min": 15.00,
        "atm_base": 8.00,
        "atm_per_100": 2.60,
        "debit_fee": 5.50,
        "sms_fee": 0.50,
        "fee_labels": {
            "monthly": "Monthly Account Fee",
            "eft": "Electronic Funds Transfer Fee",
            "cash": "Cash Deposit Fee",
            "atm": "Nedbank ATM Withdrawal Fee",
            "debit": "Debit Order Processing Fee",
            "sms": "SMS Notification Fee",
        },
        "eft_prefix": "EFT Payment —",
        "cash_desc": "Cash Deposit — Branch Counter",
        "atm_prefix": "Nedbank ATM Cash Withdrawal",
        "debit_prefix": "Debit Order —",
        "card_prefix": "Card Payment —",
        "credit_prefix": "Incoming EFT —",
    },
    "stdbank": {
        "name": "STANDARD BANK OF SOUTH AFRICA",
        "division": "Business Banking",
        "short": "STD BANK",
        "account_name": "Business Current Account",
        "brand_color": colors.HexColor("#0033a0"),
        "text_color": colors.white,
        "accounts": {"A": "0023456789", "B": "0023456780"},
        "branch": "Midrand Standard Bank Business",
        "branch_code": "051001",
        "swift": "SBZAZAJJ",
        "monthly_fee": 210.00,
        "eft_fee": 8.00,
        "cash_per_1000": 8.00,
        "cash_min": 16.00,
        "atm_base": 8.50,
        "atm_per_100": 2.70,
        "debit_fee": 6.00,
        "sms_fee": 0.60,
        "fee_labels": {
            "monthly": "Monthly Account Maintenance Fee",
            "eft": "Electronic Payment Fee",
            "cash": "Cash Deposit Fee",
            "atm": "Standard Bank ATM Cash Fee",
            "debit": "Debit Order Collection Fee",
            "sms": "SMS Alert Fee",
        },
        "eft_prefix": "Online Payment —",
        "cash_desc": "Cash Deposit — Branch Teller",
        "atm_prefix": "Standard Bank ATM Withdrawal",
        "debit_prefix": "DebiCheck —",
        "card_prefix": "Card Purchase —",
        "credit_prefix": "Incoming Payment —",
    },
    "investec": {
        "name": "INVESTEC BANK LIMITED",
        "division": "Private Business Banking",
        "short": "INVESTEC",
        "account_name": "Private Business Banking Account",
        "brand_color": colors.HexColor("#002856"),
        "text_color": colors.white,
        "accounts": {"A": "1009876543", "B": "1009876544"},
        "branch": "Sandton Private Banking Suite",
        "branch_code": "580105",
        "swift": "IVESZAJJ",
        "monthly_fee": 450.00,
        "eft_fee": 0.00,
        "cash_per_1000": 5.00,
        "cash_min": 25.00,
        "atm_base": 0.00,
        "atm_per_100": 0.00,
        "debit_fee": 0.00,
        "sms_fee": 0.00,
        "fee_labels": {
            "monthly": "Private Banking Monthly Fee",
            "eft": None,
            "cash": "Cash Handling Fee",
            "atm": None,
            "debit": None,
            "sms": None,
        },
        "eft_prefix": "Electronic Transfer —",
        "cash_desc": "Cash Deposit — Branch Counter",
        "atm_prefix": "ATM Cash Withdrawal",
        "debit_prefix": "Debit Mandate —",
        "card_prefix": "Card Purchase —",
        "credit_prefix": "Electronic Receipt —",
    },
}

# ─── BUSINESS PROFILES ────────────────────────────────────────────────────────

PROFILES = {
    "A": {
        "label": "01-typical",
        "title": "Profile A — Typical SME",
        "business_name": "Thabo's Hardware & Tools CC",
        "reg_number": "2018/045678/23",
        "vat_number": "4890123456",
        "address_lines": ["45 Industrial Road", "Midrand, 1685", "Gauteng, South Africa"],
        "opening_balance": 45230.50,
        "period": "01 February 2026 to 28 February 2026",
        "statement_date": "01 March 2026",
        # ── Transactions (before fees) ─────────────────────────────────────
        # Format: (dd/mm/yyyy, description_key, reference, amount)
        # description_key: 'cash'|'eft'|'atm'|'debit'|'card'|'credit'
        "transactions": [
            # Debit orders (1st of month)
            ("01/02/2026", "debit", "Santam Business Insurance",             "DO-2026-INS01", 850.00),
            ("01/02/2026", "debit", "WesBank Vehicle Finance",               "DO-2026-VEH01", 3200.00),
            # Cash deposit
            ("02/02/2026", "cash",  None,                                    "CDT-260202",    5000.00),
            # EFT payment
            ("03/02/2026", "eft",   "SA Wholesalers CC",                     "INV-2026-1001", 3200.00),
            ("04/02/2026", "eft",   "Metro Power (Pty) Ltd",                 "INV-2026-1002", 1800.00),
            # ATM
            ("05/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260205",    1500.00),
            # Incoming
            ("05/02/2026", "credit","Big Build Supplies (Pty) Ltd",          "CR-20260205",   28500.00),
            # EFT
            ("06/02/2026", "eft",   "Makro Holdings Ltd",                    "PO-45123",      2100.00),
            # Card
            ("07/02/2026", "card",  "Engen Fuel — Midrand",                  "POS-00321",     680.00),
            # Cash
            ("08/02/2026", "cash",  None,                                    "CDT-260208",    5000.00),
            # EFT
            ("09/02/2026", "eft",   "Gauteng Freight (Pty) Ltd",             "GF-78901",      4500.00),
            ("10/02/2026", "eft",   "Toolpro Distributors CC",               "INV-2026-1003", 1200.00),
            ("11/02/2026", "eft",   "Fixfast Supplies CC",                   "INV-2026-1004",  890.00),
            # Incoming
            ("12/02/2026", "credit","ABC Construction CC",                   "CR-20260212",   19200.00),
            # ATM
            ("13/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260213",    1500.00),
            # EFT
            ("14/02/2026", "eft",   "Builders Trade Centre Ltd",             "BTC-20145",     5600.00),
            # Cash
            ("15/02/2026", "cash",  None,                                    "CDT-260215",    5000.00),
            # Debit orders (15th)
            ("15/02/2026", "debit", "Telkom Business Line",                  "DO-2026-TEL01",  499.00),
            ("15/02/2026", "debit", "City of Tshwane Rates",                 "DO-2026-MUNI01",1200.00),
            # Card
            ("16/02/2026", "card",  "Builders Warehouse Midrand",            "POS-01234",     2340.00),
            # EFT
            ("17/02/2026", "eft",   "Hardware City CC",                      "INV-2026-1005", 3100.00),
            ("18/02/2026", "eft",   "SA Wholesalers CC",                     "INV-2026-1006", 1750.00),
            # ATM
            ("19/02/2026", "atm",   "Midrand Mall ATM 0112",                 "ATM-260219",    1500.00),
            # EFT
            ("19/02/2026", "eft",   "Fixfast Supplies CC",                   "INV-2026-1007", 2400.00),
            # Incoming
            ("20/02/2026", "credit","Vaal Builders Merchants",               "CR-20260220",   22000.00),
            # EFT
            ("21/02/2026", "eft",   "Metro Power (Pty) Ltd",                 "INV-2026-1008",  680.00),
            # Cash
            ("22/02/2026", "cash",  None,                                    "CDT-260222",    5000.00),
            # EFT
            ("23/02/2026", "eft",   "Makro Holdings Ltd",                    "PO-45198",      3400.00),
            # Card
            ("24/02/2026", "card",  "Staples Business Centre",               "POS-02345",      445.00),
            # ATM
            ("25/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260225",    1500.00),
            # EFT
            ("24/02/2026", "eft",   "Toolpro Distributors CC",               "INV-2026-1009", 2900.00),
            # Debit order (25th)
            ("25/02/2026", "debit", "Afrihost Business ADSL",                "DO-2026-NET01",  299.00),
            # EFT
            ("26/02/2026", "eft",   "Gauteng Freight (Pty) Ltd",             "GF-79012",      1100.00),
            ("27/02/2026", "eft",   "Hardware City CC",                      "INV-2026-1010",  760.00),
        ],
        # For calculateMonthlyCost() reference (embedded in statement)
        "calc_inputs": {
            "cashDepositMonthly": 20000,
            "eftPayments": 15,
            "atmWithdrawals": 4,
            "avgAtmAmount": 1500,
            "debitOrders": 5,
        },
        "sms_count": 10,
    },
    "B": {
        "label": "02-high-retailer",
        "title": "Profile B — High-Activity Retailer",
        "business_name": "Sunrise Fresh Produce (Pty) Ltd",
        "reg_number": "2015/112034/07",
        "vat_number": "4230567891",
        "address_lines": ["Unit 12, Elgin Cold Storage Park", "Midrand, 1685", "Gauteng, South Africa"],
        "opening_balance": 182450.75,
        "period": "01 February 2026 to 28 February 2026",
        "statement_date": "01 March 2026",
        "transactions": [
            # Debit orders (1st)
            ("01/02/2026", "debit", "Santam Business Insurance",             "DO-2026-INS02",  1200.00),
            ("01/02/2026", "debit", "WesBank Refrigerated Truck Lease",      "DO-2026-VEH02",  8500.00),
            ("01/02/2026", "debit", "IceTime Cold Storage Rental",           "DO-2026-CST01",  4200.00),
            # Cash + ATM
            ("02/02/2026", "cash",  None,                                    "CDT-260202",    10000.00),
            ("02/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260202",     2000.00),
            # EFTs
            ("03/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0201",   8500.00),
            ("03/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4512",    6200.00),
            # Cash
            ("04/02/2026", "cash",  None,                                    "CDT-260204",    10000.00),
            # EFTs
            ("04/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-001",   4800.00),
            # ATM
            ("05/02/2026", "atm",   "Midrand Mall ATM 0112",                 "ATM-260205",     2000.00),
            # EFT
            ("05/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-011",   3100.00),
            # Incoming
            ("06/02/2026", "credit","Pick n Pay Suppliers",                  "CR-20260206",   95000.00),
            # EFT
            ("06/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0202",   7200.00),
            # Cash
            ("07/02/2026", "cash",  None,                                    "CDT-260207",    10000.00),
            # Card + EFT
            ("07/02/2026", "card",  "Engen Fuel — Midrand",                  "POS-00567",      1240.00),
            ("07/02/2026", "eft",   "Cold Chain Logistics Ltd",              "CCL-2026-022",   5400.00),
            # EFTs
            ("08/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4523",    2900.00),
            # ATM
            ("09/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260209",     2000.00),
            # EFT
            ("09/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-002",   4100.00),
            # Cash
            ("10/02/2026", "cash",  None,                                    "CDT-260210",    10000.00),
            # EFTs
            ("10/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-012",   6800.00),
            ("11/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0203",   3500.00),
            # ATM
            ("12/02/2026", "atm",   "Midrand Mall ATM 0112",                 "ATM-260212",     2000.00),
            # EFT
            ("12/02/2026", "eft",   "Cold Chain Logistics Ltd",              "CCL-2026-023",   2200.00),
            # Incoming
            ("13/02/2026", "credit","Checkers Distribution",                 "CR-20260213",   78500.00),
            # EFT
            ("13/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4534",    5700.00),
            # Cash
            ("14/02/2026", "cash",  None,                                    "CDT-260214",    10000.00),
            # EFT
            ("14/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-003",   4300.00),
            # Debit orders (15th)
            ("15/02/2026", "debit", "Telkom Business Fibre",                 "DO-2026-TEL02",   899.00),
            ("15/02/2026", "debit", "City of Tshwane Rates",                 "DO-2026-MUNI02", 2400.00),
            ("15/02/2026", "debit", "Afrihost Business Fibre",               "DO-2026-NET02",   599.00),
            # EFT
            ("15/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-013",   8100.00),
            # Card
            ("15/02/2026", "card",  "Makro Midrand — Packaging",             "POS-01567",      4800.00),
            # ATM
            ("16/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260216",     2000.00),
            # EFTs
            ("17/02/2026", "cash",  None,                                    "CDT-260217",    10000.00),
            ("17/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0204",   3800.00),
            ("17/02/2026", "eft",   "Cold Chain Logistics Ltd",              "CCL-2026-024",   6500.00),
            ("18/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4545",    2700.00),
            ("18/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-004",   4900.00),
            # ATM
            ("19/02/2026", "atm",   "Midrand Mall ATM 0112",                 "ATM-260219",     2000.00),
            # EFT
            ("19/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-014",   3600.00),
            # Incoming
            ("20/02/2026", "credit","Spar Group Ltd",                        "CR-20260220",  102200.00),
            # EFTs
            ("20/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0205",   7800.00),
            # Cash
            ("21/02/2026", "cash",  None,                                    "CDT-260221",    10000.00),
            # EFTs
            ("21/02/2026", "eft",   "Cold Chain Logistics Ltd",              "CCL-2026-025",   5100.00),
            ("21/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4556",    3300.00),
            ("22/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-005",   4600.00),
            # ATM
            ("23/02/2026", "atm",   "Midrand ATM 0045",                      "ATM-260223",     2000.00),
            # EFT
            ("23/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-015",   2800.00),
            # Card
            ("23/02/2026", "card",  "Builders Express Supplies",             "POS-02678",      1890.00),
            # Cash
            ("25/02/2026", "cash",  None,                                    "CDT-260225",    10000.00),
            # EFTs
            ("24/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0206",   6100.00),
            ("24/02/2026", "eft",   "Cold Chain Logistics Ltd",              "CCL-2026-026",   3900.00),
            ("25/02/2026", "eft",   "Cape Farms Produce (Pty) Ltd",          "CF-INV-4567",    5200.00),
            # Debit orders (25th)
            ("25/02/2026", "debit", "MiFleet Fleet Management",              "DO-2026-FLT01",  1800.00),
            ("25/02/2026", "debit", "Fidelity ADT Security",                 "DO-2026-SEC01",   650.00),
            # ATM
            ("26/02/2026", "atm",   "Midrand Mall ATM 0112",                 "ATM-260226",     2000.00),
            # EFTs
            ("26/02/2026", "eft",   "Gauteng Fresh Market Ltd",              "GFM-2026-006",   2500.00),
            ("27/02/2026", "eft",   "KZN Citrus Growers CC",                 "KCG-2026-016",   4400.00),
            ("27/02/2026", "eft",   "SA Wholesale Fresh CC",                 "INV-SWF-0207",   3100.00),
        ],
        "calc_inputs": {
            "cashDepositMonthly": 80000,
            "eftPayments": 30,
            "atmWithdrawals": 8,
            "avgAtmAmount": 2000,
            "debitOrders": 8,
        },
        "sms_count": 20,
    },
}


# ─── FEE CALCULATION ──────────────────────────────────────────────────────────

def calc_fees(bank_key, profile_key):
    b = BANKS[bank_key]
    p = PROFILES[profile_key]
    inp = p["calc_inputs"]

    cash = inp["cashDepositMonthly"]
    n_eft = inp["eftPayments"]
    n_atm = inp["atmWithdrawals"]
    avg_atm = inp["avgAtmAmount"]
    n_debit = inp["debitOrders"]
    n_sms = p["sms_count"]

    cash_fee = max(b["cash_min"], (cash / 1000) * b["cash_per_1000"]) if cash > 0 else 0
    eft_fee  = n_eft   * b["eft_fee"]
    atm_fee  = n_atm   * (b["atm_base"] + (avg_atm / 100) * b["atm_per_100"])
    debit_fee = n_debit * b["debit_fee"]
    sms_fee   = n_sms   * b["sms_fee"]

    return {
        "monthly":   round(b["monthly_fee"], 2),
        "cash":      round(cash_fee, 2),
        "eft":       round(eft_fee, 2),
        "atm":       round(atm_fee, 2),
        "debit":     round(debit_fee, 2),
        "sms":       round(sms_fee, 2),
        "total":     round(b["monthly_fee"] + cash_fee + eft_fee + atm_fee + debit_fee, 2),
        "total_with_sms": round(b["monthly_fee"] + cash_fee + eft_fee + atm_fee + debit_fee + sms_fee, 2),
    }


# ─── TRANSACTION BUILDER ──────────────────────────────────────────────────────

def build_rows(bank_key, profile_key):
    """
    Returns a list of (date_str, description, reference, debit, credit, balance)
    with running balance calculated, plus fee rows appended on 28/02/2026.
    """
    b = BANKS[bank_key]
    p = PROFILES[profile_key]
    fees = calc_fees(bank_key, profile_key)
    balance = p["opening_balance"]
    rows = []

    def add(date, desc, ref, debit=0.0, credit=0.0):
        nonlocal balance
        balance = balance - debit + credit
        rows.append((date, desc, ref,
                     f"R {debit:,.2f}" if debit else "",
                     f"R {credit:,.2f}" if credit else "",
                     f"R {balance:,.2f}"))

    # ── Sort base transactions by date ──
    def date_key(t):
        d, m, y = t[0].split("/")
        return (int(y), int(m), int(d))

    sorted_tx = sorted(p["transactions"], key=date_key)

    for tx in sorted_tx:
        date, kind, detail, ref, amount = tx
        if kind == "cash":
            add(date, b["cash_desc"], ref, credit=amount)
        elif kind == "eft":
            add(date, f"{b['eft_prefix']} {detail}", ref, debit=amount)
        elif kind == "atm":
            add(date, f"{b['atm_prefix']} ({detail})", ref, debit=amount)
        elif kind == "debit":
            add(date, f"{b['debit_prefix']} {detail}", ref, debit=amount)
        elif kind == "card":
            add(date, f"{b['card_prefix']} {detail}", ref, debit=amount)
        elif kind == "credit":
            add(date, f"{b['credit_prefix']} {detail}", ref, credit=amount)

    # ── Month-end fee charges (28/02/2026) ──
    add("28/02/2026", b["fee_labels"]["monthly"], "FEE-MNTHLY", debit=fees["monthly"])

    if fees["cash"] > 0:
        add("28/02/2026", b["fee_labels"]["cash"], "FEE-CASH", debit=fees["cash"])

    if fees["eft"] > 0 and b["fee_labels"]["eft"]:
        add("28/02/2026", b["fee_labels"]["eft"], "FEE-EFT", debit=fees["eft"])

    if fees["atm"] > 0 and b["fee_labels"]["atm"]:
        add("28/02/2026", b["fee_labels"]["atm"], "FEE-ATM", debit=fees["atm"])

    if fees["debit"] > 0 and b["fee_labels"]["debit"]:
        add("28/02/2026", b["fee_labels"]["debit"], "FEE-DEBIT", debit=fees["debit"])

    if fees["sms"] > 0 and b["fee_labels"].get("sms"):
        add("28/02/2026", b["fee_labels"]["sms"], "FEE-SMS", debit=fees["sms"])

    return rows, fees, balance


# ─── TEXT STATEMENT WRITER ────────────────────────────────────────────────────

def write_txt(bank_key, profile_key):
    b = BANKS[bank_key]
    p = PROFILES[profile_key]
    rows, fees, closing_balance = build_rows(bank_key, profile_key)
    inp = p["calc_inputs"]

    filename = f"{bank_key}-statement-{p['label']}.txt"
    filepath = os.path.join(OUTPUT_DIR, filename)

    W = 100  # line width

    def rule(char="─"):
        return char * W

    def centre(text):
        return text.center(W)

    def two_col(left, right, width=W):
        right_str = str(right)
        left_str = str(left)
        gap = width - len(left_str) - len(right_str)
        return left_str + (" " * max(1, gap)) + right_str

    lines = []
    lines.append(rule("═"))
    lines.append(centre(b["name"]))
    lines.append(centre(b["division"]))
    lines.append(centre(f"ACCOUNT STATEMENT — {p['period'].upper()}"))
    lines.append(rule("═"))
    lines.append("")

    # Account info block
    lines.append(two_col("Account Holder :", p["business_name"]))
    lines.append(two_col("Registration No:", p["reg_number"]))
    lines.append(two_col("VAT Number     :", p["vat_number"]))
    lines.append(two_col("Address        :", p["address_lines"][0]))
    for al in p["address_lines"][1:]:
        lines.append(two_col("               ", al))
    lines.append("")
    lines.append(two_col("Account Number :", b["accounts"][profile_key]))
    lines.append(two_col("Account Type   :", b["account_name"]))
    lines.append(two_col("Branch         :", b["branch"]))
    lines.append(two_col("Branch Code    :", b["branch_code"]))
    lines.append(two_col("SWIFT Code     :", b["swift"]))
    lines.append(two_col("Statement Date :", p["statement_date"]))
    lines.append(two_col("Statement Period:", p["period"]))
    lines.append("")
    lines.append(rule())
    lines.append(two_col("Opening Balance:", f"R {p['opening_balance']:>15,.2f}"))
    lines.append(rule())
    lines.append("")

    # Transaction table header
    col_w = [12, 40, 18, 12, 12, 14]
    hdr = f"{'Date':<{col_w[0]}} {'Description':<{col_w[1]}} {'Reference':<{col_w[2]}} {'Debit':>{col_w[3]}} {'Credit':>{col_w[4]}} {'Balance':>{col_w[5]}}"
    lines.append(hdr)
    lines.append(rule("─"))

    for row in rows:
        date, desc, ref, debit, credit, balance_str = row
        desc_trunc = desc[:col_w[1]-1] if len(desc) > col_w[1]-1 else desc
        line = (f"{date:<{col_w[0]}} {desc_trunc:<{col_w[1]}} "
                f"{ref:<{col_w[2]}} {debit:>{col_w[3]}} "
                f"{credit:>{col_w[4]}} {balance_str:>{col_w[5]}}")
        lines.append(line)

    lines.append(rule("─"))
    lines.append(two_col("Closing Balance:", f"R {closing_balance:>14,.2f}"))
    lines.append("")
    lines.append(rule("═"))

    # Fee summary block
    lines.append(centre("MONTHLY BANKING FEE SUMMARY"))
    lines.append(rule("─"))
    lines.append(two_col(f"  {b['fee_labels']['monthly']}:", f"R {fees['monthly']:>10,.2f}"))
    lines.append(two_col(f"  {b['fee_labels']['cash']}:", f"R {fees['cash']:>10,.2f}"))
    if b["fee_labels"]["eft"]:
        lines.append(two_col(f"  {b['fee_labels']['eft']} ({inp['eftPayments']} payments @ R{b['eft_fee']:.2f}):", f"R {fees['eft']:>10,.2f}"))
    else:
        lines.append(two_col(f"  Electronic Transfers (included in monthly fee):", "R       0.00"))
    if b["fee_labels"]["atm"]:
        lines.append(two_col(f"  {b['fee_labels']['atm']} ({inp['atmWithdrawals']} x R{inp['avgAtmAmount']:,}):", f"R {fees['atm']:>10,.2f}"))
    else:
        lines.append(two_col(f"  ATM Withdrawals (included in monthly fee):", "R       0.00"))
    if b["fee_labels"]["debit"]:
        lines.append(two_col(f"  {b['fee_labels']['debit']} ({inp['debitOrders']} orders):", f"R {fees['debit']:>10,.2f}"))
    else:
        lines.append(two_col(f"  Debit Orders (included in monthly fee):", "R       0.00"))
    if b["fee_labels"].get("sms"):
        lines.append(two_col(f"  {b['fee_labels']['sms']} ({p['sms_count']} messages):", f"R {fees['sms']:>10,.2f}"))
    lines.append(rule("─"))
    lines.append(two_col("  TOTAL BANKING FEES (excl. SMS):", f"R {fees['total']:>10,.2f}"))
    lines.append(rule("─"))
    lines.append("")

    # OCR anchor block
    lines.append(rule("═"))
    lines.append(centre("[ OCR EXTRACTION REFERENCE — FOR INTERNAL QA USE ]"))
    lines.append(rule("─"))
    lines.append(two_col("  Cash deposited this month       :", f"R {inp['cashDepositMonthly']:>10,.2f}"))
    lines.append(two_col("  EFT payments (outgoing)         :", f"{inp['eftPayments']:>13}"))
    lines.append(two_col("  ATM withdrawals                 :", f"{inp['atmWithdrawals']:>13}"))
    lines.append(two_col("  Average ATM withdrawal amount   :", f"R {inp['avgAtmAmount']:>10,.2f}"))
    lines.append(two_col("  Debit orders (outgoing)         :", f"{inp['debitOrders']:>13}"))
    lines.append(rule("─"))
    lines.append(two_col("  Expected calculateMonthlyCost() :", f"R {fees['total']:>10,.2f}"))
    lines.append(rule("═"))
    lines.append("")
    lines.append(centre("CONFIDENTIAL — FNB INTERNAL USE ONLY"))
    lines.append(centre("Fees exclude VAT. All amounts in South African Rand (ZAR)."))
    lines.append(centre("Verify current fees at fnb.co.za before presenting to customers."))
    lines.append(rule("═"))

    with open(filepath, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    print(f"  [TXT] {filename}")
    return filepath


# ─── PDF STATEMENT WRITER ─────────────────────────────────────────────────────

def write_pdf(bank_key, profile_key):
    b = BANKS[bank_key]
    p = PROFILES[profile_key]
    rows, fees, closing_balance = build_rows(bank_key, profile_key)
    inp = p["calc_inputs"]

    filename = f"{bank_key}-statement-{p['label']}.pdf"
    filepath = os.path.join(OUTPUT_DIR, filename)

    PAGE_W, PAGE_H = A4
    MARGIN = 1.8 * cm
    CONTENT_W = PAGE_W - 2 * MARGIN

    doc = SimpleDocTemplate(
        filepath,
        pagesize=A4,
        leftMargin=MARGIN,
        rightMargin=MARGIN,
        topMargin=MARGIN,
        bottomMargin=MARGIN,
        title=f"{b['short']} Statement — {p['business_name']}",
        author=b["name"],
        subject=f"Business Bank Statement {p['period']}",
    )

    styles = getSampleStyleSheet()
    brand = b["brand_color"]
    txt_col = b["text_color"]

    # Custom styles
    sTitle = ParagraphStyle("sTitle", fontSize=16, fontName="Helvetica-Bold",
                             textColor=txt_col, alignment=TA_CENTER, spaceAfter=2)
    sSub   = ParagraphStyle("sSub",   fontSize=9,  fontName="Helvetica",
                             textColor=txt_col, alignment=TA_CENTER, spaceAfter=2)
    sLabel = ParagraphStyle("sLabel", fontSize=8,  fontName="Helvetica-Bold",
                             textColor=colors.HexColor("#333333"), spaceAfter=1)
    sVal   = ParagraphStyle("sVal",   fontSize=8,  fontName="Helvetica",
                             textColor=colors.HexColor("#333333"), spaceAfter=1)
    sSmall = ParagraphStyle("sSmall", fontSize=7,  fontName="Helvetica",
                             textColor=colors.HexColor("#666666"), alignment=TA_CENTER)
    sHead  = ParagraphStyle("sHead",  fontSize=9,  fontName="Helvetica-Bold",
                             textColor=colors.HexColor("#333333"), spaceAfter=4)
    sBal   = ParagraphStyle("sBal",   fontSize=10, fontName="Helvetica-Bold",
                             textColor=colors.HexColor("#333333"), alignment=TA_RIGHT)
    sFooter = ParagraphStyle("sFooter", fontSize=7, fontName="Helvetica",
                              textColor=colors.HexColor("#888888"), alignment=TA_CENTER)

    story = []

    # ── Header banner ──
    header_data = [
        [Paragraph(b["name"], sTitle)],
        [Paragraph(b["division"], sSub)],
        [Paragraph(f"ACCOUNT STATEMENT — {p['period'].upper()}", sSub)],
    ]
    header_table = Table(header_data, colWidths=[CONTENT_W])
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), brand),
        ("BOX",        (0, 0), (-1, -1), 0, colors.white),
        ("TOPPADDING",    (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING",   (0, 0), (-1, -1), 12),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 12),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 8))

    # ── Account info (2-column) ──
    left_info = [
        ["Account Holder:", p["business_name"]],
        ["Registration No:", p["reg_number"]],
        ["VAT Number:", p["vat_number"]],
        ["Address:", p["address_lines"][0]],
        ["",          p["address_lines"][1]],
        ["",          p["address_lines"][2]],
    ]
    right_info = [
        ["Account Number:", b["accounts"][profile_key]],
        ["Account Type:", b["account_name"]],
        ["Branch:", b["branch"]],
        ["Branch Code:", b["branch_code"]],
        ["SWIFT Code:", b["swift"]],
        ["Statement Date:", p["statement_date"]],
    ]

    def info_cell(label, value):
        if label:
            return [Paragraph(f"<b>{label}</b>", sVal), Paragraph(str(value), sVal)]
        else:
            return [Paragraph("", sVal), Paragraph(str(value), sVal)]

    left_rows  = [info_cell(r[0], r[1]) for r in left_info]
    right_rows = [info_cell(r[0], r[1]) for r in right_info]

    max_r = max(len(left_rows), len(right_rows))
    while len(left_rows)  < max_r: left_rows.append(["", ""])
    while len(right_rows) < max_r: right_rows.append(["", ""])

    combined = [[lr[0], lr[1], Paragraph("", sVal), rr[0], rr[1]] for lr, rr in zip(left_rows, right_rows)]
    info_table = Table(combined, colWidths=[CONTENT_W*0.16, CONTENT_W*0.28, CONTENT_W*0.06,
                                             CONTENT_W*0.16, CONTENT_W*0.34])
    info_table.setStyle(TableStyle([
        ("VALIGN",       (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING",   (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 2),
        ("LEFTPADDING",  (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("BACKGROUND",   (0, 0), (-1, -1), colors.HexColor("#f8f8f8")),
        ("BOX",          (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("LINEBELOW",    (0, -1), (-1, -1), 0.5, colors.HexColor("#cccccc")),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 8))

    # Opening balance bar
    ob_data = [[
        Paragraph("Opening Balance:", sLabel),
        Paragraph(f"R {p['opening_balance']:,.2f}", sBal),
    ]]
    ob_table = Table(ob_data, colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5])
    ob_table.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), colors.HexColor("#e8f5ee")),
        ("BOX",          (0, 0), (-1, -1), 0.5, brand),
        ("TOPPADDING",   (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 6),
        ("LEFTPADDING",  (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(ob_table)
    story.append(Spacer(1, 8))

    # ── Transaction table ──
    story.append(Paragraph("TRANSACTION HISTORY", sHead))

    tx_header = [
        Paragraph("<b>Date</b>", sVal),
        Paragraph("<b>Description</b>", sVal),
        Paragraph("<b>Reference</b>", sVal),
        Paragraph("<b>Debit (R)</b>", ParagraphStyle("rh", parent=sVal, alignment=TA_RIGHT)),
        Paragraph("<b>Credit (R)</b>", ParagraphStyle("rh", parent=sVal, alignment=TA_RIGHT)),
        Paragraph("<b>Balance (R)</b>", ParagraphStyle("rh", parent=sVal, alignment=TA_RIGHT)),
    ]

    def tx_cell(text, align=TA_LEFT, bold=False):
        fn = "Helvetica-Bold" if bold else "Helvetica"
        return Paragraph(text, ParagraphStyle("tc", fontSize=7, fontName=fn,
                                               textColor=colors.HexColor("#333333"),
                                               alignment=align))

    sRight7 = ParagraphStyle("sr7", fontSize=7, fontName="Helvetica",
                              textColor=colors.HexColor("#333333"), alignment=TA_RIGHT)

    tx_data = [tx_header]
    for i, row in enumerate(rows):
        date, desc, ref, debit, credit, bal = row
        # Highlight fee rows
        is_fee = ref.startswith("FEE-")
        fn = "Helvetica-Bold" if is_fee else "Helvetica"
        sR = ParagraphStyle("sr", fontSize=7, fontName=fn,
                             textColor=colors.HexColor("#c00000" if is_fee else "#333333"),
                             alignment=TA_RIGHT)
        sL = ParagraphStyle("sl", fontSize=7, fontName=fn,
                             textColor=colors.HexColor("#c00000" if is_fee else "#333333"),
                             alignment=TA_LEFT)
        tx_data.append([
            Paragraph(date, sL),
            Paragraph(desc, sL),
            Paragraph(ref,  sL),
            Paragraph(debit,   sR),
            Paragraph(credit,  sR),
            Paragraph(bal,     sR),
        ])

    col_widths = [CONTENT_W*0.11, CONTENT_W*0.33, CONTENT_W*0.16,
                  CONTENT_W*0.13, CONTENT_W*0.13, CONTENT_W*0.14]
    tx_table = Table(tx_data, colWidths=col_widths, repeatRows=1)
    tx_style = [
        ("BACKGROUND",   (0, 0), (-1, 0), brand),
        ("TEXTCOLOR",    (0, 0), (-1, 0), txt_col),
        ("FONTNAME",     (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE",     (0, 0), (-1, 0), 7),
        ("ALIGN",        (3, 0), (-1, 0), "RIGHT"),
        ("BOX",          (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("INNERGRID",    (0, 0), (-1, -1), 0.25, colors.HexColor("#e0e0e0")),
        ("TOPPADDING",   (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 3),
        ("LEFTPADDING",  (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f5f5f5")]),
    ]
    # Highlight fee rows
    for i, row in enumerate(rows):
        if row[2].startswith("FEE-"):
            tx_style.append(("BACKGROUND", (0, i+1), (-1, i+1), colors.HexColor("#fff0f0")))
    tx_table.setStyle(TableStyle(tx_style))
    story.append(tx_table)
    story.append(Spacer(1, 6))

    # Closing balance
    cb_data = [[
        Paragraph("Closing Balance:", ParagraphStyle("cbl", fontSize=10, fontName="Helvetica-Bold")),
        Paragraph(f"R {closing_balance:,.2f}", ParagraphStyle("cbv", fontSize=10, fontName="Helvetica-Bold",
                                                                alignment=TA_RIGHT)),
    ]]
    cb_table = Table(cb_data, colWidths=[CONTENT_W * 0.5, CONTENT_W * 0.5])
    cb_table.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), colors.HexColor("#e8f5ee")),
        ("BOX",          (0, 0), (-1, -1), 0.5, brand),
        ("TOPPADDING",   (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 6),
        ("LEFTPADDING",  (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(cb_table)
    story.append(Spacer(1, 10))

    # ── Fee summary table ──
    story.append(Paragraph("MONTHLY BANKING FEE SUMMARY", sHead))

    fee_rows = [
        [Paragraph("<b>Fee Component</b>", sVal), Paragraph("<b>Detail</b>", sVal),
         Paragraph("<b>Amount</b>", ParagraphStyle("fh", parent=sVal, alignment=TA_RIGHT))],
    ]

    def fee_row(label, detail, amount, bold=False):
        fn = "Helvetica-Bold" if bold else "Helvetica"
        sL2 = ParagraphStyle("fl", fontSize=8, fontName=fn)
        sR2 = ParagraphStyle("fr", fontSize=8, fontName=fn, alignment=TA_RIGHT,
                              textColor=colors.HexColor("#c00000") if bold else colors.HexColor("#333333"))
        return [Paragraph(label, sL2), Paragraph(detail, sL2), Paragraph(amount, sR2)]

    fee_rows.append(fee_row(b["fee_labels"]["monthly"], "Fixed monthly charge",
                            f"R {fees['monthly']:,.2f}"))
    fee_rows.append(fee_row(b["fee_labels"]["cash"],
                            f"R {inp['cashDepositMonthly']:,} deposited @ R{b['cash_per_1000']:.2f}/R1,000 (min R{b['cash_min']:.2f})",
                            f"R {fees['cash']:,.2f}"))

    if b["fee_labels"]["eft"]:
        fee_rows.append(fee_row(b["fee_labels"]["eft"],
                                f"{inp['eftPayments']} payments @ R{b['eft_fee']:.2f} each",
                                f"R {fees['eft']:,.2f}"))
    else:
        fee_rows.append(fee_row("Electronic Transfers", "Included in monthly fee", "R 0.00"))

    if b["fee_labels"]["atm"]:
        fee_rows.append(fee_row(b["fee_labels"]["atm"],
                                f"{inp['atmWithdrawals']} x R{inp['avgAtmAmount']:,} @ R{b['atm_base']:.2f}+R{b['atm_per_100']:.2f}/R100",
                                f"R {fees['atm']:,.2f}"))
    else:
        fee_rows.append(fee_row("ATM Withdrawals", "Included in monthly fee", "R 0.00"))

    if b["fee_labels"]["debit"]:
        fee_rows.append(fee_row(b["fee_labels"]["debit"],
                                f"{inp['debitOrders']} orders @ R{b['debit_fee']:.2f} each",
                                f"R {fees['debit']:,.2f}"))
    else:
        fee_rows.append(fee_row("Debit Orders", "Included in monthly fee", "R 0.00"))

    if b["fee_labels"].get("sms"):
        fee_rows.append(fee_row(b["fee_labels"]["sms"],
                                f"{p['sms_count']} notifications @ R{b['sms_fee']:.2f}",
                                f"R {fees['sms']:,.2f}"))

    fee_rows.append(fee_row("TOTAL BANKING FEES (excl. SMS)", "Comparable to calculateMonthlyCost()",
                            f"R {fees['total']:,.2f}", bold=True))

    fee_table = Table(fee_rows,
                      colWidths=[CONTENT_W*0.35, CONTENT_W*0.45, CONTENT_W*0.20])
    fee_table.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, 0), brand),
        ("TEXTCOLOR",    (0, 0), (-1, 0), txt_col),
        ("FONTNAME",     (0, 0), (-1, 0), "Helvetica-Bold"),
        ("BOX",          (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("INNERGRID",    (0, 0), (-1, -1), 0.25, colors.HexColor("#e0e0e0")),
        ("TOPPADDING",   (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 4),
        ("LEFTPADDING",  (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("VALIGN",       (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#f5f5f5")]),
        ("BACKGROUND",   (0, -1), (-1, -1), colors.HexColor("#e8f5ee")),
        ("LINEABOVE",    (0, -1), (-1, -1), 1, brand),
        ("FONTNAME",     (0, -1), (-1, -1), "Helvetica-Bold"),
    ]))
    story.append(fee_table)
    story.append(Spacer(1, 10))

    # ── OCR anchor block ──
    ocr_data = [
        [Paragraph("<b>[ OCR EXTRACTION REFERENCE — FOR INTERNAL QA USE ]</b>",
                   ParagraphStyle("ocrh", fontSize=8, fontName="Helvetica-Bold",
                                   textColor=colors.HexColor("#002856")))],
        [Table([
            ["Cash deposited this month:",        f"R {inp['cashDepositMonthly']:,}"],
            ["EFT payments (outgoing):",           str(inp["eftPayments"])],
            ["ATM withdrawals:",                   str(inp["atmWithdrawals"])],
            ["Average ATM withdrawal amount:",     f"R {inp['avgAtmAmount']:,}"],
            ["Debit orders (outgoing):",           str(inp["debitOrders"])],
            ["Expected calculateMonthlyCost():",  f"R {fees['total']:,.2f}"],
        ], colWidths=[CONTENT_W*0.55, CONTENT_W*0.35],
           style=TableStyle([
               ("FONTSIZE",     (0, 0), (-1, -1), 7),
               ("TOPPADDING",   (0, 0), (-1, -1), 2),
               ("BOTTOMPADDING",(0, 0), (-1, -1), 2),
               ("LEFTPADDING",  (0, 0), (-1, -1), 4),
               ("RIGHTPADDING", (0, 0), (-1, -1), 4),
               ("FONTNAME",     (0, -1), (-1, -1), "Helvetica-Bold"),
               ("LINEABOVE",    (0, -1), (-1, -1), 0.5, colors.HexColor("#002856")),
           ]))],
    ]
    ocr_outer = Table(ocr_data, colWidths=[CONTENT_W])
    ocr_outer.setStyle(TableStyle([
        ("BOX",          (0, 0), (-1, -1), 1, colors.HexColor("#002856")),
        ("BACKGROUND",   (0, 0), (-1, -1), colors.HexColor("#f0f4ff")),
        ("TOPPADDING",   (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 6),
        ("LEFTPADDING",  (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(ocr_outer)
    story.append(Spacer(1, 10))

    # Footer
    story.append(HRFlowable(width=CONTENT_W, thickness=0.5, color=colors.HexColor("#cccccc")))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        "CONFIDENTIAL — FNB INTERNAL USE ONLY &nbsp;&nbsp;|&nbsp;&nbsp; "
        "Fees exclude VAT. All amounts in South African Rand (ZAR). &nbsp;&nbsp;|&nbsp;&nbsp; "
        f"Verify current fees at {b['short'].lower().replace(' ','')}.co.za",
        sFooter
    ))

    doc.build(story)
    print(f"  [PDF] {filename}")
    return filepath


# ─── MAIN ─────────────────────────────────────────────────────────────────────

def main():
    print(f"\nGenerating mock bank statements -> {OUTPUT_DIR}\n")
    bank_order = ["fnb", "capitec", "absa", "nedbank", "stdbank", "investec"]
    profile_order = ["A", "B"]

    total = 0
    for bank_key in bank_order:
        b = BANKS[bank_key]
        print(f"  {'-'*58}")
        print(f"  {b['name']} ({b['account_name']})")
        for profile_key in profile_order:
            p = PROFILES[profile_key]
            fees = calc_fees(bank_key, profile_key)
            print(f"    {p['title']}  ->  calculateMonthlyCost = R {fees['total']:,.2f}")
            write_txt(bank_key, profile_key)
            write_pdf(bank_key, profile_key)
            total += 2

    print(f"\n  {'='*58}")
    print(f"  Done. {total} files written to:")
    print(f"  {OUTPUT_DIR}")
    print(f"  {'='*58}\n")

    # Print expected fee comparison table
    print("  EXPECTED FEE COMPARISON (for test assertions)")
    print(f"  {'Bank':<20} {'Profile A':>12} {'Profile B':>12}")
    print(f"  {'-'*46}")
    for bk in bank_order:
        fa = calc_fees(bk, "A")
        fb = calc_fees(bk, "B")
        print(f"  {BANKS[bk]['short']:<20} R {fa['total']:>9,.2f}  R {fb['total']:>9,.2f}")
    print()


if __name__ == "__main__":
    main()

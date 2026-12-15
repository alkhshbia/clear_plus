"""
CLEAR+ master questionnaire — WHO EMRO standard v1.0 (English, pilot)
Single source of truth. DHIS2 metadata and the app configuration are generated from this file.

Rated item fields
  id      stable ID (never reuse or renumber; retire instead)
  src     source item in the global REDCap form (traceability)
  sec     section heading inside the module
  q       question as shown to respondents (High always = better)
  t       target: what "High" looks like; also feeds recommendations
  hz      hazard groups the item protects against (ALL = all-hazard core)
  c       WHO component  GOV SD WF WASH EN INF ES
  k       cost tier      L = no/low cost  M = moderate  C = capital
  o       level owning the fix  F = facility  D = district/province  N = national
  s       scope          ALL  HOSP (hospitals only)  PHC (primary care only)
  f       red flag (1 = a Low answer raises a red flag)
  na      1 = "Not applicable" is a valid answer
"""

VERSION = "1.0.0-pilot"

HAZARD_GROUPS = {
    "HEAT": "Extreme heat", "FLOOD": "Flooding and heavy rain", "DROUGHT": "Drought and water scarcity",
    "SDS": "Sand/dust storms and air pollution", "STORM": "Storms, cyclones and strong winds", "COLD": "Cold wave",
    "GEO": "Earthquake and geophysical", "OUTBREAK": "Disease outbreaks", "CHEMRAD": "Chemical and radiological",
    "POWER": "Power failure", "WATER": "Water supply failure", "CONFLICT": "Conflict, violence and insecurity",
    "FIRE": "Fire", "CYBER": "Cyber attack",
}

# hazard option code -> (label, hazard group)
HAZARDS = {
    # internal
    "INT_FIRE": ("Fire (internal)", "FIRE"), "INT_FLOOD": ("Internal flooding", "FLOOD"),
    "INT_ELEC": ("Electrical failure", "POWER"), "INT_HEAT": ("Extreme indoor heat", "HEAT"),
    "INT_STOCKOUT": ("Major stock-out", None), "INT_CYBER": ("Cyber attack", "CYBER"),
    "INT_VIOLENCE": ("Violence against staff", "CONFLICT"), "INT_STOPPAGE": ("Workforce stoppage", None),
    # geophysical
    "EARTHQUAKE": ("Earthquake", "GEO"), "TSUNAMI": ("Tsunami", "GEO"), "VOLCANO": ("Volcanic activity", "GEO"),
    "ROCKFALL": ("Rockfall", "GEO"),
    # weather / climate
    "HEAT": ("Extreme heat", "HEAT"), "FLOOD": ("Flooding", "FLOOD"), "DROUGHT": ("Drought", "DROUGHT"),
    "STORM": ("Cyclone / storm", "STORM"), "SDS": ("Sand or dust storm", "SDS"), "COLD": ("Cold wave / severe winter", "COLD"),
    "AVALANCHE": ("Avalanche", "COLD"), "SLR": ("Sea-level rise", "FLOOD"), "LANDSLIDE": ("Landslide", "GEO"),
    # biological
    "AIRBORNE": ("Airborne disease (e.g. influenza, TB)", "OUTBREAK"), "VECTOR": ("Vector-borne disease (e.g. malaria, dengue)", "OUTBREAK"),
    "FAECAL_ORAL": ("Faecal-oral disease (e.g. cholera)", "OUTBREAK"), "VHF": ("Viral haemorrhagic fever", "OUTBREAK"),
    "ZOONOSIS": ("Zoonoses", "OUTBREAK"),
    # technological
    "CHEMICAL": ("Chemical incident", "CHEMRAD"), "RADIATION": ("Radiation / nuclear incident", "CHEMRAD"),
    "STRUCTURAL": ("Structural collapse (building, dam, bridge)", "GEO"), "WATER_FAIL": ("Water supply failure", "WATER"),
    "POWER_FAIL": ("Power outage", "POWER"), "MINING": ("Mining hazard", "CHEMRAD"), "TRANSPORT": ("Transport accident", None),
    # societal
    "VIOLENCE": ("Violence", "CONFLICT"), "CONFLICT": ("Armed conflict", "CONFLICT"), "EXPLOSIVE": ("Explosive agents", "CONFLICT"),
    "ENERGY_FIN": ("Energy or financial crisis", "POWER"), "TERRORISM": ("Terrorism", "CONFLICT"),
    # environmental
    "AIR_POLL": ("Air pollution", "SDS"), "WILDFIRE": ("Forest / wildfire", "FIRE"),
    "OTHER": ("Other", None),
}
INTERNAL_HAZARDS = [k for k in HAZARDS if k.startswith("INT_")]
EXTERNAL_HAZARDS = [k for k in HAZARDS if not k.startswith("INT_") and k != "OTHER"]

MODULES = [
    ("FAC", "1. Facility overview"), ("HAZ", "2. Hazard identification"),
    ("ERM", "3. Emergency & risk management"), ("CR", "4. Climate resilience"),
    ("HS", "5. Health services"), ("HWF", "6. Health workforce"),
    ("WASH", "7. Water, sanitation, hygiene & waste"), ("INF", "8. Resilient infrastructure & energy"),
    ("ES", "9. Environmental sustainability & low-carbon operations"),
]

# ---------------------------------------------------------------- option lists
YN = [("YES", "Yes"), ("NO", "No")]
YNDK = [("YES", "Yes"), ("NO", "No"), ("DK", "Don't know")]
LIKELIHOOD = [("1", "1 - Very unlikely"), ("2", "2 - Unlikely"), ("3", "3 - Likely"), ("4", "4 - Very likely"), ("5", "5 - Almost certain")]
IMPACT = [("1", "1 - Negligible"), ("2", "2 - Minor"), ("3", "3 - Moderate"), ("4", "4 - Major"), ("5", "5 - Catastrophic")]
MONTHS = [(f"M{i:02d}", m) for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], 1)]
FAC_TYPES = [("NRH", "National referral hospital"), ("RRH", "Regional referral hospital"),
             ("DH", "District / divisional hospital"), ("GH", "Other general hospital"), ("SH", "Specialty hospital"),
             ("HC", "Health centre / specialised health centre"), ("CLINIC", "Health clinic / dispensary"),
             ("POST", "Health post / nurse station")]
HOSPITAL_TYPES = ["NRH", "RRH", "DH", "GH", "SH"]
PHC_TYPES = ["HC", "CLINIC", "POST"]
SERVICES = [("FP", "Family planning"), ("ANC", "Antenatal care"), ("PMTCT", "Prevention of mother-to-child transmission of HIV"),
            ("OBS", "Obstetric and newborn care"), ("CS", "Caesarean section"), ("IMM", "Immunization"),
            ("CHILD", "Child preventive and curative care"), ("ADOL", "Adolescent health"), ("HIVCT", "HIV counselling and testing"),
            ("HIVTX", "HIV treatment"), ("STI", "Sexually transmitted infections"), ("TB", "Tuberculosis"), ("MAL", "Malaria"),
            ("NCD", "Non-communicable diseases"), ("SURG", "Surgery"), ("BT", "Blood transfusion"), ("ED", "Emergency department"),
            ("MH", "Mental health"), ("NUT", "Nutrition")]
TRACER_MEDS = [("AMOX", "Amoxicillin 500 mg"), ("COTRIM", "Cotrimoxazole 400/80 mg"), ("CEFTRI", "Ceftriaxone 1 g injection"),
               ("METRO", "Metronidazole 200 mg"), ("CIPRO", "Ciprofloxacin 500 mg"), ("ARTES", "Artesunate injection / ACT"),
               ("TB4FDC", "Rifampicin-based TB regimen"), ("ARV", "First-line ARV"), ("OXYT", "Oxytocin injection"),
               ("MGSO4", "Magnesium sulfate injection"), ("MISO", "Misoprostol"), ("CONTRA", "Oral or injectable contraceptive"),
               ("AMLO", "Amlodipine 5 mg"), ("ENAL", "Enalapril 10 mg (ACE inhibitor)"), ("METF", "Metformin 500 mg"),
               ("INSUL", "Short-acting human insulin"), ("SALB", "Salbutamol inhaler"), ("BECLO", "Beclomethasone inhaler"),
               ("PARA", "Paracetamol 500 mg"), ("IBU", "Ibuprofen 400 mg"), ("ADREN", "Adrenaline injection"),
               ("DIAZ", "Diazepam injection"), ("ORS", "Oral rehydration salts"), ("FEFOL", "Iron / folic acid"), ("ZINC", "Zinc sulfate 20 mg")]
BASIC_EQUIP = [("THERMO", "Thermometer"), ("STETH", "Stethoscope"), ("BP", "Blood pressure apparatus"), ("SPO2", "Pulse oximeter"),
               ("EXLIGHT", "Examination light"), ("OTO", "Otoscope"), ("TORCH", "Pen light / torch"), ("OPHTH", "Ophthalmoscope"),
               ("SCALE_A", "Adult scale"), ("SCALE_C", "Child scale"), ("SCALE_I", "Infant scale"), ("TAPE", "Measuring tape"),
               ("HEIGHT", "Height board / stadiometer"), ("TONGUE", "Tongue depressors")]
ED_CAUSES = [("TRIAGE", "Triage / waiting room overcrowding"), ("AMB", "Ambulance offload delays"),
             ("STAFF", "Doctor or nurse availability"), ("BLOCK", "No inpatient beds (boarding in ED)"),
             ("CONSULT", "Specialist consultation or admission decision delays"), ("LAB", "Laboratory or imaging delays"),
             ("SURGERY", "Delays in surgery or procedures"), ("TRANSFER", "Delays transferring to higher level"),
             ("DISCH_FIN", "Discharge blocked by financial barrier"), ("DISCH_SOC", "Discharge blocked by transport or social care"),
             ("MEDS", "Medicine dispensing delays"), ("OTHER", "Other")]
RARE_EVENTS = [("TRAUMA", "Trauma"), ("CRUSH", "Crush injuries"), ("BURNS", "Burns"), ("DROWN", "Drowning"),
               ("CHEM", "Organophosphate / chemical poisoning"), ("HCID", "High-consequence infectious disease"),
               ("HEATSTROKE", "Heat stroke"), ("OTHER", "Other")]
CADRES = [("DOC", "Medical doctors"), ("NURSE", "Nurses"), ("MIDW", "Midwives"), ("ASSIST", "Nursing / health care assistants"),
          ("MAINT", "Maintenance / engineering staff"), ("CLEAN", "Cleaners"), ("ADMIN", "Administration, registration, finance"),
          ("PHARM", "Pharmacists"), ("LAB", "Laboratory staff"), ("SECUR", "Security staff"), ("PARAMED", "Paramedics"),
          ("DRIVER", "Drivers"), ("CHW", "Community health workers"), ("OTHER", "Other staff")]
WF_GAPS = [("QTY", "Overall insufficient numbers"), ("DOC", "Too few doctors"), ("NURSE", "Too few nurses"),
           ("OTHER_CADRE", "Too few of other cadres"), ("DISTRIB", "Staff poorly distributed within facility"), ("NONE", "No workforce gaps")]
TRAININGS = [("CCH", "Climate change and health"), ("IMS", "Incident management / internal coordination"),
             ("NONMED", "Non-medical emergency skills (maintenance, WASH, inspection)"), ("IPC", "Infection prevention and control"),
             ("CASE", "Case management"), ("RCCE", "Health promotion / risk communication"), ("PATH", "Patient pathways"),
             ("OTHER", "Other")]
RESPONDENTS = [("ERM", "Emergency & risk management lead"), ("HS", "Health services lead / facility manager"),
               ("HWF", "Health workforce lead"), ("INF", "Infrastructure lead"), ("ES", "Environmental sustainability lead"),
               ("WASH", "WASH lead"), ("OTHER", "Other")]
ACT_PLAN = [("UPDATED", "Plan updated and reviewed with key staff"), ("ROLES", "Staff emergency roles confirmed"),
            ("DRILL", "Drill or tabletop exercise in last 12 months"), ("REFERRAL", "Referral and patient transport confirmed"),
            ("COMMS", "Communications and backup communications verified"), ("NONE", "No action")]
ACT_STAFF = [("TRAIN", "Staff trained for likely scenarios"), ("JOBAIDS", "Just-in-time job aids checked"),
             ("SURGE", "Surge staffing arrangements reviewed"), ("NONE", "No action")]
ACT_SUPPLY = [("PHARM", "Pharmacy stock check"), ("MEDSUP", "Medical supplies check"), ("O2", "Medical gases / oxygen check"),
              ("PREPOS", "Supplies prepositioned (e.g. MCI kits)"), ("INFRA", "Water, power and access inspected before risk season"),
              ("BUILDING", "Roof, building and flood exposure checked"), ("NONE", "No action")]
WATER_SUPPLY = [("PIPED_IN", "Piped supply inside the building"), ("PIPED_OUT", "Piped supply outside the building, on premises"),
                ("NONPIPED_ON", "Non-piped supply on premises"), ("NONPIPED_OFF", "Non-piped supply off premises"), ("NONE", "No water supply")]
WATER_SOURCE = [("UTILITY", "Municipal / water utility"), ("BOREHOLE", "Borehole / tubewell"), ("PROT_WELL", "Protected well or spring"),
                ("RAIN", "Rainwater"), ("TANKER", "Delivered water / tanker truck"), ("UNPROT_WELL", "Unprotected well or spring"),
                ("SURFACE", "Surface water"), ("OTHER", "Other")]
WATER_ISSUES = [("NOT_ALWAYS", "Not available at all times"), ("NOT_SUFFICIENT", "Not sufficient for all needs"),
                ("NOT_SAFE", "Does not reliably meet national safety standards")]
SANITATION = [("FLUSH_SEWER", "Flush toilets to sewer or on-site treatment"), ("FLUSH_SEPTIC", "Flush toilets to septic tank or pit"),
              ("FLUSH_OPEN", "Flush toilets to open drain"), ("PIT_SLAB", "Pit latrine with durable slab"),
              ("PIT_NOSLAB", "Pit latrine without durable slab"), ("COMPOST", "Composting / container-based toilet"),
              ("OPEN_PIT", "Open pit"), ("HANGING", "Hanging latrine"), ("BUCKET", "Bucket latrine"), ("OPEN_DEF", "Open defecation"),
              ("OTHER", "Other")]
WASTE_TYPES = [("GENERAL", "General"), ("INFECTIOUS", "Infectious"), ("SHARPS", "Sharps"), ("PHARMA", "Pharmaceutical"),
               ("PATHO", "Pathological"), ("RADIO", "Radioactive"), ("CHEMICAL", "Chemical"), ("OTHER", "Other")]
SERVICE_MODE = [("INHOUSE", "In-house"), ("OUTSOURCED", "Fully outsourced"), ("BOTH", "Both"), ("INFORMAL", "Informal only"), ("NONE", "Not required / none")]
WQ_AVAIL = [("ECOLI", "Yes, E. coli / faecal coliform results"), ("CHLORINE", "Yes, chlorine residual results"), ("NONE", "No results available")]
VENT_AREAS = [("WARDS", "General wards"), ("OPD", "Outpatient / consultation rooms"), ("WAITING", "Waiting areas"),
              ("ISOLATION", "Isolation rooms"), ("ED", "Emergency and triage"), ("PROC", "Procedure rooms"),
              ("AGP", "Aerosol-generating procedure areas"), ("ICU", "Intensive care"), ("LAB", "Laboratories"), ("STAFF", "Staff areas")]
POWER_ISSUES = [("CAPACITY", "No interruptions but capacity insufficient"), ("VOLTAGE", "Voltage fluctuation / low voltage"),
                ("DAILY", "Interruptions daily"), ("WEEKLY_MULTI", "Interruptions several times a week"),
                ("WEEKLY", "Interruptions once a week"), ("MONTHLY", "Interruptions less than weekly, more than monthly")]
FUND_ISSUES = [("DELAY", "Delay in receiving funds"), ("SPENDING", "Challenges in spending funds"), ("OTHER", "Other")]

OPTION_SETS = {
    "YN": YN, "YNDK": YNDK, "LIKELIHOOD": LIKELIHOOD, "IMPACT": IMPACT, "MONTHS": MONTHS, "FAC_TYPE": FAC_TYPES,
    "SERVICES": SERVICES, "TRACER_MEDS": TRACER_MEDS, "BASIC_EQUIP": BASIC_EQUIP, "ED_CAUSES": ED_CAUSES,
    "RARE_EVENTS": RARE_EVENTS, "WF_GAPS": WF_GAPS, "TRAININGS": TRAININGS, "RESPONDENTS": RESPONDENTS,
    "ACT_PLAN": ACT_PLAN, "ACT_STAFF": ACT_STAFF, "ACT_SUPPLY": ACT_SUPPLY, "WATER_SUPPLY": WATER_SUPPLY,
    "WATER_SOURCE": WATER_SOURCE, "WATER_ISSUES": WATER_ISSUES, "SANITATION": SANITATION, "WASTE_TYPES": WASTE_TYPES,
    "SERVICE_MODE": SERVICE_MODE, "WQ_AVAIL": WQ_AVAIL, "VENT_AREAS": VENT_AREAS, "POWER_ISSUES": POWER_ISSUES,
    "FUND_ISSUES": FUND_ISSUES,
    "HAZ_INTERNAL": [(k, HAZARDS[k][0]) for k in INTERNAL_HAZARDS],
    "HAZ_EXTERNAL": [(k, HAZARDS[k][0]) for k in EXTERNAL_HAZARDS],
    "HAZ_ALL": [(k, v[0]) for k, v in HAZARDS.items()],
}
RATING = [("HIGH", "High"), ("MEDIUM", "Medium"), ("LOW", "Low"), ("DK", "Don't know"), ("NA", "Not applicable")]

# ---------------------------------------------------------------- context (non-rated) fields
# (id, module, section, question, type, optionSet, scope)
# types: SS single select, MS multi select, INT, NUM, PCT, TEXT, LTEXT, FILE
CONTEXT = [
    ("FAC_TYPE", "FAC", "Facility profile", "Type of health facility", "SS", "FAC_TYPE", "ALL"),
    ("FAC_INPATIENT", "FAC", "Facility profile", "Does the facility provide inpatient services?", "SS", "YN", "ALL"),
    ("FAC_DOCTOR", "FAC", "Facility profile", "Is there a permanent medical doctor on staff?", "SS", "YN", "ALL"),
    ("FAC_CATCHMENT", "FAC", "Facility profile", "Estimated catchment population", "INT", None, "ALL"),
    ("FAC_RESPONDENTS", "FAC", "Assessment team", "Lead respondents for this assessment (select all that apply)", "MS", "RESPONDENTS", "ALL"),
    ("FAC_CONTACTS", "FAC", "Assessment team", "Name, title and contact details of each lead respondent", "LTEXT", None, "ALL"),
    ("FAC_COMMENTS", "FAC", "Assessment team", "General comments", "LTEXT", None, "ALL"),

    ("HAZ_INTERNAL", "HAZ", "Hazard profile", "Internal hazards that threaten the facility (select up to 3 most important)", "MS", "HAZ_INTERNAL", "ALL"),
    ("HAZ_EXTERNAL", "HAZ", "Hazard profile", "External hazards that substantially threaten the facility (select all that apply)", "MS", "HAZ_EXTERNAL", "ALL"),
    ("HAZ_OTHER", "HAZ", "Hazard profile", "Other hazards not listed (specify)", "TEXT", None, "ALL"),
    ("HAZ_1", "HAZ", "Priority hazards", "Priority hazard 1 (most severe)", "SS", "HAZ_ALL", "ALL"),
    ("HAZ_1_LIK", "HAZ", "Priority hazards", "Priority hazard 1 - likelihood of affecting the facility", "SS", "LIKELIHOOD", "ALL"),
    ("HAZ_1_IMP", "HAZ", "Priority hazards", "Priority hazard 1 - impact on facility operations if it occurs", "SS", "IMPACT", "ALL"),
    ("HAZ_1_PEAK", "HAZ", "Priority hazards", "Priority hazard 1 - months of peak risk", "MS", "MONTHS", "ALL"),
    ("HAZ_2", "HAZ", "Priority hazards", "Priority hazard 2", "SS", "HAZ_ALL", "ALL"),
    ("HAZ_2_LIK", "HAZ", "Priority hazards", "Priority hazard 2 - likelihood", "SS", "LIKELIHOOD", "ALL"),
    ("HAZ_2_IMP", "HAZ", "Priority hazards", "Priority hazard 2 - impact", "SS", "IMPACT", "ALL"),
    ("HAZ_2_PEAK", "HAZ", "Priority hazards", "Priority hazard 2 - months of peak risk", "MS", "MONTHS", "ALL"),
    ("HAZ_3", "HAZ", "Priority hazards", "Priority hazard 3", "SS", "HAZ_ALL", "ALL"),
    ("HAZ_3_LIK", "HAZ", "Priority hazards", "Priority hazard 3 - likelihood", "SS", "LIKELIHOOD", "ALL"),
    ("HAZ_3_IMP", "HAZ", "Priority hazards", "Priority hazard 3 - impact", "SS", "IMPACT", "ALL"),
    ("HAZ_3_PEAK", "HAZ", "Priority hazards", "Priority hazard 3 - months of peak risk", "MS", "MONTHS", "ALL"),

    ("ERM_RISKS_UPDATED", "ERM", "Understanding and preparing for risks", "Has the facility identified or updated the major risks that could disrupt operations in the last 12 months?", "SS", "YNDK", "ALL"),
    ("ERM_ACT_PLAN", "ERM", "Understanding and preparing for risks", "Preparedness actions taken on the emergency plan (select all that apply)", "MS", "ACT_PLAN", "ALL"),
    ("ERM_ACT_STAFF", "ERM", "Understanding and preparing for risks", "Preparedness actions taken on staffing (select all that apply)", "MS", "ACT_STAFF", "ALL"),
    ("ERM_ACT_SUPPLY", "ERM", "Understanding and preparing for risks", "Preparedness actions taken on infrastructure and supplies (select all that apply)", "MS", "ACT_SUPPLY", "ALL"),

    ("HS_SERVICES", "HS", "Facility services and activity", "Services offered at this facility (select all that apply)", "MS", "SERVICES", "ALL"),
    ("HS_STOCKOUT_LIST", "HS", "Facility services and activity", "Tracer medicines with a stock-out longer than 2 days in the last 3 months (leave empty if none)", "MS", "TRACER_MEDS", "ALL"),
    ("HS_EQUIP_GAP_LIST", "HS", "Facility services and activity", "Basic equipment NOT available or NOT functional today (leave empty if none)", "MS", "BASIC_EQUIP", "ALL"),
    ("HS_OPD_3M", "HS", "Facility services and activity", "Outpatient visits in the last 3 months (approximate)", "INT", None, "ALL"),
    ("HS_BEDS", "HS", "Facility services and activity", "Inpatient beds, excluding delivery beds", "INT", None, "ALL"),
    ("HS_ICU_BEDS", "HS", "Facility services and activity", "Of which intensive care beds", "INT", None, "HOSP"),
    ("HS_OCCUPANCY", "HS", "Facility services and activity", "Average inpatient bed occupancy in the last 3 months (%)", "PCT", None, "ALL"),
    ("HS_DAYS_OVER85", "HS", "Facility services and activity", "Average days per month with bed occupancy above 85% (last 3 months)", "INT", None, "ALL"),
    ("HS_ED_WAIT", "HS", "Facility services and activity", "Average emergency department waiting time in the last 3 months (hours)", "NUM", None, "HOSP"),
    ("HS_ED_CAUSES", "HS", "Facility services and activity", "Top reasons for long emergency department waiting times (select up to 3)", "MS", "ED_CAUSES", "HOSP"),
    ("HS_FUND_ISSUES", "HS", "Financing", "Issues with disbursing or spending funds (select all that apply)", "MS", "FUND_ISSUES", "ALL"),
    ("HS_ESS_SERVICES", "HS", "Essential services continuity", "Services on the list to be maintained during emergencies (select all that apply)", "MS", "SERVICES", "ALL"),
    ("HS_RARE_SOPS", "HS", "Essential services continuity", "Rare, high-impact events for which up-to-date clinical guidelines or SOPs exist (select all that apply)", "MS", "RARE_EVENTS", "ALL"),

    *[(f"HWF_N_{c}", "HWF", "Workforce numbers", f"Number of staff - {n}", "INT", None, "ALL") for c, n in CADRES],
    ("HWF_GAPS", "HWF", "Workforce numbers", "Workforce gaps at this facility (select all that apply)", "MS", "WF_GAPS", "ALL"),
    ("HWF_TRAININGS", "HWF", "Skills and learning", "Trainings completed by staff in the last 12 months (select all that apply)", "MS", "TRAININGS", "ALL"),
    ("HWF_RADIOLOGY", "HWF", "Radiation safety", "Does the facility provide radiology services?", "SS", "YN", "ALL"),

    ("WASH_SUPPLY", "WASH", "Water", "Primary water supply", "SS", "WATER_SUPPLY", "ALL"),
    ("WASH_SOURCE", "WASH", "Water", "Primary water source", "SS", "WATER_SOURCE", "ALL"),
    ("WASH_SOURCE_BACKUP", "WASH", "Water", "Secondary and backup water sources (select all that apply)", "MS", "WATER_SOURCE", "ALL"),
    ("WASH_WATER_ISSUES", "WASH", "Water", "Water supply problems (select all that apply)", "MS", "WATER_ISSUES", "ALL"),
    ("WASH_SANITATION", "WASH", "Sanitation", "Sanitation facilities in use (select all that apply)", "MS", "SANITATION", "ALL"),
    ("WASH_WASTE_TYPES", "WASH", "Health care waste", "Types of waste generated (select all that apply)", "MS", "WASTE_TYPES", "ALL"),
    ("WASH_CLEANING_MODE", "WASH", "Environmental cleaning", "How are cleaning services provided?", "SS", "SERVICE_MODE", "ALL"),
    ("WASH_LAUNDRY_MODE", "WASH", "Laundry", "How are laundry services provided?", "SS", "SERVICE_MODE", "ALL"),
    ("WASH_WQ_AVAILABLE", "WASH", "Water quality evidence", "Are on-site water quality test results available? (select all that apply)", "MS", "WQ_AVAIL", "ALL"),
    ("WASH_WQ_ECOLI_FILE", "WASH", "Water quality evidence", "Upload the last 3 E. coli / faecal coliform test results (one file)", "FILE", None, "ALL"),
    ("WASH_WQ_CHLORINE_FILE", "WASH", "Water quality evidence", "Upload the last 3 chlorine residual test results (one file)", "FILE", None, "ALL"),

    ("INF_YEAR_OPENED", "INF", "Facility buildings", "Year clinical operations began", "INT", None, "ALL"),
    ("INF_CONSTRUCTION", "INF", "Facility buildings", "Is there ongoing construction at the facility?", "SS", "YN", "ALL"),
    ("INF_BUILDINGS", "INF", "Facility buildings", "Number of separate buildings (built in different periods or to different codes)", "INT", None, "ALL"),
    ("INF_CLIN_BUILDINGS", "INF", "Facility buildings", "Of which buildings with clinical services", "INT", None, "ALL"),
    ("INF_VENT_AREAS", "INF", "Systems reliability", "Clinical areas that meet ventilation guidance (select all that apply)", "MS", "VENT_AREAS", "ALL"),
    ("INF_POWER_ISSUES", "INF", "Energy", "Electricity problems (select all that apply; leave empty if none)", "MS", "POWER_ISSUES", "ALL"),
    ("INF_KWH_M1", "INF", "Energy", "Electricity consumption, month 1 of last 3 (kWh; leave empty if no records)", "NUM", None, "ALL"),
    ("INF_KWH_M2", "INF", "Energy", "Electricity consumption, month 2 (kWh)", "NUM", None, "ALL"),
    ("INF_KWH_M3", "INF", "Energy", "Electricity consumption, month 3 (kWh)", "NUM", None, "ALL"),
    ("INF_FUEL_M1", "INF", "Energy", "Fuel consumption for all uses, month 1 of last 3 (litres; leave empty if no records)", "NUM", None, "ALL"),
    ("INF_FUEL_M2", "INF", "Energy", "Fuel consumption, month 2 (litres)", "NUM", None, "ALL"),
    ("INF_FUEL_M3", "INF", "Energy", "Fuel consumption, month 3 (litres)", "NUM", None, "ALL"),
]

# ---------------------------------------------------------------- rated items
ITEMS = []
def R(id, src, sec, q, t, hz="ALL", c="GOV", k="L", o="F", s="ALL", f=0, na=0):
    ITEMS.append(dict(id=id, src=src, sec=sec, q=q, t=t, hz=hz.split(), c=c, k=k, o=o, s=s, f=f, na=na, module=id.split("_")[0]))

# ---- 3. Emergency & risk management (32)
S = "Understanding and preparing for risks"
R("ERM_01", "ERM Q6", S, "Does the facility receive early warnings about health threats (severe weather, outbreaks, environmental hazards)?",
  "The facility is linked to national early warning mechanisms and receives warnings reliably", f=1, o="D")
R("ERM_02", "ERM Q7", S, "When an early warning is received, do staff know what to do?",
  "Written warning procedures that all staff know and have practised")
R("ERM_03", "ERM Q8", S, "Does the facility have an internal mechanism to alert all staff quickly about a potential threat?",
  "An internal staff alert mechanism that reaches all staff and works consistently")
R("ERM_04", "ERM Q9", S, "Does the facility conduct emergency drills during the year, especially before high-risk seasons?",
  "Drills held in the last year and the emergency plan and SOPs updated from the lessons")
R("ERM_05", "ERM Q10", S, "Does the facility have funds budgeted for emergencies, covering both preparedness and response?",
  "A documented emergency budget covering both preparedness and response", k="M", o="D")
S = "Response planning"
R("ERM_06", "ERM Q11", S, "Does the facility have an up-to-date emergency and disaster response plan or emergency SOPs?",
  "An emergency plan and SOPs updated within 2 years and tested in a drill or real event", f=1)
R("ERM_07", "ERM Q12", S, "Do staff know the emergency plan and SOPs, where to find them and how to use them?",
  "Staff familiar with the plan and SOPs and have used them in the last 2 years")
R("ERM_08", "ERM Q13", S, "Does the plan clearly state the conditions that trigger its activation and deactivation?",
  "Clear activation and deactivation triggers, known across departments and tested")
R("ERM_09", "ERM Q14", S, "Does the plan clearly state who has authority to activate and deactivate it?",
  "A named authority to activate and deactivate the plan, with a designated backup known to staff")
R("ERM_10", "ERM Q15", S, "Does the plan explain how all staff (including community health workers) are notified of activation and deactivation?",
  "A tested notification method that reaches all staff")
R("ERM_11", "ERM Q16", S, "Does the plan include specific actions, with resources, to keep essential services running (water, power, staff, supplies)?",
  "Continuity actions for essential services, with resources in place and tested", k="M")
R("ERM_12", "ERM Q17", S, "Does the plan identify space that can be expanded and equipped for surge care?",
  "Surge expansion space identified, with procedures, trained staff and resources", hz="ALL OUTBREAK", k="M")
R("ERM_13", "ERM Q18", S, "Does the facility have a plan to move or protect equipment, medicines, computers and supplies before or during a disaster?",
  "A practised plan, with resources, to protect or move equipment and supplies", hz="FLOOD STORM GEO CONFLICT FIRE")
R("ERM_14", "ERM Q19", S, "Does the plan identify the needs of vulnerable groups (persons with disabilities, older people, pregnant women, unaccompanied children, people with serious conditions), and are staff prepared to act?",
  "Vulnerable groups named in the plan with defined actions that staff know")
S = "Coordination and communication"
R("ERM_15", "ERM Q20", S, "Does the facility have a functioning incident management system to coordinate emergency response?",
  "Incident management procedures with trained staff, tested in the last year", s="HOSP")
R("ERM_16", "ERM Q21", S, "In an emergency, is it clear who is in charge and who is responsible for what?",
  "A clear command system that staff know, trained and tested in the last year", s="PHC")
R("ERM_17", "ERM Q22", S, "Is the facility emergency plan connected to the local multisectoral emergency plan?",
  "Written link to the local emergency plan, tested in a drill or real event", o="D")
R("ERM_18", "ERM Q23", S, "Does the facility have reliable two-way communication with the district or provincial health authority, routinely and in emergencies?",
  "Reliable two-way communication with the health authority in normal times and emergencies", o="D")
R("ERM_19", "ERM Q24", S, "Does the facility coordinate directly with the water provider to secure safe water during emergencies?",
  "Scheduled contact and a written plan with the water provider for emergency supply", hz="WATER DROUGHT FLOOD", o="D")
R("ERM_20", "ERM Q25", S, "Does the facility have a protocol with pre-hospital and search-and-rescue responders (ambulance, police, civil protection) for safe transfer and handover?",
  "A written, tested protocol with pre-hospital responders, with agreed handover")
R("ERM_21", "ERM Q26", S, "Has the facility named a trained focal point, and a backup, for communication with the public and media in emergencies?",
  "A trained public and media focal point with a trained backup")
R("ERM_22", "ERM Q27", S, "Can the facility quickly communicate health risks to the right people in the community in a trusted way that leads to action?",
  "Trusted channels that reach at-risk groups quickly with clear risk information")
R("ERM_23", "ERM Q28", S, "Can patients and the community give feedback, and does the facility review and act on it?",
  "A feedback mechanism that is reviewed regularly and used to improve services")
S = "Response systems and SOPs"
R("ERM_24", "ERM Q29", S, "Does the facility have staffing procedures to keep operating during emergencies at night, weekends or holidays?",
  "After-hours emergency staffing procedures, trained and activated in a drill or real event", na=1)
R("ERM_25", "ERM Q30", S, "Does the facility have a plan to keep running if computer systems or digital records are hacked or stop working?",
  "A business-continuity plan for IT failure, with trained staff who have practised it", hz="CYBER POWER", na=1)
R("ERM_26", "ERM Q33", S, "Does the facility have a tested evacuation plan covering all patients and staff, including those who need extra help?",
  "A tested evacuation plan covering all patients, with marked routes and trained staff", hz="FIRE FLOOD GEO STORM CONFLICT", f=1)
R("ERM_27", "ERM Q34", S, "If the main communication system fails, is there a backup (two-way radio, satellite phone) that staff know how to use?",
  "A backup communication system tested at least yearly that staff can use", hz="POWER STORM GEO CONFLICT", k="M")
R("ERM_28", "ERM Q35", S, "Does the facility have security procedures for violent threats to staff, patients and the facility, including incident reporting?",
  "Documented security procedures, coordinated with authorities, with trained staff", hz="CONFLICT")
R("ERM_29", "ERM Q36", S, "Does the facility have a plan to manage and control access to the facility during an emergency?",
  "A tested access-control plan with designated entry and exit and screening", hz="CONFLICT OUTBREAK")
R("ERM_30", "NEW", S, "Does the facility record and report attacks on health care, and have measures to protect staff, patients and premises from them?",
  "Attacks on health care are reported (e.g. WHO SSA) and protection measures are in place", hz="CONFLICT", o="D")
S = "Monitoring, reporting and learning"
R("ERM_31", "ERM Q37", S, "Can the facility assess damage and disruption and report it to health authorities during or after an emergency?",
  "Damage and disruption assessment tools that staff are trained on and have used")
R("ERM_32", "ERM Q38", S, "After an emergency, does the facility document what went well and what to improve, and act on the lessons?",
  "Systematic after-action reviews whose lessons update plans, training and infrastructure")

# ---- 4. Climate resilience (32)
S = "Climate governance and planning"
R("CR_01", "CR Q1", S, "Has the facility conducted a climate change and health vulnerability and adaptation (V&A) or impact assessment covering its workforce, WASH and waste, energy, and infrastructure?",
  "A recent V&A assessment covering all components and relevant hazards, used in planning", hz="ALL", k="M", o="D")
R("CR_02", "CR Q2", S, "Are climate resilience responsibilities clearly assigned (focal point, committee or management roles)?",
  "An officially designated climate resilience focal point or committee with clear mandate and reporting")
R("CR_03", "CR Q3", S, "Does the facility have an official climate adaptation or resilience action plan informed by an assessment?",
  "A costed, prioritised adaptation plan based on a V&A assessment, with owners and timelines, reviewed periodically", k="M")
R("CR_04", "CR Q4", S, "Does the facility monitor its climate resilience over time and learn from each climate event?",
  "Defined resilience indicators monitored and structured reviews after climate events")
R("CR_05", "CR Q5", S, "Does the facility have documented coordination or agreements with climate-related sectors (environment, water, energy, food, local government, transport)?",
  "Documented agreements with relevant sectors covering climate hazards and warning sharing", o="D")
R("CR_06", "CR Q6", S, "Does the facility have financial arrangements, beyond emergency budgets, to cover climate damage or fund resilience (recurring budget, insurance, urgent funds)?",
  "Dedicated recurring resilience funding and arrangements to cover climate damage and recovery", k="M", o="N")
S = "Workforce and clinical readiness for climate"
R("CR_07", "CR Q7", S, "Does the facility build staff capacity to recognise and manage climate-sensitive diseases, protect themselves and know their roles during climate events?",
  "A structured, periodically refreshed climate-and-health training programme for clinical and non-clinical staff", c="WF")
R("CR_08", "CR Q8", S, "Are there measures to protect health workers from heat stress (cool rest areas, safe water, adjusted outdoor schedules, training)?",
  "Documented heat-stress protection for all staff, including outdoor and high-exposure workers", hz="HEAT", c="WF", na=1)
R("CR_09", "CR Q9", S, "Are there documented clinical protocols and SOPs for conditions expected to increase with local climate events (heat stroke, flood-related diarrhoea, vector-borne and respiratory disease)?",
  "Up-to-date protocols for priority climate-sensitive conditions, linked to the seasonal calendar and known to clinicians",
  hz="HEAT FLOOD OUTBREAK SDS", c="SD")
R("CR_10", "CR Q10", S, "Has the facility assessed whether critical staff live in climate-vulnerable areas, and are contingency plans in place?",
  "Critical staff at climate risk identified, with contingency arrangements for minimum safe staffing", hz="FLOOD STORM HEAT", c="WF")
R("CR_11", "CR Q11", S, "Beyond seasonal knowledge, does the facility use climate, meteorological and health forecasts to prepare for climate events and disease peaks?",
  "Climate, weather and health forecasts and alerts routinely used to prepare", hz="HEAT FLOOD OUTBREAK SDS", c="SD", o="D")
R("CR_12", "CR Q12", S, "Does the facility have contingency plans for compound or successive climate events (e.g. heatwave with power cut)?",
  "Contingency plans for compound events, including how scarce resources are prioritised", hz="HEAT POWER FLOOD")
R("CR_13", "CR Q13", S, "Is the facility's vector control strategy updated for climate-related changes in vector and disease distribution?",
  "A vector control strategy regularly updated with surveillance and climate information", hz="OUTBREAK FLOOD HEAT", c="SD", o="D", na=1)
R("CR_14", "CR Q14", S, "Does the facility share surveillance and status signals on climate-sensitive diseases with neighbouring facilities, authorities and other sectors?",
  "Documented protocols to share climate-sensitive disease signals regionally", hz="OUTBREAK", c="SD", o="D")
R("CR_15", "CR Q15", S, "Does the facility have a heat-health action plan that protects patients and heat-vulnerable groups during extreme heat?",
  "A documented heat-health action plan triggered by heat warnings, covering heatwaves and hot seasons", hz="HEAT", c="SD", na=1)
R("CR_16", "CR Q16", S, "Does the facility monitor indoor and surrounding air quality and protect patients and staff during dust storms, smoke and heat events?",
  "Air quality monitored, cleaner-air spaces available and alerts acted on", hz="SDS", c="INF", k="M", na=1)
S = "Climate-resilient WASH, energy and infrastructure"
R("CR_17", "CR Q17", S, "Are water supply, sanitation and waste infrastructure regularly inspected for readiness against climate events and climate-accelerated deterioration?",
  "Regular climate-aware inspection of pipes, tanks, septic and waste units", hz="FLOOD DROUGHT HEAT WATER", c="WASH")
R("CR_18", "CR Q18", S, "Is there a protocol for more frequent water quality testing during and after climate events with contamination risk?",
  "A protocol with event triggers, extra parameters, action thresholds and clearance before reuse", hz="FLOOD WATER", c="WASH")
R("CR_19", "CR Q19", S, "Has the facility flood-proofed its water and sanitation infrastructure (raised tanks, backflow valves, barriers around treatment areas)?",
  "Vulnerable WASH elements flood-proofed and verified after floods", hz="FLOOD", c="WASH", k="C", na=1)
R("CR_20", "CR Q20", S, "Does the facility have a long-term drought management plan securing alternative water sources or supply?",
  "A long-term drought plan with alternative sources (rainwater harvesting, supply agreements, protected borehole) tested for prolonged scarcity",
  hz="DROUGHT WATER", c="WASH", k="C", na=1)
R("CR_21", "CR Q21", S, "Is the cold chain for vaccines, medicines and specimens protected during power cuts and extreme heat (backup cooling, alarmed temperature monitoring, emergency transfer protocol)?",
  "Backup cooling for a defined period, alarmed continuous monitoring and a tested transfer protocol", hz="HEAT POWER", c="INF", k="M", f=1)
R("CR_22", "CR Q22", S, "Can priority critical areas be kept safe and cool during extreme heat when energy demand rises or power is interrupted?",
  "Critical and heat-vulnerable areas kept within safe temperatures through passive design, efficient cooling and resilient power",
  hz="HEAT POWER", c="EN", k="C", na=1)
R("CR_23", "CR Q23", S, "Are there documented load prioritisation and load-shedding protocols for climate-driven energy demand surges?",
  "A tested protocol classifying critical, essential and non-critical loads", hz="HEAT COLD POWER", c="EN")
R("CR_24", "CR Q24", S, "Has critical medical equipment been assessed for safe operation under extreme temperature, humidity and air quality, with protective measures?",
  "Critical equipment assessed for extreme conditions and protected", hz="HEAT SDS", c="INF", k="M")
R("CR_25", "CR Q25", S, "Has the facility assessed structural risks from climate-driven soil changes (drought shrinkage, rainfall instability), with monitoring or protection?",
  "Climate-driven ground risks assessed, with monitoring or protective measures", hz="FLOOD DROUGHT GEO", c="INF", k="M", o="D")
R("CR_26", "CR Q26", S, "Has the facility identified and prepared safe refuge areas for patients and staff during extreme climate events?",
  "Safe refuge areas assessed, equipped, signposted and known to staff", hz="STORM HEAT SDS", c="INF", na=1)
R("CR_27", "CR Q27", S, "Are non-refrigerated medicines and temperature-sensitive supplies protected from heat and humidity, with monitoring?",
  "Storage kept within recommended ranges, monitored with alarms, protected during heat and power cuts", hz="HEAT", c="SD", k="M", na=1)
S = "Response, recovery and community"
R("CR_28", "CR Q28", S, "Does the facility have procedures for coordinated response to climate events and recovery, including rebuilding to a more resilient standard?",
  "Documented response and recovery procedures for specific climate events, including build back better")
R("CR_29", "CR Q29", S, "Does the facility have contingency arrangements to keep inpatient food supplies safe and adequate during climate events?",
  "Food reserves or alternative supply, with heat- and power-protected storage", hz="FLOOD DROUGHT HEAT STORM", c="SD", s="HOSP", na=1)
R("CR_30", "CR Q30", S, "Does the facility educate the surrounding community on climate-related health risks and protective actions?",
  "Planned community education on local climate-health risks, with community health workers")
R("CR_31", "CR Q31", S, "Does the facility help disseminate climate-health early warnings and proactively reach vulnerable people?",
  "A defined role in disseminating warnings and reaching vulnerable people with CHWs", hz="HEAT FLOOD SDS STORM")
R("CR_32", "CR Q32", S, "Are there financial incentives for the facility to invest in climate resilience linked to performance indicators?",
  "Performance-linked financial incentives for climate resilience investment", o="N")

# ---- 5. Health services (29)
S = "Financing"
R("HS_01", "HS Q13 (reworded)", S, "In the past year, outside emergencies, has the facility had sufficient funds to maintain services without interruption?",
  "No periods with insufficient funds in the past year", c="SD", o="N")
R("HS_02", "HS Q14", S, "Outside emergencies, are funds disbursed and spent in a timely manner?",
  "Funds disbursed and spent without delay", c="SD", o="N")
R("HS_03", "HS Q16", S, "During an emergency, can funds be reallocated quickly (including for surge staff)?",
  "Full flexibility to reallocate funds for surge demand during emergencies", c="SD", o="N")
S = "Essential services continuity"
R("HS_04", "HS Q17", S, "Are there protocols defining essential services to maintain during emergencies, with plans and resources?",
  "Essential-service protocols with resources, tested in emergency conditions", c="SD")
R("HS_05", "HS Q19", S, "Do the protocols define trigger points for moving to essential services only and back to full services?",
  "Defined and tested trigger points", c="SD")
R("HS_06", "HS Q20", S, "Do the protocols define which staff can pivot to emergency needs while others maintain essential services?",
  "Tested staffing split between emergency response and essential services", c="WF")
R("HS_07", "HS Q21", S, "Is there a continuity plan, with procedures, training and resources, for clinical support services (sterilisation, laundry)?",
  "Tested continuity plan with resources for clinical support services", c="SD")
R("HS_08", "HS Q22", S, "Are there documented criteria for safely resuming full services after an emergency (inspection, restocking, staff fitness)?",
  "Documented resumption criteria covering all elements, known to staff and reviewed", c="SD")
R("HS_09", "HS Q23", S, "Does each department or unit have its own plan to keep functioning during an emergency?",
  "Each department has harmonised continuity plans and procedures", c="SD", s="HOSP")
R("HS_10", "HS Q24", S, "Is there a plan to ensure patients with NCDs (e.g. diabetes, hypertension) keep receiving care and medicines during emergencies?",
  "A reviewed NCD continuity plan with a high-risk patient list, extended dispensing and outreach", c="SD")
R("HS_11", "HS Q25", S, "Does the facility keep a buffer stock of essential NCD medicines and supplies for emergencies?",
  "NCD buffer stock above routine needs with pre-season resupply triggers", c="SD", k="M", o="D")
R("HS_12", "HS Q26", S, "Is there a plan for continuity of operations at alternative sites, evacuation centres, or through mobile teams or telemedicine?",
  "A tested plan with resources for alternative-site, mobile or telemedicine services", c="SD", k="M")
R("HS_13", "HS Q29", S, "Does the facility follow appropriate SOPs on triage, resuscitation, stabilisation and treatment, with the resources to implement them?",
  "Triage and resuscitation SOPs implemented with trained staff, equipment and funding", c="SD")
S = "Medical supplies and support infrastructure"
R("HS_14", "HS Q30", S, "Are medical gas storage and distribution systems protected from local hazards, with routine and emergency inspection procedures?",
  "Documented routine and pre/post-emergency procedures for medical gas systems, applied in practice", hz="GEO FLOOD STORM FIRE", c="INF", na=1)
R("HS_15", "HS Q31", S, "Does the facility have a primary and alternative supply of medical oxygen to cover emergencies?",
  "An alternative supply covering more than 14 days at maximum capacity (Low = under 7 days)", hz="ALL OUTBREAK POWER", c="INF", k="M", o="D", f=1, na=1)
R("HS_16", "HS Q32", S, "Is there a system to monitor and replenish stocks of medicines, equipment and supplies before and during anticipated emergencies?",
  "Stocks monitored, topped up before high-risk seasons, with a plan for disrupted supply chains", c="SD")
R("HS_17", "HS Q33", S, "Are life-support supplies and equipment (ventilators, crash carts) available and accessible during emergencies?",
  "Life-support supplies guaranteed for at least 72 hours at maximum capacity", c="INF", k="C", s="HOSP")
R("HS_18", "HS Q34", S, "If water, power, waste or sanitation systems break down in an emergency, is there a plan to repair or restore them quickly?",
  "A tested restoration plan with people and resources available", hz="POWER WATER FLOOD STORM", c="INF")
R("HS_19", "HS Q35", S, "Are there procedures and designated safe areas for storing and dispensing medicines, including in emergencies?",
  "Implemented procedures and a designated safe pharmacy area, including if the pharmacy is damaged", c="SD")
S = "Surveillance and early detection"
R("HS_20", "HS Q36", S, "Does the facility conduct syndromic surveillance for priority hazards in line with national case definitions and reporting requirements?",
  "Routine syndromic surveillance with data review and reporting of unusual increases", hz="OUTBREAK HEAT", c="SD", o="D")
R("HS_21", "HS Q37", S, "Is the information system (e.g. DHIS2, Excel, paper) able to scale for increased surveillance demands in emergencies?",
  "A functional information system that can absorb new diseases and higher reporting frequency", hz="OUTBREAK", c="SD", o="D")
R("HS_22", "HS Q38", S, "Does the facility use local seasonal patterns (rainy season, dengue or diarrhoea peaks) to prepare for patient increases?",
  "Documented routine pre-season checks of stocks and equipment and team briefings", hz="OUTBREAK HEAT FLOOD", c="SD")
R("HS_23", "HS Q39", S, "Are there contingency arrangements to keep surveillance running when normal operations are disrupted?",
  "Functional surveillance contingencies (simplified tools, backup communication, alternate data flows)", hz="OUTBREAK POWER", c="SD")
R("HS_24", "HS Q40", S, "Are there adequately trained surveillance staff, with surge arrangements?",
  "Trained surveillance staff with activatable surge staffing", hz="OUTBREAK", c="WF")
S = "Referral and mass casualty management"
R("HS_25", "HS Q41", S, "Does the facility have vehicles and logistics support for patient transport and referral?",
  "Sufficient vehicles and logistics, owned or by agreement", c="SD", k="C", o="D")
R("HS_26", "HS Q42", S, "Is there a clear, agreed process to transfer patients to a higher level of care, including when usual transport is unavailable?",
  "A confirmed receiving facility, contact method and backup transport plan, tested in the last 2 years", c="SD")
R("HS_27", "HS Q43+Q44 (merged)", S, "Does the facility have protocols and trained staff for mass casualty incidents (triage, stabilisation, surge and referral)?",
  "MCI protocols updated annually and after activations, with staff trained at least annually", hz="GEO CONFLICT FIRE STORM", c="SD")
R("HS_28", "HS Q45", S, "Does the emergency unit have pre-prepared mass casualty kits (triage, admin, red zone, green zone), routinely checked?",
  "Zone-specific MCI kits stocked and routinely checked for completeness and expiry", hz="GEO CONFLICT FIRE STORM", c="SD", k="M", na=1)
R("HS_29", "NEW", S, "Does the facility have a plan to manage a sudden influx of displaced people into its catchment (services, supplies, staff)?",
  "A plan for population influx with surge services, supplies and coordination with partners", hz="CONFLICT FLOOD DROUGHT", c="SD", o="D")

# ---- 6. Health workforce (30)
S = "Workforce readiness"
R("HWF_01", "HWF Q2", S, "Does the facility have the right number and mix of staff to meet service demands, according to national policy?",
  "Enough staff with the correct skill mix, with no effect of gaps on service delivery", c="WF", k="C", o="N")
R("HWF_02", "HWF Q5", S, "Do all staff, across all shifts and departments, know their specific emergency roles, and are these written and communicated?",
  "Emergency roles written, communicated to all staff and confirmed by drill or briefing in the last year", c="WF")
R("HWF_03", "HWF Q6", S, "Do community health workers attached to the facility have defined emergency roles and a way to communicate with it?",
  "CHWs with defined emergency roles, basic training and a functioning communication link", c="WF", na=1)
R("HWF_04", "HWF Q7", S, "Is there an emergency contact directory (staff, authorities, key services), updated every 3 months, that staff can access?",
  "A comprehensive directory updated in the last 3 months and accessible to staff", c="WF")
S = "Skills and learning"
R("HWF_05", "HWF Q8", S, "Has the facility set training priorities for all staff (medical, paramedical, non-medical) based on likely emergencies and climate impacts on health?",
  "A funded training schedule for all staff aligned with likely emergency and climate scenarios", c="WF", k="M")
R("HWF_06", "HWF Q11", S, "Does the facility give staff quick refresher briefings when an emergency is likely or starting?",
  "A standard pre-event briefing process tailored to each role", c="WF")
R("HWF_07", "HWF Q12", S, "Are there up-to-date job aids for likely emergency scenarios (triage checklist, referral card) that staff know where to find?",
  "Job aids for likely scenarios at points of use, reviewed yearly, known to all staff", c="WF")
S = "Surge workforce"
R("HWF_08", "HWF Q13", S, "Is there a clear process to request surge staff from outside (district, neighbouring facility, EMT, national roster)?",
  "A documented, tested process to request external surge staff", c="WF", o="D")
R("HWF_09", "HWF Q14", S, "Is there a process to receive, orient, verify, deploy and supervise incoming surge staff?",
  "Documented reception procedures including credentials, orientation, supervision and logistics, reviewed in the last year", c="WF")
R("HWF_10", "HWF Q15", S, "If staff are deployed to a national response elsewhere, does the facility have a plan to keep running with fewer staff?",
  "Rostered staff and the gaps their deployment creates are identified, with cover agreed", c="WF", na=1)
R("HWF_11", "HWF Q16", S, "Is there a workforce continuity plan setting minimum staffing by role and contingencies if staff cannot report to duty?",
  "A documented continuity plan with minimum staffing thresholds and communicated contingencies", hz="ALL OUTBREAK FLOOD CONFLICT", c="WF")
R("HWF_12", "HWF Q17", S, "If the assigned staff cannot reach the facility (illness, injury, road cut), can it still operate or redirect patients?",
  "An agreed arrangement (named substitute, receiving facility or patient messaging) that has been used or rehearsed", hz="FLOOD STORM CONFLICT", c="WF", s="PHC")
R("HWF_13", "HWF Q18", S, "Are there arrangements to help staff report to duty during emergencies (transport, family responsibilities)?",
  "Comprehensive support for staff transport and family-related barriers", c="WF", k="M")
R("HWF_14", "HWF Q19", S, "Does the facility have access to an up-to-date vetted roster of volunteers, retired health workers and CHWs for surge?",
  "A vetted roster reviewed every 6 months with tested activation SOPs", c="WF", o="D")
S = "Workforce safety and well-being"
R("HWF_15", "HWF Q20", S, "Is there an occupational health and safety programme covering routine and emergency operations?",
  "A structured OHS programme with risk assessment, incident reporting, medical checks and training", c="WF")
R("HWF_16", "HWF Q21", S, "Do staff have basic protections at work (known response to injury or exposure; first aid and PPE on hand)?",
  "Basic protections in place and regularly checked", c="WF")
R("HWF_17", "HWF Q22", S, "Do staff receive clear guidance on safety measures (weather alerts, outbreak alerts, on-site safety)?",
  "Clear safety guidance communicated to all staff", c="WF")
R("HWF_18", "HWF Q23", S, "Are safety visual aids displayed (PPE donning, evacuation steps, emergency exits)?",
  "Up-to-date safety visual aids displayed in all relevant areas", c="WF")
R("HWF_19", "HWF Q24", S, "Are post-exposure protocols (sharps, chemicals, infectious agents) documented and followed?",
  "Formal post-exposure protocols followed routinely and in emergencies", hz="OUTBREAK CHEMRAD", c="WF")
R("HWF_20", "HWF Q25", S, "Does the facility have sufficient PPE to protect staff from infectious hazards, including for outbreaks?",
  "PPE sufficient for routine use plus outbreak stock or assured resupply", hz="OUTBREAK", c="WF", k="M", o="D")
R("HWF_21", "HWF Q26", S, "Is there training and monitoring on rational PPE use during outbreaks?",
  "A structured PPE training programme with consistent monitoring", hz="OUTBREAK", c="WF")
R("HWF_22", "HWF Q27", S, "Are staff vaccinated according to national health worker immunisation guidelines?",
  "All staff vaccinated per national policy, with tracked records", hz="OUTBREAK", c="WF", o="D")
R("HWF_23", "HWF Q28+Q29 (merged)", S, "Are there mechanisms to support staff mental health and psychosocial well-being during and after emergencies, including check-ins after difficult events?",
  "Psychosocial support that meets demand, with routine post-event check-ins", c="WF", o="D")
R("HWF_24", "HWF Q30", S, "Are safe rest areas and adequate recovery time arranged for staff during prolonged responses?",
  "Systematic rest areas and recovery time during prolonged responses", c="WF")
S = "Chemical, biological, radiological and nuclear safety"
R("HWF_25", "HWF Q32", S, "Are staff trained and tested at least annually on CBRN response procedures?",
  "Staff trained and tested on CBRN response at least annually", hz="CHEMRAD", c="WF")
R("HWF_26", "HWF Q33", S, "Are staff trained on chemical safety, including contacting poison centres and giving antidotes?",
  "Staff fully trained on chemical safety, poison-centre access and antidotes", hz="CHEMRAD", c="WF")
R("HWF_27", "HWF Q35", S, "Are sufficient and correct antidotes available for chemical incidents?",
  "Sufficient and correct antidotes in stock", hz="CHEMRAD", c="SD", k="M", o="D")
R("HWF_28", "HWF Q37", S, "Are relevant staff trained in radiation protection and monitored by a dosimetry service?",
  "Relevant staff trained and monitored with dosimetry", hz="CHEMRAD", c="WF", na=1)
R("HWF_29", "HWF Q38", S, "Are relevant staff trained to explain the benefits and risks of radiation exposure to patients?",
  "Relevant staff fully trained in radiation risk communication", c="WF", na=1)
R("HWF_30", "HWF Q39", S, "Do relevant staff know and apply national guidelines on rational use of radiological imaging?",
  "National imaging guidelines known and implemented", c="WF", na=1)

# ---- 7. WASH (33)
S = "Water"
R("WASH_01", "WASH Q4", S, "Does the facility have an improved, reliable, safe and sufficient water supply for all its needs?",
  "An improved water supply, available at all times with a backup, meeting all needs and national safety standards", hz="WATER DROUGHT", c="WASH", k="C", o="D", f=1)
R("WASH_02", "WASH Q6", S, "Is water for all uses treated regularly on site with a proven technology?",
  "All water treated regularly on site with a proven technology", hz="WATER FLOOD OUTBREAK", c="WASH", k="M", na=1)
R("WASH_03", "WASH Q7", S, "Is sufficient safe drinking water available for staff, patients and visitors, including during emergencies?",
  "Safe, sufficient drinking water for all users routinely and in emergencies", hz="WATER DROUGHT HEAT", c="WASH", f=1)
R("WASH_04", "WASH Q8", S, "Does the facility have safe, functioning water reserves for at least 2 days that work during emergencies?",
  "Safely stored reserves covering at least 2 days of demand, functional during emergencies", hz="WATER DROUGHT FLOOD", c="WASH", k="C", f=1)
R("WASH_05", "WASH Q9", S, "Does the facility have water-saving and reuse measures to reduce wastage?",
  "A water conservation plan with leak repair and greywater or stormwater reuse", hz="DROUGHT", c="WASH", k="M")
S = "Sanitation"
R("WASH_06", "WASH Q11", S, "Does the facility have enough improved, usable toilets for patients and staff?",
  "Improved, usable toilets at the required ratios for patients and staff", c="WASH", k="C", f=1)
R("WASH_07", "WASH Q12", S, "Does at least one toilet meet the needs of all users (accessible and supporting menstrual hygiene)?",
  "At least one accessible toilet and toilets supporting menstrual hygiene", c="WASH", k="M")
R("WASH_08", "WASH Q13", S, "Do all toilets have a functioning handwashing station with soap and water within 5 metres?",
  "Functional handwashing within 5 m of all toilets", hz="OUTBREAK", c="WASH")
R("WASH_09", "WASH Q14", S, "Is wastewater (sewage, faecal sludge, greywater) safely managed by a functioning, maintained system, including during emergencies and climate stress?",
  "A well-maintained wastewater system with compliance evidence that functions during emergencies", hz="FLOOD OUTBREAK", c="WASH", k="C", o="D")
R("WASH_10", "WASH Q15", S, "Is there a functioning stormwater drainage system with capacity for intense rainfall, preventing flooding and vector breeding?",
  "Functional, unblocked drainage that diverts water safely away from the facility", hz="FLOOD OUTBREAK", c="WASH", k="C")
R("WASH_11", "WASH Q16", S, "Does the facility have a current risk assessment and plan to protect water and sanitation systems from all hazards, including climate hazards?",
  "A current WASH risk assessment and plan, integrated into preparedness and maintenance", hz="FLOOD DROUGHT WATER", c="WASH")
S = "Health care waste"
R("WASH_12", "WASH Q18", S, "Are general, infectious and sharps waste correctly segregated at all points of generation?",
  "Functional colour-coded containers at all generation points, consistently used correctly", hz="OUTBREAK", c="WASH")
R("WASH_13", "WASH Q19", S, "Are general, infectious and sharps waste safely stored, treated and disposed of?",
  "All waste safely transported, stored in a fenced area, treated and disposed of per national standards", hz="OUTBREAK", c="WASH", k="C", o="D", f=1)
R("WASH_14", "WASH Q20", S, "Are pharmaceutical, chemical, pathological and radioactive wastes safely managed and disposed of, including in emergencies?",
  "Reliable systems for all special waste streams", hz="CHEMRAD", c="WASH", k="M", o="D", na=1)
R("WASH_15", "WASH Q21", S, "Are staff trained to manage all health care waste in routine operations and emergencies?",
  "Staff regularly trained on all waste types for routine and emergency scenarios", c="WASH")
R("WASH_16", "WASH Q22", S, "Is there an emergency waste management plan with backup systems?",
  "A tested emergency waste plan with functional backup systems", hz="ALL OUTBREAK FLOOD", c="WASH", k="M")
R("WASH_17", "WASH Q23", S, "Is there a designated, functional, regularly tested decontamination area with PPE for chemical or radiological hazards?",
  "A designated decontamination area with PPE, protocols, trained staff and regular tests", hz="CHEMRAD", c="WASH", k="C", na=1)
R("WASH_18", "WASH Q24", S, "Is PPE available for non-clinical uses (waste handling, cleaning, laboratory)?",
  "PPE regularly available for all non-clinical uses", hz="OUTBREAK CHEMRAD", c="WASH", k="M")
S = "Hygiene and infection prevention"
R("WASH_19", "WASH Q25", S, "Are infection prevention and control (IPC) SOPs in place and implemented?",
  "IPC SOPs implemented with trained staff and resources for maximum capacity in emergencies", hz="OUTBREAK", c="WASH", f=1)
R("WASH_20", "WASH Q26", S, "Does the facility have single rooms or a designated isolation area with functioning WASH services and IPC protocols?",
  "An isolation area with functioning WASH and IPC protocols for triage and cohorting", hz="OUTBREAK", c="WASH", k="M", f=1)
R("WASH_21", "WASH Q27", S, "Are functioning hand hygiene stations available at all points of care, including delivery rooms?",
  "Functioning hand hygiene at all points of care (Low = under 75%)", hz="OUTBREAK", c="WASH", f=1)
R("WASH_22", "WASH Q28", S, "Are functioning hand hygiene stations available in non-clinical areas (waiting areas, sluice rooms, waste areas)?",
  "Functioning hand hygiene in all non-clinical areas", hz="OUTBREAK", c="WASH")
R("WASH_23", "WASH Q29", S, "Is there at least one functioning, accessible shower per 40 inpatients or per ward, including one lockable for women?",
  "Accessible showers at the required ratio, lit, with one lockable for women", c="WASH", k="M", s="HOSP")
S = "Environmental cleaning"
R("WASH_24", "WASH Q31", S, "Are there enough dedicated cleaning staff with time allocated to perform cleaning tasks?",
  "Dedicated cleaning staff performing cleaning regularly to standard", hz="OUTBREAK", c="WASH", k="M")
R("WASH_25", "WASH Q32", S, "Does the facility regularly audit contracted cleaning services against the service agreement and standards?",
  "Regular audits with timely corrective action", c="WASH", na=1)
R("WASH_26", "WASH Q33", S, "Are clear cleaning protocols available where needed, implemented and monitored, including for outbreaks and emergencies?",
  "Cleaning protocols for routine, outbreak and emergency scenarios, implemented and monitored", hz="OUTBREAK", c="WASH")
R("WASH_27", "WASH Q34", S, "Are cleaning staff (in-house and contracted) trained on cleaning policies, including outbreak procedures?",
  "Induction and annual refresher training, including outbreak modules", hz="OUTBREAK", c="WASH")
R("WASH_28", "WASH Q35", S, "Are appropriate, well-maintained cleaning materials available, segregated by area and safely stored?",
  "Sufficient, segregated, labelled and safely stored cleaning materials", c="WASH")
R("WASH_29", "WASH Q36", S, "Is there a reliable, diversified supply or buffer stock of cleaning materials for emergencies?",
  "Written procurement and contingency stock plan with multiple suppliers and no stock-outs in 12 months", c="WASH", o="D")
R("WASH_30", "WASH Q37", S, "Is food prepared and handled hygienically, with reliable cold storage?",
  "Hygienic food handling and reliable cold storage", c="WASH", na=1)
R("WASH_31", "WASH Q38", S, "Are food stores and prepared food protected from pests, with no sign of infestation?",
  "Food fully protected from pests", hz="OUTBREAK", c="WASH", na=1)
R("WASH_32", "WASH Q40", S, "Are laundry facilities clean, maintained and sufficient for daily needs and surge, with separate processing for cleaning materials?",
  "A functioning laundry meeting daily and surge demand with clean/dirty segregation", c="WASH", k="M", na=1)
R("WASH_33", "WASH Q41", S, "Does the facility regularly audit contracted laundry services against the service agreement and standards?",
  "Regular audits with timely corrective action", c="WASH", na=1)

# ---- 8. Resilient infrastructure & energy (27)
S = "Structural integrity"
R("INF_01", "INF Q5", S, "Is the facility approved by authorities and compliant with local and national codes, including fire safety?",
  "The whole facility approved and compliant with local codes", c="INF", k="M", o="D")
R("INF_02", "INF Q6", S, "Are all buildings, roofs and water systems in good condition?",
  "Minor or no damage, with previous damage fully repaired and inspected", c="INF", k="C", o="D")
R("INF_03", "INF Q7 (contextualised)", S, "Are windows, doors and roofs designed to withstand the strongest winds expected locally (storms, cyclones, sand storms)?",
  "Fully reinforced and certified for locally expected wind speeds", hz="STORM SDS", c="INF", k="C", o="D", na=1)
R("INF_04", "INF Q8", S, "Do roofs, windows and building systems maintain indoor thermal comfort (insulation, shading, reflective roofs, efficient cooling)?",
  "Comprehensive thermal design with heat-risk guidance and maintenance protocols", hz="HEAT COLD", c="INF", k="C")
R("INF_05", "INF Q9 (reworded)", S, "Is the facility free from asbestos risk (assessed and none present, removed, or managed under a documented plan)?",
  "Asbestos assessed and either absent, removed to national standards, or intact under a management plan (Low = not assessed or damaged)", c="INF", k="C", o="D", f=1, na=1)
R("INF_06", "INF Q10 (reworded)", S, "Have all previous major structural damage or failures been fully repaired and certified safe?",
  "Previous structural issues fully repaired and certified safe (NA if no history)", hz="GEO FLOOD STORM", c="INF", k="C", o="D", f=1, na=1)
R("INF_07", "INF Q11", S, "Is there an implemented plan to review structural and equipment resilience against building codes and updated hazard assessments?",
  "An implemented plan reviewing design baselines against codes and updated hazard data", hz="GEO FLOOD STORM HEAT", c="INF", k="M", o="D")
R("INF_08", "INF Q12", S, "Is the facility protected against mosquito-borne disease (window and door screens, bed nets, tank netting)?",
  "Proofing and supplies covering the whole facility", hz="OUTBREAK FLOOD", c="INF", k="M", na=1)
S = "Systems reliability"
R("INF_09", "INF Q13", S, "Are the electrical room, generator, UPS and wiring in good condition?",
  "Minor or no damage, fully repaired and inspected", hz="POWER FIRE", c="EN", k="M", na=1)
R("INF_10", "INF Q14+Q15 (merged)", S, "Are mechanical ventilation, air conditioning, medical gases, hot water and lifts (with piping and wiring) in good condition?",
  "Minor or no damage, fully repaired and inspected", c="INF", k="M", na=1)
R("INF_11", "INF Q16", S, "Do all clinical areas meet ventilation guidance, with indoor air quality included in IPC SOPs?",
  "All clinical areas meet ventilation guidance, with maintenance and monitoring in IPC SOPs", hz="OUTBREAK SDS", c="INF", k="C")
R("INF_12", "ERM Q31+Q32, INF Q18 (merged)", S, "Are critical services and equipment (emergency unit, theatres, laboratory, pharmacy, imaging, backup power, medical gases, IT) located in low-risk areas or protected against local hazards?",
  "Critical services in low-risk areas or protected against each likely hazard (flood barriers, raised floors, reinforcement, backup power)",
  hz="FLOOD GEO STORM FIRE", c="INF", k="C")
R("INF_13", "INF Q19", S, "Are there documented, tested procedures and resources for emergency repair of critical systems?",
  "Documented, tested emergency maintenance with accessible backup or repair services", hz="POWER WATER HEAT", c="INF", k="M")
R("INF_14", "INF Q20", S, "Is fuel storage located in a safe, secure site protected from local hazards?",
  "Fuel stored in a low-risk area with hazard protection", hz="FIRE FLOOD CONFLICT", c="EN", k="M", na=1)
R("INF_15", "INF Q21", S, "Are HVAC systems optimised to avoid unnecessary ventilation, heating or cooling?",
  "HVAC regularly assessed and adjusted", c="EN", na=1)
S = "Safety and access"
R("INF_16", "INF Q22", S, "Is there a fire detection and suppression system with sufficient water or foam, tested at least annually?",
  "Up-to-date fire detection and suppression, trained staff and annual tests", hz="FIRE", c="INF", k="C", f=1)
R("INF_17", "INF Q23", S, "Are emergency exits and evacuation routes clearly marked, unobstructed and maintained?",
  "All exits clear, well-lit signage and regularly inspected routes", hz="FIRE GEO CONFLICT", c="INF")
R("INF_18", "INF Q24", S, "Is lighting sufficient in key areas (reception, toilets, corridors, exits, car park) for routine and emergencies, for the safety of staff, especially women at night?",
  "Sufficient routine and emergency lighting in all key areas", hz="POWER CONFLICT", c="INF", k="M")
R("INF_19", "INF Q25", S, "Does the facility have multiple access routes protected from local hazards?",
  "Multiple access routes unlikely to be disrupted by local hazards", hz="FLOOD GEO STORM CONFLICT", c="INF", k="C", o="D")
R("INF_20", "INF Q26", S, "Is internal circulation for emergency vehicles safe and well organised?",
  "Safe, organised emergency vehicle circulation separated from pedestrians", c="INF", na=1)
S = "Management and planning"
R("INF_21", "INF Q27", S, "Does the facility have a plan to consider permanent relocation if needed (sea-level rise, erosion, other long-term hazards)?",
  "A formal relocation plan, periodically reviewed", hz="FLOOD", c="INF", o="N", na=1)
R("INF_22", "INF Q28", S, "Does the facility keep a documented log of outstanding maintenance and repair issues?",
  "A comprehensive, routinely updated maintenance log", c="INF")
R("INF_23", "INF Q29", S, "Does the facility have a funded capital improvement plan informed by climate projections, with a timeline?",
  "A fully funded capital improvement plan with an actionable timeline", hz="ALL", c="INF", k="C", o="N")
S = "Energy"
R("INF_24", "INF Q30", S, "Does the facility have electricity that is available, reliable and sufficient for its needs?",
  "Reliable electricity meeting all needs whenever services are provided", hz="POWER HEAT", c="EN", k="C", o="D", f=1)
R("INF_25", "INF Q32", S, "Does the facility have backup electricity that is reliable and sufficient, including during emergencies?",
  "Backup power meeting all facility needs reliably, including during emergencies", hz="POWER HEAT ALL", c="EN", k="C", f=1)
R("INF_26", "INF Q33", S, "Is there a reliable renewable power source on site, resilient to disasters?",
  "On-site renewable power, protected from hazards, with sufficient storage", hz="POWER", c="EN", k="C")
R("INF_27", "INF Q34", S, "Has an energy needs assessment been done in the last 3 years and its recommendations implemented?",
  "Energy needs assessment with all corrective actions implemented", hz="POWER", c="EN", k="M", na=1)

# ---- 9. Environmental sustainability (24)
S = "Environmental governance"
R("ES_01", "ES Q1", S, "Are environmental sustainability elements in place (plan, resources, focal point, staff induction)?",
  "Several sustainability elements implemented and operational", hz="", c="ES")
R("ES_02", "ES Q2", S, "Has the facility assessed and prioritised major sustainability investments (rainwater harvesting, solar water heating, solar power)?",
  "Investments assessed, prioritised and costed, reviewed periodically", hz="", c="ES", k="M")
R("ES_03", "ES Q3", S, "Do clinicians include environmental sustainability in prescribing (rational tests and antibiotics, oral over injectable, avoiding single-use items)?",
  "Rational-prescribing guidance in place and practices periodically reviewed", hz="", c="ES")
R("ES_04", "ES Q4", S, "Does the facility apply environmental criteria in procurement?",
  "Sustainability criteria consistently applied in procurement", hz="", c="ES", o="N", na=1)
R("ES_05", "ES Q5", S, "Has the facility identified local suppliers for emergencies, with pre-arranged credit?",
  "Local suppliers with a pre-arranged emergency credit facility", hz="ALL", c="SD", o="D", na=1)
R("ES_06", "ES Q6", S, "Are energy efficiency and low-carbon standards applied in design, construction and renovation?",
  "Recognised energy and carbon standards systematically applied", hz="", c="ES", k="C", o="D")
R("ES_07", "ES Q7", S, "Are sustainability installations (solar panels, rainwater harvesting, composting) protected from major hazards?",
  "All installations assessed against hazards and protected, included in maintenance", hz="STORM FLOOD FIRE", c="ES", k="M", na=1)
S = "Low-carbon practices"
R("ES_08", "ES Q8", S, "Does the facility identify high-carbon medicines and anaesthetic gases and use lower-carbon alternatives when clinically appropriate?",
  "High-carbon products routinely identified and switched when appropriate", hz="", c="ES", na=1)
R("ES_09", "ES Q9", S, "Are energy-efficient equipment, HVAC and smart controls purchased and used where possible?",
  "Replacements are energy-efficient models, with sensors and smart controls", hz="", c="ES", k="M")
R("ES_10", "ES Q10", S, "Is LED lighting standard across clinical and non-clinical areas?",
  "LED lighting in all or nearly all areas", hz="", c="ES", k="M")
R("ES_11", "ES Q11", S, "Does the facility regularly assess water, energy and food consumption and act to reduce losses?",
  "Regular consumption tracking with prompt repairs and waste reduction", hz="DROUGHT", c="ES")
R("ES_12", "ES Q12", S, "Does the facility safely reprocess, reuse or refurbish suitable medical devices?",
  "Systematic safe reprocessing under protocols or partnerships", hz="", c="ES")
R("ES_13", "ES Q13 (reworded)", S, "Has the facility stopped open burning and low-temperature incineration of waste, or does it have a documented phase-out plan?",
  "No open burning or low-temperature incineration, or a documented phase-out plan with non-burn alternatives", hz="", c="ES", k="M", o="D", f=1)
R("ES_14", "ES Q14", S, "Do meals emphasise locally sourced, plant-forward food?",
  "Menus routinely local, seasonal and plant-forward", hz="", c="ES", na=1)
R("ES_15", "ES Q15", S, "Does the facility protect and increase green space (mature trees, native or drought-tolerant plants)?",
  "Trees preserved, native species planted and green space planned", hz="HEAT", c="ES")
R("ES_16", "ES Q16", S, "Does the facility procure verified renewable electricity or energy?",
  "Renewable energy procured with credible verification", hz="", c="ES", o="N", na=1)
R("ES_17", "ES Q17", S, "Are stationary combustion sources (boilers, generators) monitored, with action to cut emissions while keeping backup power?",
  "Complete inventory, fuel monitoring and transition plans for routine services", hz="", c="ES")
R("ES_18", "ES Q18", S, "Are vehicles and other mobile combustion sources monitored, with action to cut emissions?",
  "Fleet inventory, monitored fuel use and emission-reduction measures", hz="", c="ES")
R("ES_19", "ES Q19", S, "Does the facility support low-emission travel for staff, patients and visitors?",
  "Active support for public transport, walking, cycling and shared travel", hz="", c="ES")
R("ES_20", "ES Q20", S, "Are refrigerants identified and managed, with leak prevention and transition to lower-impact refrigerants?",
  "Refrigerants inventoried, maintained, leaks prevented and lower-impact options adopted", hz="", c="ES")
R("ES_21", "ES Q21", S, "Are procurement and stock levels managed to reduce over-ordering, waste and expiry?",
  "Systematic inventory management and forecasting across all supplies", hz="", c="ES")
R("ES_22", "ES Q22", S, "Are digital technologies managed to reduce environmental impact (device lifecycle, energy settings, telemedicine)?",
  "Systematic sustainable management of digital technologies", hz="", c="ES")
S = "Awareness raising"
R("ES_23", "ES Q23", S, "Does the facility provide regular training on environmental sustainability practices?",
  "Regular, recorded sustainability training for all relevant staff", hz="", c="ES")
R("ES_24", "ES Q24", S, "Does the facility run awareness activities on sustainability for the community, patients and visitors?",
  "Maintained mix of visual aids and outreach activities", hz="", c="ES")

# ---------------------------------------------------------------- scoring and recommendation rules
SCORING = {
    "points": {"HIGH": 2, "MEDIUM": 1, "LOW": 0, "DK": 0},
    "exclude": ["NA"],
    "confidenceThreshold": 0.8,
    "bands": [{"min": 0, "max": 39.99, "code": "LOW", "label": "Low readiness"},
              {"min": 40, "max": 69.99, "code": "DEV", "label": "Developing"},
              {"min": 70, "max": 100, "code": "GOOD", "label": "Good readiness"}],
    "riskBands": [{"min": 1, "max": 4, "label": "Low"}, {"min": 5, "max": 9, "label": "Medium"},
                  {"min": 10, "max": 14, "label": "High"}, {"min": 15, "max": 25, "label": "Critical"}],
    "hazardReadinessIncludesALL": True,
}
RECOMMENDATION_TEMPLATES = {
    "LOW": "Put in place: {target}.",
    "MEDIUM": "Complete, resource and test: {target}.",
    "DK": "Verify and document whether this is in place: {target}.",
}
COST = {"L": "No / low cost", "M": "Moderate", "C": "Capital investment"}
OWNER = {"F": "Facility", "D": "District / province", "N": "National"}
COMPONENTS = {"GOV": "Leadership & governance", "SD": "Service delivery", "WF": "Health workforce",
              "WASH": "WASH & health care waste", "EN": "Energy", "INF": "Infrastructure, technology & products",
              "ES": "Environmental sustainability"}

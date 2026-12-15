"""Collect every English UI string used by the app (keys for the dictionaries)."""
import re, json, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
keys = []
def add(s):
    s = s.replace("\\'", "'")
    if s and s not in keys: keys.append(s)
SQ = r"'((?:[^'\\]|\\.)*)'"; DQ = r'"((?:[^"\\]|\\.)*)"'
CALL = r"(?:\bL|C\.t|C\.th|\bT|\bH|\be|window\.CLR\.t)\(\s*"
for f in [os.path.join(ROOT, 'app', x) for x in ['blocks.js', 'ui.js', 'core.js', 'export.js', 'map.js']]:
    src = open(f).read()
    for m in re.finditer(CALL + "(?:" + SQ + "|" + DQ + ")", src): add(m.group(1) or m.group(2))
    # ternaries inside L(...): L(x ? 'A' : 'B')
    for m in re.finditer(r"(?:\bL|\bT)\(([^()]*?\?\s*'[^']*'\s*:[^()]*?)\)", src):
        for q in re.findall(SQ, m.group(1)): add(q)
    for m in re.finditer(r"\b(?:label|group|name|description|audience|titleKey)\s*:\s*" + SQ, src): add(m.group(1))
# arrays of English values translated at display
extra = ['Immediate (0–3 months)', 'System ask (urgent)', 'Short term (3–12 months)', 'Investment', 'System ask', 'Immediate', 'Short term',
 'Water', 'Sanitation', 'Hygiene', 'Health care waste', 'Environmental cleaning', 'Basic', 'Limited', 'No service',
 'High', 'Medium', 'Low', "Don't know", 'Not applicable', 'Critical', 'Completed', 'Active',
 'Policy makers', 'Operational', 'Province', 'Facility', 'Technical', 'Custom',
 'Average tracer-medicine stock-out rate', 'Average basic equipment availability', 'Average bed occupancy', 'Total estimated water demand', 'Total staff recorded',
 'Electricity use', 'Fuel use', 'Scope 1 emissions (fuel)', 'Scope 2 emissions (electricity)',
 'Module', 'Score', 'Average', 'Low band', 'Component', 'Hazard group', 'Facilities', 'Avg readiness', 'Avg priority', 'Risk', 'Sub-area', 'Region', 'Overall', 'Red flags',
 'Area', 'Type', 'Flags', 'Conf.', 'Item', 'What good looks like', 'Share', 'Red flag', 'Where', 'Action', 'Horizon', 'Owner', 'Investment', 'Request', 'Level', 'Urgent',
 'Service', 'No data', 'Indicator', 'Value', 'Facility', 'Date', 'Status', 'Items answered', 'Confidence', 'Band', 'H/M/L/DK', 'Critical gap', 'Priority hazard', 'Likelihood', 'Impact', 'Readiness', 'Priority',
 'With core items', 'Hazard-specific items', 'Now', 'Cost', 'Responsible', 'Due', 'None',
 'World Health Organization · Eastern Mediterranean Region', 'CLEAR+ Climate and Emergency Readiness of Health Facilities', 'Source: CLEAR+ assessments in DHIS2',
 'Climate & emergency readiness of health facilities', 'Reports', 'Settings', 'Language', 'English', 'Arabic', 'French',
 'PDF · booklet (all facilities)', 'PDF · booklet (national + each region)', 'Facility report', 'Aggregate report (national / region)',
 'Unsaved draft by {provider} · {model} · {date} — requires technical review', 'Draft by {provider} · {model} · {date} — requires technical review']
for x in extra: add(x)
c = json.load(open(os.path.join(ROOT, 'metadata', 'clearplus_config.json')))
for m in c['modules']: add(m['name'])
for d in ['hazardGroups', 'components', 'cost', 'owner', 'recommendationTemplates']:
    for v in c[d].values(): add(v)
for b in c['scoring']['bands'] + c['scoring']['riskBands']: add(b['label'])
keys = [k for k in keys if re.search('[A-Za-z]', k) and not k.startswith(('http', 'mod:', 'haz:')) and k not in ('route', 'browser', 'score', 'none', 'auto', 'HOSP', 'D', 'N', 'fac', 'CLEAR+ AI (', 'OpenAI', 'DeepSeek', 'OpenStreetMap', 'H/M/L/DK')]
json.dump(keys, open(os.path.join(HERE, 'keys.json'), 'w'), indent=0, ensure_ascii=False)
print(len(keys))

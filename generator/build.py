"""Generate DHIS2 metadata, app config and review workbook from master.py.
Re-running after a questionnaire change produces the SAME UIDs for unchanged items (deterministic),
so the import updates objects in place instead of duplicating them."""
import hashlib, json, string, sys
from collections import OrderedDict
import master as M
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "i18n"))
import meta_common as TR
from items_erm_cr import ITEMS as _I1
from items_hs_hwf import ITEMS as _I2
from items_wash import ITEMS as _I3
from items_inf_es import ITEMS as _I4
TR_ITEMS = {**_I1, **_I2, **_I3, **_I4}
LOCALES = ("fr", "ar")
missing_tr = []
def tr(table, key, what):
    v = table.get(key)
    if not v: missing_tr.append(f"{what}: {key}")
    return v
def tl(prop, pair, fmt=None, cut=None):
    """DHIS2 translations array for one property from a (fr, ar) pair."""
    if not pair: return []
    out = []
    for loc, val in zip(LOCALES, pair):
        if fmt: val = fmt(val)
        if cut: val = val[:cut]
        out.append({"property": prop, "locale": loc, "value": val})
    return out

ALNUM = string.ascii_letters + string.digits
PREFIX = "CLEAR_"

def uid(key):
    h = int(hashlib.sha256(("clearplus:" + key).encode()).hexdigest(), 16)
    out = [string.ascii_letters[h % 52]]; h //= 52
    for _ in range(10):
        out.append(ALNUM[h % 62]); h //= 62
    return "".join(out)

# ---------------------------------------------------------------- sharing
# Public access is read-only metadata and no data. Assessments (which hold respondents' names and contact details) are
# reached only through the user groups. The groups are written to a separate file, because re-importing a group would empty it.
USER_GROUPS = OrderedDict((code, {"id": uid("ug:" + code), "code": code, "name": name, "sharing": {"public": "r-------", "external": False}}) for code, name in [
    ("CLEARPLUS_ADMIN", "CLEAR+ Administrators"), ("CLEARPLUS_DATA_ENTRY", "CLEAR+ Data entry"), ("CLEARPLUS_VIEWER", "CLEAR+ Viewers")])
def share(**access):
    return {"public": "r-------", "external": False,
            "userGroups": {USER_GROUPS[g]["id"]: {"id": USER_GROUPS[g]["id"], "access": a} for g, a in access.items()}}
SHARE_META = share(CLEARPLUS_ADMIN="rw------")
SHARE_DATA = share(CLEARPLUS_ADMIN="rwrw----", CLEARPLUS_DATA_ENTRY="r-rw----", CLEARPLUS_VIEWER="r-r-----")

# ---------------------------------------------------------------- option sets
option_sets, options = OrderedDict(), []
def ensure_os(key, multi=False):
    code = PREFIX + key + ("_MS" if multi else "")
    if code in option_sets: return option_sets[code]["id"]
    vals = M.RATING if key == "RATING" else M.OPTION_SETS[key]
    osid = uid("os:" + code)
    opts = []
    for i, (c, n) in enumerate(vals, 1):
        oid = uid(f"opt:{code}:{c}")
        options.append({"id": oid, "code": c, "name": n, "sortOrder": i, "optionSet": {"id": osid},
                        "translations": tl("NAME", tr(TR.OPTIONS, n, "option"))})
        opts.append({"id": oid})
    option_sets[code] = {"id": osid, "code": code, "name": "CLEAR+ " + key.replace("_", " ").title() + (" (multi)" if multi else ""),
                         "valueType": "MULTI_TEXT" if multi else "TEXT", "options": opts, "sharing": SHARE_META}
    return osid

# ---------------------------------------------------------------- data elements
VT = {"SS": "TEXT", "MS": "MULTI_TEXT", "INT": "INTEGER_ZERO_OR_POSITIVE", "NUM": "NUMBER", "PCT": "PERCENTAGE",
      "TEXT": "TEXT", "LTEXT": "LONG_TEXT", "FILE": "FILE_RESOURCE"}
des, de_index, warnings = [], {}, []
def add_de(id, name_tail, form, vtype, os_key=None, desc="", trans=None):
    code = PREFIX + id
    d = {"id": uid("de:" + code), "code": code,
         "name": (f"CLEAR {id} {name_tail}")[:230], "shortName": f"CLEAR {id}"[:50],
         "formName": form if len(form) <= 230 else form[:227] + "...",
         "description": (form + "\n\n" + desc).strip() if len(form) > 230 else desc,
         "domainType": "TRACKER", "valueType": VT.get(vtype, vtype), "aggregationType": "NONE",
         "zeroIsSignificant": False, "sharing": SHARE_META, "translations": trans or []}
    if os_key:
        d["optionSet"] = {"id": ensure_os(os_key, multi=(vtype == "MS"))}
    if len(form) > 230: warnings.append(f"{id}: formName truncated, full text in description")
    des.append(d); de_index[id] = d
    return d

for (id, mod, sec, q, t, os_key, scope) in M.CONTEXT:
    p = tr(TR.CONTEXT, id, "context")
    trans = (tl("NAME", p, lambda v, id=id: f"CLEAR {id} {v}", 230) + tl("FORM_NAME", p, cut=230)
             + tl("SHORT_NAME", (f"CLEAR {id}", f"CLEAR {id}"), cut=50)) if p else []
    add_de(id, q, q, t, os_key, trans=trans)

for it in M.ITEMS:
    desc = (f"HIGH = {it['t']}.\nMEDIUM = partly in place, not tested, or not resourced.\nLOW = not in place."
            + ("\nNot applicable is allowed." if it["na"] else ""))
    x = tr(TR_ITEMS, it["id"], "item")
    trans = []
    if x:
        qf, tf, qa, ta = x
        tmpl = list(TR.DESCRIPTION.values())[0]; na_t = list(TR.DESCRIPTION.values())[1]
        dsc = [tmpl[k].replace("{target}", [tf, ta][k]) + (na_t[k] if it["na"] else "") for k in (0, 1)]
        trans = (tl("NAME", (tf, ta), lambda v, i=it["id"]: f"CLEAR {i} {v}", 230) + tl("FORM_NAME", (qf, qa), cut=230)
                 + tl("SHORT_NAME", (f"CLEAR {it['id']}",) * 2, cut=50) + tl("DESCRIPTION", tuple(dsc)))
    add_de(it["id"], it["t"], it["q"], "TEXT", "RATING", desc, trans=trans)
    de_index[it["id"]]["optionSet"] = {"id": ensure_os("RATING")}

# ---------------------------------------------------------------- program, stage, sections
PROG, STAGE = uid("prog:CLEAR_PLUS"), uid("stage:CLEAR_PLUS")
sections, psdes = OrderedDict(), []
order = []
for (id, mod, sec, *_ ) in M.CONTEXT:
    order.append((mod, sec, id))
for it in M.ITEMS:
    order.append((it["module"], it["sec"], it["id"]))
mod_rank = {m: i for i, (m, _) in enumerate(M.MODULES)}
order.sort(key=lambda x: mod_rank[x[0]])  # stable: keeps section order within module
mod_name = dict(M.MODULES)
for i, (mod, sec, id) in enumerate(order, 1):
    key = f"{mod}|{sec}"
    if key not in sections:
        mp, sp = tr(TR.MODULES, mod_name[mod], "module"), tr(TR.SECTIONS, sec, "section")
        sections[key] = {"id": uid("sec:" + key), "name": f"{mod_name[mod]} - {sec}"[:230],
                         "sortOrder": len(sections) + 1, "programStage": {"id": STAGE}, "dataElements": [],
                         "translations": tl("NAME", (f"{mp[0]} - {sp[0]}", f"{mp[1]} - {sp[1]}"), cut=230) if mp and sp else []}
    sections[key]["dataElements"].append({"id": de_index[id]["id"]})
    psdes.append({"id": uid("psde:" + id), "dataElement": {"id": de_index[id]["id"]},
                  "compulsory": id == "FAC_TYPE", "sortOrder": i, "allowFutureDate": False,
                  "renderType": {"DESKTOP": {"type": "DROPDOWN"}, "MOBILE": {"type": "DROPDOWN"}} if id in de_index and "optionSet" in de_index[id] and de_index[id]["valueType"] == "TEXT" else None})
for p in psdes:
    if p["renderType"] is None: del p["renderType"]

program = {"id": PROG, "code": "CLEAR_PLUS", "name": "CLEAR+ Facility Climate and Emergency Readiness Assessment",
           "shortName": "CLEAR+ Assessment", "programType": "WITHOUT_REGISTRATION",
           "description": f"CLEAR+ standard questionnaire, WHO EMRO adaptation, version {M.VERSION}",
           "programStages": [{"id": STAGE}], "organisationUnits": [], "sharing": SHARE_DATA,
           "categoryCombo": None, "style": {"color": "#0f6e56", "icon": "hospital_positive"},
           "translations": tl("NAME", TR.PROGRAM["CLEAR+ Facility Climate and Emergency Readiness Assessment"]) + tl("SHORT_NAME", TR.PROGRAM["CLEAR+ Assessment"])
               + tl("DESCRIPTION", TR.PROGRAM["CLEAR+ standard questionnaire, WHO EMRO adaptation, version {v}"], lambda v: v.replace("{v}", M.VERSION))}
del program["categoryCombo"]
stage = {"id": STAGE, "code": "CLEAR_PLUS_STAGE", "name": "CLEAR+ Assessment", "program": {"id": PROG},
         "executionDateLabel": "Assessment date", "programStageDataElements": psdes,
         "programStageSections": [{"id": s["id"]} for s in sections.values()], "sharing": SHARE_DATA,
         "featureType": "NONE", "validationStrategy": "ON_COMPLETE",
         "translations": tl("NAME", TR.PROGRAM["CLEAR+ Assessment"]) + tl("EXECUTION_DATE_LABEL", TR.PROGRAM["Assessment date"])}

# ---------------------------------------------------------------- program rules (routing)
prv, rules, actions = [], [], []
def var(name, de_id):
    prv.append({"id": uid("prv:" + name), "name": name, "program": {"id": PROG},
                "programRuleVariableSourceType": "DATAELEMENT_CURRENT_EVENT",
                "dataElement": {"id": de_index[de_id]["id"]}, "useCodeForOptionSet": True})
var("fac_type", "FAC_TYPE"); var("inpatient", "FAC_INPATIENT"); var("radiology", "HWF_RADIOLOGY")

def rule(code, name, cond, hide_ids, prio=1):
    rid = uid("pr:" + code)
    acts = []
    for h in hide_ids:
        aid = uid(f"pra:{code}:{h}")
        actions.append({"id": aid, "programRule": {"id": rid}, "programRuleActionType": "HIDEFIELD",
                        "dataElement": {"id": de_index[h]["id"]}})
        acts.append({"id": aid})
    rules.append({"id": rid, "name": f"CLEAR+ {name}", "description": name, "program": {"id": PROG},
                  "condition": cond, "priority": prio, "programRuleActions": acts})

hosp_only = [i["id"] for i in M.ITEMS if i["s"] == "HOSP"] + [c[0] for c in M.CONTEXT if c[6] == "HOSP"]
phc_only = [i["id"] for i in M.ITEMS if i["s"] == "PHC"] + [c[0] for c in M.CONTEXT if c[6] == "PHC"]
is_phc = " || ".join(f"#{{fac_type}} == '{t}'" for t in M.PHC_TYPES)
is_hosp = " || ".join(f"#{{fac_type}} == '{t}'" for t in M.HOSPITAL_TYPES)
rule("HIDE_HOSP_ONLY", "Hide hospital-only questions for primary care facilities", is_phc, hosp_only)
rule("HIDE_PHC_ONLY", "Hide primary-care-only questions for hospitals", is_hosp, phc_only)
inpatient_items = ["HS_BEDS", "HS_ICU_BEDS", "HS_OCCUPANCY", "HS_DAYS_OVER85", "CR_29", "WASH_23"]
rule("HIDE_NO_INPATIENT", "Hide inpatient questions when there are no inpatient services", "#{inpatient} == 'NO'", inpatient_items)
rule("HIDE_NO_RADIOLOGY", "Hide radiation questions when there is no radiology", "#{radiology} == 'NO'", ["HWF_28", "HWF_29", "HWF_30"])

# Translations edited in DHIS2 (pulled with i18n/pull_dhis2.py) win over the built-in ones, so re-importing never undoes local edits.
_ov_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "i18n", "dhis2_overrides.json")
if os.path.exists(_ov_path):
    _ov = json.load(open(_ov_path, encoding="utf-8"))
    for obj in [*des, *options, *sections.values(), program, stage]:
        extra = _ov.get(obj["id"])
        if not extra: continue
        cur = {(t["property"], t["locale"]): t for t in obj.get("translations", [])}
        for t in extra: cur[(t["property"], t["locale"])] = {"property": t["property"], "locale": t["locale"], "value": t["value"]}
        obj["translations"] = list(cur.values())

metadata = {"optionSets": list(option_sets.values()), "options": options, "dataElements": des,
            "programs": [program], "programStages": [stage], "programStageSections": list(sections.values()),
            "programRuleVariables": prv, "programRules": rules, "programRuleActions": actions}

# ---------------------------------------------------------------- app config (dataStore clearplus/config)
config = {
    "version": M.VERSION, "programCode": "CLEAR_PLUS", "programId": PROG, "stageId": STAGE, "dePrefix": PREFIX,
    "modules": [{"code": c, "name": n} for c, n in M.MODULES],
    "hazardGroups": M.HAZARD_GROUPS, "hazards": {k: {"label": v[0], "group": v[1]} for k, v in M.HAZARDS.items()},
    "facilityTypes": {"hospital": M.HOSPITAL_TYPES, "phc": M.PHC_TYPES},
    "scoring": M.SCORING, "recommendationTemplates": M.RECOMMENDATION_TEMPLATES,
    "cost": M.COST, "owner": M.OWNER, "components": M.COMPONENTS,
    "optionLabels": {k: dict(v) for k, v in M.OPTION_SETS.items()},
    "context": [{"id": c[0], "code": PREFIX + c[0], "module": c[1], "section": c[2], "label": c[3], "type": c[4],
                 "optionSet": c[5], "scope": c[6]} for c in M.CONTEXT],
    "items": [{"id": i["id"], "code": PREFIX + i["id"], "module": i["module"], "section": i["sec"], "question": i["q"],
               "target": i["t"], "hazards": i["hz"], "component": i["c"], "cost": i["k"], "owner": i["o"],
               "scope": i["s"], "redFlag": bool(i["f"]), "naAllowed": bool(i["na"]), "source": i["src"],
               "recommendations": {}} for i in M.ITEMS],
    "indicators": {
        "waterLitres": {"opdPerVisit": 5, "inpatientPerBedDay": 50, "reserveDays": 2},
        "fuelKgCO2PerLitre": 2.68, "gridKgCO2PerKWh": None,
        "tracerMedicineCount": len(M.TRACER_MEDS), "basicEquipmentCount": len(M.BASIC_EQUIP),
    },
    "ai": {"routeCode": "clearplus-ai", "note": "Provider, model and key live in the DHIS2 route, never in this config."},
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    import os; os.makedirs(out, exist_ok=True)
    json.dump(metadata, open(f"{out}/clearplus_metadata.json", "w"), indent=1, ensure_ascii=False)
    json.dump({"userGroups": list(USER_GROUPS.values())}, open(f"{out}/clearplus_user_groups.json", "w"), indent=1, ensure_ascii=False)
    json.dump(config, open(f"{out}/clearplus_config.json", "w"), indent=1, ensure_ascii=False)
    n = {k: len(v) for k, v in metadata.items()}
    print(json.dumps(n), "rated:", len(M.ITEMS), "context:", len(M.CONTEXT))
    from collections import Counter
    print(Counter(i["module"] for i in M.ITEMS))
    print("red flags:", sum(i["f"] for i in M.ITEMS))
    ids = [i["id"] for i in M.ITEMS] + [c[0] for c in M.CONTEXT]
    assert len(ids) == len(set(ids)), "duplicate ids"
    uids = [d["id"] for d in des] + [o["id"] for o in options]
    assert len(uids) == len(set(uids))
    for w in warnings: print("WARN", w)
    print("translations missing:", len(missing_tr), missing_tr[:20])
    bad = [h for i in M.ITEMS for h in i["hz"] if h not in M.HAZARD_GROUPS and h != "ALL"]
    assert not bad, bad

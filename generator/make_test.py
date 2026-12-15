import json, random, sys
sys.path.insert(0,'.')
import master as M, build as B
random.seed(7)
facs=[("DH",0.75),("HC",0.35),("CLINIC",0.5),("POST",0.2),("GH",0.6),("HC",0.55),("POST",0.3),("HC",0.45)]
hz_sets=[["HEAT","DROUGHT","SDS"],["HEAT","FLOOD","FAECAL_ORAL"],["HEAT","SDS","VECTOR"],["DROUGHT","HEAT","WATER_FAIL"],
         ["HEAT","POWER_FAIL","FLOOD"],["FLOOD","HEAT","VECTOR"],["HEAT","DROUGHT","CONFLICT"],["SDS","HEAT","AIRBORNE"]]
evs=[]
for n,(ft,p) in enumerate(facs):
    dv={}
    def put(id,val):
        if val is None or val=="": return
        dv[B.de_index[id]["id"]]=str(val)
    hosp = ft in M.HOSPITAL_TYPES
    put("FAC_TYPE",ft); put("FAC_INPATIENT","YES" if hosp or ft=="HC" else "NO"); put("FAC_DOCTOR","YES" if hosp or random.random()<.5 else "NO")
    put("FAC_CATCHMENT",random.choice([8000,15000,30000,90000 if hosp else 20000])); put("FAC_RESPONDENTS","HS,WASH,INF")
    put("FAC_COMMENTS","TEST DATA generated for CLEAR+ app verification - delete before pilot")
    hz=hz_sets[n]; put("HAZ_EXTERNAL",",".join(hz)); put("HAZ_INTERNAL","INT_ELEC,INT_HEAT")
    for i,h in enumerate(hz,1):
        put(f"HAZ_{i}",h); put(f"HAZ_{i}_LIK",random.choice("345") if i==1 else random.choice("2345")); put(f"HAZ_{i}_IMP",random.choice("345")); put(f"HAZ_{i}_PEAK","M06,M07,M08")
    put("HS_SERVICES","FP,ANC,IMM,CHILD,NCD"+(",SURG,ED,BT,CS" if hosp else "")); put("HS_OPD_3M",random.randint(1500,20000))
    if hosp or ft=="HC": put("HS_BEDS",random.randint(60,180) if hosp else random.randint(4,15)); put("HS_OCCUPANCY",random.randint(55,95)); put("HS_DAYS_OVER85",random.randint(0,15))
    if hosp: put("HS_ED_WAIT",round(random.uniform(1,6),1)); put("HS_ICU_BEDS",random.randint(2,10))
    put("HS_STOCKOUT_LIST",",".join(random.sample([c for c,_ in M.TRACER_MEDS],random.randint(0,6))))
    put("HS_EQUIP_GAP_LIST",",".join(random.sample([c for c,_ in M.BASIC_EQUIP],random.randint(0,4))))
    for c,_ in M.CADRES:
        base={"DOC":(8 if hosp else 1),"NURSE":(40 if hosp else 4),"MIDW":(10 if hosp else 1)}.get(c,(6 if hosp else 1))
        put(f"HWF_N_{c}",max(0,int(base*random.uniform(.5,1.5))))
    put("HWF_RADIOLOGY","YES" if hosp else "NO")
    put("WASH_SUPPLY",random.choice(["PIPED_IN","PIPED_OUT","NONPIPED_ON"] if p>.3 else ["NONPIPED_ON","NONPIPED_OFF"]))
    put("WASH_SOURCE",random.choice(["UTILITY","BOREHOLE","TANKER"] if p>.3 else ["TANKER","UNPROT_WELL"]))
    put("WASH_WATER_ISSUES","NOT_ALWAYS" if random.random()>p else ""); put("WASH_SANITATION","FLUSH_SEPTIC" if p>.3 else "PIT_NOSLAB")
    for k in ("INF_KWH_M1","INF_KWH_M2","INF_KWH_M3"): put(k,random.randint(20000,60000) if hosp else random.randint(800,4000))
    for k in ("INF_FUEL_M1","INF_FUEL_M2","INF_FUEL_M3"): put(k,random.randint(1500,5000) if hosp else random.randint(50,400))
    kind="HOSP" if hosp else "PHC"
    for it in M.ITEMS:
        if (it["s"]=="HOSP" and kind=="PHC") or (it["s"]=="PHC" and kind=="HOSP"): continue
        r=random.random()
        if it["na"] and r<.08: a="NA"
        elif r<.13: a="DK"
        else:
            q=random.random()
            a="HIGH" if q<p*0.8 else ("MEDIUM" if q<p*0.8+0.4 else "LOW")
        put(it["id"],a)
    evs.append({"ouIndex":n,"dataValues":[{"dataElement":k,"value":v} for k,v in dv.items()]})
json.dump({"program":B.PROG,"programStage":B.STAGE,"events":evs},open("out/clearplus_test_events.json","w"))
print(len(evs), [len(e["dataValues"]) for e in evs])

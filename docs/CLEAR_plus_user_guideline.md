# CLEAR+ Readiness App — User Guideline

Dec 19, 2026 · @Arafat

## 1. Purpose and users

CLEAR+ measures how ready a health facility is for climate shocks and emergencies, and turns the answers into scores, red flags and an action plan. Data is entered in the DHIS2 **Capture** app (program *CLEAR+ Facility Climate and Emergency Readiness Assessment*). Results are read in the **CLEAR+ Readiness** app (`/apps/clearplus`). The pilot runs on the Djibouti demo server (DHIS2 2.43), questionnaire version 1.0.0-pilot, app version 1.2.1, in English, French and Arabic. The app is submitted to the DHIS2 App Hub (pending approval); the app, metadata and guides are on GitHub at alkhshbia/clear\_plus.

> **Demonstration data only.** The 8 assessments on the Djibouti demo server, and every score, red flag, map and AI text shown from them, are dummy data created to demonstrate the app. They do not describe any real health facility and must be deleted before the pilot.

| Role | Main tasks | Where |
| --- | --- | --- |
| Facility assessment team | Complete one assessment per facility; confirm the action plan | Capture app; Facility report |
| Regional health directorate | Review the region, follow up red flags, send requests upward | Province / region review |
| National programme / WHO country office | Monitor coverage and gaps, plan investment, brief decision makers | Policy brief, Operational plan, Full report |
| DHIS2 administrator | Report templates, map and look, AI provider, questionnaire updates | Settings |

Your administrator adds you to a CLEAR+ user group, which decides what you can do: **Data entry** (enter assessments), **Viewers** (read reports) or **Administrators** (also change settings, templates and saved recommendations).

## 2. Entering an assessment

Plan about 2–3 hours with the facility team (manager, WASH, maintenance and emergency focal points). Have the emergency plan, maintenance log, water test results and energy bills at hand.

1. Open **Capture**, choose the program and the facility, then **Create new event**.
2. Enter the **assessment date** and the **facility type** first. The type hides questions that do not apply (hospital-only or primary-care-only), as do the answers on inpatient services and radiology.
3. Fill the **hazard profile**: choose the three priority hazards, with likelihood, impact and peak months.
4. Answer each rated question using its description: **High** = in place and tested; **Medium** = partly in place, not tested or not resourced; **Low** = not in place.
5. Use **Don't know** only when no one present can confirm. It lowers the score and the data confidence. Use **Not applicable** only when the question truly does not apply.
6. Leave a stock-out or equipment list empty when there are no gaps. Upload the water test results if available.
7. **Complete** the event. Results appear in the CLEAR+ app at the next page load.

One assessment per facility per cycle. Reports always use the latest assessment of each facility.

## 3. Reading the results

| Output | How it is calculated | How to use it |
| --- | --- | --- |
| Readiness score | High = 2, Medium = 1, Low and Don't know = 0 points; Not applicable excluded. Score = points ÷ (2 × answered items) | Bands: below 40% Low readiness, 40–69% Developing, 70% and above Good |
| Data confidence | Share of answers that are not Don't know | Below 80%, the score is provisional: verify before deciding |
| Red flags | A Low answer on one of 19 critical items (water, sanitation, waste, power, oxygen, cold chain, structure, fire, isolation, evacuation…) | Act within 0–3 months, whatever the overall score |
| Hazard readiness and priority | Score of items tagged to a hazard. Priority = likelihood × impact × (1 − readiness), out of 25 | Focus first on hazards rated High or Critical |
| WASH service levels | WHO/UNICEF JMP ladder approximated from the answers | Basic / Limited / No service per service |
| Action plan | One action per Low, Medium or Don't know answer, ranked by priority | Grouped as Immediate, Short term, Investment, and requests to district or national level |

Scores are self-reported and show relative readiness; compare facilities of the same type, and confirm red flags during supervision visits.

## 4. Reports and export

Choose a **Report** in the toolbar, then the **Level** (national or region), the **Region** or **Facility**, and the **Facility type** if needed. Click a facility name in any ranking to open its facility report.

| Report | Audience |
| --- | --- |
| Policy brief; Climate and hazard briefing | Policy makers |
| Operational improvement plan | Programme managers and partners |
| Province / region review | Regional health directorates |
| Facility report (full); Facility action plan (short) | Facility teams |
| Full technical report | Technical teams |

**Export** offers PDF or Word for the current report, a booklet (national plus each region, or every facility), and **Full report · national + regions** (cover, contents, national part and one part per region, with an optional facility annex). In Word, tables stay editable and paired blocks sit side by side.

**Templates** (administrators only) lets you copy a built-in report, then add, remove, reorder and configure blocks (width, new page, title, map indicator, rows). Saved templates are shared with all users and can be exported as JSON.

## 5. AI-assisted recommendations

The AI panel under each report drafts recommendations from the computed results only: scores, red flags, hazards, top gaps and indicators. No respondent names leave DHIS2, and **Show data sent** displays exactly what is shared.

1. Choose the level and report, add an optional instruction (for example “focus on heat and water for the 2027 budget”), then press **Generate**.
2. Review the text in **Preview**; correct it in **Edit Markdown**.
3. An administrator presses **Save to report**. The text then appears at the end of every report and export for that level.

AI text is a draft for technical review: check every figure against the report before sharing. Generate and save separately for each region you want covered in the full report.

The AI always writes in the language you are working in. Saved recommendations are kept per language: opening a report in another language translates the saved text automatically, if you can use the AI connection, and marks it “machine-translated, not reviewed”. An administrator compares it with the original, corrects it and presses **Approve and save translation**. Saving new text in one language replaces the other language versions, which are translated again when next needed.

## 6. Languages

The app, the reports and the data entry form are available in English, French and Arabic. Arabic switches the app and the exports to right-to-left.

| What | How to choose the language | Who edits the wording |
| --- | --- | --- |
| Data entry form (Capture) | Set your DHIS2 database language to French or Arabic in your profile | Administrator, in the Maintenance or Translations app |
| CLEAR+ app and reports | Follows your DHIS2 interface language; the selector in the app's navigation row overrides it | Administrator, in Settings → Edit interface translations |
| Item wording in reports (targets, red flags, actions) | Same as the app | Same DHIS2 translations as the form: one edit updates both |

In Arabic PDF exports the footer shows only the date and page number. Word exports keep full right-to-left text and tables.

## 7. Administration

- **Access and security** (Settings): shows whether saved settings and the AI route are restricted to the right user groups. **Apply access settings** corrects them. Settings is visible only to users with the CLEARPLUS_ADMIN authority or ALL.
- **Organisation unit levels** (Settings): choose which hierarchy levels are used as regions and sub-areas. The default is levels 2 and 3. Choose *None* if there is no level between regions and facilities.
- **AI provider** (Settings): OpenAI, Anthropic Claude, DeepSeek, a local OpenAI-compatible model (Ollama, LM Studio, vLLM) or another compatible endpoint. The key is stored only in a DHIS2 route on the server. Use **Test connection** after saving. The app sets the route's time limit to 60 seconds; never edit the route outside the app, as that erases the stored key.
- **Map and look** (Settings): basemap, border colours and widths, sub-area borders, area shading, point size, labels; organisation line, title, footer, colours and font. **Preview**, then **Save for all users**.
- **Interface translations** (Settings): search any label or sentence, edit the French or Arabic text, then **Save for all users**. Export and import JSON to share translations between servers. Questions and answer options are translated in the Maintenance or Translations app.
- **Installing on another server**: import `metadata/clearplus_user_groups.json` once and add users to the groups, import `metadata/clearplus_metadata.json` (Import/Export, dry run first), install the app from the App Hub or `release/clearplus-app-1.2.1.zip` (App Management), then upload `metadata/clearplus_config.json` in Settings. All files are in the GitHub repository alkhshbia/clear\_plus.
- **Questionnaire changes**: edit `master.py`, run `build.py`, import the metadata in Import/Export (dry run first), then upload the new `clearplus_config.json` in Settings. Before regenerating, use Settings → Download questionnaire translations so translations edited in DHIS2 are kept. Item IDs never change, so existing data stays valid and the app needs no rebuild.
- **Before the pilot**: delete the 8 test assessments (comment “TEST DATA”), set the national grid emission factor, and train facility teams on the High / Medium / Low descriptions.

Support: WHO EMRO Information Systems and Digital Health unit. Technical reference: *CLEAR+ on DHIS2 — implementation guide*.

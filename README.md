<p align="center"><img src="docs/logo.png" width="96" alt="CLEAR+ logo"></p>

# CLEAR+ on DHIS2

CLEAR+ (Climate and Emergency Readiness of health facilities) is the WHO EMRO adaptation of the WHO facility readiness checklist, implemented in DHIS2. This repository holds:

- the standard questionnaire,
- the DHIS2 metadata,
- the CLEAR+ Readiness app (reports, maps, action plans and AI-assisted recommendations),
- the guides.

The app is available in English, French and Arabic.

| | |
|---|---|
| **DHIS2 App Hub** | [CLEAR+ Readiness](https://apps.dhis2.org/app/868c7d6a-2869-4cfe-833a-d8dbd32ef533) by WHO EMRO. Submitted 15 Dec 2026 and waiting for approval by the DHIS2 core team; the link works once the app is approved. |
| **App version** | 1.2.0 · DHIS2 2.41 or later (tested on 2.43.1) |
| **Questionnaire** | 1.0.0-pilot · 207 rated items and 79 context fields in 9 modules |
| **Pilot** | Djibouti demo server, with dummy demonstration data only (8 fictitious assessments) |

## What the app shows

- Readiness score and band for each facility, region and the whole country, by module and by WHO component
- Red flags (critical gaps) and readiness for each priority hazard: heat, floods, drought, dust storms and more
- Calculated indicators: WASH service levels (JMP), stock-outs, equipment, bed occupancy, energy use and emissions
- An automatic, prioritised action plan, with requests to district and national level
- Report templates for policy makers, operational teams, provinces and facilities, all editable. Export to PDF or Word, including a full national plus subnational report.
- Maps with a basemap, regional and sub-area borders, and shading by score
- Optional AI-assisted recommendations from OpenAI, Claude, DeepSeek or a local LLM. Calls go through a DHIS2 route, so the API key stays on the server. Recommendations are kept for each language and translated automatically.

## Screenshots

> **Demonstration data only.** All screenshots come from the Djibouti demo server and show **8 dummy assessments** created to demonstrate the app. Facility scores, red flags, hazards and AI text in them are fictitious and do not describe any real health facility.

| | |
|---|---|
| <img src="docs/screenshots/01-policy-brief-national.jpg" alt="Policy brief, national level: key findings and headline numbers" width="420"><br><sub>Policy brief, national level: key findings and headline numbers</sub> | <img src="docs/screenshots/02-map-and-hazards.jpg" alt="Map shaded by readiness, readiness by module, priority hazards" width="420"><br><sub>Map shaded by readiness, readiness by module, priority hazards</sub> |
| <img src="docs/screenshots/03-export-menu.jpg" alt="Export to PDF or Word, booklets and the full national + regional report" width="420"><br><sub>Export to PDF or Word, booklets and the full national + regional report</sub> | <img src="docs/screenshots/04-facility-report.jpg" alt="Facility report: score, band, module and WHO component scores" width="420"><br><sub>Facility report: score, band, module and WHO component scores</sub> |
| <img src="docs/screenshots/05-facility-action-plan.jpg" alt="Prioritised facility action plan (red-flag actions highlighted)" width="420"><br><sub>Prioritised facility action plan (red-flag actions highlighted)</sub> | <img src="docs/screenshots/06-ai-recommendations.jpg" alt="AI-assisted recommendations, saved into the report" width="420"><br><sub>AI-assisted recommendations, saved into the report</sub> |
| <img src="docs/screenshots/07-french-policy-brief.jpg" alt="French interface and report" width="420"><br><sub>French interface and report</sub> | <img src="docs/screenshots/08-arabic-facility-report.jpg" alt="Arabic interface and report (right-to-left)" width="420"><br><sub>Arabic interface and report (right-to-left)</sub> |
| <img src="docs/screenshots/09-interface-translations.jpg" alt="Interface translation editor (Settings)" width="420"><br><sub>Interface translation editor (Settings)</sub> | |

## Repository layout

```
app/          CLEAR+ Readiness app source (classic DHIS2 web app, manifest.webapp)
release/      Installable app zip (clearplus-app-1.2.0.zip)
metadata/     clearplus_metadata.json   program, data elements, option sets, sections, rules, translations (fr, ar)
              clearplus_config.json     app configuration, loaded into dataStore clearplus/config
              clearplus_test_events.json  8 dummy assessments for demonstration only (fictitious data)
generator/    master.py (questionnaire source of truth), build.py (metadata + config generator), i18n/ (translations)
docs/         User guideline (md, pdf), implementation guide, questionnaire master (xlsx), reference/ (original CLEAR+ tool files)
```

## Documentation

| Document | For whom |
|---|---|
| [User guideline](docs/CLEAR_plus_user_guideline.md) ([PDF](docs/CLEAR_plus_user_guideline.pdf)) | Facility teams, regional and national users, administrators: entering an assessment, reading results, reports and export, AI recommendations, languages |
| [Implementation guide](docs/CLEAR_plus_DHIS2_implementation_guide.md) | DHIS2 administrators and developers: metadata, scoring rules, report templates, AI route, translations, questionnaire changes |
| [Questionnaire master](docs/CLEAR_plus_master_v1.0.xlsx) | Technical reviewers: every item with its module, hazards, WHO component, cost, owner and red-flag status |

## Install on a DHIS2 server

1. **Import the metadata.** In the Import/Export app, choose *Metadata import* and import `metadata/clearplus_metadata.json`. Run a dry run first, then *Create and update*. The import contains no organisation units: assign the program to your facilities afterwards in the Maintenance app.
2. **Install the app.** Either install *CLEAR+ Readiness* from the App Hub (App Management) once it is approved, or upload `release/clearplus-app-1.2.0.zip` in App Management.
3. **Load the configuration.** Open CLEAR+ Readiness → Settings → *Upload config* and choose `metadata/clearplus_config.json`. You can also PUT it to `/api/dataStore/clearplus/config`.
4. **Optional: AI provider.** In Settings → AI provider, choose the provider and model and enter the key. The app creates a DHIS2 route with a 60-second timeout.
5. **Data entry.** Facilities enter assessments in the Capture app, under the program *CLEAR+ Facility Climate and Emergency Readiness Assessment*.

## Languages

| What | Where it lives | Who edits it, and how |
|---|---|---|
| Questions, options, form sections | DHIS2 metadata translations (`fr`, `ar`) | Maintenance or Translations app |
| Item wording in reports | Same DHIS2 translations, read by the app | Same as above |
| App interface and report text | Built-in dictionary, plus dataStore overrides `clearplus/i18n-fr` and `clearplus/i18n-ar` | CLEAR+ app → Settings → Edit interface translations |

- **Data collectors:** they see the form in their language when their DHIS2 database language is set to French or Arabic.
- **App and reports:** these follow each user's interface language. The selector in the app's top bar overrides it.

## Changing the questionnaire

```bash
# 1. edit generator/master.py (never reuse or renumber an item ID)
# 2. add the French and Arabic wording to generator/i18n/items_*.py
# 3. optional: keep translations edited on the server
#    (app Settings → "Download questionnaire translations" → save as generator/i18n/dhis2_overrides.json)
python generator/build.py out          # writes out/clearplus_metadata.json and out/clearplus_config.json
python generator/i18n/extract.py && python generator/i18n/make_ui.py   # only after app text changes
```

Then import the new metadata and upload the new config in the app's Settings. Item UIDs are derived from item codes, so existing data stays linked.


## Notes

- The data shown on the Djibouti demo server and in the screenshots are dummy data, created only to demonstrate the app. Delete the 8 test assessments (comment “TEST DATA”) before any pilot.

- The French and Arabic translations need review by native speakers before country use.
- AI-generated recommendations are drafts that require technical review. Only computed summaries are sent to the AI provider; respondent names are never sent.

Developed by WHO EMRO (Information Systems and Digital Health).

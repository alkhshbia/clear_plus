# CLEAR+ on DHIS2 — implementation guide (pilot, Djibouti demo)

Server: https://play.hispmena.org/djibouti (DHIS2 2.43.1) · Questionnaire version 1.0.0-pilot · App version 1.2.1 (English, French, Arabic)

## What is installed

| Object | Detail |
| --- | --- |
| Program | CLEAR+ Facility Climate and Emergency Readiness Assessment (event program, code `CLEAR_PLUS`, UID `XRqgom1ambU`), assigned to the 78 level-4 health facilities |
| Form | 1 stage, 42 sections in module order; 286 data elements (`CLEAR_*`): 207 rated items and 79 context fields |
| Option sets | 32 (`CLEAR_*`), including the rating scale High / Medium / Low / Don't know / Not applicable |
| Program rules | Hide hospital-only items for primary care, primary-care-only items for hospitals, inpatient items when there are no inpatient services, radiation items when there is no radiology |
| dataStore | `clearplus/config` (questionnaire, tags, scoring, red flags, recommendation templates) · `clearplus/templates` (custom report templates) · `clearplus/theme` and `clearplus/map-settings` (look and map) · `clearplus/ai-settings` (provider, model, language; no keys) · `clearplus/ai-notes` (saved AI text per scope) |
| App | CLEAR+ Readiness (`/apps/clearplus`): Reports (template × level × region/facility), Settings (map and look, AI provider, configuration) |
| Test data | 8 events on 2026-12-08 at Abaytou, Acina, Adaillou, Ali Addeh, Allailou, CMH Arta, As Eyla and Al Rahma, comment “TEST DATA … delete before pilot”. These are dummy data for demonstration only; they describe no real facility. |

## Access and user groups (v1.2.1)

| User group (code) | Who | Programme metadata | Assessments | App settings (dataStore) | AI route |
|---|---|---|---|---|---|
| CLEAR+ Administrators (`CLEARPLUS_ADMIN`) | National programme or DHIS2 administrators | Edit | Read and write | Read and write | Use and edit |
| CLEAR+ Data entry (`CLEARPLUS_DATA_ENTRY`) | Facility assessment teams | Read | Read and write | Read | None |
| CLEAR+ Viewers (`CLEARPLUS_VIEWER`) | Regional and national report users | Read | Read | Read | Use |
| Everyone else | | Read | None | None without access to the app | None |

- **Contact details:** assessments include respondents' names and contact details (`FAC_CONTACTS`). Anyone in one of the three groups can read them, within their organisation units, so keep membership limited.
- **User roles:** everyone who reads reports needs access to the CLEAR+ Readiness app in their role. Data entry users who also read reports need it too.
- **Administrators need two things:** membership of `CLEARPLUS_ADMIN`, which lets them save, and the app authority `CLEARPLUS_ADMIN` in their role, which shows Settings. Users with `ALL` see Settings too. Setting up the AI provider also needs the DHIS2 authority to add routes.
- **Other users:** they can read and export reports and generate AI drafts if they can use the route, but cannot save templates, recommendations or settings.
- **How it is enforced:** the app reserves the `clearplus` dataStore namespace. Each key is public read-only and writable by `CLEARPLUS_ADMIN`. The AI route has no public access. Settings → **Access and security** checks this and can correct it.
- **Stored look settings** (map and theme) are validated when loaded and before saving, and escaped when shown.
- **Organisation unit levels** (Settings): choose which hierarchy levels are used as regions and sub-areas. The default is levels 2 and 3. Choose *None* if there is no level between regions and facilities.
- **Loading:** at start-up the app loads the list of assessments (the 10,000 most recent at most, with a notice if there are more) and the answers of each facility's latest one. Older answers and map data load when needed.
- **DHIS2 2.41:** the app shows the standard DHIS2 header bar. From 2.42 the global shell provides it.

### Upgrading a server from 1.2.0

1. Import `metadata/clearplus_user_groups.json` **once**, with the strategy *Create*. Importing it again with an update strategy would empty the groups. Then add users to the groups.
2. Import `metadata/clearplus_metadata.json` (dry run first, then *Create and update*). This replaces the old public access to assessments. The file holds no organisation units, so the import can clear the facilities assigned to the programme: note them first and assign them again afterwards if needed. It also replaces translations edited on the server, unless you regenerate the file with them first.
3. Install `release/clearplus-app-1.2.1.zip`, and add the authority `CLEARPLUS_ADMIN` to the administrators' user role.
4. Open Settings → **Access and security** and press **Apply access settings**. This corrects the saved settings and the AI route left by version 1.2.0. Then use **Test connection** to confirm that the AI provider still works.

## Reports and export (v1.1)

| Template | Audience | Level | Main content |
| --- | --- | --- | --- |
| Policy brief | Policy makers | National or region | Key findings, headline numbers, map, readiness bands, module scores, hazards, red flags, investment, national requests, area scorecard, AI note |
| Climate and hazard briefing | Policy makers | National or region | Heat and flood readiness maps, hazard table, WHO components, WASH, energy and emissions |
| Operational improvement plan | Operational | National or region | Facility ranking, frequent gaps, red flags by facility, common actions, WASH, indicators, data quality |
| Province / region review | Province | Region | Map zoomed to the region with sub-area borders, sub-area scorecard, facility ranking, gaps, red flags, requests to national level |
| Facility report (full) | Facility | Facility | Summary, module and component scores, red flags, hazard readiness, map, indicators, full action plan |
| Facility action plan (short) | Facility | Facility | Summary, red flags, top 25 actions with Responsible and Due columns |
| Full technical report | Technical | National or region | All aggregate blocks plus methodology |

- **Templates** button: copy a built-in template, then add, remove, reorder and configure its blocks: width (full/half), page break, title, map metric (overall, module or hazard readiness), number of rows, action horizon and request level. Templates are saved in DHIS2 for all users, and can be exported and imported as JSON.
- **Export**: PDF or Word for the current report, or a booklet (national plus each region for aggregate templates; every facility for facility templates). In Word, tables are native and editable, maps and charts are images, and half-width blocks (for example two maps) sit side by side.
- **Full report · national + regions…** (Export menu): one document with a cover and contents, the national report, one part per region (choose a template for each level), and an optional annex of facility reports. Each part starts on a new page; in Word each part is its own section with a Heading 1 title, so the Word navigation pane and table of contents work.
- **AI recommendations in exports**: any report automatically ends with the AI recommendations saved for its level, even if the template has no AI block. An unsaved draft in the AI panel is also included and labelled “Unsaved draft”. Custom templates can switch this off in the template editor.
- **Map and look** (Settings): basemap (Esri light grey by default; Esri streets, satellite or topographic; OpenStreetMap; no basemap; or a custom tile URL), border colour and width, sub-area borders, area shading by score, facility point size, labels and unassessed facilities. Report look: organisation line, title, footer, colours, band colours and font. **Preview** shows the result before **Save for all users**.
- CARTO basemaps show a “key required” watermark on this server unless a CARTO key is used.
- **AI note**: generate recommendations under any report. The model is asked to answer in Markdown, and the app renders it as formatted text (headings, bold, bullet and numbered lists, tables, notes), with a **Preview** and an **Edit Markdown** tab. Press **Save to report** and the text appears, formatted, in the “AI-assisted recommendations” block, in the PDF, and in Word as real headings, bullets and tables. Raw HTML and non-web links in AI output are never executed.

## Languages: Arabic, French, English (v1.2)

Translations exist at three levels. DHIS2 users can edit all of them without changing any code.

| What | Where it lives | How to edit |
|---|---|---|
| Questions, answer options, form sections, program name (Capture form) | DHIS2 metadata translations (locales `ar`, `fr`) on data elements, options, sections, program and stage | Maintenance app (Translate action on each object) or the Translations app |
| Item wording in reports (what good looks like, red flags, actions, hazard names, option labels) | The same DHIS2 metadata translations. The app reads them with `translate=true&locale=xx` | Same as above. One edit updates the form and the reports |
| App interface and report text (headings, labels, sentences, template names, modules, components, bands, recommendation templates) | Built-in dictionary (`i18n-data.js`), plus overrides in dataStore `clearplus/i18n-ar` and `clearplus/i18n-fr` | CLEAR+ app → Settings → Edit interface translations (search, edit, save for all users, import/export JSON) |

- **Choosing the language.** The app follows the user's DHIS2 interface language by default. The selector in the navigation row overrides it for that browser. Arabic switches the whole app and the exports to right-to-left.
- **Capture form language.** Data collectors see the Arabic or French form when their DHIS2 database language (`keyDbLocale`) is set to Arabic or French, in their profile settings.
- **Exports.** Word files in Arabic use right-to-left paragraphs and tables. In Arabic PDFs, the footer shows only the date and page number, because the PDF library cannot write Arabic text.
- **AI answers.** New recommendations are always written in the language the user is working in. Saved recommendations are kept separately for each language (dataStore `clearplus/ai-notes`: `national`, `national@ar`, `national@fr`, and so on). If a report is opened, or exported, in a language that has no saved version yet, the app translates the saved version for that session with the configured AI provider and labels it "machine-translated, not reviewed". An administrator can compare it with the original, correct it and press **Approve and save translation**; only then is it stored. Translations stored by version 1.2.0 also show as not reviewed until approved. When someone saves a new version in one language, the versions in the other languages are deleted, and they are translated again from the new text when next needed.
- **AI route time limit.** DHIS2 routes stop a call after 5 seconds by default, which is too short for AI answers. The app now creates the route with a 60-second limit (`responseTimeoutSeconds`). Do not edit the route with PATCH or PUT outside the app: doing so erases the stored API key.
- **Keeping DHIS2 edits when regenerating metadata.** Before re-running `build.py` after a questionnaire change, open Settings → *Download questionnaire translations* and save the file as `i18n/dhis2_overrides.json`. `build.py` merges it over the built-in translations (`i18n/meta_common.py`, `i18n/items_*.py`), so translations edited on the server are not overwritten. New or changed questions need a French and Arabic line in `i18n/items_*.py`. `build.py` reports any missing ones.
- **Rebuilding the interface dictionary.** `python i18n/extract.py && python i18n/make_ui.py` regenerates `app/i18n-data.js` from `i18n/ui_tr.py` and lists untranslated strings.

## How a questionnaire change works (no app rebuild)

1. Edit `master.py`: add, reword or retire items. Never reuse or renumber an ID; to remove an item, delete it from `ITEMS` and leave its data element in DHIS2 for history.
2. Run `python3 build.py out`. UIDs are derived from the item codes, so unchanged items keep the same UID and are updated in place.
3. Import `out/clearplus_metadata.json` with the Import/Export app (Metadata import, strategy *Create and update*, dry run first).
4. In the CLEAR+ app go to **Settings → Replace configuration** and upload `out/clearplus_config.json`. The previous version is saved to `clearplus/config-backup`.
5. The app flags any config item whose data element is missing on the server.

You can also override the recommendation text for a single item, with no code change: in the config, set `items[].recommendations.LOW`, `.MEDIUM` or `.DK`.

## AI recommendations

- **Settings → AI provider**: choose OpenAI, Anthropic Claude, DeepSeek, a local LLM (OpenAI-compatible: Ollama, LM Studio, vLLM) or any other OpenAI-compatible endpoint. Then enter the model name and the key, and save.
- The key is stored in a DHIS2 **route** (`clearplus-ai`). The server never returns it to browsers, and every call goes through `/api/routes/{id}/run`. This was tested on the demo server: the route forwarded a call to Anthropic and the stored key stayed hidden.
- For a local LLM, the DHIS2 server must be able to reach the model's URL. A `http://` or private address may need `route.remote_servers_allowed` in `dhis.conf`. The alternative is **Direct from browser** mode, which is allowed only for local models at an address on the same computer or a private network.
- What is sent to the AI is the computed summary only (scores, flags, hazards, top gaps, indicators), with no respondent names. Use “Show data sent” to inspect it. The output language is the interface language.

## Scoring rules (from the config)

- High = 2, Medium = 1, Low = 0, Don't know = 0. Not applicable and blank answers are excluded.
- Score = points ÷ (2 × answered applicable items).
- Bands: below 40% Low readiness, 40–69% Developing, 70% and above Good readiness.
- Data confidence = 1 − share of Don't know answers. Below 80%, the score is marked provisional.
- Hazard readiness = score of the items tagged to that hazard group plus the all-hazard core items. Priority = likelihood × impact × (1 − readiness).
- A Low answer on any of the 19 red-flag items raises a red flag. Three derived flags are added: no water supply, unimproved water source without treatment, and open defecation.

## Before the pilot

- [ ] Technical review of `CLEAR_plus_master_v1.0.xlsx`: wording, red-flag list, hazard tags, cost and owner levels
- [ ] Enrich the Low and Medium descriptors per item (currently the High target plus a generic scale)
- [ ] Delete the 8 test events
- [ ] Set the national grid emission factor (Settings) to get Scope 2 estimates
- [ ] Configure the AI provider and test it
- [ ] Have native speakers review the French and Arabic questionnaire translations (Translations app) and interface translations (app Settings)

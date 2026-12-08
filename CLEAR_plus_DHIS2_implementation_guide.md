# CLEAR+ on DHIS2 — implementation guide (pilot, Djibouti demo)

Server: https://play.hispmena.org/djibouti (DHIS2 2.43.1) · Questionnaire version 1.0.0-pilot · App version 1.0.1

## What is installed

| Object | Detail |
| --- | --- |
| Program | CLEAR+ Facility Climate and Emergency Readiness Assessment (event program, code `CLEAR_PLUS`, UID `XRqgom1ambU`), assigned to the 78 level-4 health facilities |
| Form | 1 stage, 42 sections in module order; 286 data elements (`CLEAR_*`): 207 rated items and 79 context fields |
| Option sets | 32 (`CLEAR_*`), including the rating scale High / Medium / Low / Don't know / Not applicable |
| Program rules | Hide hospital-only items for primary care, primary-care-only items for hospitals, inpatient items when there are no inpatient services, radiation items when there is no radiology |
| dataStore | `clearplus/config` (questionnaire, tags, scoring, red flags, recommendation templates) · `clearplus/ai-settings` (provider, model, language; no keys) |
| App | CLEAR+ Readiness (`/apps/clearplus`): national dashboard, facility report, settings |
| Test data | 8 events on 2026-12-08 at Abaytou, Acina, Adaillou, Ali Addeh, Allailou, CMH Arta, As Eyla and Al Rahma, comment “TEST DATA … delete before pilot” |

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
- For a local LLM, the DHIS2 server must be able to reach the model's URL. A `http://` or private address may need `route.remote_servers_allowed` in `dhis.conf`. The alternative is **Direct from browser** mode, which is allowed only for local models.
- What is sent to the AI is the computed summary only (scores, flags, hazards, top gaps, indicators), with no respondent names. Use “Show data sent” to inspect it. The output language can be English, Arabic or French.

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
- [ ] Add Arabic and French translations of the data elements, options and sections (DHIS2 translations); app UI strings are next

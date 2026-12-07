# Generative AI chat use log

_Declaration of Use for the SmartBed G-CA3 submission. Rows 1 to 19 are from the G-CA2 log (a copy is in `G-CA2/AI_Chat_Log.md`). Rows 20 onwards are new for G-CA3._

## Declaration

I used generative AI to help build SmartBed. That covers the React dashboard, the revised database schema, the FastAPI rewrite of the backend, the MQTT link (including TLS), the Raspberry Pi script, the frontend sign-in, the deployment files, the README and the architecture diagram. For G-CA3 it also covers the weekly sleep report, the clearer sensor readings (including light as a percentage), random pairing codes, the updated architecture diagram and help planning the presentation and screencast.

| | |
|---|---|
| **AI system** | Claude (model: Claude Opus 5.5) by Anthropic, used through claude.ai, <https://claude.ai> |
| **Dates** | 30 October to 7 December 2026 |
| **Purpose** | Building the React dashboard; rewriting the backend from Flask to FastAPI, with accounts, linking the Pi to a bed, MQTT pub-sub, simulated beds, frontend login and cloud deployment; securing MQTT with TLS; adding the weekly sleep report and clearer sensor readings; replacing fixed pairing codes with random ones; writing the README and architecture diagram; planning the presentation and screencast |
| **How the output was used** | Claude wrote the generated code, which I reviewed. Files from the FastAPI rewrite onwards say so in their first line. |

**How it was checked:** before handing the code over, Claude ran the automated backend tests and the frontend tests. It also ran the MQTT link end to end against a local broker, and the full Docker stack in a test environment. I reviewed every line change, committed it if it also appeared to be logically correct. Tests will be continuously done regardless of initial reviews to confirm ongoing integration. The deployment and MQTT TLS were then tested on the real AWS server, including a reading published as the Pi over port 8883. For G-CA3, the frontend tests (22 passing) and the production build were run before each change was handed over, and I deployed each release to the AWS server by hand and checked it on the live site.

## Prompt log

All times are Irish time (GMT). Each prompt is a short summary of what I asked, not my exact words. Only prompts that led to significant changes in the project are listed; questions and explanations with no code change are left out.

| # | Date, time | My prompt (summarised) | What Claude did |
|---|---|---|---|
| 1 | 30 Oct, 04:05 | Build the frontend in React from the existing backend and wireframes, with a more unique look than the AI-generated wireframes. Check whether a database exists and, if not, use the provided schema, critiquing it against the sensors. | **Wrote the code**: the React/Vite dashboard (`frontend/`: Tonight, Sleep, Alarms and Settings pages, dark and light themes), a revised PostgreSQL schema and demo data (`database/schema.sql`, `seed_demo.sql`) with a schema review, and Flask backend additions (sleep history endpoint, timezone fix, `seed_demo.py`, `simulate.py`, `.env.example`). Added frontend tests. |
| 2 | 30 Oct, 17:13 | Settings changes do not show up on the dashboard. | Changed the Flask backend to work out the heater and light warning from the current settings on every request, not only when a reading arrives. Added a test and a "Last known bed status" header for old data. |
| 3 | 30 Oct, 17:17 | Explain what the target temperature changes, since the dashboard only shows the comfortable range. | Explained the difference and updated the dashboard's temperature card to show both the heater target and the alert range. |
| 4 | 30 Oct, 17:19 | Review the code for issues and redesign the dashboard. | Fixed bugs (alarms only ringing for one minute, a mostly empty 8-hour chart, readings sorted by insert order, wrong "next alarm", lost thermostat clicks, empty number fields saving 0). Redesigned the look (`frontend/src/styles.css`, fonts, favicon). Added backend and frontend tests. |
| 5 | 30 Oct, 17:37 | Make the frontend tracked in git and check everything is ready to commit. | Added a root `.gitignore`, tightened `frontend/.gitignore`, staged the files and ran the tests and build. |
| 6 | 6 Nov, 07:20 | Restore the files lost after a rebase, then replace the original commits with my new ones while keeping the teammates' hardware commits. | Restored the files from git history and rebuilt `main` with my commits followed by the teammates' hardware commits. I ran the force push myself. |
| 7 | 7 Nov, 21:14 | Make the dashboard look less AI-generated. | Changed duration text to words so it never shows "0m" (`frontend/src/lib/time.js`), and gave the most important figures and urgent alerts more weight on the Now page. Added tests. |
| 8 | 8 Nov, 22:24 | Make the temperature range clearer and show more clearly when a reading is stale. | Reworded the temperature as a preferred range with the heater target shown separately. When the last reading is over 5 minutes old, the headline switches to past tense with a "Not live" tag (`frontend/src/lib/conditions.js`, `pages/Tonight.jsx`, `pages/Settings.jsx`). Added tests. |
| 9 | 9 Nov, 03:02 to 10 Nov, 07:33 | Teach me step by step how to rewrite the backend in FastAPI, with accounts, a Pi linked to a bed, and simulated data for the other beds. | Explained each step with example code and documentation links, and reviewed my code. I wrote Steps 1 and 2 (models, login, pairing codes) and part of Step 3a myself from these examples. |
| 10 | 9 Nov, 11:37 | The simulated temperature keeps falling even with the heater set to 30°C. | Made the old Flask simulator (`backend/simulate.py`) react to the heater: the temperature rises while the heater is on and cools slowly while it is off. Added `pytest.ini` and a heater test. |
| 11 | 10 Nov, 19:52 | Check the work against the assignment and group requirements, list what remains, then write the next steps so I can reference them. | **Wrote the code**: bed routes, MQTT bridge, simulator, Pi script, frontend sign-in, deployment files, 9 tests and a guide. At my request (20:47) it moved the code from a reference folder into the real project folders. |
| 12 | 10 Nov, 21:54 | Create the Declaration of Use and an appendix. | Listed the requirements of DKIT's Declaration of Use. Drafted the declaration as a document. |
| 13 | 10 Nov, 22:07 | Provide it as a Markdown file instead. | Turned the document into `chat_use_log.md`, the first version of this log. |
| 14 | 11 Nov, 02:48 | Review the FastAPI code, test it and say what is left to do. | Tested the whole system locally. Fixed pairing codes failing on letter case (`app/routers/beds.py`, with a test), made "Bed online" show only when a recent reading exists (`frontend/src/App.jsx`), updated `frontend/.env.example` and added `*.db` to `.gitignore`. |
| 15 | 13 Nov, 09:22 | Compare `main` with `gca2-iot` and make them work together so the server only needs a pull to deploy. | Merged the branches. Combined the teammate's FSR402 and DHT22 loop with MQTT publishing in `hardware/main.py`, set Mosquitto to port 1883 with password login and the device ACL, built the frontend inside the Caddy image (`deploy/Caddy.Dockerfile`), fixed the Mosquitto password file permissions and updated `deploy/README.md` and `.gitignore`. Tested the full stack in Docker. |
| 16 | 13 Nov, 14:10 | The Pi script fails on the hardware after the merge. | Made `hardware/main.py` keep reading the sensors when the broker, LED or buzzer is unavailable, use pigpio for the LED and buzzer, and print every reading again. |
| 17 | 14 Nov, 09:33 | Draw the system's architecture diagram. | Created `docs/smartbed-architecture.mmd` and `docs/smartbed-architecture.png`. |
| 18 | 14 Nov, 09:41 | Add TLS to MQTT. | Added a TLS listener on port 8883 using the server's existing Let's Encrypt certificate (`deploy/docker-compose.yml`, `deploy/mosquitto/mosquitto.conf`, new `deploy/mosquitto/start.sh`, `deploy/README.md`) and set the Pi's `hardware/.env.example` to 8883 with TLS on. Tested in Docker. |
| 19 | 14 Nov, 12:37 | Write the README, and update the AI chat log with simplified summaries of the prompts that led to significant code changes. | Wrote `README.md`, updated the architecture diagram source to show TLS on 8883, and wrote this log. |
| 20 | 19 Nov, 15:11 | Implement the weekly sleep report from our sprint task (sent as a screenshot). | **Wrote the code**: a Weekly report tab under Nights comparing this week with the week before, with a headline, averages, a "Worth a look" list, a bar per night and a print layout (new `frontend/src/pages/WeekReport.jsx`, `src/lib/report.js`, `report.test.js`; edits to `App.jsx`, `Sleep.jsx`, `styles.css`). Added average humidity to the nightly summary (`backend-fastapi/app/logic.py`, with a test) and a `--days` option to `seed.py`. |
| 21 | 19 Nov, 15:49 | Remove the light sensor (LDR) from the frontend. | Removed the Light reading, its warning and its Settings slider (`Tonight.jsx`, `conditions.js`, `Settings.jsx`, `styles.css`) and updated the tests. The team later decided to keep the LDR, and I re-added it myself on 30 Nov. |
| 22 | 1 Dec, 00:44 | Look at my LDR re-add and the temperature, humidity and light boxes, which are not clear for a normal user (light shows a raw 0 to 1023 value), and tell me what needs doing. Then (01:45) go ahead. | Fixed bugs in my re-add (a Settings crash, the light slider not saving, an outdated test). Showed light as a percentage of full brightness on the dashboard and in Settings (`conditions.js`). Added a status word under each reading, centred the three boxes and used °C everywhere (`Tonight.jsx`, `styles.css`). Updated the tests (22 passing). |
| 23 | 1 Dec, 05:53 | The mini charts tell the user nothing. | Added a scale, start and "now" times, a dot on the latest value, the low and high for the last 8 hours, and the preferred range or alert line on each chart (`components/charts.jsx`, `Tonight.jsx`, `styles.css`). |
| 24 | 1 Dec, 05:56 | The colours should follow Universal Design: orange looks like a warning next to the green used elsewhere. | Gave all three charts the same neutral colour, so orange only means a real warning. Added a ✓ or ⚠ symbol to every status word so colour is never the only cue. |
| 25 | 1 Dec, 05:59 | Merge the branch into main. | Committed the work on `fix/value-reading-clarity` and fast-forwarded local `main` to it. I pushed it myself, and it was merged through PR #3. |
| 26 | 1 Dec, 06:03 | Make every update to main redeploy the server automatically. | Wrote a GitHub Actions workflow (`.github/workflows/deploy.yml`). It was **not used**: it needs server secrets we did not add, so it was never committed and I deploy by hand instead. |
| 27 | 6 Dec, 00:59 | Make a presentation script and slides covering what each of us did, with full wording for my part, without naming the speaker. | Wrote the 3-slide deck (`docs/Powerpoints/SmartBed_Slides.pptx`) and a presentation script. No project code changed. |
| 28 | 6 Dec, 07:16 | Change the pairing codes and update the architecture diagram. | Made `seed.py` give each bed a random pairing code instead of fixed ones, removed the real code from the claim box placeholder (`frontend/src/components/ClaimBed.jsx`), and updated `deploy/README.md` and a comment in `app/routers/beds.py`. Updated `docs/Architecture/smartbed-architecture.mmd` for G-CA3 (current pages, weekly report, data at rest) and re-rendered the PNG. Gave me the SQL to change the codes on the live server, which I ran myself. |
| 29 | 7 Dec, 21:23 | Write a script for my part of the IoT screencast. | Wrote a spoken script with on-screen actions covering the architecture, security in transit and at rest, and known issues, after checking it against the repo and the brief. I recorded the screencast myself. No project code changed. |
| 30 | 7 Dec, 22:23 | Update the AI chat log in the same style as last time. | Added rows 20 to 30 and updated the declaration and file tables for G-CA3. |

## Which files came from the AI

Files from the FastAPI rewrite onwards say so in their first line.

| Area | Written by Claude | Partly written by Claude | Written by me / the team |
|---|---|---|---|
| `backend-fastapi/` | `app/mqtt.py`, `app/fake.py`, `app/routers/readings.py`, `settings.py`, `alarms.py`, `device.py`, `simulate.py`, `tests/`, `Dockerfile`, `.env.example` | `app/__init__.py`, `app/schemas.py`, `app/ingest.py`, `app/main.py`, `app/routers/beds.py`, `seed.py` (random pairing codes added for G-CA3), `requirements.txt`, `app/logic.py` (average humidity added for G-CA3) | `app/models.py`, `app/auth.py`, `app/database.py`, `app/routers/auth.py`, and the original `app/logic.py` (copied from the old team backend) |
| `frontend/` | the dashboard (pages, components, `lib/`, `styles.css`, tests), first built on 30 Oct and later edited by me; `src/Gate.jsx`, `src/lib/Session.jsx`, `src/pages/Login.jsx`, `src/components/ClaimBed.jsx`; for G-CA3, `src/pages/WeekReport.jsx`, `src/lib/report.js`, `src/lib/report.test.js` | `src/lib/api.js`, `src/lib/BedData.jsx`, `src/lib/care.js`, `src/App.jsx`, `src/main.jsx`, `src/pages/Settings.jsx`, `src/pages/NoData.jsx`, `vite.config.js`; for G-CA3, `src/lib/conditions.js`, `src/pages/Tonight.jsx`, `src/components/charts.jsx` (my LDR re-add, fixed and extended by Claude) | my later edits to the generated files, and the LDR re-add on 30 Nov |
| `database/` | `schema.sql`, `seed_demo.sql` (revised from the team's schema) | | the original schema in `docs/sql/` |
| `hardware/` | `actuators/leds.py`, `.env.example` | `main.py` (the teammate's sensor loop with MQTT added by Claude), `actuators/buzzer.py` (later changed by Adrian), `requirements.txt` | `sensors/` (by the team) |
| `deploy/` | all files | | |
| `docs/` | `Architecture/smartbed-architecture.mmd`, `Architecture/smartbed-architecture.png`, `Powerpoints/SmartBed_Slides.pptx` | | the team's other documents and decks |
| Root | `README.md`, this log | `.gitignore` | |

## Reference (Cite Them Right Harvard)

**Reference list:** Anthropic (2026) *Claude Opus 5.5 response to Aleksy C*, 30 October to 7 December.

**In text:** The dashboard, weekly sleep report, MQTT bridge, simulated beds and deployment files were generated with Claude and then reviewed by the author (Anthropic, 2026).

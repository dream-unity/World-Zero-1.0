# Zero World 1.0

An experience journal and practice tool for turning everyday situations into revisable lessons. This is a standalone, dependency-free application. The six views work together.

1. **Return** to an open starting point. Capture a moment, take a pause or consider a daily prompt.
2. **Experiences** holds your original account. Separate observation, feeling, inference, imagination, desire and uncertainty. Trace each relationship before and after an experience, then choose how to relate to it next.
3. **Wisdom** holds editable lessons with a cue, a possible response and a condition that could change it. Link more than one source if appropriate. Choose a question, respond and reveal the lesson. Check real-world use independently.
4. **Worlds** has six themes and eighteen fictional pairs. Decide twice, changing a single detail. Compare readings, practise transfer and optionally keep an edited lesson.
5. **Architecture** connects entries that share a named relationship. Inspect sources and compare another experience to test whether a principle transfers.
6. **Generate** turns a lesson or independent idea into a concrete if–then intention. Check in on a chosen date or when the opportunity occurs. The app shows due check-ins when opened.

## What gets repeated

The original experience is available on demand. The scheduled question presents a cue and a changing task, leaving the personal account out of the review by default. Ten prompt types cover recall, reconstruction, differentiation, counterfactual thinking, perspective, contradiction, transfer, simulation, generation and release.

Recall intervals use calendar days in local time. New lessons are due immediately. Good advances one interval and Easy advances two through 1, 3, 7, 14, 30, 90 and 180 days. Hard steps back and Again schedules tomorrow. Early successful reviews keep the scheduled date. This is a transparent experimental schedule, with no claim of equivalence to FSRS or a validated measure of wisdom.

Real-world check-ins record self-reported recognition and application separately. No opportunity leaves integration and recall intact. A level below 2 or a counterexample brings a lesson back today. Retrospective or in-the-moment recognition shortens a distant review to tomorrow. Material revisions keep previous versions and restart practice. Archived lessons leave the queue.

## Data and trust

- The route is unlisted and public. There is no account, password gate, telemetry, cloud sync or remote inference endpoint. Never check a real journal into the repository.
- The working journal and current experience draft use this browser's local storage under `zw.life.1`. They are readable to this browser profile and scripts on the same origin. Private browsing, storage limits and clearing data can affect persistence. Export backups from Settings before changing browser, clearing storage or switching device. A protected export encrypts only that file. Keep the passphrase separately. Restoring replaces this journal after confirmation.
- The local guide suggests excerpts and questions with rules. Review them before saving. The additional language-model button appears only on supported browsers with an available or downloadable on-device model. No private key or server is required. A model download may be large. Dictation uses the system's speech recognition when available and may process audio through the browser vendor. Text entry works independently.
- The service worker is scoped to this directory and caches a fixed list of public assets. After a successful first installation the app can reopen offline. Practice drafts in Worlds last only for the current page session.

## Run and test

Serve the project directory over HTTPS or localhost. From a machine with Python 3 and Node 20 or later, run `npm start` and open http://127.0.0.1:4173/. Run `npm test` for the Node test suite. There is no package installation or bundler required for the app.

The optional `python3 smoke.py` integration check requires Python Playwright and Chromium. Set CHROMIUM_PATH to a local Chromium binary if necessary. It serves the release under its real subpath on an ephemeral loopback port and uses isolated contexts. It checks small and large screens, practice, check-ins, drafts, source linking, the map, practice worlds, backup restoration and offline navigation.

## Release

The site repository mounts the tested `web-release` commit at `zero-world-1.0` through its existing submodule workflow. Keep the entry out of homepage navigation. Use relative asset URLs. For a new release, update the shell version in `sw.js`, verify the asset list, test, then advance the release branch to the tested commit. Close earlier app tabs to allow a waiting worker to activate.

# Zero World 1.0

A browser-based deck for revisiting decisions and ideas from conversations. It runs without a build step or an account.

## Bring a conversation into your deck

1. Open [Converse](https://philosophyofintelligence.life/zero-world-1.0/#converse). Copy the extraction prompt into a ChatGPT conversation you have already had. It asks for zero to three distinct cards, using only experiences and words supported by that conversation.
2. Copy the reply or download its JSON file. In [Distil](https://philosophyofintelligence.life/zero-world-1.0/#distil), use **Paste** or **Open file**. You can also paste manually, drag a file onto the box, or use a single sentence. When the clipboard API is unavailable, use the standard paste menu on your device.
3. Try, edit and select the proposals. Saving adds the selected cards to your deck. A repeated lesson is marked as a duplicate. To change an existing card, import one proposal and select that card under **Save as**. Compare the changes first. An approved revision keeps earlier versions, reviews, links and any voice note.
4. Open Return to begin. Try [The walk home](https://philosophyofintelligence.life/zero-world-1.0/#walk-home) or [choose examples](https://philosophyofintelligence.life/zero-world-1.0/#examples) without saving anything.

The app cannot read a ChatGPT account. Interpretation happens in the conversation. For a raw excerpt, the local line picker uses word patterns, so check the speaker and context. Some browsers also expose an optional device model to propose a short draft. Model downloads may be large. A debate prompt includes selected card text and, when chosen after a review, the response you can inspect before copying. You control what you paste.

## What returns

The first review is due immediately. On a typical first cycle, encounters fall on days 1, 3, 7, 14, 30 and 90. The six stages cover the original feeling or question, genuine opposition, a reversed outcome, transfer to a different context, a real choice and a conversation with your earlier self. Days are calculated in the device’s calendar. Late reviews preserve the next gap. Early practice leaves the due date alone unless you change your mind.

An opening choice can lead to its own question, a further change of perspective and a personal decision. Answer silently or write anything you want to revisit. The lesson, earlier answers and questions responding to your last reflection appear after turning the card. Leave a practice without recording it at any time before saving. Example previews are unscheduled. Keeping a fictional example saves its card text only.

- Remembering, feeling, recognising and acting prompt different follow-ups. Only reported recognition and action create real-life check-ins. No opportunity at the application stage leaves the stage intact and moves a due check-in three days ahead.
- A changed understanding brings maturation forward to tomorrow. Disagreement brings opposition forward to tomorrow. You can immediately debate, revise or archive either card. A revision restarts the six encounters.
- At maturation, remembering alone schedules opposition in seven days, feeling schedules transfer in fourteen, recognising schedules application in thirty and acting schedules maturation in ninety. This is an experimental schedule. There is no wisdom score.
- Older lessons enter the new cycle on their existing due dates. Experience journals, fictional Worlds, the relationship map and intentions are under More. Existing review history remains readable.

## Exchange format

```json
{
  "format": "zero-world/cards-1",
  "cards": [
    {
      "title": "The unfinished sketch",
      "scene": "Imagine your sketchbook is an hour away from being seen by anyone.",
      "question": "Which line would you draw if it stayed private?",
      "branches": [
        {"choice": "The difficult one.", "question": "What about it interests you?"}
      ],
      "lesson": "I can make time for work I find interesting even when the result may stay private."
    }
  ]
}
```

Only `lesson` is required. Optional strings include `title`, `scene`, `question`, `followup`, `personal`, `objection`, `reversal`, `transfer`, `application`, `maturation`, `zero`, `one`, `quote` and `source`. Supply up to six `branches` as choice/question pairs. Keep quotes verbatim. Each import accepts up to 30 cards and 512 Ki UTF-16 code units. See `transfer.js` for field limits, the extraction prompt and supported Markdown labels. Single-card export includes the text and questions only. Exchange data cannot set schedules, IDs, recordings or history.

## Storage

The route is public and unlisted. No journal data belongs in the repository. The browser stores the working journal in `zw.life.1` on the site's origin. Anyone using the same browser profile or scripts on the origin may be able to read that data. There is no cloud synchronisation or remote inference endpoint. Use the same device, browser and host when returning. Private browsing, clearing storage and browser limits can affect persistence.

Record up to 15 seconds and 200 KB per card when supported. The browser plays saved audio locally. Storage may fill after a number of recordings. Settings includes plain or passphrase-protected backups with voice notes and review history. Only the protected export file is encrypted. Keep the passphrase separately. Restoring a backup replaces this journal after confirmation. Experience dictation can use the browser vendor’s speech service. New imports and unfinished reviews are held in memory until saved.

## Development and publication

Serve over HTTPS or localhost with Node 20 or newer and Python 3. Use `npm start` for a local preview and `npm test` for the Node suite. Optional browser tests require Python Playwright and Chromium. Set `CHROMIUM_PATH` when using an external Chromium binary. Run `python3 smoke.py` and `python3 exchange_smoke.py`. They use isolated browser contexts and a loopback server under the actual app subpath.

The parent website mounts the tested `web-release` commit as the `zero-world-1.0` submodule. Keep it out of homepage navigation. Use relative URLs. Update the offline asset manifest and version in `sw.js` when releasing changes. The scoped worker caches only public assets. Close older app tabs to let a pending update activate.

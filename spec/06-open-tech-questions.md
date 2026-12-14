# 06 - Open Tech Questions

None of these block phase 1. The recommended answer is what the build uses unless you change it.

| # | Question | Options | Recommended | Blocks task |
|---|---|---|---|---|
| 1 | Local DB if `dynalite` won't install or run on a machine | a) dynalite in memory · b) in-memory repo implementation (data resets, different code path) · c) DynamoDB Local `.jar` (needs Java) | a; if it fails in T1.1, fall back to c and note it in README | T1.1 |
| 2 | Content of the seeded "Welcome" doc | a) Short guide to the app's features · b) Lorem ipsum | a (it doubles as a reviewer guide) | T1.2 |
| 3 | Session length | a) 12 h JWT · b) 7 days | a | T1.2 |
| 4 | Close a removed user's live socket at once | a) Yes, best effort in `DELETE /shares` · b) Only refuse on next connect | a (small; cut first if short on time) | T3.1 |
| 5 | Compaction trigger | a) ≥ 100 rows or last disconnect · b) Only on last disconnect | a | T3.1 |
| 6 | Amplify custom domain | a) Default `amplifyapp.com` URL · b) Own domain | a (free, no setup) | – |
| 7 | Playwright target for the E2E test | a) Local dev servers · b) Live URL | a (repeatable); one manual run on live in the final check | T4.1 |
| 8 | Live-editing cut point | a) If phase 2 isn't deployed by ~3 h, skip phase 3 · b) Always try phase 3 | a (from requirements) | T3.1 |

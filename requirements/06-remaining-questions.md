# 06 – Remaining Questions

Small open points. None of them block the build. A suggested default is marked ✅.

## Q1 – Local DynamoDB without Docker
Which light local database should `npm run dev` use?
- [x] ✅ `dynalite` (pure-Node copy of DynamoDB; same code path as AWS)
- [ ] In-memory store behind a repository interface (simplest; data resets on restart; different code path)
- [ ] DynamoDB Local `.jar` (needs Java installed)

## Q2 – Seed reset on the live demo
Reviewers will change the sample data. Should it reset?
- [x] ✅ No automatic reset; README explains how to re-run the seed
- [ ] Reset every night (scheduled job)
- [ ] "Reset demo" button in the app

## Q3 – Revoking access during a live session
When the owner removes someone who has the doc open right now:
- [x] ✅ Their next save or reconnect is refused (simple, always done)
- [ ] Also close their socket at once and show "Your access was removed" (nice-to-have)

## Q4 – AWS account and region
- [ ] Which AWS account and region will host it (e.g. `ap-south-1` Mumbai or `us-east-1`)?
- [ ] Is the AWS CLI + SAM CLI already installed and logged in on your machine?

## Q5 – Source code delivery
- [x] ✅ Public GitHub repo link + zip of the code in the Drive folder
- [ ] Zip only

## Q6 – Video tool
- [x] ✅ Loom (unlisted)
- [ ] Unlisted YouTube

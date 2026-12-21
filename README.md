# Account Fit Scorer

An explainable account fit score. Every point traces back to a value, the quality of the evidence behind it and a weight, and an account with too little evidence stays unranked instead of being marked a poor fit.

This is the engine behind the [Account Fit Scorer](https://jonathanpward.com/lab/fit-scorer/) in my Lab. Try it there first; this repository is for anyone who wants to see how it works or build their own.

## What it does

A fictional software company, Aster Systems, scores twelve fictional accounts against its ideal customer profile. The profile has seven weighted criteria, such as operation type, number of sites and current system, each scored by category or numeric band.

The design choices are the point:

- **Explainable.** Each account's score breaks down into one line per criterion: the value, how it was sourced (verified, reported or inferred) and the points it contributed.
- **Unknown is not zero.** A criterion with no evidence isn't counted. When too little of the profile is known, the account isn't ranked. It shows the range it could land in and what to research next.
- **Confidence is visible.** Every score carries a confidence level based on how much of the profile is backed by verified, reported or inferred evidence.
- **Fit and timing stay apart.** Engagement, intent and qualification sit beside the fit score and never change it. They decide the next step, not the ranking.
- **Assumptions can be tested.** Presets change one assumption at a time (size first, switching readiness, strict evidence) so you can see which rankings move and which hold.
- **The current target list gets questioned.** The ranking is compared with the accounts a sales team already works, to surface strong-fit accounts that aren't on the list.

## Quick start

Requires Node.js 22.6 or later.

```bash
npm install
npm test        # 147 checks
npm run dev     # the demo at http://localhost:5173
```

## Use the engine

The engine is one file, [`src/scorer.ts`](src/scorer.ts), with no dependencies.

```ts
import { defaultModel, scoreAll, motionFor } from './src/scorer.ts';

const results = scoreAll(defaultModel());
for (const r of results.filter((x) => x.rank).sort((a, b) => a.rank! - b.rank!)) {
  console.log(r.rank, r.name, Math.round(r.score!), r.tier, motionFor(r));
}
// 1 Meridian Industrial · Industrial Systems 98 Strong fit Strategic
// 2 Civic Works · Municipal Partners Network 97 Strong fit Strategic
// 3 Verdant Biosystems · Genomics Research Centers 87 Strong fit Strategic
```

To use your own profile, replace the criteria, settings and accounts in `defaultModel()`. The model validates itself (`validateModel`), and the results export to CSV (`criteriaCSV`, `accountsCSV`, `resultsCSV`).

## How the score is calculated

For each criterion with a known value, the account earns the category's or band's points (0 to 100).

```
fit score   = Σ (points × weight) ÷ Σ weight of the known criteria
coverage    = Σ weight of the known criteria ÷ Σ all weights
confidence  = Σ (weight × evidence quality) ÷ Σ all weights    (verified 1, reported 0.7, inferred 0.4)
```

An account is ranked only when coverage reaches 70% (95% under strict evidence). Otherwise it stays unranked, with the lowest and highest score it could reach once the unknowns are filled in. Each criterion's line shows its share of the score. Tiers: strong fit from 75, moderate fit from 55.

## About the data

Everything here is fictional: the companies, accounts, criteria, weights, thresholds and evidence. It was written to teach the method, not taken from any real scoring model.

## More

- The live tool and its kit: [jonathanpward.com/lab/fit-scorer](https://jonathanpward.com/lab/fit-scorer/)
- A case study on building account scoring in practice: [Building a foundation for better decisions](https://jonathanpward.com/work/account-scoring/)
- The Fundamentals, my weekly newsletter on go-to-market systems: [on LinkedIn](https://www.linkedin.com/newsletters/7540825207964532736/)

## License

MIT. See [LICENSE](LICENSE).

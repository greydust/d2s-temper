# The Tempering Ledger

A static D2 Survivors calculator for filling one affix with every available temper using Temper, Clear and Undo. No dependencies or build step. Plans stay in browser localStorage.

## Run and test

Use Node.js 24 or newer:

```sh
npm run dev
npm test
```

Open http://127.0.0.1:4173. Opening index.html directly cannot load the catalogue.

## Calculator

Choose a unique, set or runeword item and equipment slot, or enter a rare item's eligible affix count. The calculator shows the number of eligible selection entries, maximum temper count, and expected Burning Essence cost to put the full cap on one affix. Every eligible entry is equally likely, so no affix or target selector is needed.

Item affixes are listed with Eligible / Not eligible markers. Names only are shown; base defense/damage and full-set bonuses are excluded; conditional item set bonuses are marked not eligible. Runewords include socketed-rune properties for the selected slot. Additional eligible base affixes can be entered for compatible runewords. Count actual temper selection entries, not skill levels. Equal all-resistance and all-attribute groups count as one entry. Grouping can vary with actual property rolls; the catalogue uses maximum property rolls at level 99.

Existing saved plans display recalculated costs for the current strategy.

## Current mechanics and calculation

Source: installed game **2026.1120.1**, `D:/D2 Survivors/resources/app.asar`. Inspected helpers RY (success chance), IY/WY (cap), JY (selection groups), aXe (stat increase), uXe (actions), and Q0 (action costs).

- Temper costs 1 Burning Essence. At n held tempers, success chance is 4/(4+n); failure changes no counts.
- A success picks uniformly among eligible selection entries.
- Clear an off-target success for 1 essence when it is the only held temper. Once a target hit is held, undo off-target successes for 3 essences to preserve the target hits.
- The normal cap is min(10, 2 * original eligible roll count). Repeated numeric properties merge into one selectable entry while retaining their original roll count for the cap.
- Numeric properties gain 40% of their original value per hit, rounded for integer values with a minimum gain of one. Skill levels gain one.
- Costs start from an untempered item and stop at the normal cap before Hellforge.

For L eligible entries and cap C, each retained target hit requires L successful tempers on average, with L-1 off-target successes. At n retained target hits, the expected cost of reaching n+1 is:

```text
L * (1 + n/4) + reset cost * (L - 1)
```

The reset cost is 1 at n=0 and 3 at each subsequent stage. Summing all stages gives:

```text
temper cost = L * (C + C*(C-1)/8)
clear cost  = L - 1
undo cost   = 3 * (C-1) * (L-1)
total       = temper cost + clear cost + undo cost
```

For example, 6 eligible affixes and a cap of 10 cost an expected 127.5 essences for Temper, 5 for Clear and 135 for Undo, for **267.5 total**.

Tests check the per-stage stochastic recurrence independently, known costs, cap handling, base eligibility and catalogue integrity.

## Refresh catalogue

```powershell
node scripts/extract-items.cjs "$env:APPDATA/D2 Survivors/d2" "D:/D2 Survivors/resources/app.asar"
```

The extractor reads the installation without modifying it or reading saves. It evaluates isolated installed property-roll, eligibility and base helpers. Minified helper names are build-specific; review after updates. The catalogue has 594 item/slot combinations: 368 unique, 127 set, 99 runeword variants. Eligible runeword base types are filtered by type hierarchy, allowed/excluded types and socket capacity.

## Publish

The repository is greydust/d2s-temper. The GitHub Pages workflow tests and deploys on pushes to main. Only static site files and data/items.json are deployed, without game bundles or development scripts. GitHub Pages must use GitHub Actions as the deployment source.

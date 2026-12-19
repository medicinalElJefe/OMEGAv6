# Learning from Atlas results

In SAI Lab choose **Learn from Atlas results**, select a goal, and rate the current zero-based Atlas address. The estimate is for the usefulness of that address for that goal. It cannot distinguish two tools used at the same address. No GPS, chat, files, or passive behavior are collected by this feature. Browser storage is shared by people using the same browser profile and origin. Changing devices does not copy ratings.

The browser retains up to 768 explicit ratings per goal. The four goals match Gateway Home. Desktop tool votes remain separate because a tool is not an Atlas address. Undo removes the latest retained rating. Clearing a goal leaves other goals and separate training snapshots intact. Reload to discard unsaved in-memory training. Saved checkpoints contain the dataset. Do not export them to other people unless you intend to share it.

## Earlier builds and decisions

- Canon persistent learning engine restored a global policy bias from saved rewards using a different formula from its incremental update. Here each restart replays the same retained outcomes using the same rule.
- Canon phase 5 scored generated trajectories and recorded low-scoring states. Here a poor outcome needs an explicit rating. Unvisited cells have no observed score.
- Canon true learning system tracked domain history and short-term differences. LifeBridge recorded domain ratings. Here outcomes are scoped by goal. R266 recent outcome adjustment is displayed separately from the prediction.
- The four cyclic axes use R999 adjacency and R266 projection. This is a specific model of continuity. Neither physical laws nor identity between different Atlas editions are assumed.
- R995 consumes one row per address with four sine/cosine pairs and the mean explicit rating. At least 30 distinct addresses are required. Training, persistence and export use the existing explicit controls. These 121 parameters belong to a small field regressor. Language model weights, canonical decisions and authorization are unchanged.

## Evaluation

Each estimate uses only earlier retained ratings. The baseline combines an address mean with two observations at the smoothed goal average. The alternative combines two baseline votes with one per rated neighbor. It is shown only after 12 comparable events and lower cumulative squared error. This is online model selection, not independent evidence of future gains. Repeated ratings can come from the same person. The separate R995 split holds out whole addresses, but repeated evaluations on the same data are exploratory.

Run `node tests/gateway-continuity.mjs` and `node tests/sai-b059-invariants.mjs`. Synthetic examples exercise both helpful and misleading geometry. No personal ratings ship in this change.

### Comparing patterns across the field

The earlier neighbor rule remains the default. Thirteen additional estimates compete against it. They cover the last 12 ratings, the 144 and 1,728 address groups, four single coordinates and six pairwise differences modulo 12. A difference survives equal shifts of both coordinates. This is an engineering interpretation of relative position, not an assertion that the axes have interchangeable meanings.

An unseen group abstains. Otherwise group estimates use its recorded outcomes plus two votes at the baseline rate. The recent estimate uses one positive and one negative prior vote. On each event the difference in squared errors against the earlier rule is recorded before updating any predictor. To qualify, a method needs at least 12 comparable events, cumulative improvement above 1 and recent improvement above 0.1 with earlier contributions multiplied by 0.96 per event. Among qualifying methods the largest cumulative improvement wins. These thresholds are design choices. Historical performance can fail to generalize. The panel reports the error of the actual selection made before each outcome, including mistakes during adaptation.

React reuses the fitted statistics until the goal or retained ratings change. Moving to a different cell queries the existing statistics without replaying the rating history. No database migration, automatic training or extra personal data is required.

After building, run `node tests/gateway-field-replay.mjs` for the checksum-verified projection benchmark. It reports mean squared errors for baseline, prior rule and adaptive selection followed by counts of improved, unchanged and worse windows. Each case uses 27 independent resets of 768 observations over the same 20,736 projections. Traversals are sequential, stride 181, stride 188 with four starting residues, and a deterministic shuffle. Thresholded field metrics are proxy labels, never personal ratings. The threshold choices do not authorize decisions or change the underlying projections.

On the pinned projection the adaptive mean squared error was 0.07238 versus 0.11188 for the prior rule. Among 540 windows, 465 improved, 72 tied and 3 worsened. All three losses were sequential contradiction windows. A preliminary contradiction threshold of 0.34 had no positives and was replaced with 0.24. The benchmark now refuses constant targets. These comparisons reuse the same field used during development. They measure a proxy task, with no guarantee on future preferences.

For 144 address lookups with 768 retained ratings, local Node measurements including fitting were 4.4, 3.5 and 2.7 ms versus 82.8, 68.8 and 67.5 ms for the previous repeated replay. This excludes rendering, storage and network latency. A single fresh fit does more work than the previous rule.

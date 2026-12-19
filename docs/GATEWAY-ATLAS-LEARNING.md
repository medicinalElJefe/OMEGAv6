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

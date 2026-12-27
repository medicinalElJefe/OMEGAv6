# R1188 SAI source-context correction and exact reuse

## Scope

The existing SAI corpus asset compiler serializes the historical Mode 188 workbook ratio, gate and packet gate for each release-projected address. None of those three values is a reconciliation of an underlying formation across observational lenses. The new compact evidence scope explicitly preserves missing, unresolved, contradicted and declared-model-consistent states separately. It contains no raw imported identities, shapes, motion or private source values and never authorizes physical proof or whole-Canon closure. Legacy packaged rows without this field remain readable but synthesis explicitly treats missing geometric evidence as unknown. R1075 mode-context receipt replay retains any supplied validated scope, preserving distinct gate authority.

## Exact bounded reuse

The existing sourceReader recaches regions per request. The new shared helper retains only already verified regions inside one asset-binding identity, using the SHA-256 manifest, region number and expected region SHA as the key. It never cache-shares user input, local observations, model output or a mutable Canon state. The manifest is read and hashed on every sourceReader construction. A loader must verify region bytes, length, identity and row contracts before admission. Rejected loads are removed. A changed manifest or region digest produces a miss. Eight region keys per asset-binding identity are retained; eviction is LRU. Every independent reader MUST freshly read and hash the region bytes before reuse. This retains the existing same-manifest tamper control. Only JSON decoding and row-validation work are reused after an exact fresh digest match. Structured cloning isolates readers from each other's changes. This does not bypass source validation or promise constant end-to-end response time.

## Actual source-shaped fixture replay

Run node tests/sai-verified-reuse-r1188.mjs.

103 repeated sourceReader requests under an unchanged source release and binding read and hash the region 103 times, but parse and validate its 144 rows only once. A prior optimization that skipped fresh reads was rejected by an inherited same-manifest tamper test and is not part of this correction. Manifest reads remain unchanged. The test invokes the actual sourceReader, sourceModeContextR1075, mode-context replay, compileSaiCloudSource and validateSaiCloudPacket; exercises changed manifests/digests, tampered data, failed-read retry, cross-binding isolation, mutation isolation, bounded eviction and refusal of inflated proof authority. Synthetic release-shaped fixtures, not live SAI timing or native GPU acceptance. Local imported observation JSON remains private and cannot become source Canon data by this path.

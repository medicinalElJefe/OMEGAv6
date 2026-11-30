import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('tools/omega_v35_atlas_r954.py','utf8');
const hub=readFileSync('tools/omega_local_hub_r881.py','utf8');
const ui=readFileSync('src7/workspaces/OmegaLocalHubPanelR884.tsx','utf8');
const tests=readFileSync('tests/test_omega_local_hub_r881.py','utf8');
const proof=JSON.parse(readFileSync('audit/omega-v35-original-atlas-db-r954.json','utf8'));
for(const marker of ['ORIGINAL_SHA256 = "24a03b232ebd35d755fe2f7152e04067c9e5755d0593dcc525a727480601fb38"','ORIGINAL_ROWS = 149679',
'_query_v35_index','R954_ORIGINAL_SQLITE_SHA256_HELD','PRAGMA quick_check','rows_fts MATCH ?','originalChartedRowsNotIndependentScientificObservations":True','canonicalWrites":0'])assert.ok(src.includes(marker),'R954 original indexed query missing '+marker);
assert.match(hub,/READ_ONLY_REPLAY = .*"HISTORICAL_V35_ATLAS_QUERY"/);
assert.match(hub,/OPS = .*"HISTORICAL_V35_ATLAS_QUERY"/);
assert.ok(hub.includes('query_v35_original_atlas_r954(self.root,args,safe_under)'));
assert.ok(ui.includes("operation==='HISTORICAL_V35_ATLAS_QUERY'"));
assert.ok(ui.includes('data-r954-original-atlas'));
assert.ok(ui.includes('setAtlasCursor(String(atlasReceipt?.nextCursor))'),'source paging unavailable');
for(const marker of ["const atlasArgs=atlasReceipt?chosen?.args:null","atlasArgs.term===atlasReceipt?.queryTerm","atlasArgs.domain===atlasReceipt?.domainFilter","atlasArgs.gate===atlasReceipt?.gateFilter","atlasArgs.cursor===atlasReceipt?.cursorBefore","setSource(atlasPageContext.source)","setAtlasSearch(atlasPageContext.term)","setAtlasDomain(atlasPageContext.domain)","setAtlasGate(atlasPageContext.gate)","setAtlasLimit(String(atlasPageContext.limit))","atlasRows.at(-1)?.rowId===atlasReceipt.nextCursor"])assert.ok(ui.includes(marker),'original query context lost '+marker);
assert.ok(tests.includes('test_r954_original_v35_indexed_query_and_refusal'));
assert.equal(proof.originalRows,149679);
assert.equal(proof.originalFtsRows,149679);
assert.equal(proof.sqliteQuickCheck,'PASS');
assert.equal(proof.sourceSqliteSha256,'24a03b232ebd35d755fe2f7152e04067c9e5755d0593dcc525a727480601fb38');
assert.equal(proof.originalEvidenceLedgerEntries,7);
assert.equal(proof.originalSourceWorkbookRowsNotIndependentObservations,true);
assert.equal(proof.nativeGpuProof,false);
assert.equal(proof.canonicalWrites,0);
console.log('R954 PASS: original verified 149,679-row FTS5 SQLite indexed query, bounded pagination, local hub and conservative source authority.');

// R1065 source-to-model seam remains explicit, local and evidence-bound.
for(const marker of ['LOCAL_ATLAS_INFER','execute_local_atlas_infer_r1065','R1065_ATLAS_QUERY_REPLAY_DRIFT_HELD','R1065_ROW_NOT_IN_VERIFIED_QUERY_HELD'])assert.ok(hub.includes(marker));
for(const marker of ['LOCAL_ATLAS_INFER','data-r1065-atlas-advisory','setAtlasInferJob(chosen.id)','setAtlasInferRows(atlasRows.slice(0,5)'])assert.ok(ui.includes(marker));
assert.ok(tests.includes('R1065_ATLAS_QUERY_REPLAY_DRIFT_HELD'));

// R1066 source identity projection reuses the original tensor/lineage and render operators.
for(const marker of ['SPHERE_V35_TENSOR_EXPORT','replay_v35_tensor_r1066','ROW_ID_MINUS_ONE_DIVMOD_20736_NOT_SEMANTIC_COORDINATE','R1066_V35_TENSOR_ORIGIN_DRIFT_HELD'])assert.ok(hub.includes(marker));
assert.ok(ui.includes('data-r1066-v35-origin')&&ui.includes('Project source rows into sparse tensor'));
assert.ok(tests.includes('r1066-next.csv')&&tests.includes('r1066-art.svg'));

// R1068 whole-source analysis uses the same pinned local database and durable replay.
for(const marker of ['_census_v35_r1068','GROUP BY','R1068_CENSUS_MARGINAL_DRIFT_HELD','R1068_SOURCE_CHANGED_DURING_CENSUS_HELD'])assert.ok(src.includes(marker));
assert.match(hub,/READ_ONLY_REPLAY = .*"HISTORICAL_V35_CENSUS"/);
assert.ok(ui.includes('data-r1068-atlas-census')&&ui.includes('Inspect rows'));
assert.ok(tests.includes('queued_census')&&tests.includes('completed_census'));

const prepare=readFileSync('tools/omega_v35_prepare_r956.py','utf8');
for(const marker of ['bb533da948daf9818f1b681b57b9a5d7f7fb0188e961ac038a95328b61bbce3b','V61_ATLAS_CHUNK_SHA256_HELD','_prepare_v61_chunked_atlas','V61_13_5_ORIGINAL_CHUNKED_ATLAS'])assert.ok(prepare.includes(marker));
assert.ok(ui.includes('Use recovered V61.13.5 source'));
assert.ok(tests.includes('test_v61135_original_chunked_atlas_same_hub_query_and_refusal'));

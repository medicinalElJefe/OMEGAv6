import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {writeXlsxLite} from '../src/xlsxLiteR153';

const bytes=writeXlsxLite([['A&B',3,true]],'Example');
const archive=unzipSync(bytes);
assert.match(strFromU8(archive['xl/workbook.xml']),/name="Example"/);
assert.match(strFromU8(archive['xl/worksheets/sheet1.xml']),/A&amp;B/);
assert.match(strFromU8(archive['xl/worksheets/sheet1.xml']),/<v>3<\/v>/);
const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
assert.deepEqual(new Uint8Array(await blob.arrayBuffer()),bytes);
console.log('XLSX download bytes PASS.');

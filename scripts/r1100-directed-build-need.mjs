import {inspectCheckoutBuildNeedR1100} from './lib/r1100-directed-build-need.mjs';
const item=process.argv[2];
if(process.argv.length>3)throw Error('Usage: node scripts/r1100-directed-build-need.mjs [R388-item-id]');
console.log(JSON.stringify(inspectCheckoutBuildNeedR1100(process.cwd(),item),null,2));

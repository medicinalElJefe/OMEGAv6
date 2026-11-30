// Export the original canonical geometry; do not introduce a parallel generator.
import {dodecaShellPointR988,dodecaShellEdgesR989,coordinatesR881} from '../src/system/creationCanonR881.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=process.argv[2];if(!path)throw Error('Exact destination required');
const lines=['OMEGA_R988_R989_NATIVE_GEOMETRY_V1'];
const finite=p=>['x','y','z'].every(k=>Number.isFinite(p[k]));
for(let i=0;i<20736;i++){
 const p=dodecaShellPointR988(i),c=coordinatesR881(i);
 assert.equal(p.rowId,i);assert.ok(finite(p));
 for(const k of ['d','p','r','l'])assert.equal(p[k],c[k]);
 lines.push(['P',i,p.x,p.y,p.z].join(','));
}
const edges=dodecaShellEdgesR989();assert.equal(edges.length,360);
for(let i=0;i<edges.length;i++){
 const e=edges[i];assert.equal(e.shell,Math.floor(i/30)+1);assert.equal(e.edge,i%30);
 assert.ok(finite(e.from)&&finite(e.to));
 lines.push(['E',e.shell,e.edge,e.from.x,e.from.y,e.from.z,e.to.x,e.to.y,e.to.z].join(','));
}
writeFileSync(path,lines.join('\n')+'\n',{flag:'wx'});
console.log('Native geometry: 20736 original addresses, 360 original edges, 12 shells.');

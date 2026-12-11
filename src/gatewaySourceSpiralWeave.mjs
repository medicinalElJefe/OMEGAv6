// Source-derived artistic projection; not an authenticated historical spiral renderer.
export function spiralWeave(tile,{turns=5,density=72,inkWidth=.025}={}){
 if(![3,5,7,9].includes(turns)||![36,72,144].includes(density)||![.015,.025,.04].includes(inkWidth))throw RangeError('invalid spiral settings');
 const n=tile.tileSize;
 if(![6,12,24].includes(n)||tile.cells.length!==n*n)throw RangeError('invalid source tile');
 const cells=tile.cells.map((c,i)=>{
  if(c.x!==i%n||c.y!==Math.floor(i/n)||!Number.isFinite(c.value)||!Number.isFinite(c.delta)||!Number.isFinite(c.asymmetry)||c.asymmetry<0||c.asymmetry>1)throw Error('invalid source cell');
  const count=turns*density,phase=Math.PI*2*((c.value%1+1)%1),direction=c.delta<0?-1:1;
  const points=Array.from({length:count+1},(_,j)=>{
   const t=j/count,r=.015+.46*t,a=phase+direction*Math.PI*2*turns*t;
   return [c.x+.5+r*Math.cos(a),c.y+.5+r*Math.sin(a)].map(v=>v.toFixed(5)).join(',');
  });
  return {address:c.address,path:'M'+points.join('L'),width:inkWidth*(1+.5*c.asymmetry)};
 });
 return {schema:'GATEWAY_SOURCE_SPIRAL_WEAVE_V1',size:n,cells,settings:{turns,density,inkWidth},sourceBound:true,canonicalMutation:false,continuousAcrossCells:false};
}
export function spiralWeaveSvg(weave){
 const {size,cells}=weave;
 if(![6,12,24].includes(size)||cells.length!==size*size||cells.some(c=>!/^M[0-9.,L-]+$/.test(c.path)||!Number.isFinite(c.width)||c.width<=0||c.width>.1))throw Error('invalid weave');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+size*128+'" height="'+size*128+'"><rect width="'+size+'" height="'+size+'" fill="#070809"/><g fill="none" stroke="#ffffff" stroke-linecap="round">'+cells.map(c=>'<path d="'+c.path+'" stroke-width="'+c.width+'"/>').join('')+'</g></svg>';
}

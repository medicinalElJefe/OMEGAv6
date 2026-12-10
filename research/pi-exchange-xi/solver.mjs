// Exact binary bilinear feasibility. Research-only; R248 STAY.
export function solve(A,b,maxStates=65536){
 if(!Array.isArray(A)||!A.length||!Array.isArray(b)||b.length!==A.length||!Number.isSafeInteger(maxStates)||maxStates<0)throw Error("invalid input");
 const m=A[0].length,n=A[0][0]?.length;
 if(!m||!n||A.some(M=>M.length!==m||M.some(r=>r.length!==n||r.some(v=>v!==0&&v!==1)))||b.some(v=>v!==0&&v!==1))throw Error("invalid binary system");
 function basis(B){const map=new Map(),ids=[];for(let i=0;i<B[0].length;i++){let v=0n,k=0n;for(const M of B)for(const z of M[i]){if(z)v|=1n<<k;k++;}while(v){const h=v.toString(2).length-1;if(map.has(h))v^=map.get(h);else{map.set(h,v);ids.push(i);break;}}}return ids;}
 const T=A.map(M=>Array.from({length:n},(_,j)=>M.map(r=>r[j])));
 const l=basis(A),r=basis(T),flip=r.length<l.length,B=flip?T:A,ids=flip?r:l,p=flip?n:m,q=flip?m:n;
 const total=1n<<BigInt(ids.length);let checked=0;
 for(let mask=0n;mask<total&&checked<maxStates;mask++){
 checked++;const x=Array(p).fill(0);ids.forEach((i,j)=>x[i]=Number(mask>>BigInt(j)&1n));
 const rows=B.map((M,j)=>{let v=BigInt(b[j])<<BigInt(q);for(let i=0;i<p;i++)if(x[i])for(let t=0;t<q;t++)if(M[i][t])v^=1n<<BigInt(t);return v;});
 const piv=[];let h=0;
 for(let j=0;j<q;j++){const k=rows.findIndex((v,i)=>i>=h&&Boolean(v>>BigInt(j)&1n));if(k<0)continue;[rows[h],rows[k]]=[rows[k],rows[h]];for(let i=0;i<rows.length;i++)if(i!==h&&(rows[i]>>BigInt(j)&1n))rows[i]^=rows[h];piv.push(j);h++;}
 if(rows.some(v=>v===(1n<<BigInt(q))))continue;
 const y=Array(q).fill(0);piv.forEach((j,i)=>y[j]=Number(rows[i]>>BigInt(q)&1n));
 const left=flip?y:x,right=flip?x:y;
 if(!A.every((M,j)=>M.reduce((s,row,i)=>row.reduce((t,v,k)=>t^(v&left[i]&right[k]),s),0)===b[j]))throw Error("witness verification failed");
 return {status:"SAT",left,right,rank:ids.length,checked,gate:"R248_STAY"};
 }
 return {status:BigInt(checked)===total?"UNSAT":"UNKNOWN",rank:ids.length,checked,gate:"R248_STAY"};
}

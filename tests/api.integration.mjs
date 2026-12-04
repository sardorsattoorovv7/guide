import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

const base=process.argv[2];
if(!base)throw new Error('Pass the local Sites preview URL.');
const host=new URL(base).hostname;
if(!['localhost','127.0.0.1','terminal.local'].includes(host))throw new Error('This test only writes to the local preview, never a published Site.');
let cookie='';
const createdReviews=[],createdInquiries=[];
async function post(path,data,extra={}) {
  const response=await fetch(new URL(path,base),{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},body:JSON.stringify(data)});
  const next=response.headers.get('set-cookie');if(next)cookie=next.split(';')[0];
  return {status:response.status,data:await response.json()};
}
async function get(query='') {const r=await fetch(new URL(`/api/reviews${query}`,base));assert.equal(r.status,200);return r.json();}
const before=await get();assert.equal(before.summary.count,0,'Start with a clean local preview database.');
const body={name:'LOCAL QA traveller',country:'Local test',trip:'samarkand',language:'en',body:'LOCAL QA: checking review persistence and accurate average ratings.',consent:true};
let first;
for(const rating of [5,4,2]){
  const input={...body,id:crypto.randomUUID(),rating};
  const result=await post('/api/reviews',input);assert.equal(result.status,201,JSON.stringify(result));createdReviews.push(input.id);first??=input;
}
const all=await get();assert.equal(all.summary.count,3);assert.ok(Math.abs(all.summary.average-11/3)<0.000001);assert.equal(all.summary.distribution['5'],1);
assert.ok(all.reviews.every(r=>!('session_hash' in r)&&!('sessionHash' in r)));
const filtered=await get('?rating=5');assert.equal(filtered.reviews.length,1);assert.equal(filtered.summary.count,3);assert.equal(filtered.summary.average,all.summary.average);
const sorted=await get('?sort=lowest');assert.deepEqual(sorted.reviews.map(r=>r.rating),[2,4,5]);
const repeated=await post('/api/reviews',first);assert.equal(repeated.status,200);assert.equal((await get()).summary.count,3);
const invalid=await post('/api/reviews',{...body,id:crypto.randomUUID(),rating:6});assert.equal(invalid.status,400);assert.equal(invalid.data.error,'rating');
const forbidden=await post('/api/reviews',{...body,id:crypto.randomUUID(),rating:5},{Origin:'https://unrelated.invalid'});assert.equal(forbidden.status,403);
const limited=await post('/api/reviews',{...body,id:crypto.randomUUID(),rating:5});assert.equal(limited.status,429);
const inquiry={id:crypto.randomUUID(),name:'LOCAL QA inquiry',contact:'@local_qa',arrival:'2027-03-10',message:'LOCAL QA: please test the Samarkand itinerary request.',language:'uz'};
const sent=await post('/api/inquiries',inquiry);assert.equal(sent.status,201);createdInquiries.push(inquiry.id);
assert.equal((await post('/api/inquiries',inquiry)).status,200);
await writeFile('outputs/local-qa-records.json',JSON.stringify({reviews:createdReviews,inquiries:createdInquiries},null,2));
console.log('PASS: persisted reviews, exact mean, distribution, filter-independent totals, ordering, retry idempotency, validation, cross-origin protection, rate limit and saved inquiry.');
console.log('Local test IDs saved for cleanup; no production data was touched.');

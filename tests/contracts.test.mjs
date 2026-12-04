import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

async function moduleFrom(entry) {
  const result = await build({entryPoints:[entry],bundle:true,platform:'node',format:'esm',write:false,logLevel:'silent'});
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}
const {validateReview,validateInquiry,InputError,LANGUAGES} = await moduleFrom('lib/validation.ts');
const {messages,reviewCount,reviewDate} = await moduleFrom('lib/content.ts');
const base = {id:'93f34046-5d37-4ab5-8669-52914c922272',name:'Sardor',country:'Uzbekistan',trip:'samarkand',rating:5,body:'A thoughtful journey through the old city.',language:'en',consent:true};

test('every supported language has usable copy and translated validation messages',()=>{
  function keys(value,prefix='') {return Object.entries(value).flatMap(([k,v])=>typeof v==='object'&&v!==null?keys(v,`${prefix}${k}.`):[`${prefix}${k}`]);}
  const expected=keys(messages.en);
  for(const language of LANGUAGES){
    assert.deepEqual(keys(messages[language]),expected,language);
    const strings=JSON.stringify(messages[language]);assert.ok(!strings.includes('undefined'));
    assert.ok(messages[language].errors.rating.length>12);
    assert.equal(messages[language].tours.length,3);assert.equal(messages[language].destinations.length,6);
  }
  assert.equal(reviewCount('ru',1),'1 отзыв');assert.equal(reviewCount('ru',2),'2 отзыва');assert.equal(reviewCount('ru',5),'5 отзывов');
  assert.equal(reviewCount('en',1),'1 review');assert.equal(reviewCount('en',2),'2 reviews');
  assert.equal(reviewDate('uz',Date.UTC(2026,11,3,12)),'dek 2026');
});
test('valid reviews accept each language and preserve the original plain text',()=>{
  for(const language of LANGUAGES)assert.equal(validateReview({...base,language}).language,language);
  const text='<img src=x onerror=alert(1)> This is literal visitor text.';
  assert.equal(validateReview({...base,body:text}).body,text);
  assert.equal(validateReview({...base,name:'  José  ',country:''}).name,'José');
});
test('rating, consent and minimum review length cannot be bypassed',()=>{
  for(const rating of [0,6,4.5,'5',null])assert.throws(()=>validateReview({...base,rating}),e=>e instanceof InputError&&e.code==='rating');
  assert.throws(()=>validateReview({...base,consent:false}),e=>e.code==='consent');
  assert.throws(()=>validateReview({...base,body:'Too short'}),e=>e.code==='body');
  assert.throws(()=>validateReview({...base,website:'spam.example'}),e=>e.code==='invalid');
});
test('inquiries validate contact, message and real calendar dates',()=>{
  const inquiry={id:base.id,name:'Sardor',contact:'@sardor',arrival:'2027-03-10',message:'We would like to visit Samarkand.',language:'uz'};
  assert.equal(validateInquiry(inquiry).arrival,'2027-03-10');
  assert.equal(validateInquiry({...inquiry,arrival:''}).arrival,'');
  assert.throws(()=>validateInquiry({...inquiry,arrival:'2027-02-30'}));
  assert.throws(()=>validateInquiry({...inquiry,contact:''}),e=>e.code==='contact');
  assert.throws(()=>validateInquiry({...inquiry,message:''}),e=>e.code==='message');
});

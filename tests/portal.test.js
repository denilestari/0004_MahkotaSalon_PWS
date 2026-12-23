const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ask,dataOrigin } = require('../src/services/chatbot.service');
const { createPemesananValidation,editPemesananValidation,cariPemesananValidation } = require('../src/validations/pemesanan.validation');
const env={OPENROUTER_API_KEY:'test-secret',DATA_API_BASE_URL:'https://salon.example',OPENROUTER_MODEL:'openrouter/free'};
const json = data => ({ok:true,json:async()=>data});

test('chat mengambil data REST API sebelum meneruskan snapshot ke OpenRouter',async()=>{
    const calls=[];
    const answer=await ask('Hair Spa tanggal 2027-01-01','mks_test',env,async(url,options)=>{
        calls.push({url,options});
        if(url.endsWith('/layanan'))return json({data:[{id_layanan:1,nama_layanan:'Hair Spa',harga:'100000.00',durasi_menit:60,password_hash:'DO_NOT_SEND'}]});
        if(url.includes('/jadwal?'))return json({data:[{id_jadwal:2,tanggal:'2027-01-01',kuota:3,tersedia:true}]});
        return json({choices:[{message:{content:'Harga Hair Spa Rp100.000.'}}],model:'mock-free'});
    });
    assert.equal(calls.length,3);
    assert.equal(calls[0].options.headers['X-API-Key'],'mks_test');
    assert.equal(calls[1].url,'https://salon.example/api/v1/jadwal?tanggal=2027-01-01');
    const payload=JSON.parse(calls[2].options.body);
    assert.equal(calls[2].options.headers.Authorization,'Bearer test-secret');
    assert.match(payload.messages[1].content,/100000/);
    assert.doesNotMatch(payload.messages[1].content,/DO_NOT_SEND|mks_test|test-secret/);
    assert.equal(answer.model,'mock-free');
    assert.equal(answer.jumlah_layanan,1);
});
test('API data gagal: tidak mengarang jawaban AI',async()=>{
    let aiCalled=false;
    await assert.rejects(ask('Harga?','mks_test',env,async(url)=>{
        if(url.includes('openrouter.ai'))aiCalled=true;
        return {ok:false,status:500};
    }), {status:502});
    assert.equal(aiCalled,false);
});
test('origin deploy wajib HTTPS dan bukan URL berkredensial',()=>{
    assert.throws(()=>dataOrigin({DATA_API_BASE_URL:'http://attacker.invalid',VERCEL:'1'}));
    assert.throws(()=>dataOrigin({DATA_API_BASE_URL:'https://a:b@example.com'}));
    assert.equal(dataOrigin({PORT:'3000'}),'http://127.0.0.1:3000');
});
function validate(middleware,body,query={}){
    const req={body,query};let pass=false,code=200;
    middleware(req,{status(n){code=n;return this;},json(){return this;}},()=>{pass=true;});
    return {pass,code,body:req.body};
}
test('buat pemesanan langsung wajib layanan dan jadwal serta menerima jumlah',()=>{
    const result=validate(createPemesananValidation,{id_layanan:'1',id_jadwal:12,jumlah:'2'});
    assert.equal(result.pass,true);
    assert.deepEqual(result.body,{id_layanan:1,id_jadwal:12,jumlah:2});
    assert.equal(validate(createPemesananValidation,{}).code,400);
    assert.equal(validate(createPemesananValidation,{id_layanan:1,id_jadwal:2,jumlah:0}).code,400);
    assert.equal(validate(createPemesananValidation,{id_layanan:1,id_jadwal:2,jumlah:21}).code,400);
});
test('ubah jumlah per detail dan validasi pencarian',()=>{
    assert.equal(validate(editPemesananValidation,{id_detail:'12',jumlah:3}).pass,true);
    assert.equal(validate(editPemesananValidation,{jumlah:0}).code,400);
    assert.equal(validate(editPemesananValidation,{id_detail:2}).code,400);
    assert.equal(validate(editPemesananValidation,{jumlah:2,id_layanan:[1]}).code,400);
    assert.equal(validate(cariPemesananValidation,{}, {search:'MKS'}).pass,true);
});

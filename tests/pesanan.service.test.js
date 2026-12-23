const { test }=require('node:test');
const assert=require('node:assert/strict');
const dbPath=require.resolve('../src/config/database');
const modelsPath=require.resolve('../src/models');
const pool={connect:async()=>{throw new Error('mock belum diatur');}};
const model={Pemesanan:{findAll:async()=>[]},DetailPemesanan:{}};
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{pool}};
require.cache[modelsPath]={id:modelsPath,filename:modelsPath,loaded:true,exports:model};
const service=require('../src/services/pemesanan.service');
const result=(rows=[],rowCount=rows.length)=>({rows,rowCount});
function mockClient(handler){
    const calls=[];
    pool.connect=async()=>({
        query:async(sql,args=[])=>{
            sql=sql.replace(/\s+/g,' ').trim();calls.push({sql,args});
            if(['BEGIN','COMMIT','ROLLBACK'].includes(sql)||sql.startsWith('SELECT id_user FROM users'))return result();
            return handler(sql,args);
        },
        release(){}
    });
    return calls;
}
test('create langsung menggunakan jumlah, harga saldo dan satu kuota',async()=>{
    const calls=mockClient((sql,args)=>{
        if(sql.startsWith('SELECT id_layanan,harga'))return result([{id_layanan:1,harga:'100000.00'}]);
        if(sql.includes('AS belum_lewat'))return result([{id_jadwal:12,belum_lewat:true,tersedia:true,kuota:3}]);
        if(sql.startsWith('INSERT INTO pemesanan')){assert.equal(args[3],'200000.00');return result([{id_pemesanan:5,total_harga:args[3]}]);}
        if(sql.startsWith('INSERT INTO detail_pemesanan')){assert.deepEqual(args,[5,1,'100000.00',2]);return result([],1);}
        if(sql.startsWith('UPDATE jadwal'))return result([],1);
        throw Error(sql);
    });
    const r=await service.create(1,{id_layanan:1,id_jadwal:12,jumlah:2});
    assert.equal(r.data[0].total_harga,'200000.00');assert.equal(calls.at(-1).sql,'COMMIT');
});
test('update jumlah mempertahankan harga satuan dan menghitung total',async()=>{
    const calls=mockClient((sql,args)=>{
        if(sql.startsWith('SELECT * FROM pemesanan'))return result([{id_pemesanan:5,id_jadwal:12,status:'Menunggu',total_harga:'200000.00'}]);
        if(sql.includes('AS belum_lewat'))return result([{id_jadwal:12,belum_lewat:true}]);
        if(sql.startsWith('SELECT id_detail,harga,jumlah'))return result([{id_detail:10,harga:'100000.00',jumlah:2}]);
        if(sql.startsWith('UPDATE detail_pemesanan')){assert.deepEqual(args,[3,10,5]);return result([],1);}
        if(sql.startsWith('UPDATE pemesanan')){assert.equal(args[1],'300000.00');return result([{id_pemesanan:5,total_harga:args[1]}]);}
        throw Error(sql);
    });
    const r=await service.update(1,5,{id_detail:10,jumlah:3});
    assert.equal(r.data.total_harga,'300000.00');assert.equal(calls.at(-1).sql,'COMMIT');
    assert.equal(calls.filter(x=>x.sql.startsWith('UPDATE jadwal')).length,0);
});
test('delete pesanan Menunggu menghapus detail dan induk, mengembalikan kuota sekali',async()=>{
    const calls=mockClient((sql,args)=>{
        if(sql.startsWith('SELECT * FROM pemesanan')){assert.deepEqual(args,[5,1]);return result([{status:'Menunggu',id_jadwal:12}]);}
        if(sql.startsWith('DELETE FROM detail_pemesanan')||sql.startsWith('DELETE FROM pemesanan'))return result([],1);
        if(sql.startsWith('UPDATE jadwal')){assert.deepEqual(args,[12]);return result([],1);}
        throw Error(sql);
    });
    await service.remove(1,5);
    assert.equal(calls.filter(x=>x.sql.startsWith('DELETE FROM')).length,2);
    assert.equal(calls.filter(x=>x.sql.startsWith('UPDATE jadwal')).length,1);
    assert.equal(calls.at(-1).sql,'COMMIT');
});
test('delete pemesanan bukan Menunggu ditolak dan rollback',async()=>{
    const calls=mockClient(sql=>{
        if(sql.startsWith('SELECT * FROM pemesanan'))return result([{status:'Dibatalkan',id_jadwal:12}]);
        throw Error(sql);
    });
    await assert.rejects(service.remove(1,5),{status:409});
    assert.equal(calls.at(-1).sql,'ROLLBACK');
    assert.equal(calls.filter(x=>x.sql.startsWith('DELETE FROM')).length,0);
});
test('search hanya memakai data milik user yang diautentikasi',async()=>{
    model.Pemesanan.findAll=async id=>{
        assert.equal(id,1);
        return [{id_pemesanan:1,kode_pemesanan:'MKS-ABC',status:'Menunggu'},{id_pemesanan:12,kode_pemesanan:'MKS-DEF',status:'Dibatalkan'}];
    };
    const [found]=await service.getAll(1,'def');
    assert.equal(found.id_pemesanan,12);
    assert.equal((await service.getAll(1,'menunggu')).length,1);
});

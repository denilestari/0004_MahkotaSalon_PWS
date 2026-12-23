'use strict';
const $ = id => document.getElementById(id);
let access = '', refresh = '', user = null, generated = '';

function status(id, text) { $(id).textContent = text || ''; }
function showAuth(mode) {
    $('loginForm').hidden = mode !== 'login';
    $('registerForm').hidden = mode !== 'register';
    $('loginTab').classList.toggle('selected', mode === 'login');
    $('registerTab').classList.toggle('selected', mode === 'register');
    $('authTitle').textContent = mode === 'login' ? 'Selamat datang' : 'Buat akun';
    $('authCaption').textContent = mode === 'login' ? 'Masuk untuk mengakses portal pelanggan.' : 'Daftar sebagai pelanggan MahkotaSalon.';
    status('authStatus','');
}
$('loginTab').onclick = () => showAuth('login');
$('registerTab').onclick = () => showAuth('register');

async function call(url, method = 'GET', body, useAuth = false, key = '') {
    const headers = { Accept:'application/json' };
    if (body !== undefined) headers['Content-Type']='application/json';
    if (useAuth) headers.Authorization='Bearer '+access;
    if (key) headers['X-API-Key']=key;
    const res = await fetch(url, {method,headers,cache:'no-store',
        ...(body !== undefined ? {body:JSON.stringify(body)} : {})});
    let data;
    try { data = await res.json(); } catch { throw new Error('Respons server tidak valid.'); }
    if (!res.ok) throw new Error(data.message || 'Permintaan gagal ('+res.status+').');
    return data;
}
function formValues(form) { return Object.fromEntries(new FormData(form)); }
function submit(formId, statusId, fn) {
    $(formId).addEventListener('submit', async e => {
        e.preventDefault(); const button = e.currentTarget.querySelector('button[type=submit]');
        button.disabled = true; status(statusId,'Memproses…');
        try { await fn(e.currentTarget); } catch (err) { status(statusId,err.message); }
        finally { button.disabled = false; }
    });
}
submit('registerForm','authStatus',async form => {
    const data = formValues(form);
    if (!data.no_telepon) delete data.no_telepon;
    await call('/api/register','POST',data);
    const email = data.email;
    form.reset(); showAuth('login');
    $('loginForm').elements.email.value=email;
    status('authStatus','Registrasi berhasil. Silakan login.');
});
submit('loginForm','authStatus',async form => {
    const data = await call('/api/login','POST',formValues(form));
    access=data.access_token; refresh=data.refresh_token; user=data.user;
    $('name').textContent=user.nama || user.username || 'Pelanggan';
    form.reset(); $('auth').hidden=true; $('dashboard').hidden=false; $('logout').hidden=false;
    status('authStatus',''); showPanel('orders'); await Promise.allSettled([loadChoices(),loadOrders()]);
});
$('logout').onclick = async () => {
    try { if(refresh) await call('/api/logout','POST',{refresh_token:refresh}); }
    catch (err) { window.alert('Sesi lokal dihapus. Server belum mengonfirmasi logout: '+err.message); }
    finally { location.reload(); }
};
function activeKey() {
    const key = $('activeKey').value.trim();
    if (!/^mks_[a-f0-9]{64}$/.test(key)) throw new Error('Generate atau masukkan API Key MahkotaSalon yang valid.');
    return key;
}
async function loadKeys() {
    try {
        const {data} = await call('/api/keys','GET',undefined,true);
        const target=$('keys'); target.replaceChildren();
        if (!data.length) target.textContent='Belum ada API Key.';
        data.forEach(k => {
            const box=document.createElement('div'); box.className='key-item';
            const label=document.createElement('div'); label.textContent=k.nama;
            const detail=document.createElement('small'); detail.textContent=k.key_prefix+'… · '+(k.revoked_at?'Dicabut':'Aktif');
            label.append(detail); box.append(label);
            if (!k.revoked_at) {
                const btn=document.createElement('button'); btn.type='button'; btn.className='outline'; btn.textContent='Cabut';
                btn.onclick=async () => {
                    if(!window.confirm('Cabut API Key ini?')) return;
                    btn.disabled=true;
                    try {
                        await call('/api/keys/'+k.id_key,'DELETE',undefined,true);
                        if($('activeKey').value.startsWith(k.key_prefix)) $('activeKey').value='';
                        if(generated.startsWith(k.key_prefix)){generated='';$('generatedKey').textContent='';$('newKey').hidden=true;}
                        status('keyStatus','API Key dicabut.'); await loadKeys();
                    } catch(err){status('keyStatus',err.message);btn.disabled=false;}
                };
                box.append(btn);
            }
            target.append(box);
        });
    } catch(err){ status('keyStatus',err.message); }
}
submit('keyForm','keyStatus',async form => {
    const {data} = await call('/api/keys','POST',formValues(form),true);
    generated=data.api_key;
    $('generatedKey').textContent=generated; $('newKey').hidden=false;
    $('activeKey').value=generated;
    status('keyStatus','API Key dibuat dan dipilih untuk chatbot.'); await loadKeys();
});
$('copyKey').onclick=async()=>{
    try { await navigator.clipboard.writeText(generated); status('keyStatus','API Key disalin. Simpan secara pribadi.'); }
    catch { status('keyStatus','Salin key secara manual dari kotak di atas.'); }
};
submit('dataForm','keyStatus',async()=>{
    const endpoint=$('endpoint').value;
    const data=await call(endpoint,'GET',undefined,false,activeKey());
    $('dataOutput').textContent=JSON.stringify(data,null,2); $('dataOutput').hidden=false;
    status('keyStatus','GET berhasil · '+data.data.length+' data.');
});
function message(content,type,source) {
    const el=document.createElement('div');el.className='message '+type;el.textContent=content;
    if(source){const small=document.createElement('div');small.className='source';small.textContent=source;el.append(small);}
    $('messages').append(el);$('messages').scrollTop=$('messages').scrollHeight;
}
$('suggestions').addEventListener('click',e=>{
    if(e.target.tagName==='BUTTON'){$('question').value=e.target.textContent;$('question').focus();}
});
submit('chatForm','chatStatus',async form=>{
    const key=activeKey();const question=form.elements.pertanyaan.value.trim();
    if(!question) throw new Error('Isi pertanyaan.');
    message(question,'user');form.reset();status('chatStatus','Mengambil data salon dan menunggu AI…');
    const data=await call('/api/chatbot','POST',{pertanyaan:question},true,key);
    message(data.jawaban,'assistant',data.sumber.join(' • ')+' · '+data.model);
    status('chatStatus','');
});

const rupiah = value => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value));
let catalog = [], selectedOrder = null;
function showPanel(tab) {
    $('ordersPanel').hidden=tab!=='orders';
    $('keysPanel').hidden=tab!=='keys';
    $('chatPanel').hidden=tab!=='chat';
    document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));
    if(tab==='keys') loadKeys();
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showPanel(b.dataset.tab));
function fillSelect(el, rows, value, label, placeholder) {
    const previous=el.value;el.replaceChildren(new Option(placeholder,''));
    rows.forEach(row=>el.add(new Option(label(row),String(row[value]))));
    if([...el.options].some(o=>o.value===previous))el.value=previous;
}
async function loadChoices() {
    try{
        const [service,slots]=await Promise.all([
            call('/api/layanan'),call('/api/jadwal','GET',undefined,true)
        ]);
        catalog=service;
        fillSelect($('orderService'),service,'id_layanan',x=>x.nama_layanan+' · '+rupiah(x.harga),'Pilih layanan');
        fillSelect($('orderSchedule'),slots.filter(x=>x.tersedia && x.kuota>0),'id_jadwal',
            x=>x.tanggal+' · '+x.jam_mulai.slice(0,5)+'–'+x.jam_selesai.slice(0,5),'Pilih jadwal');
        updateEstimate();
    }catch(err){status('orderStatus','Gagal memuat pilihan: '+err.message);}
}
function updateEstimate(){
    const item=catalog.find(x=>String(x.id_layanan)===$('orderService').value);
    $('estimate').textContent=item?rupiah(Number(item.harga)*Number($('quantity').value||0)):'—';
}
$('quantity').addEventListener('input',updateEstimate);
$('orderService').addEventListener('change',updateEstimate);
async function loadOrders(){
    try{
        const query=$('search').value.trim();
        const rows=await call('/api/pemesanan'+(query?'?search='+encodeURIComponent(query):''),'GET',undefined,true);
        const container=$('orders');container.replaceChildren();
        if(!rows.length)container.textContent=query?'Tidak ada hasil pencarian.':'Belum ada pesanan.';
        rows.forEach(row=>{
            const wrap=document.createElement('div');wrap.className='order-row';
            const label=document.createElement('div');
            label.textContent='#'+row.id_pemesanan+' · '+row.kode_pemesanan;
            const meta=document.createElement('small');meta.textContent=row.status+' · '+row.tanggal+' · '+rupiah(row.total_harga);
            label.append(meta);wrap.append(label);
            const actions=document.createElement('div');actions.className='row-actions';
            const view=document.createElement('button');view.className='outline';view.textContent='Lihat';
            view.onclick=()=>loadDetail(row.id_pemesanan);actions.append(view);
            if(row.status==='Menunggu'){
                const del=document.createElement('button');del.className='outline';del.textContent='Hapus';
                del.onclick=async()=>{
                    if(!window.confirm('Hapus permanen pesanan ini? Kuota jadwal akan dikembalikan.'))return;
                    del.disabled=true;
                    try{
                        const result=await call('/api/pemesanan/'+row.id_pemesanan,'DELETE',undefined,true);
                        if(selectedOrder===row.id_pemesanan){$('detailBox').hidden=true;selectedOrder=null;}
                        status('listStatus',result.message);await Promise.all([loadChoices(),loadOrders()]);
                    }catch(err){status('listStatus',err.message);del.disabled=false;}
                };actions.append(del);
            }
            wrap.append(actions);container.append(wrap);
        });
    }catch(err){status('listStatus',err.message);}
}
async function loadDetail(id){
    try{
        const row=await call('/api/pemesanan/'+id,'GET',undefined,true);
        selectedOrder=id;
        const box=$('detailBox');box.hidden=false;box.className='detail-box';box.replaceChildren();
        const heading=document.createElement('h3');heading.textContent='Detail pesanan #'+row.id_pemesanan;box.append(heading);
        const total=document.createElement('p');total.textContent=row.status+' · Total '+rupiah(row.total_harga);box.append(total);
        (row.detail||[]).forEach(item=>{
            const wrap=document.createElement('div');wrap.className='detail-item';
            const title=document.createElement('strong');title.textContent=item.nama_layanan+' · '+rupiah(item.harga)+' / unit';wrap.append(title);
            const qty=document.createElement('p');qty.textContent='Jumlah: '+item.jumlah;wrap.append(qty);
            if(row.status==='Menunggu'){
                const form=document.createElement('form');form.className='edit-qty';
                const label=document.createElement('label');label.textContent='Jumlah';
                const input=document.createElement('input');input.type='number';input.min='1';input.max='20';input.required=true;input.value=item.jumlah;label.append(input);
                const btn=document.createElement('button');btn.className='outline';btn.textContent='Ubah jumlah';form.append(label,btn);
                form.onsubmit=async e=>{
                    e.preventDefault();btn.disabled=true;
                    try{
                        const result=await call('/api/pemesanan/'+id,'PUT',{id_detail:item.id_detail,jumlah:Number(input.value)},true);
                        status('listStatus',result.message);await Promise.all([loadOrders(),loadDetail(id)]);
                    }catch(err){status('listStatus',err.message);btn.disabled=false;}
                };wrap.append(form);
            }
            box.append(wrap);
        });
    }catch(err){status('listStatus',err.message);}
}
submit('orderForm','orderStatus',async form=>{
    const v=formValues(form);
    const result=await call('/api/pemesanan','POST',{
        id_layanan:Number(v.id_layanan),id_jadwal:Number(v.id_jadwal),jumlah:Number(v.jumlah)
    },true);
    $('search').value=''; status('orderStatus',result.message);
    await Promise.all([loadChoices(),loadOrders()]);
    await loadDetail(result.data[0].id_pemesanan);
});
$('searchForm').onsubmit=e=>{e.preventDefault();status('listStatus','');$('detailBox').hidden=true;selectedOrder=null;loadOrders();};

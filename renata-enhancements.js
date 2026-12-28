// Melhorias adicionais do Espaço Beleza Renata Stavick
(function(){
  const PIX_KEY='70049900000109';
  const WA='5511974988468';
  function toast(msg){if(typeof showToast==='function')showToast(msg);}
  function tlv(id,value){value=String(value);return id+String(value.length).padStart(2,'0')+value;}
  function pixPayload(){
    const merchant=tlv('00','BR.GOV.BCB.PIX')+tlv('01',PIX_KEY);
    const fields=tlv('00','01')+tlv('01','11')+tlv('26',merchant)+tlv('52','0000')+tlv('53','986')+tlv('58','BR')+tlv('59','RENATA STAVICK')+tlv('60','BRAGANCA')+tlv('62',tlv('05','***'))+'6304';
    let crc=0xFFFF;for(let i=0;i<fields.length;i++){crc^=fields.charCodeAt(i)<<8;for(let j=0;j<8;j++)crc=crc&0x8000?(crc<<1)^0x1021:crc<<1;crc&=0xFFFF;}
    return fields+crc.toString(16).toUpperCase().padStart(4,'0');
  }
  function addPixQr(panel){
    const holder=document.createElement('div');holder.className='flex flex-col items-center gap-2 rounded-xl bg-white p-3 border border-emerald-100';
    holder.innerHTML='<div id="renataPixQr" class="min-h-[180px] min-w-[180px] flex items-center justify-center"></div><span class="text-[10px] text-emerald-800 text-center">Escaneie o QR Code no aplicativo do seu banco</span>';
    const actions=panel.querySelector('.grid');if(actions)panel.insertBefore(holder,actions);
    const draw=()=>{if(window.QRCode&&document.getElementById('renataPixQr')){document.getElementById('renataPixQr').innerHTML='';new QRCode(document.getElementById('renataPixQr'),{text:pixPayload(),width:180,height:180,colorDark:'#173d2b',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});}};
    if(window.QRCode)draw();else{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';s.onload=draw;document.head.appendChild(s);}
  }
  function getService(){
    return typeof getCombinedService==='function'
      ? getCombinedService(document.getElementById('bookingServiceSelect')?.value,document.getElementById('bookingAdditionalServiceSelect')?.value||'')
      : null;
  }
  window.copyRenataPix=function(){
    const fallback=()=>{const el=document.createElement('textarea');el.value=PIX_KEY;document.body.appendChild(el);el.select();document.execCommand('copy');el.remove();toast('Chave Pix copiada!');};
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(PIX_KEY).then(()=>toast('Chave Pix copiada!')).catch(fallback);else fallback();
  };
  window.copyRenataPixPayload=function(){
    const payload=pixPayload();
    const fallback=()=>{const el=document.createElement('textarea');el.value=payload;document.body.appendChild(el);el.select();document.execCommand('copy');el.remove();toast('Código Pix copia e cola copiado!');};
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(payload).then(()=>toast('Código Pix copia e cola copiado!')).catch(fallback);else fallback();
  };
  window.sendPixWhatsApp=function(){
    const service=getService(),amount=service?Number(service.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'';
    const msg='Olá, Renata! Quero pagar pelo Pix. Chave CNPJ: '+PIX_KEY+'.'+(amount?' Valor do procedimento: '+amount+'.':'')+' Pode confirmar os dados para transferência?';
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
  };
  function enhanceLookup(){
    const original=window.lookupBooking;
    if(typeof original!=='function'||original.__phoneEnhanced)return;
    const enhanced=async function(){
      const field=document.getElementById('lookupTokenInput'),raw=(field?.value||'').trim();let digits=raw.replace(/\D/g,'');
      if((digits.length===12||digits.length===13)&&digits.startsWith('55'))digits=digits.slice(2);
      if(digits.length===10||digits.length===11){
        try{
          const result=await renataApi('lookup-phone',{lookupPhone:digits});
          if(!result.appointment?.token)throw new Error('Nenhum agendamento encontrado para esse WhatsApp.');
          field.value=result.appointment.token;
          return await original();
        }catch(e){const box=document.getElementById('lookupResultContainer');if(box)box.innerHTML='<div class="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center text-xs text-rose-700"><b>Agendamento não encontrado.</b><p class="mt-1">'+String(e.message||'Confira o WhatsApp informado.')+'</p></div>';return;}
      }
      return original();
    };
    enhanced.__phoneEnhanced=true;window.lookupBooking=enhanced;
  }
  function serviceCategoryFix(){
    if(typeof bookingCategories==='undefined'||!Array.isArray(bookingCategories))return;
    const rules={
      unhas:/unha|esmalta|manicure|pedicure|fibra|gel|blindagem|alongamento/i,
      cilios:/cílios|cilios|lash|volume brasileiro|volume egípcio|mega volume|efeito fox/i,
      sobrancelhas:/sobrancelha|henna|brow|design/i,
      facial:/pele|facial|hidragloss|hydra gloss|dermaplaning/i,
      remocao:/remoção|remocao/i
    };
    bookingCategories.forEach(c=>{
      const original=c.match,rx=rules[c.id];if(!rx)return;
      c.match=function(service){
        return original(service)||rx.test(String(service?.name||''))||rx.test(String(service?.id||''));
      };
    });
    if(typeof renderBookingServicesSelect==='function')renderBookingServicesSelect();
  }
  function renderManualTimes(){
    const box=document.getElementById('manualTimePicker'),date=document.getElementById('manualDate'),timeInput=document.getElementById('manualTime');
    if(!box||!date||!timeInput)return;
    const service=typeof getCombinedService==='function'?getCombinedService(document.getElementById('manualService')?.value,document.getElementById('manualAdditionalService')?.value||''):null,day=date.value;
    if(!day||!service){timeInput.value='';box.innerHTML='<p class="text-xs text-nude-700 bg-nude-50 rounded-xl p-3">Escolha a data e o procedimento para visualizar os horários livres.</p>';return;}
    const duration=Number(service.duration)||60,bookings=state.appointments.filter(a=>a.date===day&&a.status!=='rejected'&&a.status!=='cancelled'),blocks=(state.manualBlocks||[]).filter(b=>b.date===day),now=new Date(),slots=[];
    for(let m=480;m<=1140;m+=30){
      const end=m+duration;
      const conflict=bookings.some(a=>m<timeToMinutes(a.time)+(Number(a.duration)||60)&&end>timeToMinutes(a.time))||blocks.some(b=>m<timeToMinutes(b.end)&&end>timeToMinutes(b.start));
      const past=day===localTodayISO()&&m<=now.getHours()*60+now.getMinutes();
      slots.push({time:minutesToTime(m),free:!conflict&&!past});
    }
    const groups=[{title:'Manhã',items:slots.filter(x=>timeToMinutes(x.time)<720)},{title:'Tarde',items:slots.filter(x=>timeToMinutes(x.time)>=720&&timeToMinutes(x.time)<1080)},{title:'Noite',items:slots.filter(x=>timeToMinutes(x.time)>=1080)}];
    box.innerHTML=groups.map(g=>'<div class="time-group"><div class="time-group-title">'+g.title+'</div><div class="time-grid">'+g.items.map(x=>'<button type="button" '+(x.free?'':'disabled')+' class="time-option '+(timeInput.value===x.time?'is-selected':'')+'" '+(x.free?'data-manual-time="'+x.time+'"':'')+' title="'+(x.free?'Horário livre':'Horário ocupado')+'">'+x.time+'</button>').join('')+'</div></div>').join('')+'<div class="slot-legend"><span><i class="slot-dot" style="background:#fff;border:1px solid #b76e79"></i>Livre</span><span><i class="slot-dot" style="background:#e5e1e1"></i>Ocupado / indisponível</span></div>';
    box.querySelectorAll('[data-manual-time]').forEach(btn=>btn.addEventListener('click',()=>{timeInput.value=btn.dataset.manualTime;renderManualTimes();}));
  }
  function setupManualCalendar(){
    const date=document.getElementById('manualDate'),time=document.getElementById('manualTime'),service=document.getElementById('manualService'),additional=document.getElementById('manualAdditionalService');
    if(!date||!time)return;
    time.classList.add('hidden');time.type='hidden';
    const grid=time.parentElement;
    if(grid&&!document.getElementById('manualTimePicker')){const box=document.createElement('div');box.id='manualTimePicker';box.className='col-span-2 time-groups';grid.appendChild(box);}
    date.min=typeof localTodayISO==='function'?localTodayISO():'';
    date.addEventListener('change',renderManualTimes);service?.addEventListener('change',()=>{updateAdditional();renderManualTimes();});additional?.addEventListener('change',renderManualTimes);
    updateAdditional();renderManualTimes();
  }
  function updateAdditional(){
    const primary=document.getElementById('manualService'),additional=document.getElementById('manualAdditionalService');
    if(!primary||!additional||!Array.isArray(state.services))return;
    const previous=additional.value;
    additional.innerHTML='<option value="">Nenhum adicional</option>'+state.services.filter(s=>String(s.id)!==String(primary.value)).map(s=>'<option value="'+String(s.id).replace(/"/g,'&quot;')+'">'+String(s.name).replace(/</g,'&lt;')+' — '+(Number(s.duration)||60)+' min</option>').join('');
    if(state.services.some(s=>String(s.id)===previous&&String(s.id)!==String(primary.value)))additional.value=previous;
  }
  const originalManual=window.renderManualServiceOptions;
  if(typeof originalManual==='function'&&!originalManual.__calendarEnhanced){
    const wrapped=function(){originalManual();updateAdditional();renderManualTimes();};
    wrapped.__calendarEnhanced=true;window.renderManualServiceOptions=wrapped;
  }

  // Dezembro/2026: permitir agendamentos até 22h e repetir o mesmo procedimento.
  const originalChosenServices=window.getChosenServices;
  window.getChosenServices=function(primaryId,additionalId){
    return [primaryId,additionalId].filter(Boolean).map(id=>state.services.find(s=>String(s.id)===String(id))).filter(Boolean);
  };
  window.getCombinedService=function(primaryId,additionalId){
    const items=window.getChosenServices(primaryId,additionalId);
    if(!items.length)return null;
    return {...items[0],id:items[0].id,serviceIds:items.map(s=>s.id),name:items.map(s=>s.name).join(' + '),price:items.reduce((n,s)=>n+(Number(s.price)||0),0),duration:items.reduce((n,s)=>n+(Number(s.duration)||60),0)};
  };
  const originalRenderTimes=window.renderTimes;
  window.renderTimes=function(){
    const date=document.getElementById('bookingDateInput')?.value||'';
    if(date<'2027-01-01'||date>'2026-12-31')return originalRenderTimes();
    const serviceId=document.getElementById('bookingServiceSelect')?.value||'';
    const additional=document.getElementById('bookingAdditionalServiceSelect');
    if(additional&&serviceId){
      const current=additional.value;
      const opts='<option value="">Nenhum adicional</option>'+state.services.map(s=>'<option value="'+String(s.id).replace(/"/g,'&quot;')+'">'+escapeHtml(s.name)+' — '+formatMoney(s.price)+' ('+(Number(s.duration)||60)+' min)</option>').join('');
      additional.innerHTML=opts;
      if(state.services.some(s=>String(s.id)===String(current)))additional.value=current;
    }
    originalRenderTimes();
    const timeSelect=document.getElementById('bookingTimeSelect');
    const visual=document.getElementById('visualTimePicker');
    const selected=getCombinedService(serviceId,additional?.value||'');
    if(!selected||!date||!timeSelect||!visual)return;
    const duration=Number(selected.duration)||60, bookings=state.appointments.filter(a=>a.date===date&&a.status!=='rejected'&&a.status!=='cancelled'), blocks=(state.manualBlocks||[]).filter(b=>b.date===date);
    const available=[],blocked=[];
    for(let m=480;m+duration<=1320;m+=30){
      const end=m+duration;
      const collision=bookings.some(a=>m<timeToMinutes(a.time)+(Number(a.duration)||60)&&end>timeToMinutes(a.time))||blocks.some(b=>m<timeToMinutes(b.end)&&end>timeToMinutes(b.start));
      const past=date===localTodayISO()&&m<=new Date().getHours()*60+new Date().getMinutes();
      (collision||past?blocked:available).push(minutesToTime(m));
    }
    timeSelect.innerHTML='<option value="">Selecione um horário</option>'+available.map(t=>'<option value="'+t+'">'+t+'</option>').join('');
    const current=timeSelect.value;
    const all=[...available,...blocked].sort((a,b)=>timeToMinutes(a)-timeToMinutes(b));
    const groups=[{title:'Manhã',times:all.filter(t=>timeToMinutes(t)<720)},{title:'Tarde',times:all.filter(t=>timeToMinutes(t)>=720&&timeToMinutes(t)<1080)},{title:'Noite',times:all.filter(t=>timeToMinutes(t)>=1080)}];
    visual.innerHTML=groups.map(g=>'<div class="time-group"><div class="time-group-title">'+g.title+'</div><div class="time-grid">'+g.times.map(t=>{const free=available.includes(t);return '<button type="button" '+(free?'':'disabled')+' class="time-option '+(t===current?'is-selected ':'')+(free?'':'opacity-60')+'" '+(free?'onclick="selectVisualTime(\''+t+'\')"':'')+'>'+t+'</button>';}).join('')+'</div></div>').join('')+'<p class="text-[10px] text-nude-600">Horário especial de dezembro: agendamentos até 22h. Os períodos ocupados continuam bloqueados.</p>';
    updateSelectedTimeInfo();
  };

  // Usa a lista suspensa visual do painel e impede que o campo perca foco
  // antes do clique na cliente escolhida.
  function enhanceManualClientPicker(){
    const field=document.getElementById('manualName');
    const box=document.getElementById('manualClientSuggestions');
    if(!field||!field.parentElement)return;
    // O seletor de clientes passa a ser um select nativo, igual ao seletor
    // de procedimentos: ao tocar, abre a lista própria do sistema.
    let select=document.getElementById('manualClientSelect');
    if(!select){
      select=document.createElement('select');
      select.id='manualClientSelect';
      select.className='w-full bg-nude-50 border border-nude-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-300';
      select.innerHTML='<option value="">Selecione uma cliente cadastrada</option>';
      field.parentElement.insertBefore(select,field);
      field.placeholder='Digite o nome da nova cliente';
      field.classList.add('hidden');
      if(box)box.classList.add('hidden');
      select.addEventListener('change',()=>{
        const value=select.value;
        const phone=document.getElementById('manualPhone');
        if(value==='__new__'){
          field.value='';
          field.classList.remove('hidden');
          field.focus();
          if(phone)phone.value='';
          return;
        }
        const client=getManualClientList().find(c=>c.key===value);
        field.value=client?client.name:'';
        field.classList.add('hidden');
        if(phone)phone.value=client?.phone||'';
      });
    }
    const current=field.value.trim();
    const clients=getManualClientList();
    select.innerHTML='<option value="">Selecione uma cliente cadastrada</option>'+
      clients.map(c=>'<option value="'+c.key.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+String(c.name).replace(/&/g,'&amp;').replace(/</g,'&lt;')+(c.phone?' — '+String(c.phone):'')+'</option>').join('')+
      '<option value="__new__">+ Cadastrar nova cliente</option>';
    const match=clients.find(c=>c.name.toLocaleLowerCase('pt-BR')===current.toLocaleLowerCase('pt-BR'));
    if(match){select.value=match.key;field.classList.add('hidden');}
    else if(current){select.value='__new__';field.classList.remove('hidden');}
    else {select.value='';field.classList.add('hidden');}
  }
  function getManualClientList(){
    const map=new Map();
    const add=(c)=>{const name=String(c?.name||'').trim();if(!name)return;const phone=String(c?.phone||'');const key=name.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');const prev=map.get(key);map.set(key,{key,name:prev?.name||name,phone:phone||prev?.phone||''});};
    (Array.isArray(state.clients)?state.clients:[]).forEach(add);
    (Array.isArray(state.appointments)?state.appointments:[]).forEach(add);
    (Array.isArray(state.clientHistory)?state.clientHistory:[]).forEach(add);
    return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  const originalRenderAdmin=window.renderAdmin;
  if(typeof originalRenderAdmin==='function'&&!originalRenderAdmin.__clientPickerEnhanced){
    const wrappedRenderAdmin=function(){const result=originalRenderAdmin.apply(this,arguments);enhanceManualClientPicker();return result;};
    wrappedRenderAdmin.__clientPickerEnhanced=true;window.renderAdmin=wrappedRenderAdmin;
  }
  // Aplica as regras também imediatamente, sem depender do momento do DOMContentLoaded.
  serviceCategoryFix();
  document.addEventListener('DOMContentLoaded',()=>{
    const lookupLabel=document.querySelector('#lookupView label');if(lookupLabel)lookupLabel.textContent='WhatsApp cadastrado ou código do agendamento';const lookupInput=document.getElementById('lookupTokenInput');if(lookupInput)lookupInput.placeholder='Digite seu WhatsApp com DDD ou código';const lookupIntro=document.querySelector('#lookupView .text-center p');if(lookupIntro)lookupIntro.textContent='Consulte seu agendamento usando o WhatsApp informado na reserva ou o código recebido.';
    const summary=document.getElementById('bookingPaymentSummary');
    if(summary&&!document.getElementById('renataPixPanel')){
      const panel=document.createElement('div');panel.id='renataPixPanel';panel.className='mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 space-y-2';
      panel.innerHTML='<div class="flex items-center justify-between gap-2"><b class="text-xs text-emerald-900">Pague pelo Pix</b><span class="text-[10px] text-emerald-700">Chave CNPJ</span></div><p class="font-mono text-sm font-bold text-emerald-900 break-all">'+PIX_KEY+'</p><div class="grid grid-cols-2 gap-2"><button type="button" onclick="copyRenataPix()" class="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">Copiar chave</button><button type="button" onclick="copyRenataPixPayload()" class="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">Copiar Pix copia e cola</button><button type="button" onclick="sendPixWhatsApp()" class="col-span-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><i class="fab fa-whatsapp mr-1"></i>Enviar pelo WhatsApp</button></div><p class="text-[10px] text-emerald-800">Depois de copiar, abra o aplicativo do seu banco e escolha Pix. Você também pode escanear o QR Code acima. Confira os dados da Renata antes de confirmar a transferência.</p>';
      summary.appendChild(panel);addPixQr(panel);
    }
    const manualName=document.getElementById('manualName');
    if(manualName&&!document.getElementById('manualClientAutofillNote')){const note=document.createElement('p');note.id='manualClientAutofillNote';note.className='text-[10px] text-nude-600';note.textContent='Escolha uma cliente cadastrada para preencher WhatsApp e último procedimento.';manualName.insertAdjacentElement('afterend',note);}
    enhanceManualClientPicker();enhanceLookup();serviceCategoryFix();setupManualCalendar();
  });
})();
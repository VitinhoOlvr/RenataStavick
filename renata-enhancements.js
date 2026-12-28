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
      unhas:/unha|esmalt|manicure|pedicure|p[eé]\s*tradicional|m[aã]o\s*tradicional|fibra|gel|blindagem|alongamento|banho de gel/i,
      cilios:/cílios|cilios|lash|volume brasileiro|volume egípcio|mega volume|efeito fox/,
      sobrancelhas:/sobrancelha|henna|brow|design/,
      facial:/pele|facial|hidragloss|hydra gloss|dermaplaning/,
      remocao:/remoção|remocao/
    };
    bookingCategories.forEach(c=>{
      const old=c.match,rx=rules[c.id];if(!rx)return;
      c.match=function(s){return old(s)||rx.test(String(s.name||''));};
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

  function enhanceManualClientPicker(){
    const nameField=document.getElementById('manualName'),phoneField=document.getElementById('manualPhone'),serviceField=document.getElementById('manualService');
    if(!nameField||!phoneField)return;
    let list=document.getElementById('manualClientOptions');
    if(!list){list=document.createElement('datalist');list.id='manualClientOptions';nameField.insertAdjacentElement('afterend',list);nameField.setAttribute('list','manualClientOptions');}
    const records=[];
    (Array.isArray(state.clientDirectory)?state.clientDirectory:[]).forEach(c=>{if(c.name)records.push(c);});
    (Array.isArray(state.clientHistory)?state.clientHistory:[]).forEach(h=>{if(h.name)records.push(h);});
    const byName=new Map();
    records.forEach(r=>{
      const key=String(r.name||'').trim().toLocaleLowerCase('pt-BR');if(!key)return;
      const previous=byName.get(key),stamp=String(r.completedAt||r.realizedDate||r.date||'');
      if(!previous||stamp>previous.stamp||(!previous.phone&&r.phone))byName.set(key,{name:r.name,phone:r.phone||'',stamp,service:r.service||'',serviceId:r.serviceId||''});
    });
    (Array.isArray(state.appointments)?state.appointments:[]).forEach(a=>{const key=String(a.name||'').trim().toLocaleLowerCase('pt-BR');if(key&&!byName.has(key))byName.set(key,{name:a.name,phone:a.phone||'',stamp:'',service:'',serviceId:''});});
    list.innerHTML=[...byName.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(c=>'<option value="'+String(c.name).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></option>').join('');
    if(!nameField.dataset.clientPickerBound){
      nameField.dataset.clientPickerBound='1';
      const fill=()=>{
        const typed=nameField.value.trim().toLocaleLowerCase('pt-BR'),match=byName.get(typed);if(!match)return;
        if(match.phone)phoneField.value=match.phone;
        let procedure=null;
        if(match.serviceId)procedure=(state.services||[]).find(s=>String(s.id)===String(match.serviceId));
        if(!procedure&&match.service)procedure=(state.services||[]).find(s=>String(s.name||'').trim().toLocaleLowerCase('pt-BR')===String(match.service).trim().toLocaleLowerCase('pt-BR'));
        if(procedure&&serviceField){serviceField.value=procedure.id;serviceField.dispatchEvent(new Event('change',{bubbles:true}));}
        const note=document.getElementById('manualClientAutofillNote');
        if(note)note.textContent=(match.phone?'WhatsApp preenchido. ':'')+(procedure?'Último procedimento selecionado: '+procedure.name+'. ':'')+'Preencha a data e o horário.';
      };
      nameField.addEventListener('change',fill);nameField.addEventListener('blur',fill);
    }
  }
  const originalRenderAdmin=window.renderAdmin;
  if(typeof originalRenderAdmin==='function'&&!originalRenderAdmin.__clientPickerEnhanced){
    const wrappedRenderAdmin=function(){const result=originalRenderAdmin.apply(this,arguments);enhanceManualClientPicker();return result;};
    wrappedRenderAdmin.__clientPickerEnhanced=true;window.renderAdmin=wrappedRenderAdmin;
  }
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
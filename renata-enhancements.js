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

// Agenda visual semanal exclusiva do painel administrativo Renata Stavick.
(function(){
  if(window.__renataVisualAgendaInstalled)return;
  window.__renataVisualAgendaInstalled=true;
  const DAY_START=8*60,DAY_END=22*60,PIXELS_PER_MINUTE=1.15;
  let selectedDay='';
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const fromISO=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return new Date(y||2026,(m||1)-1,d||1,12);};
  const escape=s=>typeof escapeHtml==='function'?escapeHtml(s):String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const money=n=>typeof formatMoney==='function'?formatMoney(n):'R$ '+Number(n||0).toFixed(2);
  const statusLabel=a=>a.status==='completed'?'Realizado':a.status==='confirmed'?'Confirmado':a.status==='pending'?'Por confirmar':'Cancelado';
  function ensureStyles(){
    if(document.getElementById('renata-visual-agenda-style'))return;
    const style=document.createElement('style');style.id='renata-visual-agenda-style';
    style.textContent=`
      #renataVisualAgenda{font-family:inherit;color:#463638}
      #renataVisualAgenda .rva-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
      #renataVisualAgenda .rva-day{border:1px solid #eadcda;background:#fffaf7;border-radius:12px;padding:8px 2px;text-align:center;color:#7e6664;min-width:0}
      #renataVisualAgenda .rva-day strong{display:block;font-size:15px;color:#463638;margin-top:3px}
      #renataVisualAgenda .rva-day.active{background:#b76e79;border-color:#b76e79;color:white}
      #renataVisualAgenda .rva-day.active strong{color:white}
      #renataVisualAgenda .rva-scroll{overflow:auto;max-height:70vh;border:1px solid #eadcda;border-radius:14px;background:#fff}
      #renataVisualAgenda .rva-timeline{position:relative;min-width:270px;margin-left:48px;height:${(DAY_END-DAY_START)*PIXELS_PER_MINUTE}px;background:repeating-linear-gradient(to bottom,transparent 0,​transparent ${30*PIXELS_PER_MINUTE-1}px,#eee5e1 ${30*PIXELS_PER_MINUTE-1}px,#eee5e1 ${30*PIXELS_PER_MINUTE}px)}
      #renataVisualAgenda .rva-hour{position:absolute;left:-48px;width:42px;transform:translateY(-8px);font-size:11px;color:#9b8580;text-align:right}
      #renataVisualAgenda .rva-appt{position:absolute;left:5px;right:5px;border:1px solid;border-left-width:4px;border-radius:9px;padding:5px 8px;overflow:hidden;text-align:left;cursor:pointer;font-size:11px;line-height:1.35;box-shadow:0 2px 5px #4636380b}
      #renataVisualAgenda .rva-appt:focus-visible{outline:3px solid #9e5661;outline-offset:2px}
      #renataVisualAgenda .rva-appt .rva-time{font-weight:800;font-size:10px;display:block;margin-bottom:2px}
      #renataVisualAgenda .rva-empty{position:absolute;inset:0;display:grid;place-items:center;color:#9b8580;font-size:12px;pointer-events:none}
      #renataAppointmentSheet{position:fixed;inset:0;z-index:9999;background:#2b202277;display:none;align-items:flex-end;justify-content:center;padding:12px}
      #renataAppointmentSheet.open{display:flex}
      #renataAppointmentSheet .rva-sheet{background:#fffaf7;border:1px solid #eadcda;border-radius:22px 22px 16px 16px;padding:18px;width:min(100%,480px);max-height:82vh;overflow:auto;box-shadow:0 18px 60px #2b202244}
      #renataAppointmentSheet button{border:1px solid #eadcda;border-radius:12px;padding:11px 10px;font-size:12px;font-weight:700;background:#fff;color:#704b4b}
      #renataAppointmentSheet .rva-primary{background:#b76e79;color:white;border-color:#b76e79}
      @media(min-width:640px){#renataAppointmentSheet{align-items:center}}
    `;
    document.head.appendChild(style);
  }
  function buildHost(){
    const panel=document.getElementById('renataTabAgenda');if(!panel)return null;
    let host=document.getElementById('renataVisualAgenda');
    if(!host){host=document.createElement('section');host.id='renataVisualAgenda';host.className='bg-white rounded-2xl border border-nude-200 shadow-sm p-3 sm:p-5 space-y-3';panel.insertBefore(host,panel.firstChild);}
    return host;
  }
  function openSheet(id){
    const a=(state.appointments||[]).find(x=>String(x.id)===String(id));if(!a)return;
    const sheet=document.getElementById('renataAppointmentSheet');if(!sheet)return;
    const phone=String(a.phone||'').replace(/\D/g,'');
    const whatsapp=phone?(phone.startsWith('55')?phone:'55'+phone):'';
    const date=a.date?fromISO(a.date).toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}):'Data não informada';
    const total=(a.payments||[]).reduce((n,p)=>n+Number(p.amount||0),0);
    const balance=Math.max(0,Number(a.balanceDue??(Number(a.price||0)-total))||0);
    sheet.innerHTML=`<div class="rva-sheet">
      <div class="flex items-start justify-between gap-3"><div><p class="text-[10px] uppercase tracking-widest font-bold text-rose-600">Detalhes do atendimento</p><h3 class="font-serif text-xl text-nude-900">${escape(a.name||'Cliente')}</h3><p class="text-xs text-nude-700">${escape(a.service||'Procedimento')}</p></div><button type="button" aria-label="Fechar" onclick="document.getElementById('renataAppointmentSheet').classList.remove('open')">✕</button></div>
      <div class="my-4 rounded-xl bg-nude-50 border border-nude-200 p-3 text-xs text-nude-800 space-y-1"><p><b>Horário:</b> ${escape(a.time||'--:--')} – ${escape(a.endTime||'--:--')}</p><p><b>Data:</b> ${escape(date)}</p><p><b>Status:</b> ${statusLabel(a)}</p><p><b>Valor:</b> ${money(a.price)}</p>${a.note?`<p><b>Observação:</b> ${escape(a.note)}</p>`:''}</div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="rva-primary" ${phone?`onclick="window.location.href='tel:${phone}'"`:'disabled'}>☎ Ligar</button>
        <button type="button" class="rva-primary" ${whatsapp?`onclick="window.open('https://wa.me/${whatsapp}','_blank','noopener,noreferrer')"`:'disabled'}>WhatsApp · Abrir chat</button>
        <button type="button" ${whatsapp?`onclick="window.renataAgendaMessage('${String(a.id).replace(/'/g,'')}','reminder')"`:'disabled'}>Enviar lembrete</button>
        <button type="button" ${whatsapp?`onclick="window.renataAgendaMessage('${String(a.id).replace(/'/g,'')}','custom')"`:'disabled'}>Mensagem pré-definida</button>
        <button type="button" onclick="editAppointment('${String(a.id).replace(/'/g,'' )}');document.getElementById('renataAppointmentSheet').classList.remove('open')">✎ Editar</button>
        <button type="button" onclick="if(confirm('Deseja cancelar este agendamento?')){removeAppointment('${String(a.id).replace(/'/g,'')}');document.getElementById('renataAppointmentSheet').classList.remove('open')}">Excluir / cancelar</button>
      </div>
      <div class="mt-3 rounded-xl border border-nude-200 p-3"><p class="text-xs font-bold text-nude-900 mb-2">Adicionar cobrança</p><p class="text-xs text-nude-700 mb-2">Saldo pendente: <b>${money(balance)}</b></p><div class="flex gap-2"><input id="rvaChargeAmount" type="number" min="0.01" max="${balance.toFixed(2)}" step="0.01" placeholder="Valor recebido (R$)" class="min-w-0 flex-1 rounded-xl border border-nude-200 bg-white px-3 py-2 text-xs"><button type="button" class="rva-primary" onclick="window.renataAgendaCharge('${String(a.id).replace(/'/g,'')}')">Registrar</button></div></div>
      <button type="button" class="w-full mt-3" onclick="document.getElementById('renataAppointmentSheet').classList.remove('open')">Fechar</button>
    </div>`;
    sheet.classList.add('open');
  }
  window.renataAgendaMessage=function(id,type){
    const a=(state.appointments||[]).find(x=>String(x.id)===String(id));if(!a)return;
    const phone=String(a.phone||'').replace(/\D/g,'');if(!phone)return;
    const number=phone.startsWith('55')?phone:'55'+phone;
    const date=a.date?fromISO(a.date).toLocaleDateString('pt-BR'):'data combinada';
    const defaultText=type==='reminder'?`Olá, ${a.name||'tudo bem'}! 💗 Passando para lembrar do seu horário no Espaço Beleza Renata Stavick, dia ${date}, às ${a.time}. Te espero!`:`Olá, ${a.name||'tudo bem'}! Aqui é a Renata. Estou entrando em contato sobre seu atendimento de ${a.service||'procedimento'} no dia ${date}, às ${a.time}. 💗`;
    const msg=type==='custom'?prompt('Mensagem para a cliente:',defaultText):defaultText;if(msg===null)return;
    window.open('https://wa.me/'+number+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
  };
  window.renataAgendaCharge=function(id){
    const field=document.getElementById('rvaChargeAmount'),a=(state.appointments||[]).find(x=>String(x.id)===String(id));if(!a||!field)return;
    if(a.status!=='confirmed'&&a.status!=='completed'){alert('Confirme o atendimento antes de registrar uma cobrança.');return;}
    const hidden=document.createElement('input');hidden.type='hidden';hidden.id='payment-'+id;hidden.value=field.value;document.body.appendChild(hidden);
    try{registerDayPayment(id);}finally{hidden.remove();}
    document.getElementById('renataAppointmentSheet')?.classList.remove('open');
  };
  function render(){
    if(!window.isAdminLoggedIn && typeof isAdminLoggedIn!=='undefined'&&!isAdminLoggedIn)return;
    const host=buildHost();if(!host||typeof state==='undefined')return;
    ensureStyles();
    if(!selectedDay){const date=document.getElementById('adminFilterDate')?.value;selectedDay=date||iso(new Date());}
    const base=fromISO(selectedDay),weekStart=new Date(base);weekStart.setDate(base.getDate()-base.getDay());
    const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
    const week=Array.from({length:7},(_,i)=>{const d=new Date(weekStart);d.setDate(weekStart.getDate()+i);const key=iso(d);return `<button type="button" class="rva-day ${key===selectedDay?'active':''}" onclick="window.renataAgendaSelectDay('${key}')"><span class="text-[10px]">${dayNames[i]}</span><strong>${d.getDate()}</strong></button>`;}).join('');
    const month=base.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    const appts=(state.appointments||[]).filter(a=>a.date===selectedDay&&!['rejected','cancelled'].includes(a.status)&&a.time);
    const blocks=(state.manualBlocks||[]).filter(b=>b.date===selectedDay);
    const hourMarks=Array.from({length:29},(_,i)=>{const m=DAY_START+i*30;return `<span class="rva-hour" style="top:${i*30*PIXELS_PER_MINUTE}px">${pad(Math.floor(m/60))}:${pad(m%60)}</span>`;}).join('');
    const colors=a=>a.status==='completed'?['#e7f3e9','#9ac5a1','#326b40']:a.status==='pending'?['#fff1df','#e8c18b','#80551e']:['#f8e8e9','#d9a3a7','#874b55'];
    const appointmentBlocks=appts.map(a=>{
      const start=timeToMinutes(a.time),duration=Math.max(15,Number(a.duration)||60),top=(start-DAY_START)*PIXELS_PER_MINUTE,height=Math.max(32,duration*PIXELS_PER_MINUTE),c=colors(a);
      if(start<DAY_START||start>=DAY_END)return '';
      return `<button type="button" class="rva-appt" style="top:${top}px;height:${Math.min(height,(DAY_END-start)*PIXELS_PER_MINUTE)}px;background:${c[0]};border-color:${c[1]};color:${c[2]}" onclick="window.renataAgendaOpen('${String(a.id).replace(/'/g,'')}')" aria-label="${escape(a.name)} ${escape(a.time)}"><span class="rva-time">${escape(a.time)} – ${escape(a.endTime||minutesToTime(start+duration))} · ${statusLabel(a)}</span><b>${escape(a.name||'Cliente')}</b><br>${escape(a.service||'Procedimento')}${a.note?'<br>✎ '+escape(a.note):''}</button>`;
    }).join('');
    const blockHtml=blocks.map(b=>{const start=timeToMinutes(b.start),height=Math.max(25,(timeToMinutes(b.end)-start)*PIXELS_PER_MINUTE);return `<div class="absolute left-1 right-1 border border-dashed border-nude-300 bg-nude-100/90 text-nude-700 rounded-md px-2 py-1 text-[10px] overflow-hidden pointer-events-none" style="top:${(start-DAY_START)*PIXELS_PER_MINUTE}px;height:${height}px">Indisponível · ${escape(b.reason||'Bloqueio')}</div>`;}).join('');
    host.innerHTML=`<div class="flex items-center justify-between gap-2"><div><p class="text-[10px] uppercase tracking-widest font-bold text-rose-600">Agenda profissional</p><h3 class="font-serif text-xl text-nude-900 capitalize">${month}</h3></div><div class="flex gap-2"><button type="button" class="rounded-xl border border-nude-200 bg-nude-50 px-3 py-2 text-xs font-bold" onclick="window.renataAgendaMove(-7)">‹ Semana</button><button type="button" class="rounded-xl bg-rose-500 text-white px-3 py-2 text-xs font-bold" onclick="window.renataAgendaToday()">Hoje</button><button type="button" class="rounded-xl border border-nude-200 bg-nude-50 px-3 py-2 text-xs font-bold" onclick="window.renataAgendaMove(7)">Semana ›</button></div></div>
      <div class="rva-week">${week}</div>
      <div class="flex items-center justify-between gap-2"><p class="text-xs font-semibold text-nude-800">${base.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</p><button type="button" class="rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white" onclick="switchRenataAdminTab('encaixes')">＋ Novo encaixe</button></div>
      <div class="flex flex-wrap gap-3 text-[10px] text-nude-700"><span>🩷 Confirmado</span><span>🟠 Por confirmar</span><span>🟢 Realizado</span><span>▧ Bloqueado</span></div>
      <div class="rva-scroll"><div class="rva-timeline">${hourMarks}${blockHtml}${appointmentBlocks}${appts.length||blocks.length?'':'<div class="rva-empty">Nenhum atendimento neste dia</div>'}</div></div>`;
  }
  window.renataAgendaSelectDay=function(day){selectedDay=day;const f=document.getElementById('adminFilterDate');if(f)f.value=day;render();};
  window.renataAgendaMove=function(delta){const d=fromISO(selectedDay);d.setDate(d.getDate()+delta);selectedDay=iso(d);const f=document.getElementById('adminFilterDate');if(f)f.value=selectedDay;render();};
  window.renataAgendaToday=function(){selectedDay=iso(new Date());const f=document.getElementById('adminFilterDate');if(f)f.value=selectedDay;render();};
  window.renataAgendaOpen=openSheet;
  const oldRender=window.renderAdmin;
  let firstAdminAgendaRender=true;
  if(typeof oldRender==='function')window.renderAdmin=function(){oldRender.apply(this,arguments);if(firstAdminAgendaRender&&typeof isAdminLoggedIn!=='undefined'&&isAdminLoggedIn){firstAdminAgendaRender=false;if(typeof switchRenataAdminTab==='function')switchRenataAdminTab('agenda',false);}render();};
  document.addEventListener('DOMContentLoaded',()=>{const sheet=document.createElement('div');sheet.id='renataAppointmentSheet';sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.classList.remove('open');});document.body.appendChild(sheet);});
  if(document.readyState!=='loading'){const sheet=document.createElement('div');sheet.id='renataAppointmentSheet';sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.classList.remove('open');});document.body.appendChild(sheet);}
})();


// Filtro por tópicos no formulário de encaixe: usa os mesmos grupos já definidos no site.
(function(){
  if(window.__renataManualTopicFilter)return;
  window.__renataManualTopicFilter=true;
  const normalize=s=>String(s||'').trim().toLocaleLowerCase('pt-BR');
  function categoryFor(service){
    if(typeof bookingCategories==='undefined'||!Array.isArray(bookingCategories))return 'outros';
    const found=bookingCategories.find(c=>{try{return c.match(service);}catch(_){return false;}});
    return found?.id||'outros';
  }
  function install(){
    const primary=document.getElementById('manualService'),extra=document.getElementById('manualAdditionalService');
    if(!primary||!extra||document.getElementById('manualTopicFilter'))return;
    const label=document.createElement('label');label.className='block text-[11px] font-semibold text-nude-800';label.htmlFor='manualTopicFilter';label.textContent='Tópico do procedimento';
    const select=document.createElement('select');select.id='manualTopicFilter';select.className='w-full bg-nude-50 border border-nude-200 rounded-xl p-2.5 text-xs';
    const cats=(typeof bookingCategories!=='undefined'?bookingCategories:[]).map(c=>({id:c.id,name:c.name,icon:c.icon}));
    cats.push({id:'outros',name:'Outros',icon:'🌷'});
    select.innerHTML='<option value="todos">Todos os tópicos</option>'+cats.map(c=>'<option value="'+c.id+'">'+c.icon+' '+escapeHtml(c.name)+'</option>').join('');
    primary.parentElement.insertBefore(select,primary);
    const apply=()=>{
      const chosen=select.value,services=Array.isArray(state.services)?state.services:[];
      const current=primary.value,additionalCurrent=extra.value;
      const filtered=services.filter(s=>chosen==='todos'||categoryFor(s)===chosen);
      primary.innerHTML='<option value="">Selecione um procedimento</option>'+filtered.map(s=>'<option value="'+String(s.id).replace(/"/g,'&quot;')+'">'+escapeHtml(s.name)+' — '+formatMoney(s.price)+' ('+(Number(s.duration)||60)+' min)</option>').join('');
      if(filtered.some(s=>String(s.id)===String(current)))primary.value=current;
      const extras=services.filter(s=>String(s.id)!==String(primary.value)&&(chosen==='todos'||categoryFor(s)===chosen));
      extra.innerHTML='<option value="">Nenhum adicional</option>'+extras.map(s=>'<option value="'+String(s.id).replace(/"/g,'&quot;')+'">'+escapeHtml(s.name)+' — '+formatMoney(s.price)+' ('+(Number(s.duration)||60)+' min)</option>').join('');
      if(extras.some(s=>String(s.id)===String(additionalCurrent)))extra.value=additionalCurrent;
    };
    select.addEventListener('change',apply);
    primary.addEventListener('change',()=>{const old=extra.value;apply();if([...extra.options].some(o=>o.value===old))extra.value=old;});
    select.dataset.ready='1';
    apply();
  }
  const oldRender=window.renderAdmin;
  if(typeof oldRender==='function')window.renderAdmin=function(){oldRender.apply(this,arguments);install();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();


// Garante a atualização da agenda visual também quando a navegação interna troca de aba.
(function(){
  if(window.__renataAgendaNavigationBridge)return;
  window.__renataAgendaNavigationBridge=true;
  const originalSwitch=window.switchRenataAdminTab;
  if(typeof originalSwitch==='function'){
    window.switchRenataAdminTab=function(tab,refresh){
      const result=originalSwitch.apply(this,arguments);
      if(tab==='agenda'&&typeof window.renataAgendaSelectDay==='function'){
        const filter=document.getElementById('adminFilterDate');
        const current=filter&&filter.value;
        if(current)window.renataAgendaSelectDay(current);
        else if(typeof window.renataAgendaToday==='function')window.renataAgendaToday();
      }
      return result;
    };
  }
  const showAgenda=()=>{
    if(typeof isAdminLoggedIn!=='undefined'&&isAdminLoggedIn&&document.getElementById('renataTabAgenda')&&typeof window.renataAgendaToday==='function'){
      const panel=document.getElementById('renataTabAgenda');
      if(panel.classList.contains('active'))window.renataAgendaToday();
    }
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',showAgenda);
  else showAgenda();
})();


// Correção de navegação: a lista antiga fica exclusivamente na aba Agendamentos.
(function(){
  if(window.__renataAgendaKeepListOut)return;
  window.__renataAgendaKeepListOut=true;
  const original=window.switchRenataAdminTab;
  if(typeof original!=='function')return;
  window.switchRenataAdminTab=function(tab,refresh){
    const result=original.apply(this,arguments);
    const oldCard=document.getElementById('adminAppointmentsList')?.closest('.bg-white');
    const appointmentsPanel=document.getElementById('renataTabAgendamentos');
    if(oldCard&&appointmentsPanel&&tab!=='agendamentos'&&oldCard.parentElement!==appointmentsPanel){
      appointmentsPanel.appendChild(oldCard);
    }
    if(tab==='agenda'&&typeof window.renataAgendaToday==='function'){
      const date=document.getElementById('adminFilterDate')?.value;
      if(date)window.renataAgendaSelectDay(date);
      else window.renataAgendaToday();
    }
    return result;
  };
})();

// Ajustes de acessibilidade e interação da grade semanal (30 minutos).
(function(){
  if(window.__renataAgenda30minUX)return;
  window.__renataAgenda30minUX=true;
  const pad=n=>String(n).padStart(2,'0');
  const toTime=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const fromISO=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return new Date(y||2026,(m||1)-1,d||1,12);};
  function openNewAt(day,time){
    if(typeof window.switchRenataAdminTab==='function')window.switchRenataAdminTab('encaixes');
    // O formulário de encaixe é o formulário administrativo já existente; só preenche data/hora.
    window.setTimeout(()=>{
      const date=document.getElementById('manualDate');
      const clock=document.getElementById('manualTime');
      if(date){date.value=day;date.dispatchEvent(new Event('change',{bubbles:true}));}
      if(clock){clock.value=time;clock.dispatchEvent(new Event('change',{bubbles:true}));}
      const name=document.getElementById('manualName');
      if(name&&!name.classList.contains('hidden'))name.focus();
      document.getElementById('manualService')?.focus();
    },120);
  }
  function clientsByInitial(){
    const map=new Map();
    const add=c=>{const name=String(c?.name||'').trim();if(!name)return;const first=(name.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')[0]||'#').toLocaleUpperCase('pt-BR');map.set(first,(map.get(first)||new Set()).add(name.toLocaleLowerCase('pt-BR')));};
    (Array.isArray(state.clients)?state.clients:[]).forEach(add);
    (Array.isArray(state.appointments)?state.appointments:[]).forEach(add);
    return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR')).map(([letter,names])=>({letter,count:names.size}));
  }
  function enhanceGrid(){
    const host=document.getElementById('renataVisualAgenda');
    const timeline=host?.querySelector('.rva-timeline');
    if(!timeline)return;
    // Área clicável em intervalos de 30 min, sempre atrás dos atendimentos existentes.
    if(!timeline.querySelector('.rva-slot-layer')){
      const layer=document.createElement('div');layer.className='rva-slot-layer';
      layer.style.cssText='position:absolute;inset:0;z-index:0;';
      for(let minute=480;minute<1320;minute+=30){
        const slot=document.createElement('button');slot.type='button';slot.className='rva-slot';
        slot.style.cssText='position:absolute;left:0;right:0;top:'+(minute-480)*1.15+'px;height:'+(30*1.15)+'px;width:100%;border:0;border-bottom:1px dashed #f0e8e4;background:transparent;text-align:left;cursor:pointer;';
        slot.setAttribute('aria-label','Novo agendamento '+toTime(minute));
        slot.title='Agendar às '+toTime(minute);
        slot.addEventListener('click',()=>openNewAt(document.getElementById('adminFilterDate')?.value||new Date().toISOString().slice(0,10),toTime(minute)));
        layer.appendChild(slot);
      }
      timeline.insertBefore(layer,timeline.firstChild);
    }
    timeline.querySelectorAll('.rva-appt').forEach(el=>el.style.zIndex='3');
    timeline.querySelectorAll('.rva-hour').forEach(el=>el.style.zIndex='4');
    const hostTop=host.querySelector('.rva-week');
    if(hostTop&&!host.querySelector('.rva-client-index')){
      const summary=document.createElement('div');summary.className='rva-client-index';
      const data=clientsByInitial();
      summary.innerHTML='<div class="rva-index-title">CLIENTES POR INICIAL</div><div class="rva-index-list">'+data.map(x=>'<span class="rva-index-chip"><b>'+x.letter+'</b><strong>'+x.count+'</strong></span>').join('')+'</div>';
      hostTop.insertAdjacentElement('afterend',summary);
    }
    // Menu de ações com abertura para cima, inspirado no botão flutuante da referência.
    if(!host.querySelector('.rva-fab-wrap')){
      const wrap=document.createElement('div');wrap.className='rva-fab-wrap';
      wrap.innerHTML='<div class="rva-fab-menu"><button type="button" data-action="encaixe">Novo encaixe</button><button type="button" data-action="agendamento">Novo agendamento</button><button type="button" data-action="clientes">Clientes</button></div><button type="button" class="rva-fab" aria-expanded="false" aria-label="Abrir ações">＋</button>';
      host.appendChild(wrap);
      const fab=wrap.querySelector('.rva-fab');
      fab.addEventListener('click',()=>{const open=wrap.classList.toggle('open');fab.setAttribute('aria-expanded',String(open));});
      wrap.querySelector('[data-action="encaixe"]').addEventListener('click',()=>{wrap.classList.remove('open');window.switchRenataAdminTab?.('encaixes');});
      wrap.querySelector('[data-action="agendamento"]').addEventListener('click',()=>{wrap.classList.remove('open');openNewAt(document.getElementById('adminFilterDate')?.value||new Date().toISOString().slice(0,10),'08:00');});
      wrap.querySelector('[data-action="clientes"]').addEventListener('click',()=>{wrap.classList.remove('open');window.switchRenataAdminTab?.('clientes');});
    }
  }
  const style=document.createElement('style');
  style.textContent=`
    #renataVisualAgenda{font-size:15px!important}
    #renataVisualAgenda .rva-day{padding:11px 3px!important;min-height:62px}
    #renataVisualAgenda .rva-day span{font-size:12px!important}
    #renataVisualAgenda .rva-day strong{font-size:20px!important}
    #renataVisualAgenda .rva-hour{font-size:13px!important;font-weight:700}
    #renataVisualAgenda .rva-appt{font-size:13px!important;line-height:1.45!important;padding:7px 9px!important}
    #renataVisualAgenda .rva-appt .rva-time{font-size:12px!important}
    #renataVisualAgenda .rva-client-index{padding:10px 0}
    #renataVisualAgenda .rva-index-title{font-size:11px;font-weight:800;letter-spacing:.06em;color:#765d5b;margin-bottom:7px}
    #renataVisualAgenda .rva-index-list{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}
    #renataVisualAgenda .rva-index-chip{display:flex;align-items:center;gap:5px;flex:none;padding:7px 9px;border:1px solid #e6d8d4;border-radius:10px;background:#fffaf7;font-size:13px}
    #renataVisualAgenda .rva-index-chip b{font-size:15px;color:#9b5964}
    #renataVisualAgenda .rva-index-chip strong{font-size:13px;color:#463638}
    #renataVisualAgenda .rva-fab-wrap{position:sticky;bottom:12px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;z-index:20;margin-top:8px;pointer-events:none}
    #renataVisualAgenda .rva-fab{pointer-events:auto;width:58px;height:58px;border:0;border-radius:50%;background:#a855f7;color:white;font-size:32px;box-shadow:0 5px 18px #35204744}
    #renataVisualAgenda .rva-fab-menu{display:none;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:auto}
    #renataVisualAgenda .rva-fab-wrap.open .rva-fab-menu{display:flex}
    #renataVisualAgenda .rva-fab-menu button{background:white;border:1px solid #e8d9d4;border-radius:12px;padding:12px 16px;font-size:14px;font-weight:800;color:#65474b;box-shadow:0 3px 12px #35204720}
    #renataVisualAgenda .rva-slot:focus-visible{outline:2px solid #b76e79;outline-offset:-2px}
  `;
  document.head.appendChild(style);
  const original=window.renataAgendaSelectDay;
  if(typeof original==='function')window.renataAgendaSelectDay=function(day){const r=original.apply(this,arguments);enhanceGrid();return r;};
  const oldToday=window.renataAgendaToday;
  if(typeof oldToday==='function')window.renataAgendaToday=function(){const r=oldToday.apply(this,arguments);enhanceGrid();return r;};
  const oldMove=window.renataAgendaMove;
  if(typeof oldMove==='function')window.renataAgendaMove=function(){const r=oldMove.apply(this,arguments);enhanceGrid();return r;};
  const observe=()=>{const target=document.getElementById('renataVisualAgenda');if(!target)return;new MutationObserver(()=>enhanceGrid()).observe(target,{childList:true,subtree:false});enhanceGrid();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe);else observe();
})();

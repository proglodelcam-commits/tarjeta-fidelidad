const API='https://pg-del-campo-agente.onrender.com';
const host=document.getElementById('pg-pin-registro');
const phoneMain=document.getElementById('clientPhone')||document.getElementById('card-phone');
const pinMain=document.getElementById('clubPin')||document.getElementById('card-pin');
function el(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e;}
const style=el('style');style.textContent='.pg-pin-alta{margin-top:18px;padding:18px;border:1px solid #dfd6bc;border-radius:16px;background:#fff;color:#19352a}.pg-pin-alta summary{font-weight:700;cursor:pointer}.pg-pin-alta p{font-size:13px;line-height:1.5}.pg-pin-alta label{display:block;margin:12px 0 5px;font-size:13px;font-weight:700}.pg-pin-alta input{display:block;box-sizing:border-box;width:100%;padding:12px;border:1px solid #b7c7b6;border-radius:10px;font-size:16px;color:#19352a;background:#fff}.pg-pin-alta button{width:100%;padding:12px;margin-top:12px;background:#1b382b;color:#fff;border:0;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer}.pg-pin-alta button:disabled{opacity:.55}.pg-pin-captcha{max-width:100%;overflow:auto;margin-top:12px}.pg-pin-alta [hidden]{display:none!important}.pg-pin-alta .pg-pin-error{color:#9e2020}';document.head.append(style);
const details=el('details');details.className='pg-pin-alta';const summary=el('summary','🔐 Crear mi PIN');details.append(summary,el('p','Elegí tu PIN de 3 dígitos. Verificaremos que el número te pertenece con un código SMS; el negocio conservará un respaldo privado con tu nombre, WhatsApp y PIN. El SMS llega a la línea telefónica, no a WhatsApp.'));
const form=el('form');form.noValidate=true;
function field(label,type,max,placeholder){const input=el('input');input.type=type;input.maxLength=max;input.placeholder=placeholder;input.autocomplete='off';const l=el('label',label);l.append(input);form.append(l);return input;}
const nombre=field('Nombre del cliente','text',80,'Tu nombre'),telefono=field('Teléfono o WhatsApp · Nicaragua +505','tel',8,'8 dígitos'),pin=field('Crear PIN · 3 dígitos','password',3,'Elegí tu PIN'),repeat=field('Confirmar PIN','password',3,'Repetí tu PIN');
telefono.inputMode=pin.inputMode=repeat.inputMode='numeric';
const consentLabel=el('label'),consent=el('input');consent.type='checkbox';consent.style.cssText='display:inline;width:auto;margin-right:8px';consentLabel.append(consent,document.createTextNode('Acepto verificar mi número por SMS y que el negocio guarde el respaldo privado de mi PIN.'));form.append(consentLabel);
const captcha=el('div');captcha.id='pg-pin-captcha';captcha.className='pg-pin-captcha';const send=el('button','Enviar código SMS');send.type='button';form.append(captcha,send);
const codeBox=el('div');codeBox.hidden=true;const codeLabel=el('label','Código SMS recibido'),code=el('input');code.inputMode='numeric';code.maxLength=6;code.autocomplete='one-time-code';codeLabel.append(code);const create=el('button','Verificar y guardar mi PIN');create.type='submit';codeBox.append(codeLabel,create);form.append(codeBox);
const status=el('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');details.append(form,status);host.append(details);
let authApi=null,auth=null,verifier=null,confirmation=null,sentPhone='',busy=false;
function message(s,error=false){status.textContent=s;status.classList.toggle('pg-pin-error',error);}
function valid(){if(nombre.value.trim().length<2||! /^[5678]\d{7}$/.test(telefono.value)||! /^\d{3}$/.test(pin.value)||pin.value!==repeat.value||!consent.checked){message('Completá tu nombre, número válido, PIN de 3 dígitos y confirmación igual; aceptá la verificación.',true);return false;}return true;}
// Reparación V16.1: fases visibles, límites de espera y reCAPTCHA nuevo en cada envío.
function deadline(promise,ms,text){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error(text),{code:'pg/timeout'})),ms);})]).finally(()=>clearTimeout(timer));}
function resetCaptcha(){if(verifier){try{verifier.clear();}catch(_){}verifier=null;}captcha.replaceChildren();}
function errorText(e){const c=String(e?.code||'');const messages={
 'auth/unauthorized-domain':'Este dominio no está autorizado. Agregalo en Firebase → Authentication → Configuración → Dominios autorizados.',
 'auth/operation-not-allowed':'Activá Teléfono en Firebase → Authentication → Método de acceso. Revisá también la política de regiones SMS.',
 'auth/billing-not-enabled':'Firebase requiere facturación activa para enviar SMS. Revisá el plan Blaze y la cuenta de facturación.',
 'auth/quota-exceeded':'Se alcanzó una cuota de Firebase. Revisá el consumo y la facturación antes de reintentar.',
 'auth/too-many-requests':'Firebase bloqueó temporalmente las solicitudes por exceso de intentos. Esperá; no pulses enviar repetidamente.',
 'auth/captcha-check-failed':'Falló reCAPTCHA. Comprobá el dominio autorizado, recargá la Tarjeta e intentá nuevamente.',
 'auth/invalid-app-credential':'Firebase rechazó la verificación de la aplicación. Revisá el dominio y probá sin bloqueadores, desde la página HTTPS.',
 'auth/network-request-failed':'No se pudo conectar con Firebase. Revisá la conexión y si el navegador bloquea recursos de Google.',
 'auth/invalid-phone-number':'El número no es válido. Ingresá los 8 dígitos de tu línea de Nicaragua.',
 'auth/missing-phone-number':'Ingresá tu teléfono de 8 dígitos.'};
 if(c==='pg/timeout')return e.message;
 return (messages[c]||'No se pudo preparar o enviar el SMS. Revisá Teléfono, dominios autorizados, Nicaragua y facturación en Firebase.')+(c?' Código: '+c: '');
}
async function setup(){
 if(auth)return;
 message('Conectando con Firebase…');
 const [appApi,a]=await deadline(Promise.all([import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js')]),20000,'Firebase no terminó de cargar en 20 segundos. Revisá tu conexión y los bloqueadores del navegador.');
 authApi=a;
 const app=appApi.getApps().find(x=>x.name==='pg-club-pin-cliente')||appApi.initializeApp({apiKey:'AIzaSyBfPmfE6axd_W0Z80b0L-Jbjy6q7l9_NTk',authDomain:'productos-globales-campo.firebaseapp.com',projectId:'productos-globales-campo'},'pg-club-pin-cliente');
 const selectedAuth=a.getAuth(app);
 await deadline(a.setPersistence(selectedAuth,a.inMemoryPersistence),15000,'Firebase no terminó de inicializar. Recargá la Tarjeta e intentá nuevamente.');
 auth=selectedAuth;
}
function toggle(value){busy=value;send.disabled=create.disabled=value;for(const i of [nombre,telefono,pin,repeat,consent])i.disabled=value;}
send.addEventListener('click',async()=>{
 if(busy||!valid())return;
 toggle(true);confirmation=null;code.value='';codeBox.hidden=true;sentPhone=telefono.value;
 try{
  await setup();resetCaptcha();
  message('Cargando reCAPTCHA…');
  verifier=new authApi.RecaptchaVerifier(auth,captcha,{size:'normal','expired-callback':()=>{if(busy)message('reCAPTCHA venció. Completá de nuevo la verificación si aparece.');}});
  await deadline(verifier.render(),25000,'reCAPTCHA no cargó en 25 segundos. Revisá el dominio autorizado y si tu navegador o red bloquean Google.');
  message('Completá la casilla «No soy un robot» que aparece arriba. Después Firebase solicitará el SMS.');
  captcha.scrollIntoView({behavior:'smooth',block:'center'});
  confirmation=await deadline(authApi.signInWithPhoneNumber(auth,'+505'+sentPhone,verifier),120000,'No se confirmó el envío dentro de 2 minutos. Si recibís un SMS tarde, no podrás validarlo con este intento. Esperá antes de solicitar otro código y completá el nuevo reCAPTCHA.');
  codeBox.hidden=false;message('Firebase confirmó la solicitud del SMS. Ingresá el código de 6 dígitos recibido y guardá tu PIN de 3 dígitos.');code.focus();
 }catch(e){
  confirmation=null;codeBox.hidden=true;resetCaptcha();message(errorText(e),true);
 }finally{toggle(false);}
});
form.addEventListener('submit',async e=>{e.preventDefault();if(busy||!valid())return;if(!confirmation||sentPhone!==telefono.value||! /^\d{6}$/.test(code.value)){message('Enviá el código a este número e ingresá los 6 dígitos del SMS.',true);return;}toggle(true);message('Verificando el número y guardando tu PIN…');let controller=null,timer=null;try{const credential=await confirmation.confirm(code.value),token=await credential.user.getIdToken(true);controller=new AbortController();timer=setTimeout(()=>controller.abort(),25000);const r=await fetch(API+'/club/registrar-pin',{method:'POST',headers:{'Content-Type':'text/plain','Authorization':'Bearer '+token},body:JSON.stringify({nombre:nombre.value.trim(),tel:sentPhone,pin:pin.value}),cache:'no-store',signal:controller.signal});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'No se pudo guardar el PIN.');phoneMain.value=sentPhone;phoneMain.dispatchEvent(new Event('input',{bubbles:true}));pinMain.value=pin.value;pinMain.dispatchEvent(new Event('input',{bubbles:true}));nombre.value='';telefono.value='';pin.value=repeat.value=code.value='';consent.checked=false;confirmation=null;codeBox.hidden=true;message('Tu PIN quedó creado y respaldado en el panel del negocio. Ya podés consultar tus estrellas y agregar tu pase a Wallet.');}catch(e){message(e.message||'No se pudo verificar el SMS o guardar tu PIN.',true);}finally{clearTimeout(timer);if(auth)await authApi.signOut(auth).catch(()=>{});toggle(false);}});
details.addEventListener('toggle',()=>{if(details.open&&!telefono.value&&phoneMain.value)telefono.value=phoneMain.value;});
telefono.addEventListener('input',()=>{if(telefono.value!==sentPhone){confirmation=null;codeBox.hidden=true;code.value='';}});

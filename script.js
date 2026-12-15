const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.nav');toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='☰'}));document.getElementById('year').textContent=new Date().getFullYear();
(async()=>{
 const form=document.getElementById('auth-form'),status=document.getElementById('account-status'),tabs=[...document.querySelectorAll('.auth-tab')],submit=document.getElementById('auth-submit'),password=document.getElementById('auth-password'),forgot=document.getElementById('forgot-password'),signedIn=document.getElementById('signed-in'),userEmail=document.getElementById('user-email'),adminSection=document.getElementById('admin'),adminNav=document.getElementById('admin-nav'),productGrid=document.getElementById('product-grid'),adminList=document.getElementById('admin-product-list'),productForm=document.getElementById('product-form');
 let mode='login',client=null,isAdmin=false;
 const message=(text,error=false)=>{status.textContent=text;status.classList.toggle('error',error)};
 const money=value=>Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function loadProducts(){
  if(!client)return;
  const {data,error}=await client.from('products').select('*').eq('active',true).order('created_at',{ascending:false});
  if(error){productGrid.innerHTML='<p class="empty-products">Não foi possível carregar os produtos. Confira a configuração da loja no Supabase.</p>';return;}
  if(!data?.length){productGrid.innerHTML='<p class="empty-products">Nenhum produto cadastrado no momento.</p>';return;}
  productGrid.innerHTML=data.map(p=>'<article class="product-card"><img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy"><div class="product-info"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><strong class="product-price">'+money(p.price)+'</strong><button class="button product-buy" type="button">EM BREVE</button></div></article>').join('');
  productGrid.querySelectorAll('.product-buy').forEach(b=>b.addEventListener('click',()=>{const n=document.getElementById('notice');n.textContent='As vendas ainda não estão abertas.';n.classList.add('show');setTimeout(()=>n.classList.remove('show'),3000)}));
 }
 async function loadAdminProducts(){
  if(!isAdmin)return;
  const {data,error}=await client.from('products').select('*').order('created_at',{ascending:false});
  if(error){adminList.textContent='Erro ao carregar produtos: '+error.message;return;}
  adminList.innerHTML=data.length?data.map(p=>'<div class="admin-product-row"><img src="'+esc(p.image_url)+'" alt=""><div><strong>'+esc(p.name)+'</strong><small>'+money(p.price)+'</small></div><button class="delete-product" type="button" data-delete="'+p.id+'">Excluir</button></div>').join(''):'<p>Nenhum produto cadastrado ainda.</p>';
  adminList.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('Excluir este produto da loja?'))return;const {error}=await client.from('products').delete().eq('id',b.dataset.delete);if(error){document.getElementById('product-status').textContent='Erro: '+error.message;return;}await loadAdminProducts();await loadProducts()}));
 }
 async function showSession(){
  const {data:{session}}=await client.auth.getSession();
  form.hidden=!!session;tabs.forEach(t=>t.hidden=!!session);forgot.hidden=!!session||mode!=='login';signedIn.hidden=!session;
  if(session)userEmail.textContent=session.user.email||'Conta conectada';
  isAdmin=session?.user?.app_metadata?.role==='admin';adminNav.hidden=!isAdmin;adminSection.hidden=!isAdmin;
  if(isAdmin)await loadAdminProducts();
 }
 try{
  const response=await fetch('/api/supabase-config');if(!response.ok)throw new Error('Não foi possível carregar a configuração do login. Confira as variáveis na Vercel.');
  const config=await response.json();if(!config.url||!config.anonKey)throw new Error('Configuração do Supabase incompleta na Vercel.');
  if(!window.supabase?.createClient)throw new Error('Não foi possível carregar o serviço de autenticação.');
  client=window.supabase.createClient(config.url,config.anonKey);
 }catch(e){message(e.message,true);submit.disabled=true;return;}
 tabs.forEach(tab=>tab.addEventListener('click',()=>{mode=tab.dataset.mode;tabs.forEach(t=>t.classList.toggle('active',t===tab));submit.textContent=mode==='login'?'ENTRAR':'CRIAR CONTA';password.autocomplete=mode==='login'?'current-password':'new-password';forgot.hidden=mode!=='login';message('')}));
 await showSession();await loadProducts();client.auth.onAuthStateChange(()=>setTimeout(showSession,0));
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;message('Aguarde...');const email=document.getElementById('auth-email').value.trim(),pass=password.value;const result=mode==='signup'?await client.auth.signUp({email,password:pass}):await client.auth.signInWithPassword({email,password:pass});submit.disabled=false;if(result.error){message(result.error.message==='Invalid login credentials'?'E-mail ou senha incorretos.':result.error.message,true);return;}if(mode==='signup'&&!result.data.session){message('Cadastro iniciado! Confira seu e-mail para confirmar a conta.');return;}message(mode==='signup'?'Conta criada com sucesso!':'Login realizado!');await showSession()});
 forgot.addEventListener('click',async()=>{const email=document.getElementById('auth-email').value.trim();if(!email){message('Digite seu e-mail primeiro para receber o link de recuperação.',true);return;}const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});message(error?error.message:'Se esse e-mail estiver cadastrado, você receberá um link para redefinir a senha.',!!error)});
 document.getElementById('logout-button').addEventListener('click',async()=>{const {error}=await client.auth.signOut();if(error)message(error.message,true);else{message('Você saiu da sua conta.');await showSession()}});
 productForm.addEventListener('submit',async e=>{e.preventDefault();const button=document.getElementById('product-submit'),out=document.getElementById('product-status');button.disabled=true;out.textContent='Salvando produto...';const payload={name:document.getElementById('product-name').value.trim(),description:document.getElementById('product-description').value.trim(),price:Number(document.getElementById('product-price').value),image_url:document.getElementById('product-image').value.trim()};const {error}=await client.from('products').insert(payload);button.disabled=false;if(error){out.textContent='Não foi possível salvar: '+error.message;return;}productForm.reset();out.textContent='Produto adicionado à loja!';await loadAdminProducts();await loadProducts()});
})();
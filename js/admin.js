(() => {
  const client=window.createSupabaseClient();
  const $=id=>document.getElementById(id);
  let settings={},services=[];
  function normalizeSettings(data){
    const normalized={...defaults,...data};
    const legacy={
      hero_title:"Bienvenido a Project Zero",
      hero_eyebrow:"TE MAYOR BANCO DE ANIME DE TACAJÓ",
      hero_description:"Grabación de contenido multimedia de forma sencilla y rápida.",
      contact_description:"No dudes en escribirnos.",
      catalog_title:"Películas y series"
    };
    Object.keys(legacy).forEach(key=>{if(normalized[key]===legacy[key])normalized[key]=defaults[key];});
    return normalized;
  }
  const defaults={business_name:"PROJECT ZERO",contact_person:"",phone:"",whatsapp:"",address:"",hero_eyebrow:"TODO EL CONTENIDO EN UN SOLO LUGAR",hero_title:"Explora, elige y ven a grabarlo.",hero_description:"Consulta todo el contenido disponible y descubre qué quieres grabar en tu próxima visita.",contact_description:"Consulta disponibilidad, precios y horarios antes de visitarnos.",catalog_title:"Catálogo",price_per_gb:0,currency:"CUP",minimum_price:0,min_gb:1,max_gb:512,special_gb:100,special_price:2.5,pricing_note:"El importe final se calcula automáticamente.",calculator_disclaimer:"Precio sujeto a confirmación según disponibilidad y características del servicio.",footer_text:"© 2026. Todos los derechos reservados.",logo_url:"",accent_color:"#8b7cff",background_color:"#0b1020"};
  function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000);}
  function message(el,m,isError=false){el.textContent=m;el.style.color=isError?"#ff718b":"#43d6c5";}
  function safeHttpsUrl(value){
    const raw=String(value||"").trim();
    if(!raw)return null;
    try{
      const url=new URL(raw);
      return url.protocol==="https:"?url.href:null;
    }catch{return null;}
  }
  function updateAdminBrand(){
    const name=String(settings.business_name||defaults.business_name).trim();
    const mark=$("admin-brand-mark"),initial=name.charAt(0).toUpperCase()||"M";
    $("admin-brand-name").textContent=name;
    mark.replaceChildren(document.createTextNode(initial));
    mark.removeAttribute("title");
    if(!settings.logo_url)return;
    const image=new Image();
    image.alt="";
    image.onload=()=>{mark.replaceChildren(image);mark.setAttribute("title",name);};
    image.onerror=()=>{mark.replaceChildren(document.createTextNode(initial));mark.removeAttribute("title");};
    image.src=settings.logo_url;
  }
  function updateAdminCatalogTitle(){
    const title=settings.catalog_title||defaults.catalog_title;
    $("admin-catalog-nav").textContent=title;$("admin-media-title").textContent=title;
  }
  function setForm(){
    const map={ "business-name":"business_name","contact-person":"contact_person","phone":"phone","whatsapp":"whatsapp","address":"address","hero-description-admin":"hero_description","contact-description-admin":"contact_description","price":"price_per_gb","currency":"currency","minimum-price":"minimum_price","min-gb":"min_gb","max-gb":"max_gb","special-gb":"special_gb","special-price":"special_price","pricing-note-admin":"pricing_note","eyebrow-text":"hero_eyebrow","hero-title-admin":"hero_title","catalog-title":"catalog_title","logo-url":"logo_url","footer-copy":"footer_text","accent-color":"accent_color","background-color":"background_color"};
    Object.entries(map).forEach(([id,key])=>{if($(id))$(id).value=settings[key]??defaults[key]??"";});
    $("current-currency").textContent=settings.currency||"CUP";
    updateAdminBrand();updateAdminCatalogTitle();
  }
  function formSettings(ids){
    const data={...settings};
    const map={ "business-name":"business_name","contact-person":"contact_person","phone":"phone","whatsapp":"whatsapp","address":"address","hero-description-admin":"hero_description","contact-description-admin":"contact_description","price":"price_per_gb","currency":"currency","minimum-price":"minimum_price","min-gb":"min_gb","max-gb":"max_gb","special-gb":"special_gb","special-price":"special_price","pricing-note-admin":"pricing_note","eyebrow-text":"hero_eyebrow","hero-title-admin":"hero_title","catalog-title":"catalog_title","logo-url":"logo_url","footer-copy":"footer_text","accent-color":"accent_color","background-color":"background_color"};
    ids.forEach(id=>{const key=map[id];if(!key)return;const el=$(id);data[key]=el.type==="number"?Number(el.value):el.value.trim();});
    return data;
  }
  async function saveSettings(data,indicator){
    const {error}=await client.from("site_settings").upsert({id:1,data},{onConflict:"id"});
    if(error){toast("Error al guardar: "+error.message);return false;}
    settings=data;updateAdminBrand();updateAdminCatalogTitle();if(indicator)message(indicator,"✓ Guardado correctamente");toast("Cambios guardados. Ya están publicados.");return true;
  }
  function showServiceEditor(s=null){
    $("service-editor").hidden=false;$("service-editor-title").textContent=s?"Editar servicio":"Nuevo servicio";
    $("service-id").value=s?.id||"";$("service-title").value=s?.title||"";$("service-category").value=s?.category||"";
    $("service-description").value=s?.description||"";$("service-image").value=s?.image_url||"";
    $("service-button").value=s?.button_text||"Consultar";$("service-order").value=s?.sort_order??0;
    $("service-active").checked=s?.is_active??true;$("service-editor").scrollIntoView({behavior:"smooth",block:"center"});
  }
  function renderServices(){
    $("active-count").textContent=services.filter(s=>s.is_active).length;
    $("services-admin-list").innerHTML=services.length?services.map(s=>`<div class="service-admin-row"><div class="service-admin-info"><strong>${esc(s.title)}</strong><small>${esc(s.category||"Servicio")} · ${s.is_active?"Visible":"Oculto"}</small></div><button class="button button-ghost" data-edit="${s.id}">Editar</button><button class="button button-ghost" data-delete="${s.id}">Eliminar</button></div>`).join(""):'<p class="admin-hint">Todavía no has añadido servicios.</p>';
    $("services-admin-list").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>showServiceEditor(services.find(s=>s.id===b.dataset.edit)));
    $("services-admin-list").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteService(b.dataset.delete));
  }
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function genreText(value){
    const seen=new Set();
    return String(value||"").split(",").map(genre=>genre.trim()).filter(Boolean).filter(genre=>{
      const normalized=genre.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");
      if(seen.has(normalized))return false;
      seen.add(normalized);
      return true;
    }).join(" · ");
  }
  async function loadData(){
    const [a,b]=await Promise.all([client.from("site_settings").select("data").eq("id",1).maybeSingle(),client.from("services").select("*").order("sort_order",{ascending:true})]);
    if(a.error||b.error){toast("Error leyendo datos. Comprueba que ejecutaste schema.sql.");return;}
    settings=normalizeSettings(a.data?.data||{});services=b.data||[];setForm();renderServices();
    await loadCategories();
    await Promise.all([loadMedia(),loadAnnouncements()]);
  }
  async function deleteService(id){
    if(!confirm("¿Seguro que quieres eliminar este servicio?"))return;
    const {error}=await client.from("services").delete().eq("id",id);
    if(error){toast("No se pudo eliminar: "+error.message);return;}
    await loadData();toast("Servicio eliminado.");
  }
  async function enterApp(){
    $("login-panel").hidden=true;$("admin-content").hidden=false;$("logout-button").hidden=false;await loadData();
  }

  let mediaItems=[], announcementItems=[], categories=[];
  function categoryKey(value){
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  }
  function kindLabel(kind){const category=categories.find(c=>c.key===kind);if(category)return category.label;return kind||"Contenido";}
  function renderMediaKindOptions(preferred=""){
    const current=preferred||$("media-kind").value;
    const options=categories.filter(c=>c.is_active||c.key===current);
    $("media-kind").innerHTML=options.map(c=>`<option value="${esc(c.key)}">${esc(c.label)}</option>`).join("");
    if(options.some(c=>c.key===current))$("media-kind").value=current;
  }
  function renderCategoriesAdmin(){
    $("categories-admin-list").innerHTML=categories.length?categories.map(c=>`<div class="service-admin-row"><div class="service-admin-info"><strong>${esc(c.label)}</strong><small>${esc(c.plural_label||c.label)} · ${c.is_active?"Visible":"Oculta"}</small></div><button class="button button-ghost" data-category-edit="${c.id}">Editar</button><button class="button button-ghost" data-category-delete="${c.id}">Eliminar</button></div>`).join(""):'<p class="admin-hint">No hay categorías configuradas.</p>';
    $("categories-admin-list").querySelectorAll("[data-category-edit]").forEach(b=>b.onclick=()=>showCategoryEditor(categories.find(c=>c.id===b.dataset.categoryEdit)));
    $("categories-admin-list").querySelectorAll("[data-category-delete]").forEach(b=>b.onclick=()=>deleteCategory(b.dataset.categoryDelete));
  }
  function showCategoryEditor(c=null){
    $("category-editor").hidden=false;$("category-editor-title").textContent=c?"Editar categoría":"Nueva categoría";
    $("category-id").value=c?.id||"";$("category-key").value=c?.key||"";$("category-label").value=c?.label||"";
    $("category-plural").value=c?.plural_label||"";$("category-order").value=c?.sort_order??0;$("category-active").checked=c?.is_active??true;
    $("category-editor").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function loadCategories(){
    const {data,error}=await client.from("media_categories").select("*").order("sort_order",{ascending:true});
    if(error){
      if(error.code==="PGRST205"||error.message?.includes("media_categories")){
        categories=[];
        return false;
      }
      toast("Error cargando categorías: "+error.message);
      return false;
    }
    categories=data||[];renderCategoriesAdmin();renderMediaKindOptions();return true;
  }
  async function deleteCategory(id){
    const category=categories.find(c=>c.id===id);if(!category)return;
    if(!confirm(`¿Eliminar la categoría "${category.label}"?`))return;
    const {count,error:countError}=await client.from("media_items").select("id",{count:"exact",head:true}).eq("kind",category.key);
    if(countError){toast("No se pudo comprobar la categoría: "+countError.message);return;}
    if(count>0){toast("Esta categoría está en uso. Cambia primero el tipo de esos contenidos.");return;}
    const {error}=await client.from("media_categories").delete().eq("id",id);
    if(error){toast("No se pudo eliminar: "+error.message);return;}
    await loadCategories();toast("Categoría eliminada.");
  }
  function renderMediaAdmin(){
    $("media-admin-list").innerHTML=mediaItems.length?mediaItems.map(m=>`<div class="service-admin-row"><div class="service-admin-info"><strong>${esc(m.title)}</strong><small>${esc(kindLabel(m.kind))} · ${esc(genreText(m.genre)||"Sin género")} · ${m.is_active?"Visible":"Oculto"}</small></div><button class="button button-ghost" data-media-edit="${m.id}">Editar</button><button class="button button-ghost" data-media-delete="${m.id}">Eliminar</button></div>`).join(""):'<p class="admin-hint">Aún no hay contenido. Añade el primer título.</p>';
    $("media-admin-list").querySelectorAll("[data-media-edit]").forEach(b=>b.onclick=()=>showMediaEditor(mediaItems.find(x=>x.id===b.dataset.mediaEdit)));
    $("media-admin-list").querySelectorAll("[data-media-delete]").forEach(b=>b.onclick=()=>deleteMedia(b.dataset.mediaDelete));
  }
  function showMediaEditor(m=null){
    $("media-editor").hidden=false;$("media-editor-title").textContent=m?"Editar contenido":"Añadir contenido";
    $("media-id").value=m?.id||"";renderMediaKindOptions(m?.kind||"");$("media-kind").value=m?.kind||categories[0]?.key||"movie";$("media-title").value=m?.title||"";
    $("media-genre").value=m?.genre||"";$("media-year").value=m?.year||"";$("media-synopsis").value=m?.synopsis||"";
    $("media-poster").value=m?.poster_url||"";$("media-backdrop").value=m?.backdrop_url||"";
    $("media-episodes").value=(m?.episodes||[]).map(e=>`${e.season||"Temporada 1"} | ${e.episode||"Episodio 1"} | ${e.title||""}`).join("\n");
    $("media-order").value=m?.sort_order??0;$("media-active").checked=m?.is_active??true;
    $("media-episodes").parentElement.style.display=m?.kind==="series"?"flex":"none";
    $("media-editor").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function loadMedia(){
    const {data,error}=await client.from("media_items").select("*").order("sort_order",{ascending:true});
    if(error){toast("Error cargando películas/series: "+error.message);return;}
    mediaItems=data||[];
    if(!categories.length){
      const labels={movie:["Película","Películas"],series:["Serie","Series"]};
      categories=[...new Set(mediaItems.map(m=>m.kind).filter(Boolean))].map((key,index)=>{
        const label=labels[key]||[key.charAt(0).toUpperCase()+key.slice(1),key.charAt(0).toUpperCase()+key.slice(1)];
        return {key,label:label[0],plural_label:label[1],sort_order:index,is_active:true};
      });
      renderCategoriesAdmin();renderMediaKindOptions();
    }
    renderMediaAdmin();
  }
  async function deleteMedia(id){
    if(!confirm("¿Eliminar este título del catálogo?"))return;
    const {error}=await client.from("media_items").delete().eq("id",id);
    if(error){toast("No se pudo eliminar: "+error.message);return;}
    await loadMedia();toast("Contenido eliminado.");
  }
  function renderAnnouncementsAdmin(){
    $("announcements-admin-list").innerHTML=announcementItems.length?announcementItems.map(a=>`<div class="service-admin-row"><div class="service-admin-info"><strong>${esc(a.title)}</strong><small>${({alert:"Alerta",update:"Actualización",promo:"Promoción",info:"Mensaje"})[a.kind]||"Mensaje"} · ${a.is_active?"Publicado":"Oculto"}</small></div><button class="button button-ghost" data-ann-edit="${a.id}">Editar</button><button class="button button-ghost" data-ann-delete="${a.id}">Eliminar</button></div>`).join(""):'<p class="admin-hint">Todavía no has publicado avisos.</p>';
    $("announcements-admin-list").querySelectorAll("[data-ann-edit]").forEach(b=>b.onclick=()=>showAnnouncementEditor(announcementItems.find(x=>x.id===b.dataset.annEdit)));
    $("announcements-admin-list").querySelectorAll("[data-ann-delete]").forEach(b=>b.onclick=()=>deleteAnnouncement(b.dataset.annDelete));
  }
  function showAnnouncementEditor(a=null){
    $("announcement-editor").hidden=false;$("announcement-editor-title").textContent=a?"Editar aviso":"Nuevo aviso";
    $("announcement-id").value=a?.id||"";$("announcement-kind").value=a?.kind||"info";$("announcement-title").value=a?.title||"";
    $("announcement-body").value=a?.body||"";$("announcement-button").value=a?.button_text||"";
    $("announcement-link").value=a?.button_url||"";$("announcement-active").checked=a?.is_active??true;
    $("announcement-editor").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function loadAnnouncements(){
    const {data,error}=await client.from("announcements").select("*").order("created_at",{ascending:false});
    if(error){toast("Error cargando avisos: "+error.message);return;}
    announcementItems=data||[];renderAnnouncementsAdmin();
  }
  async function deleteAnnouncement(id){
    if(!confirm("¿Eliminar este aviso?"))return;
    const {error}=await client.from("announcements").delete().eq("id",id);
    if(error){toast("No se pudo eliminar: "+error.message);return;}
    await loadAnnouncements();toast("Aviso eliminado.");
  }

  async function init(){
    try{
      if(!client){$("login-message").textContent="Primero configura la URL y la clave pública de Supabase en js/config.js.";return;}
      const {data,error}=await client.from("site_settings").select("data").eq("id",1).maybeSingle();
      if(error){toast("No se pudo cargar la identidad del negocio.");}
      else{settings=normalizeSettings(data?.data||{});updateAdminBrand();updateAdminCatalogTitle();}
      const {data:{session}}=await client.auth.getSession();
      if(session)await enterApp();
      let entered=false;
      client.auth.onAuthStateChange((event,session)=>{
        if(session){if(!entered){entered=true;enterApp();}}
        else{entered=false;$("login-panel").hidden=false;$("admin-content").hidden=true;$("logout-button").hidden=true;}
      });
    }finally{
      document.documentElement.classList.remove("is-loading");
    }
  }
  $("login-form").addEventListener("submit",async e=>{
    e.preventDefault();message($("login-message"),"Comprobando acceso...");
    const {error}=await client.auth.signInWithPassword({email:$("login-email").value,password:$("login-password").value});
    if(error)message($("login-message"),"No se pudo iniciar sesión: "+error.message,true);
  });
  $("logout-button").onclick=async()=>{await client.auth.signOut();toast("Sesión cerrada.");};
  $("general-form").onsubmit=async e=>{e.preventDefault();await saveSettings(formSettings(["business-name","contact-person","phone","whatsapp","address","hero-description-admin","contact-description-admin"]),$("general-saved"));};
  $("pricing-form").onsubmit=async e=>{e.preventDefault();await saveSettings(formSettings(["price","currency","minimum-price","min-gb","max-gb","special-gb","special-price","pricing-note-admin"]));};
  $("appearance-form").onsubmit=async e=>{e.preventDefault();await saveSettings(formSettings(["eyebrow-text","hero-title-admin","catalog-title","logo-url","footer-copy","accent-color","background-color"]));};
  $("new-service").onclick=()=>showServiceEditor();
  $("cancel-service").onclick=()=>{$("service-editor").hidden=true;};
  $("service-form").onsubmit=async e=>{
    e.preventDefault();
    const id=$("service-id").value;
    const payload={title:$("service-title").value.trim(),category:$("service-category").value.trim(),description:$("service-description").value.trim(),image_url:$("service-image").value.trim()||null,button_text:$("service-button").value.trim()||"Consultar",sort_order:Number($("service-order").value)||0,is_active:$("service-active").checked};
    const query=id?client.from("services").update(payload).eq("id",id):client.from("services").insert(payload);
    const {error}=await query;
    if(error){toast("Error guardando servicio: "+error.message);return;}
    $("service-editor").hidden=true;await loadData();toast("Servicio guardado y publicado.");
  };

  $("new-category").onclick=()=>showCategoryEditor();
  $("cancel-category").onclick=()=>{$("category-editor").hidden=true;};
  $("category-form").onsubmit=async e=>{
    e.preventDefault();
    const id=$("category-id").value;
    const label=$("category-label").value.trim();
    const key=categoryKey(label);
    if(!key){toast("El nombre de la categoría no es válido.");return;}
    const payload={label,plural_label:$("category-plural").value.trim()||label,sort_order:Number($("category-order").value)||0,is_active:$("category-active").checked};
    const query=id?client.from("media_categories").update(payload).eq("id",id):client.from("media_categories").insert({key,...payload});
    const {error}=await query;
    if(error){toast("Error guardando categoría: "+error.message);return;}
    $("category-editor").hidden=true;await loadCategories();toast("Categoría guardada.");
  };

  $("new-media").onclick=()=>showMediaEditor();
  $("cancel-media").onclick=()=>{$("media-editor").hidden=true;};
  $("media-kind").addEventListener("change",()=>{$("media-episodes").parentElement.style.display=$("media-kind").value==="series"?"flex":"none";});
  $("media-form").onsubmit=async e=>{
    e.preventDefault();
    const lines=$("media-episodes").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const episodes=lines.map(line=>{const p=line.split("|").map(x=>x.trim());return {season:p[0]||"Temporada 1",episode:p[1]||"Episodio",title:p.slice(2).join(" | ")};});
    const id=$("media-id").value;
    const kind=$("media-kind").value.trim().toLowerCase();
    const payload={kind,title:$("media-title").value.trim(),genre:$("media-genre").value.trim(),year:$("media-year").value?Number($("media-year").value):null,synopsis:$("media-synopsis").value.trim(),poster_url:$("media-poster").value.trim()||null,backdrop_url:$("media-backdrop").value.trim()||null,episodes:kind==="series"?episodes:[],sort_order:Number($("media-order").value)||0,is_active:$("media-active").checked};
    const query=id?client.from("media_items").update(payload).eq("id",id):client.from("media_items").insert(payload);
    const {error}=await query;if(error){toast("Error guardando contenido: "+error.message);return;}
    $("media-editor").hidden=true;await loadMedia();toast("Contenido guardado y publicado.");
  };
  $("new-announcement").onclick=()=>showAnnouncementEditor();
  $("cancel-announcement").onclick=()=>{$("announcement-editor").hidden=true;};
  $("announcement-form").onsubmit=async e=>{
    e.preventDefault();const id=$("announcement-id").value;
    const rawUrl=$("announcement-link").value.trim();
    const safeUrl=safeHttpsUrl(rawUrl);
    if(rawUrl&&!safeUrl){toast("El enlace debe comenzar con https://.");return;}
    const payload={kind:$("announcement-kind").value,title:$("announcement-title").value.trim(),body:$("announcement-body").value.trim(),button_text:$("announcement-button").value.trim()||null,button_url:safeUrl,is_active:$("announcement-active").checked};
    const query=id?client.from("announcements").update(payload).eq("id",id):client.from("announcements").insert(payload);
    const {error}=await query;if(error){toast("Error publicando aviso: "+error.message);return;}
    $("announcement-editor").hidden=true;await loadAnnouncements();toast("Aviso guardado y publicado.");
  };
  init();
})();
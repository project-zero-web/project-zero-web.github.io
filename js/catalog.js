(() => {
  const client = window.createSupabaseClient();
  const defaults = {business_name:"PROJECT ZERO",contact_person:"Nuestro contacto",phone:"",whatsapp:"",address:"",hero_eyebrow:"TODO EL CONTENIDO EN UN SOLO LUGAR",hero_title:"Explora, elige y ven a grabarlo.",hero_description:"Consulta todo el contenido disponible y descubre qué quieres grabar en tu próxima visita.",contact_description:"Consulta disponibilidad, precios y horarios antes de visitarnos.",catalog_title:"Catálogo",price_per_gb:0,currency:"CUP",minimum_price:0,min_gb:1,max_gb:512,special_gb:100,special_price:2.5,pricing_note:"El importe final se calcula automáticamente.",calculator_disclaimer:"Precio sujeto a confirmación según disponibilidad y características del servicio.",footer_text:"© 2026. Todos los derechos reservados.",accent_color:"#8b7cff",background_color:"#0b1020"};
  let settings={...defaults},services=[],media=[],announcements=[],categories=[],selectedInitial="all",mediaPage=1;
  const mediaPageSize=24;
  let heroAnime=[],heroAnimeIndex=0,heroCarouselTimer=null,heroSwipeX=null,suppressHeroClick=false,heroTransitionVersion=0;
  const $=id=>document.getElementById(id);
  const money=n=>new Intl.NumberFormat("es",{maximumFractionDigits:2}).format(n)+" "+settings.currency;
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
  function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
  function setText(id,value){if($(id))$(id).textContent=value??"";}
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function safeHttpsUrl(value){
    try{
      const url=new URL(String(value||""));
      return url.protocol==="https:"?url.href:null;
    }catch{return null;}
  }
  function kindLabel(kind){const category=categories.find(c=>c.key===kind);return category?.label||kind||"Contenido";}
  function kindTitle(kind){const category=categories.find(c=>c.key===kind);return category?.plural_label||kindLabel(kind);}
  function normalizeGenreKey(value){
    return String(value||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");
  }
  function parseGenres(value){
    const seen=new Set();
    return String(value||"").split(",").map(genre=>genre.trim()).filter(Boolean).filter(genre=>{
      const normalized=normalizeGenreKey(genre);
      if(seen.has(normalized))return false;
      seen.add(normalized);
      return true;
    });
  }
  function genreText(value){return parseGenres(value).join(" · ");}
  function fallbackCategories(items){
    const labels={movie:["Película","Películas"],series:["Serie","Series"]};
    return [...new Set(items.map(m=>m.kind).filter(Boolean))].map((key,index)=>{
      const label=labels[key]||[key.charAt(0).toUpperCase()+key.slice(1),key.charAt(0).toUpperCase()+key.slice(1)];
      return {key,label:label[0],plural_label:label[1],sort_order:index,is_active:true};
    });
  }
  function updateBrandMark(markId){
    const mark=$(markId),name=String(settings.business_name||defaults.business_name).trim();
    const initial=name.charAt(0).toUpperCase()||"M";
    mark.replaceChildren(document.createTextNode(initial));
    mark.removeAttribute("title");
    if(!settings.logo_url)return;
    const image=new Image();
    image.alt="";
    image.onload=()=>{mark.replaceChildren(image);mark.setAttribute("title",name);};
    image.onerror=()=>{mark.replaceChildren(document.createTextNode(initial));mark.removeAttribute("title");};
    image.src=settings.logo_url;
  }
  function contactUrl(message="Hola, quisiera consultar disponibilidad de contenido para grabar."){const n=(settings.whatsapp||"").replace(/\D/g,"");return n?`https://wa.me/${n}?text=${encodeURIComponent(message)}`:(settings.phone?`tel:${settings.phone.replace(/[^\d+]/g,"")}`:"#contacto");}
  function applySettings(){
    document.documentElement.style.setProperty("--accent",settings.accent_color||defaults.accent_color);document.documentElement.style.setProperty("--bg",settings.background_color||defaults.background_color);
    document.title=`${settings.business_name||defaults.business_name} | Catálogo de anime y contenido`;
    ["brand-name","footer-brand","usb-brand"].forEach(id=>setText(id,settings.business_name));
    updateBrandMark("brand-mark");updateBrandMark("footer-brand-mark");
    const catalogTitle=settings.catalog_title||defaults.catalog_title;
    setText("catalog-title",catalogTitle);setText("catalog-nav",catalogTitle);
    setText("hero-eyebrow",settings.hero_eyebrow);const title=esc(settings.hero_title||defaults.hero_title);
    $("hero-title").innerHTML=title.replace(/,\s*/,",<br><span>").replace(/\.$/,"</span>");
    setText("hero-description",settings.hero_description);setText("price-per-gb",money(Number(settings.price_per_gb||0)));setText("currency-label",settings.currency+" / GB");setText("pricing-note",settings.pricing_note);
    setText("contact-description",settings.contact_description);setText("contact-name",settings.contact_person||settings.business_name);setText("contact-phone",settings.phone||"Número pendiente de configurar");setText("contact-address",settings.address||"Dirección pendiente de configurar");setText("footer-text",settings.footer_text);
    ["header-contact","hero-whatsapp","contact-button"].forEach(id=>$(id).href=contactUrl());
    setText("calculator-disclaimer",settings.calculator_disclaimer||defaults.calculator_disclaimer);
    const min=Number(settings.min_gb||1),max=Number(settings.max_gb||512);
    $("gb-input").min=min;$("gb-input").max=max;
    $("gb-input").value=settings.min_gb||1;calculate();
  }
  function setHeroAnimeContent(item,immediate){
    const slide=$("hero-carousel-slide"),current=slide.querySelector("img.is-visible")||$("hero-carousel-image");
    const incoming=current===$("hero-carousel-image")?$("hero-carousel-image-next"):$("hero-carousel-image");
    const url=item.poster_url||item.backdrop_url||"",version=++heroTransitionVersion;
    const apply=()=>{
      if(version!==heroTransitionVersion)return;
      slide.dataset.mediaId=item.id;
      slide.setAttribute("aria-label",`Ver ${item.title}`);
      incoming.alt=item.title;
      incoming.src=url;
      incoming.hidden=!url;
      setText("hero-carousel-title",item.title);
      setText("hero-carousel-meta",[item.year,genreText(item.genre)].filter(Boolean).join(" · "));
      if(immediate){
        current.classList.remove("is-visible");
        incoming.classList.add("is-visible");
      }else{
        requestAnimationFrame(()=>{
          if(version!==heroTransitionVersion)return;
          incoming.classList.add("is-visible");
          current.classList.remove("is-visible");
        });
      }
    };
    if(immediate||!url){apply();return;}
    const preloader=new Image();
    preloader.onload=apply;
    preloader.onerror=()=>{if(version===heroTransitionVersion)toast("No se pudo cargar la imagen de este anime.");};
    preloader.src=url;
  }
  function showHeroAnime(index,immediate=false){
    if(!heroAnime.length)return;
    heroAnimeIndex=(index+heroAnime.length)%heroAnime.length;
    setHeroAnimeContent(heroAnime[heroAnimeIndex],immediate);
  }
  function randomHeroAnimeIndex(){
    if(heroAnime.length<2)return heroAnimeIndex;
    let next;
    do{
      next=Math.floor(Math.random()*heroAnime.length);
    }while(next===heroAnimeIndex);
    return next;
  }
  function restartHeroCarousel(){
    clearInterval(heroCarouselTimer);
    if(heroAnime.length>1&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      heroCarouselTimer=setInterval(()=>showHeroAnime(randomHeroAnimeIndex()),4500);
    }
  }
  function renderHeroCarousel(){
    heroAnime=media.filter(m=>m.kind==="anime"||m.kind==="series");
    const carousel=$("hero-carousel");
    if(!heroAnime.length){
      carousel.hidden=true;
      return;
    }
    carousel.hidden=false;
    showHeroAnime(0,true);
    restartHeroCarousel();
  }
  function calculate(){
    let gb=Number($("gb-input").value),min=Number(settings.min_gb||1),max=Number(settings.max_gb||512);
    if(!Number.isFinite(gb)||gb<min){$("calculated-price").textContent="—";$("calculation-detail").textContent=`Introduce al menos ${min} GB.`;return;}
    gb=Math.min(gb,max);$("gb-input").value=gb;
    const specialGb=Number(settings.special_gb||100),specialPrice=Number(settings.special_price||2.5),normalPrice=Number(settings.price_per_gb||0);
    const normalGb=Math.min(gb,specialGb),extraGb=Math.max(gb-specialGb,0);
    const sub=normalGb*normalPrice+extraGb*specialPrice,total=Math.max(sub,Number(settings.minimum_price||0));
    $("calculated-price").textContent=money(total);
    $("calculation-detail").textContent=extraGb?`${normalGb} GB × ${money(normalPrice)} + ${extraGb} GB × ${money(specialPrice)} por GB`:`${gb} GB × ${money(normalPrice)} por GB`;
    if(total>sub)$("calculation-detail").textContent+=" · Se aplicó el precio mínimo.";
    $("calculator-contact").href=contactUrl(`Hola, quiero consultar una grabación de ${gb} GB. El cálculo mostrado es ${money(total)}. ¿Podrían confirmarme disponibilidad y horario?`);
  }
  function renderServices(){
    $("service-list").innerHTML=services.length?services.map(s=>`<article class="service-card"><div class="service-image">${s.image_url?`<img src="${esc(s.image_url)}" alt="${esc(s.title)}" loading="lazy">`:"▣"}</div><div class="service-content"><small>${esc(s.category||"Servicio")}</small><h3>${esc(s.title)}</h3><p>${esc(s.description||"Consulta este servicio.")}</p><a href="${contactUrl("Hola, me interesa: "+s.title)}">${esc(s.button_text||"Consultar")} ↗</a></div></article>`).join(""):'<div class="empty-state">Próximamente publicaremos nuestros servicios.</div>';
  }
  function renderAnnouncements(){
    const el=$("announcements-list");
    if(!announcements.length){el.innerHTML='<div class="empty-state">No hay avisos publicados en este momento.</div>';return;}
    el.innerHTML=announcements.map(a=>{
      const safeUrl=safeHttpsUrl(a.button_url);
      return `<article class="announcement announcement-${esc(a.kind)}"><span class="announcement-tag">${({alert:"ALERTA",update:"ACTUALIZACIÓN",promo:"PROMOCIÓN",info:"MENSAJE"})[a.kind]||"MENSAJE"}</span><div><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p>${a.button_text&&safeUrl?`<a href="${esc(safeUrl)}" target="_blank" rel="noopener">${esc(a.button_text)} ↗</a>`:""}</div></article>`;
    }).join("");
  }
  function renderMedia(page=1){
    mediaPage=page;
    const search=$("media-search").value.toLowerCase().trim(),type=$("media-type").value,genre=$("media-genre").value;
    const activeCategories=categories.filter(c=>c.is_active);
    const filtered=media.filter(m=>{
      const first=String(m.title||"").trim().charAt(0).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
      const initialMatch=selectedInitial==="all"||(selectedInitial==="#" ? /^\d/.test(first):first===selectedInitial);
      return activeCategories.some(c=>c.key===m.kind)&&initialMatch&&(type==="all"||m.kind===type)&&(genre==="all"||parseGenres(m.genre).some(item=>normalizeGenreKey(item)===normalizeGenreKey(genre)))&&(`${m.title} ${m.synopsis} ${m.genre}`.toLowerCase().includes(search));
    });
    const kinds=activeCategories.map(c=>c.key);
    const typeSelect=$("media-type"),oldType=typeSelect.value;
    typeSelect.innerHTML='<option value="all">Todo el contenido</option>'+kinds.map(k=>`<option value="${esc(k)}">${esc(kindLabel(k))}</option>`).join("");
    if(kinds.includes(oldType))typeSelect.value=oldType;
    const genres=[];
    const genreKeys=new Set();
    media.forEach(m=>parseGenres(m.genre).forEach(g=>{
      const key=normalizeGenreKey(g);
      if(genreKeys.has(key))return;
      genreKeys.add(key);
      genres.push(g);
    }));
    genres.sort((a,b)=>a.localeCompare(b,"es"));
    const select=$("media-genre"),old=select.value;
    select.innerHTML='<option value="all">Todos los géneros</option>'+genres.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("");
    if(genres.includes(old))select.value=old;
    const pagination=$("media-pagination");
    if(!filtered.length){
      $("media-rows").innerHTML='<div class="empty-state">No encontramos títulos con esos filtros. Prueba otra búsqueda.</div>';
      pagination.hidden=true;
      pagination.replaceChildren();
      return;
    }
    const pageCount=Math.ceil(filtered.length/mediaPageSize);
    mediaPage=Math.min(Math.max(1,mediaPage),pageCount);
    const start=(mediaPage-1)*mediaPageSize;
    const pageItems=filtered.slice(start,start+mediaPageSize);
    const grouped=new Map();
    pageItems.forEach(m=>{const kind=m.kind||"other";if(!grouped.has(kind))grouped.set(kind,[]);grouped.get(kind).push(m);});
    const row=(kind,items)=>`<section class="media-row"><div class="media-row-title"><h3>${esc(kindTitle(kind))}</h3><span>${items.length} títulos</span></div><div class="media-scroller">${items.map(m=>`<button class="media-card" data-media-id="${m.id}" aria-label="Ver ${esc(m.title)}"><div class="media-poster">${m.poster_url?`<img src="${esc(m.poster_url)}" alt="${esc(m.title)}" loading="lazy">`:'<span>▶</span>'}<span class="media-kind">${esc(kindLabel(m.kind).toUpperCase())}</span></div><strong>${esc(m.title)}</strong><small>${esc(m.year||"")} ${m.genre?"· "+esc(genreText(m.genre)):""}</small></button>`).join("")}</div></section>`;
    const order=activeCategories.map(c=>c.key);
    const groupedKinds=[...grouped.keys()].sort((a,b)=>{const ai=order.indexOf(a),bi=order.indexOf(b);if(ai>=0||bi>=0)return(ai<0?1:bi<0?-1:ai-bi);return a.localeCompare(b,"es");});
    $("media-rows").innerHTML=groupedKinds.map(kind=>row(kind,grouped.get(kind))).join("");
    $("media-rows").querySelectorAll("[data-media-id]").forEach(b=>b.onclick=()=>openMedia(b.dataset.mediaId));
    pagination.hidden=pageCount<=1;
    if(pagination.hidden){pagination.replaceChildren();return;}
    const buttons=[];
    buttons.push(`<button type="button" data-page="${mediaPage-1}" aria-label="Página anterior" ${mediaPage===1?"disabled":""}>‹</button>`);
    for(let page=1;page<=pageCount;page++){
      buttons.push(`<button type="button" data-page="${page}" class="${page===mediaPage?"active":""}" aria-current="${page===mediaPage?"page":"false"}">${page}</button>`);
    }
    buttons.push(`<button type="button" data-page="${mediaPage+1}" aria-label="Página siguiente" ${mediaPage===pageCount?"disabled":""}>›</button>`);
    pagination.innerHTML=buttons.join("");
    pagination.querySelectorAll("[data-page]").forEach(button=>{
      button.onclick=()=>{
        const target=Number(button.dataset.page);
        if(target<1||target>pageCount||target===mediaPage)return;
        renderMedia(target);
        $("catalogo").scrollIntoView({behavior:"smooth",block:"start"});
      };
    });
  }
  function renderAlphabet(){
    const letters=["#","Todos",..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
    $("media-alphabet").innerHTML=letters.map(letter=>`<button type="button" data-initial="${letter==="Todos"?"all":letter}" class="${selectedInitial==="all"&&letter==="Todos"||selectedInitial===letter?"active":""}" aria-pressed="${selectedInitial==="all"&&letter==="Todos"||selectedInitial===letter?"true":"false"}">${letter}</button>`).join("");
    $("media-alphabet").querySelectorAll("button").forEach(button=>button.onclick=()=>{
      selectedInitial=button.dataset.initial;
      $("media-alphabet").querySelectorAll("button").forEach(item=>{
        const active=item.dataset.initial===selectedInitial;
        item.classList.toggle("active",active);
        item.setAttribute("aria-pressed",active?"true":"false");
      });
      renderMedia(1);
    });
  }
  function openMedia(id){
    const m=media.find(x=>x.id===id);if(!m)return;
    $("detail-type").textContent=kindLabel(m.kind).toUpperCase();setText("detail-title",m.title);
    setText("detail-meta",[m.year,genreText(m.genre)].filter(Boolean).join(" · "));setText("detail-synopsis",m.synopsis||"Sinopsis próximamente.");
    const backdrop=$("detail-backdrop");backdrop.style.backgroundImage=m.backdrop_url?`linear-gradient(0deg,#111a2d,transparent),url("${m.backdrop_url.replace(/"/g,"%22")}")`:"linear-gradient(135deg,#29234d,#142c42)";
    const eps=Array.isArray(m.episodes)?m.episodes:[];
    $("detail-episodes").innerHTML=m.kind==="series"&&eps.length?`<h3>Temporadas y episodios</h3>`+eps.map(e=>`<div class="episode-line"><strong>${esc(e.season||"Temporada")} · ${esc(e.episode||"Episodio")}</strong><span>${esc(e.title||"")}</span></div>`).join(""):"";
    $("detail-request").href=contactUrl(`Hola, quiero consultar ${m.kind==="series"?"la serie":m.kind==="movie"?"la película":"el contenido"} "${m.title}" para grabarlo. ¿Podrían indicarme disponibilidad y horario?`);
    $("media-detail").classList.add("open");$("media-detail").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";
  }
  function closeMedia(){$("media-detail").classList.remove("open");$("media-detail").setAttribute("aria-hidden","true");document.body.style.overflow="";}
  $("gb-input").addEventListener("input",calculate);
  $("hero-carousel-slide").onclick=e=>{
    if(suppressHeroClick){e.preventDefault();suppressHeroClick=false;return;}
    const id=$("hero-carousel-slide").dataset.mediaId;if(id)openMedia(id);
  };
  $("hero-carousel").addEventListener("pointerenter",()=>clearInterval(heroCarouselTimer));
  $("hero-carousel").addEventListener("pointerleave",restartHeroCarousel);
  $("hero-carousel").addEventListener("focusin",()=>clearInterval(heroCarouselTimer));
  $("hero-carousel").addEventListener("focusout",restartHeroCarousel);
  $("hero-carousel").addEventListener("pointerdown",e=>{heroSwipeX=e.clientX;});
  $("hero-carousel").addEventListener("pointerup",e=>{
    if(heroSwipeX===null){restartHeroCarousel();return;}
    const distance=e.clientX-heroSwipeX;
    heroSwipeX=null;
    if(Math.abs(distance)<45){restartHeroCarousel();return;}
    suppressHeroClick=true;
    showHeroAnime(heroAnimeIndex+(distance<0?1:-1));
    restartHeroCarousel();
  });
  $("media-search").addEventListener("input",()=>renderMedia(1));$("media-type").addEventListener("change",()=>renderMedia(1));$("media-genre").addEventListener("change",()=>renderMedia(1));
  window.matchMedia("(max-width: 650px)").addEventListener("change",()=>renderMedia(1));
  $("detail-close").onclick=closeMedia;$("media-detail").addEventListener("click",e=>{if(e.target===$("media-detail"))closeMedia();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMedia();});
  async function load(){
    try{
      if(!client){applySettings();renderServices();renderAlphabet();renderMedia();renderAnnouncements();toast("Configura Supabase para publicar el catálogo.");return;}
      const [a,b,c,d,e]=await Promise.all([
        client.from("site_settings").select("data").eq("id",1).maybeSingle(),
        client.from("services").select("*").eq("is_active",true).order("sort_order",{ascending:true}),
        client.from("media_items").select("*").eq("is_active",true).order("sort_order",{ascending:true}),
        client.from("announcements").select("*").eq("is_active",true).order("created_at",{ascending:false}),
        client.from("media_categories").select("*").eq("is_active",true).order("sort_order",{ascending:true})
      ]);
      if(a.data?.data)settings=normalizeSettings(a.data.data);services=b.data||[];media=c.data||[];announcements=d.data||[];
      categories=e.error?fallbackCategories(media):(e.data||[]);
      applySettings();renderServices();renderAlphabet();renderMedia();renderHeroCarousel();renderAnnouncements();
      if(a.error||b.error||c.error||d.error)toast("Revisa la configuración o las tablas de Supabase.");
      else if(e.error)toast("Ejecuta schema.sql para activar las categorías.");
    }catch(error){
      console.error("No se pudo cargar el catálogo:",error);
      applySettings();renderServices();renderAlphabet();renderMedia();renderHeroCarousel();renderAnnouncements();
      toast("No se pudo cargar la información publicada.");
    }finally{
      document.documentElement.classList.remove("is-loading");
    }
  }
  load();
})();
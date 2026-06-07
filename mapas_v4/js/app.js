
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => [...ctx.querySelectorAll(sel)];

const MAPA_PROV = {
  'Buenos Aires':'Buenos Aires',
  'Ciudad de Buenos Aires':'Ciudad Autónoma de Buenos Aires (CABA)',
  'Catamarca':'Catamarca','Chaco':'Chaco','Chubut':'Chubut',
  'Cordoba':'Córdoba','Córdoba':'Córdoba','Corrientes':'Corrientes',
  'Entre Rios':'Entre Ríos','Entre Ríos':'Entre Ríos','Formosa':'Formosa','Jujuy':'Jujuy',
  'La Pampa':'La Pampa','La Rioja':'La Rioja','Mendoza':'Mendoza','Misiones':'Misiones',
  'Neuquen':'Neuquén','Neuquén':'Neuquén','Rio Negro':'Río Negro','Río Negro':'Río Negro',
  'Salta':'Salta','San Juan':'San Juan','San Luis':'San Luis','Santa Cruz':'Santa Cruz',
  'Santa Fe':'Santa Fe','Santiago del Estero':'Santiago del Estero','Tierra del Fuego':'Tierra del Fuego',
  'Tucuman':'Tucumán','Tucumán':'Tucumán'
};

let estado = { mapa: null, tooltip: null };

function fmt(n){ return Number(n||0).toLocaleString('es-AR'); }
function getConfig(slug){ return window.MAPAS_CONFIG.find(m => m.slug === slug) || window.MAPAS_CONFIG[0]; }
function getSlug(){ return new URLSearchParams(location.search).get('provincia') || 'argentina'; }
function setSlug(slug){ history.pushState({}, '', slug === 'argentina' ? './' : `?provincia=${slug}`); cargarMapa(slug); }

function datosProvincia(nombreSVG){
  const key = MAPA_PROV[nombreSVG] || nombreSVG;
  const prov = window.DATOS_ELECTORALES?.[key];
  if(!prov) return null;
  let fiscales=0, recomendados=0, mesas=0, departamentos=0, escuelas=0;
  Object.values(prov).forEach(d => { fiscales += d?.fiscales||0; recomendados += d?.recomendados||0; mesas += d?.mesas||0; departamentos += 1; escuelas += d?.escuelas?.length||0; });
  return { fiscales, recomendados, mesas, departamentos, escuelas, esProvincia:true, dataKey:key };
}
function datosDepto(nombreSVG, provKey){ return window.DATOS_ELECTORALES?.[provKey]?.[nombreSVG] || null; }
function resumenNacional(){
  const ds = window.DATOS_ELECTORALES || {};
  let provincias=0, departamentos=0, fiscales=0, recomendados=0, mesas=0, escuelas=0;
  Object.values(ds).forEach(prov => { provincias += 1; Object.values(prov).forEach(d => { departamentos++; fiscales += d?.fiscales||0; recomendados += d?.recomendados||0; mesas += d?.mesas||0; escuelas += d?.escuelas?.length||0; }); });
  return {provincias, departamentos, fiscales, recomendados, mesas, escuelas};
}
function resumenProvincia(key){
  const prov=window.DATOS_ELECTORALES?.[key]||{};
  let departamentos=0, fiscales=0, recomendados=0, mesas=0, escuelas=0;
  Object.values(prov).forEach(d => { departamentos++; fiscales += d?.fiscales||0; recomendados += d?.recomendados||0; mesas += d?.mesas||0; escuelas += d?.escuelas?.length||0; });
  return {departamentos, fiscales, recomendados, mesas, escuelas};
}

function renderKpis(stats, nacional){
  $('#kpis').innerHTML = nacional ? `
    <div class="kpi"><span>Provincias</span><b>${fmt(stats.provincias)}</b></div>
    <div class="kpi"><span>Departamentos</span><b>${fmt(stats.departamentos)}</b></div>
    <div class="kpi"><span>Necesarios</span><b>${fmt(stats.fiscales)}</b></div>
    <div class="kpi"><span>Recomendados</span><b>${fmt(stats.recomendados)}</b></div>` : `
    <div class="kpi"><span>Departamentos</span><b>${fmt(stats.departamentos)}</b></div>
    <div class="kpi"><span>Escuelas</span><b>${fmt(stats.escuelas)}</b></div>
    <div class="kpi"><span>Necesarios</span><b>${fmt(stats.fiscales)}</b></div>
    <div class="kpi"><span>Recomendados</span><b>${fmt(stats.recomendados)}</b></div>`;
}

function initSelector(){
  const sel=$('#selectorProvincia');
  sel.innerHTML = window.MAPAS_CONFIG.map(m => `<option value="${m.slug}">${m.nombre}</option>`).join('');
  sel.addEventListener('change', e => setSlug(e.target.value));
  $('#btnArgentina').addEventListener('click', () => setSlug('argentina'));
}

function tooltip(){
  let t=$('.tooltip');
  if(!t){ t=document.createElement('div'); t.className='tooltip'; document.body.appendChild(t); }
  return t;
}
function showTip(e, nombre, datos){
  const t=tooltip();
  t.innerHTML = `<strong>${nombre}</strong>` + (datos ? `<span>${fmt(datos.fiscales)} necesarios · ${fmt(datos.recomendados||0)} recomendados · ${fmt(datos.mesas)} mesas</span>` : '<span>Sin datos cargados</span>');
  t.classList.add('visible'); moveTip(e);
}
function moveTip(e){ const t=tooltip(); t.style.left=(e.clientX+16)+'px'; t.style.top=(e.clientY+16)+'px'; }
function hideTip(){ tooltip().classList.remove('visible'); }

function renderPanelVacio(nacional){
  $('#detailTitle').textContent = nacional ? 'Mapa nacional' : 'Seleccioná un departamento';
  $('#detailBody').innerHTML = nacional ? '<p>Hacé clic en una provincia para abrir su mapa departamental.</p>' : '<p>Hacé clic en un departamento para ver fiscales, mesas y escuelas.</p>';
}
function renderDetalle(nombre, datos){
  $('#detailTitle').textContent = nombre;
  if(!datos){ $('#detailBody').innerHTML='<p class="empty">No hay datos disponibles para este territorio.</p>'; return; }
  const escuelas = datos.escuelas || [];
  $('#detailBody').innerHTML = `
    <div class="detail-grid"><div><span>Necesarios</span><b>${fmt(datos.fiscales)}</b></div><div><span>Recomendados</span><b>${fmt(datos.recomendados||0)}</b></div><div><span>Mesas</span><b>${fmt(datos.mesas)}</b></div></div>
    <h3>${escuelas.length ? `${escuelas.length} escuelas` : 'Escuelas'}</h3>
    ${escuelas.length ? `<ul class="schools">${escuelas.map(e=>`<li><b>${e.nombre||'Escuela'}</b><span>${e.direccion||''}</span><small>${fmt(e.mesas)} mesas · ${fmt(e.fiscales)} necesarios · ${fmt(e.recomendados||0)} recomendados</small></li>`).join('')}</ul>` : '<p class="empty">No hay escuelas registradas para este departamento.</p>'}`;
}

async function cargarMapa(slug){
  const cfg=getConfig(slug);
  estado.mapa=cfg;
  $('#selectorProvincia').value=cfg.slug;
  $('#mapTitle').textContent = cfg.nacional ? 'Argentina' : cfg.nombre;
  $('#mapSubtitle').textContent = cfg.nacional ? 'Elegí una provincia para navegar al mapa departamental.' : 'Mapa departamental con detalle de fiscales, mesas y escuelas.';
  document.title = cfg.nacional ? 'Mapa Electoral Argentina' : `Mapa Electoral · ${cfg.nombre}`;
  $('#mapContainer').innerHTML = '<div class="loading">Cargando mapa…</div>';
  try {
    const url = new URL(cfg.svg, document.baseURI);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`No se pudo cargar ${cfg.svg} (${res.status})`);
    let svg = await res.text();
    // Algunos SVG editados quedan con viewbox en minúscula; el navegador necesita viewBox.
    svg = svg.replace(/viewbox=/g, 'viewBox=').replace(/preserveaspectratio=/g, 'preserveAspectRatio=');
    $('#mapContainer').innerHTML = svg;
  } catch (err) {
    console.error(err);
    $('#mapContainer').innerHTML = `<div class="error-box"><b>No pude cargar el mapa.</b><span>${err.message}</span><small>Verificá que estés abriendo el sitio desde GitHub Pages o desde un servidor local, no directamente con doble clic como archivo local.</small></div>`;
    return;
  }
  const stats = cfg.nacional ? resumenNacional() : resumenProvincia(cfg.dataKey);
  renderKpis(stats, cfg.nacional);
  renderPanelVacio(cfg.nacional);
  bindMapa(cfg);
}

function bindMapa(cfg){
  const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  $$('#mapContainer svg a, #mapContainer svg path').forEach(el => {
    const path = el.tagName.toLowerCase()==='path' ? el : $('path', el);
    const titleEl = $('title', el) || el.closest('a')?.querySelector('title');
    if(!path || !titleEl) return;

    const nombre=titleEl.textContent.trim();
    const getDatos=()=> cfg.nacional ? datosProvincia(nombre) : datosDepto(nombre, cfg.dataKey);

    if(!isCoarse){
      el.addEventListener('mouseenter', e => { path.classList.add('hover'); showTip(e, nombre, getDatos()); });
      el.addEventListener('mousemove', moveTip);
      el.addEventListener('mouseleave', () => { path.classList.remove('hover'); hideTip(); });
    }

    el.addEventListener('click', e => {
      const slugDestino = el.dataset?.provincia || el.closest('a')?.dataset?.provincia;

      if(cfg.nacional){
        if(slugDestino){
          e.preventDefault();
          setSlug(slugDestino);
        }
        return;
      }

      e.preventDefault();
      hideTip();
      $$('#mapContainer path.active').forEach(p=>p.classList.remove('active'));
      path.classList.add('active');
      renderDetalle(nombre, getDatos());

      // En móvil, después del toque llevamos al usuario al panel de datos.
      if(isCoarse || window.innerWidth <= 760){
        setTimeout(() => {
          $('.detail-card')?.scrollIntoView({behavior:'smooth', block:'start'});
        }, 80);
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => { initSelector(); cargarMapa(getSlug()); });
window.addEventListener('popstate', () => cargarMapa(getSlug()));

(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  // ---------------------------------------------------------------- lingua
  const it = {};
  $$('[data-i]').forEach(el => { it[el.dataset.i] = el.innerHTML; });
  const en = {
    skip: 'Skip to contacts', sound: 'Sound',
    navCompany: 'Company', navMaterials: 'Materials', navEngineering: 'Engineering', navSectors: 'Industries', navContact: 'Contact',
    heroKicker: 'Refractories, engineering, since 1976', heroTitle: 'Engineering<br>beyond <em>heat.</em>',
    heroText: 'When conditions become extreme, the right refractory makes the difference.', heroCta: 'Explore our industries', heroContact: 'Talk to us',
    scroll: 'Scroll to enter', yearLabel: 'Year of establishment',
    aboutTitle: 'The strength<br>of materials.', aboutText: 'SIRC helps industrial clients select and apply refractory materials. Its specialist team combines engineering, design, supply, installation and technical assistance.',
    aboutSub: 'The warehouse in Terranova dei Passerini supplies materials from subsidiary Cast Well and other specialist manufacturers.',
    materialsTitle: 'Engineered<br>to <em>endure.</em>', m1: 'Dense and insulating refractory bricks', m2: 'Refractory, insulating and special castables', m3: 'Special shapes and insulation panels', m4: 'Metal anchors', materialsCta: 'Discover Cast Well',
    sectorTitle: 'Different<br>challenges.<br>One <em>expertise.</em>', sectorText: 'From petrochemicals to foundries, refractories adapt to the needs of every industrial process.',
    engTitle: 'From concept<br>to <em>furnace.</em>', engText: 'We design refractory solutions around the application and the requirements of each industrial plant.', engCta: 'Our approach',
    c1: 'Ignition', c2: 'Furnace', c3: 'Matter', c4: 'Pouring', c5: 'Design',
    processTitle: 'One solution.<br><em>Every stage.</em>', s1Title: 'Analysis', s1Text: 'Selection of refractory materials according to operating conditions.', s2Title: 'Design', s2Text: 'Solutions designed for linings, special shapes and anchoring.', s3Title: 'Supply and installation', s3Text: 'Material availability, installation and construction of industrial furnaces.', s4Title: 'Technical assistance', s4Text: 'Specialist support in choosing and applying refractory materials.',
    detailsTitle: 'Turnkey industrial furnaces', furnaceAl: 'Aluminium', furnaceAlText: 'Melting, homogenisation, holding, pouring channels and transport.', furnaceZn: 'Zinc', furnaceZnText: 'Production furnaces and dipping tanks with dedicated heating.', furnaceFe: 'Ferrous metallurgy', furnaceFeText: 'Furnaces for heating, heat treatment and annealing.', furnaceControl: 'Process cycle, flow and temperature control systems, able to interface with other software.',
    sectorsHeading: 'Industries', sectorMore: 'Technical information on the original website',
    contactTitle: "Let's talk about<br>your project.", contactText: 'Tell us about your application and project requirements. Our commercial department is here to help.', headOffice: 'Head office', warehouse: 'Warehouse',
    formTitle: 'Request information', formText: 'Complete the fields to prepare an email enquiry.', formName: 'Full name', formCompany: 'Company', formPhone: 'Phone', formSubject: 'Area of interest', formMessage: 'Message', formPrivacy: 'I have read the privacy policy.', formPolicy: 'Policy', formSubmit: 'Prepare email',
    conceptNote: 'Design concept, generated illustrative imagery'
  };
  const PHOTOS = { colata: 'assets/img/colata.webp', tecnico: 'assets/img/tecnico.webp', forno: 'assets/img/forno.webp', tunnel: 'assets/img/tunnel.webp' };
  const sectors = [
    { it: 'Petrolchimico', en: 'Petrochemical', itT: 'Forni di processo e unità di recupero dello zolfo: applicazioni nei reformer, negli heater e nelle camere di combustione.', enT: 'Process furnaces and sulphur recovery units, including reformers, heaters and combustion chambers.', img: 'colata', page: 'settori-sirc-petrolchimico.php' },
    { it: 'Incenerimento', en: 'Incineration', itT: 'Soluzioni refrattarie per le applicazioni industriali di incenerimento.', enT: 'Refractory solutions for industrial incineration applications.', img: 'tunnel' },
    { it: 'Fonderia non ferrosa', en: 'Non-ferrous foundries', itT: 'Rivestimenti per forni e impianti dedicati alla lavorazione di materiali non ferrosi.', enT: 'Linings for furnaces and plants processing non-ferrous materials.', img: 'forno' },
    { it: 'Fonderia ferrosa', en: 'Ferrous foundries', itT: 'Materiali e progettazione refrattaria per le applicazioni metallurgiche ferrose.', enT: 'Refractory materials and design for ferrous metallurgical applications.', img: 'colata' },
    { it: 'Fireproofing', en: 'Fireproofing', itT: 'Materiali refrattari per applicazioni di protezione al fuoco.', enT: 'Refractory materials for fire protection applications.', img: 'forno' },
    { it: 'Industria ceramica', en: 'Tile manufacturing', itT: "Refrattari per i processi termici dell'industria delle piastrelle.", enT: 'Refractories for thermal processes in tile manufacturing.', img: 'tunnel' },
    { it: 'Ancoraggi metallici', en: 'Metal anchors', itT: 'Sistemi di ancoraggio metallici per rivestimenti e applicazioni refrattarie.', enT: 'Metal anchoring systems for refractory linings and applications.', img: 'tecnico' },
    { it: 'Analisi termografica', en: 'Thermographic analysis', itT: 'Analisi termografica per supportare la valutazione tecnica delle applicazioni refrattarie.', enT: 'Thermographic analysis to support technical assessment of refractory applications.', img: 'tecnico' }
  ];
  const BASE = 'https://www.refrattarisirc.com/pages/';
  let lang = 'it', selected = 0;
  try { if (localStorage.getItem('sircLang') === 'en') lang = 'en'; } catch (e) {}

  // ---------------------------------------------------------------- settori
  const tabs = $('.sector-tabs'), photos = $('.sector-photos');
  const photoEls = {};
  Object.keys(PHOTOS).forEach(k => {
    const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = PHOTOS[k];
    photos.appendChild(im); photoEls[k] = im;
  });
  sectors.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'sector-tab-' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'sector-panel');
    b.addEventListener('click', () => showSector(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showSector(i); });
    b.addEventListener('keydown', e => {
      const n = sectors.length;
      const to = { ArrowDown: (i + 1) % n, ArrowRight: (i + 1) % n, ArrowUp: (i - 1 + n) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); showSector(to); tabs.children[to].focus();
    });
    tabs.appendChild(b);
  });
  function showSector(i) {
    selected = i; const s = sectors[i];
    [...tabs.children].forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    Object.keys(photoEls).forEach(k => photoEls[k].classList.toggle('on', k === s.img));
    $('#sector-name').textContent = s[lang]; $('#sector-description').textContent = s[lang + 'T'];
    $('#sector-panel').setAttribute('aria-labelledby', 'sector-tab-' + i);
    $('#sector-link').href = BASE + (s.page || 'settori-sirc.php') + '?lang=' + (lang === 'en' ? 'en-US' : 'it-IT');
  }

  function applyLanguage(next) {
    lang = next; root.lang = lang;
    document.title = lang === 'it' ? 'SIRC — Ingegneria oltre il calore' : 'SIRC — Engineering beyond heat';
    $$('[data-i]').forEach(el => {
      const html = (lang === 'en' && en[el.dataset.i]) || it[el.dataset.i];
      el.innerHTML = el.classList.contains('lines')
        ? html.split('<br>').map(l => `<span class="ln"><span>${l}</span></span>`).join(' ') : html;
    });
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    const opts = lang === 'it' ? ['Engineering', 'Materiali refrattari', 'Assistenza tecnica', 'Altro'] : ['Engineering', 'Refractory materials', 'Technical assistance', 'Other'];
    $$('#interest option').forEach((o, i) => { o.textContent = opts[i]; o.value = opts[i]; });
    $('#castwell-link').href = BASE + 'home-castwell.php?lang=' + (lang === 'en' ? 'en-US' : 'it-IT');
    $('#form-status').textContent = '';
    [...tabs.children].forEach((b, i) => { b.textContent = sectors[i][lang]; });
    showSector(selected);
    try { localStorage.setItem('sircLang', lang); } catch (e) {}
  }
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => applyLanguage(b.dataset.lang)));
  applyLanguage(lang);

  // ---------------------------------------------------------------- viaggio
  const A = 'assets/', V = A + 'vid/';
  const still = (n, at) => ({ src: A + n + '.webp', at });
  const photo = n => ({ src: A + 'img/' + n + '.webp', srcM: A + 'img/' + n + '-m.webp' });
  const phone = matchMedia('(max-width: 860px)').matches || matchMedia('(hover: none) and (pointer: coarse)').matches;
  const m = phone ? '-m' : '';
  const gl = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : window.createWorldGL($('#gl'), {
    base: A + 'img/', embed: A + 'stills-embed.js',
    names: location.protocol === 'file:'
      ? ['tunnel.webp', 'colata.webp', 'colata-depth.webp', 'tecnico.webp', 'tecnico-depth.webp']
      : [`tunnel${m}.webp`, `colata${m}.webp`, 'colata-depth.webp', `tecnico${m}.webp`, 'tecnico-depth.webp']
  });

  const bars = $$('.stripes button'), header = $('#header');
  let shownG = -1;
  const world = window.mountScrollWorld($('#world'), {
    gl,
    sections: [
      { // il logo si accende, la telecamera lo attraversa ed entra nello stabilimento
        clip: V + 'accensione.mp4', clipMobile: V + 'accensione-m.mp4', scroll: 4.6, fade: 0,
        stills: [still('accensione', 0), still('accensione-fine', 0.62)],
        focus: [[0, .5], [.44, .55], [.55, .545], [.64, .605], [.72, .675], [.82, .735], [1, .735]],
        fit: [[0, 0], [.2, 0], [.385, 1], [1, 1]]
      },
      { // dentro il forno, attraverso il metallo, fino al rivestimento
        clip: V + 'attraverso.mp4', clipMobile: V + 'attraverso-m.mp4', scroll: 4.6, fade: .1,
        stills: [still('attraverso', 0), still('attraverso-fuoco', .32), still('attraverso-fine', .74)],
        focus: [[0, .745], [.22, .755], [.4, .72], [.62, .6], [.72, .59], [.84, .65], [1, .702]]
      },
      { gl: true, scroll: 4.2, fade: .16, stills: [photo('tunnel')], focus: [[0, .702], [1, .702]] },
      { gl: true, scroll: 3.2, fade: .4, stills: [photo('colata')], focus: [[0, .5], [1, .585]] },
      { gl: true, scroll: 3.6, fade: .4, stills: [photo('tecnico')], focus: [[0, .34], [.5, .37], [.82, .83], [1, .861]] }
    ],
    onFrame({ G, inJourney }) {
      if (Math.abs(G - shownG) < .0005) return;
      shownG = G;
      root.classList.toggle('past-logo', G > .5);
      root.classList.toggle('moving', G > .03);
      root.classList.toggle('hot', (G > 1.3 && G < 1.7) || (G > 2.88 && G < 3.05) || (G > 3.9 && G < 4.03));
      const cur = Math.min(4, Math.floor(G));
      bars.forEach((b, i) => {
        b.firstElementChild.style.setProperty('--f', Math.min(1, Math.max(0, G - i)).toFixed(3));
        b.classList.toggle('cur', i === cur);
        if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      setAudio(G, inJourney);
    }
  });
  window.sircWorld = world;
  bars.forEach(b => b.addEventListener('click', () => world.goTo(+b.dataset.go)));

  const after = $('.after');
  function onScroll() {
    const top = after.getBoundingClientRect().top;
    root.classList.toggle('landed', top < innerHeight * .75);
    header.classList.toggle('solid', top < 60);
    if (top < 60) setAudio(5, false);
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // ---------------------------------------------------------------- audio (dai tuoi video, spento all'avvio)
  const soundBtn = $('.sound'); let sound = null, soundOn = false;
  function level(G, inJourney) {
    if (!inJourney) return .06;
    const near = [[0, .12], [.45, .3], [1, .5], [1.45, 1], [1.7, .7], [2.2, .32], [2.95, .8], [3.4, .6], [4.3, .22], [5, .05]];
    for (let i = 1; i < near.length; i++) if (G <= near[i][0]) {
      const a = near[i - 1], b = near[i]; return a[1] + (b[1] - a[1]) * (G - a[0]) / (b[0] - a[0]);
    }
    return .05;
  }
  function setAudio(G, inJourney) { if (sound && soundOn) sound.volume = Math.min(1, Math.max(0, level(G, inJourney) * .8)); }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    if (!sound) { sound = new Audio(A + 'ambiente.wav'); sound.loop = true; }
    if (soundOn) { setAudio(world.G, true); sound.play().catch(() => { soundOn = false; soundBtn.setAttribute('aria-pressed', 'false'); }); }
    else sound.pause();
    soundBtn.setAttribute('aria-pressed', String(soundOn));
  });
  document.addEventListener('visibilitychange', () => { if (sound && soundOn) document.hidden ? sound.pause() : sound.play().catch(() => {}); });

  // ---------------------------------------------------------------- menu, comparse, modulo
  const menu = $('.menu'), nav = $('#nav');
  const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', String(o)); document.body.style.overflow = o ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach(el => io.observe(el));

  const form = $('#contact-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form), eng = lang === 'en';
    const labels = eng ? ['Name', 'Company', 'Email', 'Phone', 'Area'] : ['Nome', 'Azienda', 'Email', 'Telefono', 'Area'];
    const body = ['name', 'company', 'email', 'phone', 'interest'].map((k, i) => labels[i] + ': ' + d.get(k)).join('\n') + '\n\n' + d.get('message');
    $('#form-status').textContent = eng ? 'Your email draft is ready. Send it from your email application.' : 'Bozza pronta: inviala dalla tua applicazione email.';
    location.href = 'mailto:sirc@refrattarisirc.com?subject=' + encodeURIComponent((eng ? 'SIRC enquiry: ' : 'Richiesta informazioni SIRC: ') + d.get('interest')) + '&body=' + encodeURIComponent(body);
  });
})();

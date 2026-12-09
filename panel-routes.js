(()=>{
 const routes={overview:'/',candidates:'/Candidatos',newJob:'/CriarSelecao',openJobs:'/VagasAbertas',closedJobs:'/VagasFechadas',companies:'/Empresas',admin:'/admin',quality:'/admin/conferencia',dataIssues:'/admin/Dadosfalta',unify:'/adm/unificar',forms:'/Formularios',finance:'/financeiro',reports:'/relatorio'};
 const key=p=>p.replace(/\/$/,'').toLowerCase()||'/';
 const routeView=p=>key(p).startsWith('/financeiro/')?'finance':Object.keys(routes).find(v=>key(routes[v])===key(p))||'overview';
 const nav=document.querySelector('.nav');
 for(const view of ['quality','dataIssues']){const b=nav.querySelector(`[data-view="${view}"]`);if(b)b.remove();}
 const admin=document.createElement('section');admin.id='admin';admin.className='view';admin.hidden=true;
 admin.innerHTML='<div class="page-head"><div><span class="eyebrow">Administração</span><h1>Admin</h1><p class="sub">Conferência e organização dos dados.</p></div></div><div class="panel"><h2>Conferência</h2><p class="sub">Consulte a qualidade e a organização do acervo de candidatos.</p><button class="button" data-admin-view="quality">Abrir conferência</button></div><div class="panel" style="margin-top:18px"><h2>Dados que faltam e erros</h2><p class="sub">Revise e corrija os dados pendentes dos candidatos.</p><button class="button" data-admin-view="dataIssues">Abrir dados que faltam</button></div>';
 admin.insertAdjacentHTML('beforeend','<div class="panel" style="margin-top:18px"><h2>Unificar candidatos</h2><p class="sub">Compare dois cadastros e escolha quais dados manter.</p><button class="button" data-admin-view="unify">Abrir unificação</button></div>');
 document.querySelector('.content').append(admin);const button=document.createElement('button');button.dataset.view='admin';button.textContent='Admin';button.onclick=()=>showView('admin');nav.append(button);
 const previous=showView;let restoring=false;
 showView=function(view){previous(view);const path=view==='finance'&&key(location.pathname).startsWith('/financeiro/')?location.pathname:routes[view];if(path&&!restoring&&key(location.pathname)!==key(path))history.pushState({view},'',path);if(['quality','dataIssues','unify'].includes(view)){button.classList.add('active');button.setAttribute('aria-current','page');}};
 admin.querySelectorAll('[data-admin-view]').forEach(b=>b.onclick=()=>showView(b.dataset.adminView));
 function restore(){restoring=true;showView(routeView(location.pathname));restoring=false;}
 const overviewButton=nav.querySelector('[data-view="overview"]'),reportsButton=nav.querySelector('[data-view="reports"]');if(overviewButton&&reportsButton)overviewButton.after(reportsButton);
 window.addEventListener('popstate',restore);restore();
})();

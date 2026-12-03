
<script lang="ts">
  import { projects, type Project } from "$lib/projects";
  export let selectedCategory = "all";
  let search = "";
  let status = "all";
  $: categories = ["all", ...new Set(projects.flatMap(p=>p.categories))];
  $: filtered = projects.filter((p:Project)=>{
    const q=search.trim().toLowerCase();
    const categoryMatch=selectedCategory==="all"||p.categories.includes(selectedCategory);
    const statusMatch=status==="all"||p.status===status;
    const queryMatch=!q||[p.name,p.description,...p.categories,...p.technologies].join(" ").toLowerCase().includes(q);
    return categoryMatch&&statusMatch&&queryMatch;
  });
  const statusLabel:Record<string,string>={active:"Active",occasional:"Occasional",experimental:"Experimental",archived:"Archived"};
</script>
<section class="directory page-container" aria-label="Project directory">
  <!-- Search and filters stay at the top while scrolling through the projects. -->
  <div class="filters">
  <div class="toolbar glass-panel">
    <label class="search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span class="sr-only">Search projects</span><input bind:value={search} placeholder="Search projects or tech…"/></label>
    <label class="status-select"><span class="sr-only">Filter by maintenance status</span><select bind:value={status}><option value="all">All states</option><option value="active">Active</option><option value="occasional">Occasional</option><option value="experimental">Experimental</option><option value="archived">Archived</option></select></label>
    <span class="count">{filtered.length} / {projects.length} projects</span>
  </div>
  <div class="category-list" aria-label="Project categories">
    {#each categories as category}<button class:active={selectedCategory===category} on:click={()=>selectedCategory=category}>{category==="all"?"Everything":category}</button>{/each}
  </div>
  </div>
  {#if filtered.length}
    <div class="project-grid">
      {#each filtered as project}
        <article class="project glass-panel">
          <div class="project-top"><span class="project-monogram">{project.name.slice(0,1)}</span><span class={`status ${project.status}`}>{statusLabel[project.status]}</span></div>
          <div class="project-body">
            <div class="tags">{#each project.categories.slice(0,3) as category}<span>{category}</span>{/each}</div>
            <h2>{project.name}</h2><p>{project.description}</p>
            <div class="technologies">{#each project.technologies as tech}<span>{tech}</span>{/each}</div>
          </div>
          <div class="project-footer">
            {#if project.website}<a href={project.website} target="_blank" rel="noreferrer"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Visit project</a>{/if}
            {#if project.repository}<a href={project.repository} target="_blank" rel="noreferrer"><i class="fa-brands fa-github" aria-hidden="true"></i> Source code</a>{/if}
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <div class="empty glass-panel"><h2>No matching projects</h2><p>Try another search or maintenance filter.</p><button on:click={()=>{search="";status="all";selectedCategory="all"}}>Reset filters</button></div>
  {/if}
</section>
<style>
.directory{padding-top:1.5rem;padding-bottom:4rem}
.filters{position:sticky;top:14px;z-index:20;margin-bottom:.4rem}
.filters .category-list{padding:.7rem 0 .2rem}
/* Phones: one compact row pinned to the top, leaving room for the floating menu button. */
@media(max-width:760px){.filters{top:10px;padding-right:56px}.filters .toolbar{flex-direction:row!important;align-items:center!important;padding:.45rem .55rem;gap:.4rem}.filters .search{flex:1 1 auto;min-width:0;padding:.35rem .4rem}.filters .search input{min-width:0}.filters .status-select{flex:0 0 33%!important;width:33%!important;max-width:33%!important;min-width:0!important;border:0!important}.filters .status-select select{width:100%;min-width:0}.filters .status-select select{text-overflow:ellipsis;font-size:.76rem}.filters .search input{font-size:.8rem}.filters .count{display:none}}
.toolbar{display:flex;align-items:center;gap:.8rem;padding:.8rem;border-radius:14px}
.search{display:flex;align-items:center;gap:.7rem;flex:1;min-width:180px;padding:.55rem .7rem}.search>i{font-size:.95rem;color:var(--brand-500)}
.search input,.status-select select{width:100%;border:0;background:transparent;color:var(--text-main);outline:0;font-size:.84rem}
.status-select{padding:.55rem .7rem;border-left:1px solid var(--line-soft);min-width:190px}.status-select select{cursor:pointer}
.count{font: .7rem var(--font-mono);color:var(--text-soft);white-space:nowrap;padding-inline:.5rem}
.category-list{display:flex;gap:.45rem;overflow:auto;padding:1rem 0;scrollbar-width:thin}
.category-list button{white-space:nowrap;border:1px solid var(--line-soft);border-radius:999px;background:rgba(13,18,25,.6);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:.5rem .85rem;color:var(--text-muted);font-size:.76rem;cursor:pointer}
.category-list button.active,.category-list button:hover{background:var(--brand-500);color:#102017;border-color:var(--brand-500)}
.project-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.9rem}
.project{border-radius:15px;overflow:hidden;display:flex;flex-direction:column;min-height:290px;transition:transform .2s,border-color .2s}.project:hover{transform:translateY(-3px);border-color:var(--line-strong)}
.project-top{display:flex;justify-content:space-between;align-items:center;padding:1rem 1rem .3rem}
.project-monogram{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--surface-muted);color:var(--brand-500);font:1.25rem Georgia,serif}
.status{font-size:.66rem;padding:.28rem .55rem;border-radius:999px;background:var(--surface-muted);color:var(--text-muted)}
.status.active{background:#304534;color:#b6d2b1}.status.experimental{background:#4a402d;color:#e0c58d}.status.archived{background:#3a3d39;color:#b3b7ae}
.project-body{padding:.7rem 1rem 1rem;flex:1}.tags,.technologies{display:flex;flex-wrap:wrap;gap:.35rem}.tags span{font: .59rem var(--font-mono);color:var(--brand-500);text-transform:uppercase;letter-spacing:.04em}
.project h2{font-size:1.15rem;letter-spacing:-.03em;margin:.55rem 0 .35rem}.project p{color:var(--text-muted);font-size:.8rem;line-height:1.7;margin:0}
.technologies{margin-top:.9rem}.technologies span{font-size:.65rem;color:var(--text-soft);background:var(--surface-muted);padding:.2rem .45rem;border-radius:5px}
.project-footer{display:flex;gap:1rem;padding:.8rem 1rem;border-top:1px solid var(--line-soft)}.project-footer a{display:inline-flex;align-items:center;gap:.4rem;font-size:.76rem;font-weight:700;color:var(--text-main);text-decoration:none}.project-footer a i{color:var(--brand-500);font-size:.8rem}.project-footer a:hover{color:var(--brand-500)}
.empty{padding:3rem;text-align:center;border-radius:16px}.empty p{color:var(--text-muted)}.empty button{padding:.6rem 1rem;border:1px solid var(--line-soft);border-radius:8px;background:var(--surface);cursor:pointer}
@media(max-width:900px){.project-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:620px){.toolbar{align-items:stretch;flex-direction:column}.status-select{border-left:0;border-top:1px solid var(--line-soft)}.count{padding:.3rem}.project-grid{grid-template-columns:1fr}}
</style>

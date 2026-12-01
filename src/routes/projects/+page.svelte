
<script lang="ts">
 import SubSites from "$lib/components/SubSites.svelte";
 import { page } from "$app/stores";
 let selectedCategory="all";
 $: category=$page.url.searchParams.get("category");
 $: selectedCategory=category==="minecraft"?"Minecraft":category==="tooling"?"Developer tooling":category==="web"?"Web":category==="educational"?"Education":"all";
</script>
<svelte:head><title>Projects — Kablan.nl</title><meta name="description" content="Discover software projects, developer tools, Minecraft utilities and experiments by Luuk Kablan."/></svelte:head>
<main id="top" class="projects-page">
 <header class="page-container heading">
  <p class="eyebrow">Up in the branches · The project index</p>
  <h1>Find something<br/><em>worth exploring.</em></h1>
  <p>Major software projects, small utilities and experiments. Search by name, technology or purpose, and filter by the project's current maintenance state.</p>
 </header>
 <SubSites bind:selectedCategory/>
</main>
<style>
.projects-page{position:relative;z-index:1}.heading{padding-top:clamp(4rem,10vh,7rem);padding-bottom:1.6rem;text-align:center;display:flex;flex-direction:column;align-items:center}.heading .eyebrow{color:#83c992;letter-spacing:.16em}.heading h1{font-size:clamp(3rem,7vw,6rem);line-height:1;letter-spacing:-.05em;margin:1rem 0;text-shadow:0 2px 30px rgba(0,0,0,.45)}.heading h1 em{font-family:Georgia,serif;font-weight:400;color:var(--brand-500)}.heading>p:last-child{max-width:62ch;color:rgba(232,238,236,.86);font-size:1rem;text-shadow:0 1px 12px rgba(0,0,0,.5)}
</style>

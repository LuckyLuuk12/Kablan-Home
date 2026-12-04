<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
  import SubSites from "$lib/components/SubSites.svelte";
  import { projects } from "$lib/projects";
  import { onMount } from "svelte";
  let selectedCategory = "all";
  // Category links use a #fragment (e.g. /projects#minecraft), so every crawlable URL is
  // parameter-free. Old ?category= links still work.
  const slug = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const legacy: Record<string, string> = {
    tooling: "developer-tooling",
    educational: "education",
  };
  function applyFromUrl() {
    const url = new URL(window.location.href);
    const key = url.hash.slice(1) || url.searchParams.get("category") || "";
    const wanted = legacy[key] ?? key;
    selectedCategory =
      [...new Set(projects.flatMap((p) => p.categories))].find(
        (c) => slug(c) === wanted,
      ) ?? "all";
  }
  onMount(() => {
    applyFromUrl();
    window.addEventListener("hashchange", applyFromUrl);
    return () => window.removeEventListener("hashchange", applyFromUrl);
  });
</script>

<Seo
  title="Projects | Software, Developer Tools & Experiments | Luuk Kablan"
  description="Explore the projects of Luuk Kablan on the Projects page: the Kable Minecraft launcher, VS Code extensions, Rust libraries, browser tools, web applications and experiments."
  path="/projects"
  image="/og-image.png"
/>
<main id="top" class="projects-page">
  <header class="page-container heading">
    <p class="eyebrow">Up in the branches · The project index</p>
    <h1>Find something<br /><em>worth exploring.</em></h1>
    <p>
      Major software projects, small utilities and experiments. Search by name,
      technology or purpose, and filter by the project's current maintenance
      state.
    </p>
  </header>
  <SubSites bind:selectedCategory />
</main>

<style>
  .projects-page {
    position: relative;
    z-index: 1;
  }
  .heading {
    padding-top: clamp(4rem, 10vh, 7rem);
    padding-bottom: 1.6rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .heading .eyebrow {
    color: #83c992;
    letter-spacing: 0.16em;
  }
  .heading h1 {
    font-size: clamp(3rem, 7vw, 6rem);
    line-height: 1;
    letter-spacing: -0.05em;
    margin: 1rem 0;
    text-shadow: 0 2px 30px rgba(0, 0, 0, 0.45);
  }
  .heading h1 em {
    font-family: Georgia, serif;
    font-weight: 400;
    color: var(--brand-500);
  }
  .heading > p:last-child {
    max-width: 62ch;
    color: rgba(232, 238, 236, 0.86);
    font-size: 1rem;
    text-shadow: 0 1px 12px rgba(0, 0, 0, 0.5);
  }
</style>

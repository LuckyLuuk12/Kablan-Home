<script lang="ts">
  import Navbar from "$lib/components/Navbar.svelte";
  import Sidebars from "$lib/components/Sidebars.svelte";
  import SubSites from "$lib/components/SubSites.svelte";
  import type { ProjectCategory } from "$lib/types";

  const categoryTabs: { key: ProjectCategory; label: string }[] = [
    { key: "web", label: "Web" },
    { key: "minecraft", label: "Minecraft" },
    { key: "tooling", label: "Tooling" },
    { key: "open-source", label: "Open Source" },
    { key: "educational", label: "Educational" },
  ];

  let selectedCategory: ProjectCategory = "tooling";
</script>

<svelte:head>
  <title>Projects - Kablan</title>
  <meta
    name="description"
    content="Project index and ecosystem links by Kablan"
  />
</svelte:head>

<Navbar />

<div class="page-wrapper">
  <Sidebars />

  <main>
    <section class="projects-hero" data-reveal>
      <div class="hero-inner">
        <p class="projects-badge">
          <i class="fa-solid fa-compass"></i>
          Project Discoverability Hub
        </p>
        <h1>Browse everything I build</h1>
        <p>
          Multi-category project index with quick links to websites and
          repositories.
        </p>

        <nav class="category-nav" aria-label="Project categories">
          {#each categoryTabs as tab}
            <button
              type="button"
              class="category-tab"
              class:active={selectedCategory === tab.key}
              on:click={() => (selectedCategory = tab.key)}
            >
              {tab.label}
            </button>
          {/each}
        </nav>
      </div>
    </section>

    <SubSites {selectedCategory} />
  </main>
</div>

<style>
  .page-wrapper {
    position: relative;
    width: 100%;
    max-width: 100vw;
    min-height: 100vh;
    overflow-x: hidden;
  }

  main {
    width: 100%;
    max-width: 100vw;
    min-height: 100vh;
    overflow-x: hidden;
    padding: 0 0 0;
  }

  .projects-hero {
    width: 100%;
    border-top: 1px solid var(--line-soft);
    border-bottom: 1px solid var(--line-soft);
    background: color-mix(in srgb, var(--bg-root) 78%, var(--surface-elevated));
  }

  .hero-inner {
    width: min(1180px, calc(100% - 2rem));
    margin: 0 auto;
    padding: 1.45rem 0 0;
  }

  .projects-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--brand-300);
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.1);
    border-radius: 999px;
    padding: 0.44rem 0.95rem;
    font-size: 0.82rem;
    font-weight: 600;
    margin-bottom: 0.65rem;
  }

  .projects-hero h1 {
    color: var(--text-main);
    line-height: 1.08;
    letter-spacing: -0.02em;
    font-size: clamp(1.85rem, 4.4vw, 3rem);
    margin-bottom: 0.45rem;
  }

  .projects-hero p {
    color: var(--text-muted);
    max-width: 780px;
    margin-bottom: 0.9rem;
  }

  .category-nav {
    display: flex;
    align-items: flex-end;
    gap: 1.05rem;
    overflow-x: auto;
    scrollbar-width: thin;
    padding-bottom: 0;
  }

  .category-tab {
    border: none;
    border-bottom: 4px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-weight: 700;
    font-size: 0.95rem;
    letter-spacing: 0.01em;
    padding: 0.7rem 0.05rem 0.7rem;
    cursor: pointer;
    white-space: nowrap;
    transition:
      color 0.2s ease,
      border-color 0.2s ease;
  }

  .category-tab:hover {
    color: var(--text-main);
  }

  .category-tab.active {
    color: var(--text-main);
    border-color: var(--brand-500);
  }

  @media (max-width: 768px) {
    .hero-inner {
      width: calc(100% - 1.6rem);
      padding-top: 1.1rem;
    }

    .projects-hero h1 {
      font-size: clamp(1.55rem, 7vw, 2.2rem);
    }

    .category-nav {
      gap: 0.75rem;
    }
  }
</style>

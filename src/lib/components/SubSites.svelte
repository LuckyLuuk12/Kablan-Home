<!-- @component
no description yet
-->
<script lang="ts">
  import type { ProjectCategory, Site } from "$lib/types";
  import { onMount } from "svelte";

  export let selectedCategory: ProjectCategory = "tooling";

  const categoryLabels: Record<ProjectCategory, string> = {
    web: "Web",
    minecraft: "Minecraft",
    tooling: "Tooling",
    "open-source": "Open Source",
    educational: "Educational",
  };

  let sites: Site[] = [
    {
      url: "https://luuk.kablan.nl",
      websiteUrl: "https://luuk.kablan.nl",
      name: "Luuk's Portfolio",
      description:
        "Professional portfolio showcasing projects, skills, and experience.",
      icon: "fa-solid fa-briefcase",
      categories: ["web"],
    },
    {
      url: "https://studio-terraverde.pages.dev",
      websiteUrl: "https://studio-terraverde.pages.dev",
      name: "Studio Terraverde",
      description:
        "Creative and sustainable architecture-focused web presence.",
      icon: "fa-solid fa-palette",
      categories: ["web"],
    },
    {
      url: "https://luuks-lab.kablan.nl",
      websiteUrl: "https://luuks-lab.kablan.nl",
      name: "Luuk's Lab",
      description:
        "Technical blog with deep dives into software engineering and architecture.",
      icon: "fa-solid fa-flask",
      categories: ["web"],
    },
    {
      url: "https://kable.kablan.nl",
      websiteUrl: "https://kable.kablan.nl",
      githubUrl: "https://github.com/LuckyLuuk12/kable",
      name: "Kable Launcher",
      description:
        "Feature-rich Minecraft launcher with modern UX and customization.",
      icon: "fa-solid fa-cube",
      categories: ["minecraft", "tooling", "open-source"],
    },
    {
      url: "https://github.com/SacBase/vscode/",
      githubUrl: "https://github.com/SacBase/vscode/",
      name: "SAC VS Code Extension",
      description:
        "VS Code extension for the Single Assignment C language (SAC): an array-oriented language built on C and tuned for highly parallel and concurrent execution.",
      icon: "fa-solid fa-code",
      categories: ["tooling", "open-source"],
    },
    {
      url: "https://varint.kablan.nl",
      websiteUrl: "https://varint.kablan.nl",
      name: "Varint Converter",
      description:
        "VarInt conversion utility for protocol and packet development work.",
      icon: "fa-solid fa-exchange-alt",
      categories: ["minecraft", "tooling", "web"],
    },
    {
      url: "https://rank-prefix-generator.kablan.nl",
      websiteUrl: "https://rank-prefix-generator.kablan.nl",
      name: "Rank Prefix Generator",
      description:
        "Minecraft resource pack generator for custom rank prefixes and chat styles.",
      icon: "fa-solid fa-tag",
      categories: ["minecraft", "tooling", "web"],
    },
    {
      url: "https://luukahead.kablan.nl",
      websiteUrl: "https://luukahead.kablan.nl",
      name: "Luuk Ahead",
      description:
        "Agile project management workspace with planning and collaboration workflows.",
      icon: "fa-solid fa-tasks",
      categories: ["tooling", "web"],
    },
    {
      url: "https://luckytab.kablan.nl",
      websiteUrl: "https://luckytab.kablan.nl",
      name: "Lucky Tab",
      description:
        "Customizable new-tab experience focused on productivity and quick access.",
      icon: "fa-solid fa-window-restore",
      categories: ["tooling", "web"],
    },
    {
      url: "https://new-tab.firefox.kablan.nl",
      websiteUrl: "https://new-tab.firefox.kablan.nl",
      name: "Firefox New Tab",
      description:
        "Lightweight Firefox new-tab extension with practical defaults.",
      icon: "fa-brands fa-firefox",
      categories: ["tooling", "web"],
    },
    {
      url: "https://noteoverlay.kablan.nl",
      websiteUrl: "https://noteoverlay.kablan.nl",
      name: "NoteOverlay",
      description:
        "Overlay note letters on sheet music with configurable visual options.",
      icon: "fa-solid fa-music",
      categories: ["tooling", "educational", "web"],
    },
    {
      url: "https://mathgraph.kablan.nl",
      websiteUrl: "https://mathgraph.kablan.nl",
      name: "MathGraph",
      description:
        "Visual ORM and schema graphing utility for system design workflows.",
      icon: "fa-solid fa-diagram-project",
      categories: ["tooling", "educational", "web"],
    },
    {
      url: "https://reken-escape-room.kablan.nl",
      websiteUrl: "https://reken-escape-room.kablan.nl",
      name: "Math Escape Room",
      description:
        "Interactive educational game for practicing primary school mathematics.",
      icon: "fa-solid fa-graduation-cap",
      categories: ["educational", "web"],
    },
    {
      url: "https://memes.kablan.nl",
      websiteUrl: "https://memes.kablan.nl",
      name: "Meme Archive",
      description:
        "Personal meme archive with search, tags, and quick copy workflows.",
      icon: "fa-solid fa-images",
      categories: ["web"],
    },
  ];

  const LOCAL_STORAGE_KEY = "subsites_order";

  $: filteredSites = sites.filter((site) =>
    site.categories?.includes(selectedCategory),
  );

  onMount(() => {
    const storedOrder = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!storedOrder) {
      return;
    }

    const parsedOrder = JSON.parse(storedOrder) as string[];
    const orderedSites = parsedOrder
      .map((url) => sites.find((site) => site.url === url))
      .filter((site): site is Site => site !== undefined);

    const newSites = sites.filter((site) => !parsedOrder.includes(site.url));
    sites = [...orderedSites, ...newSites];
  });

  function saveOrder() {
    const order = sites.map((site) => site.url);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(order));
  }

  function handleDragStart(event: DragEvent, index: number) {
    event.dataTransfer?.setData("text/plain", index.toString());
  }

  function handleDrop(event: DragEvent, targetIndex: number) {
    event.preventDefault();
    const sourceIndex = Number.parseInt(
      event.dataTransfer?.getData("text/plain") || "-1",
      10,
    );

    if (sourceIndex < 0 || sourceIndex === targetIndex) {
      return;
    }

    const [movedItem] = sites.splice(sourceIndex, 1);
    sites.splice(targetIndex, 0, movedItem);
    sites = [...sites];
    saveOrder();
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
  }

  function getFaviconUrl(siteUrl: string) {
    const domain = new URL(siteUrl).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  }

  function getCategoryBadges(site: Site) {
    return (site.categories || [])
      .slice(0, 3)
      .map((category) => categoryLabels[category]);
  }
</script>

<div class="landing-container">
  <section class="projects-section" data-reveal>
    {#if filteredSites.length === 0}
      <div class="empty-state glass-panel">
        <h3>No projects in this category yet.</h3>
        <p>Try switching tabs to browse another category.</p>
      </div>
    {:else}
      <div class="projects-grid">
        {#each filteredSites as site}
          {@const globalIndex = sites.indexOf(site)}
          <article
            class="project-card glass-panel"
            draggable="true"
            on:dragstart={(event) => handleDragStart(event, globalIndex)}
            on:dragover={handleDragOver}
            on:drop={(event) => handleDrop(event, globalIndex)}
          >
            <div class="project-top-row">
              <div class="project-icon" aria-hidden="true">
                <i class={site.icon || "fa-solid fa-layer-group"}></i>
              </div>

              <div class="project-actions">
                {#if site.websiteUrl}
                  <a
                    href={site.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="project-action"
                    aria-label={`Open ${site.name} website`}
                    title="Website"
                  >
                    <img src={getFaviconUrl(site.websiteUrl)} alt="" />
                  </a>
                {/if}

                {#if site.githubUrl}
                  <a
                    href={site.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="project-action"
                    aria-label={`Open ${site.name} GitHub repository`}
                    title="GitHub"
                  >
                    <i class="fa-brands fa-github"></i>
                  </a>
                {/if}
              </div>
            </div>

            <div class="project-content">
              <h3 class="project-name">{site.name}</h3>
              <p class="project-description">{site.description}</p>

              <div class="project-tags">
                {#each getCategoryBadges(site) as tag}
                  <span>{tag}</span>
                {/each}
              </div>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </section>
</div>

<style>
  .landing-container {
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 1.25rem 1rem 2.2rem;
  }

  .projects-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1rem;
  }

  .project-card {
    border-radius: 12px;
    padding: 1rem;
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 0.9rem;
    transition:
      transform 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;
    cursor: grab;
    min-height: 240px;
  }

  .project-card:hover {
    transform: translateY(-3px);
    border-color: var(--line-strong);
    box-shadow: var(--shadow-soft);
  }

  .project-card:active {
    cursor: grabbing;
  }

  .project-top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .project-icon {
    width: 2.3rem;
    height: 2.3rem;
    border-radius: 0.65rem;
    display: grid;
    place-items: center;
    background: linear-gradient(135deg, var(--brand-500), var(--accent-500));
    color: #fff;
    font-size: 0.95rem;
    flex-shrink: 0;
  }

  .project-actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  .project-action {
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.06);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    color: var(--text-muted);
    transition:
      background 0.2s ease,
      color 0.2s ease,
      border-color 0.2s ease;
  }

  .project-action img {
    width: 14px;
    height: 14px;
    border-radius: 3px;
  }

  .project-action:hover {
    background: rgba(88, 101, 242, 0.12);
    border-color: var(--line-strong);
    color: var(--text-main);
  }

  .project-content {
    display: grid;
    grid-template-rows: minmax(2.6rem, auto) minmax(4.9rem, 1fr) auto;
    gap: 0.52rem;
    align-content: stretch;
  }

  .project-name {
    margin: 0;
    color: var(--text-main);
    font-size: 1.05rem;
    line-height: 1.25;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .project-description {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.78rem;
    line-height: 1.6;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .project-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 0.1rem;
  }

  .project-tags span {
    font-size: 0.57rem;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-soft);
    border: 1px solid var(--line-soft);
    padding: 0.2rem 0.4rem;
    border-radius: 0.45rem;
    background: rgba(88, 101, 242, 0.06);
  }

  .empty-state {
    border-radius: 12px;
    padding: 1.2rem;
    text-align: center;
  }

  .empty-state h3 {
    margin: 0;
    color: var(--text-main);
    font-size: 1.08rem;
  }

  .empty-state p {
    margin: 0.45rem 0 0;
    color: var(--text-muted);
  }

  @media (max-width: 768px) {
    .landing-container {
      padding: 1rem 0.8rem 1.8rem;
    }

    .projects-grid {
      grid-template-columns: 1fr;
    }

    .project-content {
      grid-template-rows: minmax(2.4rem, auto) minmax(4.5rem, 1fr) auto;
    }
  }
</style>

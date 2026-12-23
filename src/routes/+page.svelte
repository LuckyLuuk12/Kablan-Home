<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
  import { projects } from "$lib/projects";
  import { enableSmoothSnap } from "$lib/scrollSnap";
  import { onMount } from "svelte";

  /** A few real project names per category, so each entry says what it actually contains. */
  const examples = (category: string) => {
    const names = projects
      .filter((p) => p.categories.includes(category))
      .map((p) => p.name);
    return names.length > 3
      ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`
      : names.join(", ");
  };

  // Ease to the nearest section once the visitor pauses scrolling.
  onMount(() =>
    enableSmoothSnap({
      force:
        import.meta.env.DEV &&
        new URLSearchParams(window.location.search).has("motion"),
    }),
  );

  const featured = [
    {
      name: "CreaCore",
      short: "CreaCore",
      category: "All-in-one editor",
      description:
        "An open-source, all-in-one creative workspace that brings image editing, 3D modelling, video editing, notes and more together in one configurable editor.",
      technologies: "TypeScript · Svelte · Rust · Tauri",
      href: "https://creacore.kablan.nl",
      source: "https://github.com/LuckyLuuk12/creacore",
      index: "01",
    },
    {
      name: "Kable",
      short: "Kable",
      category: "Desktop application",
      description:
        "An open-source Minecraft launcher for players, modders and developers who want control over their installations.",
      technologies: "Rust · Tauri · Svelte · TypeScript",
      href: "https://kable.kablan.nl",
      source: "https://github.com/LuckyLuuk12/kable",
      index: "02",
    },
  ];

  const categories = [
    {
      name: "Minecraft ecosystem",
      detail: "Launchers, protocol tools and related projects",
      examples: examples("Minecraft"),
      href: "/projects#minecraft",
      icon: "fa-solid fa-cubes",
    },
    {
      name: "Developer tooling",
      detail: "Extensions, workflow tools and utilities",
      examples: examples("Developer tooling"),
      href: "/projects#developer-tooling",
      icon: "fa-solid fa-screwdriver-wrench",
    },
    {
      name: "Web applications",
      detail: "Interfaces, services and interactive experiments",
      examples: examples("Web"),
      href: "/projects#web",
      icon: "fa-solid fa-globe",
    },
    {
      name: "Learning & experiments",
      detail: "Explorations, prototypes and small ideas",
      examples: examples("Education"),
      href: "/projects#education",
      icon: "fa-solid fa-flask",
    },
  ];

  const socials = [
    {
      name: "GitHub",
      detail: "Source code",
      href: "/github",
      icon: "fa-brands fa-github",
    },
    {
      name: "Discord",
      detail: "Community & messages",
      href: "/discord",
      icon: "fa-brands fa-discord",
    },
    {
      name: "LinkedIn",
      detail: "Professional profile",
      href: "/linkedin",
      icon: "fa-brands fa-linkedin-in",
    },
    {
      name: "Modrinth",
      detail: "Minecraft projects",
      href: "/modrinth",
      icon: "fa-solid fa-cube",
    },
  ];

  /** Slides a section in from its side the first time it scrolls into view. */
  function reveal(node: HTMLElement) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.classList.add("reveal-pending");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.classList.add("revealed");
        observer.disconnect();
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return { destroy: () => observer.disconnect() };
  }
</script>

<Seo
  title="Luuk Kablan | Software Engineer"
  description="I'm Luuk Kablan. I build developer tools, internal tooling and configurable software that fits real workflows, alongside libraries, applications and experiments."
  path="/"
  image="/og-image.png"
  imageAlt="Luuk Kablan, Software Engineer focused on developer tooling, internal tooling and configurable software."
/>

<main id="top" class="home-page">
  <section
    class="hero wide-container"
    aria-labelledby="hero-title"
    data-snap="start"
  >
    <div class="hero-content">
      <p class="eyebrow">Build · Explore · Create</p>
      <h1 id="hero-title">Configurable<br /><span>developer tools.</span></h1>
      <p class="hero-description">
        I’m Luuk Kablan. I build configurable developer tools, launchers and
        software that fit real workflows.<br />Discover what you can build,
        explore what inspires you.
      </p>
      <div class="hero-actions">
        <a class="button-primary" href="/projects">
          Explore projects <i class="fa-solid fa-arrow-right" aria-hidden="true"
          ></i>
        </a>
        <a class="text-link" href="/about">
          A little about me <i
            class="fa-solid fa-arrow-right"
            aria-hidden="true"
          ></i>
        </a>
      </div>
    </div>
    <a
      class="scroll-cue"
      href="#featured"
      aria-label="Scroll to selected projects"
    >
      <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
    </a>
  </section>

  <div class="wide-container panels">
    <section
      class="panel panel-right"
      id="featured"
      aria-labelledby="featured-title"
      data-scene-focus="0.7"
      data-snap="center"
      use:reveal
    >
      <p class="section-kicker">The main branches</p>
      <h2 id="featured-title">Selected projects</h2>
      <p class="section-description">
        A closer look at a few of the projects growing out of curiosity and
        engineering.
      </p>
      <div class="project-list">
        {#each featured as project}
          <article class="project-entry">
            <span class="project-index">{project.index}</span>
            <div class="project-main">
              <p class="project-category">{project.category}</p>
              <h3>{project.name}</h3>
              <p class="project-description">{project.description}</p>
              <p class="project-technologies">{project.technologies}</p>
              <div class="project-links">
                <a href={project.href} target="_blank" rel="noreferrer">
                  <i
                    class="fa-solid fa-arrow-up-right-from-square"
                    aria-hidden="true"
                  ></i>
                  Visit {project.short}
                </a>
                <a href={project.source} target="_blank" rel="noreferrer">
                  <i class="fa-brands fa-github" aria-hidden="true"></i>
                  {project.short} source
                </a>
              </div>
            </div>
          </article>
        {/each}
      </div>
      <a class="text-link panel-footer-link" href="/projects">
        Browse all projects <i
          class="fa-solid fa-arrow-right"
          aria-hidden="true"
        ></i>
      </a>
    </section>

    <section
      class="panel panel-left"
      aria-labelledby="explore-title"
      data-scene-focus="-0.15"
      data-snap="center"
      use:reveal
    >
      <p class="section-kicker">Follow a branch</p>
      <h2 id="explore-title">Find something <span>worth exploring.</span></h2>
      <p class="section-description">
        From desktop applications and developer tooling to small utilities and
        experiments, the project index keeps the whole collection discoverable.
      </p>
      <div class="category-list">
        {#each categories as category}
          <a class="category-entry" href={category.href}>
            <span class="category-icon">
              <i class={category.icon} aria-hidden="true"></i>
            </span>
            <span class="category-copy">
              <strong>{category.name}</strong><small>
                {category.detail}
              </small><small class="category-examples">
                {category.examples}
              </small>
            </span>
            <i class="fa-solid fa-arrow-right category-arrow" aria-hidden="true"
            ></i>
          </a>
        {/each}
      </div>
      <a class="button-primary" href="/projects">
        Open project directory <i
          class="fa-solid fa-arrow-right"
          aria-hidden="true"
        ></i>
      </a>
    </section>

    <section
      class="panel panel-right panel-inset"
      aria-labelledby="about-title"
      data-scene-focus="1"
      data-snap="center"
      use:reveal
    >
      <p class="section-kicker">The person behind the projects</p>
      <h2 id="about-title">
        Built out of curiosity. <span>Improved through practice.</span>
      </h2>
      <p class="section-description">
        I'm Luuk, a software developer interested in how systems are designed,
        implemented and made useful. My work spans desktop software, developer
        tooling, compiler-related projects and the Minecraft ecosystem.
      </p>
      <a class="text-link" href="/about">
        More about me <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
    </section>

    <section
      class="panel panel-left panel-wide"
      aria-labelledby="index-title"
      data-scene-focus="-0.2"
      data-snap="center"
      use:reveal
    >
      <p class="section-kicker">Inside the index</p>
      <h2 id="index-title">What you will find <span>on Kablan.nl.</span></h2>
      <p class="section-description">
        Kablan.nl is my personal project index: one place that collects the
        software I build, maintain and experiment with. Every project links to a
        live site, a download or its source code, so you can go straight from a
        short description to the real thing.
      </p>
      <div class="index-grid">
        <article>
          <h3>
            <i class="fa-solid fa-cubes" aria-hidden="true"></i> Minecraft launchers
            and tools
          </h3>
          <p>
            A large part of my work lives in the Minecraft ecosystem. Kable is
            an open-source launcher, written in Rust with Tauri and Svelte, for
            players, modders and developers who want control over their
            installations. Around it sit smaller tools: ResourceMerger, a Rust
            library for merging resource packs, a VarInt converter for the
            Minecraft protocol, a rank prefix generator for chat assets, the
            LuckyBindings Fabric mod and resource packs such as BetterSurvival.
          </p>
        </article>
        <article>
          <h3>
            <i class="fa-solid fa-screwdriver-wrench" aria-hidden="true"></i> Developer
            tooling and language support
          </h3>
          <p>
            I like tools that remove friction from technical work. The SaC
            extension brings Single Assignment C support to Visual Studio Code,
            connecting compiler workflows with an everyday editor. VSC-FoP
            explores feature-oriented programming in the same editor, and
            smaller projects such as userscripts, Firefox styling fixes and
            custom new-tab pages improve the tools I use daily.
          </p>
        </article>
        <article>
          <h3>
            <i class="fa-solid fa-globe" aria-hidden="true"></i> Web applications
            and experiments
          </h3>
          <p>
            Many ideas start as a small web app. MathGraph visualises material
            from the Information Systems courses at Radboud University,
            NoteOverlay annotates MusicXML sheet music, and Luuk’s Lab is a
            small blog with projects, experiences and opinions. Other entries,
            like generative wallpapers or a personal scrum board, are smaller
            experiments in design and planning.
          </p>
        </article>
        <article>
          <h3>
            <i class="fa-solid fa-code-branch" aria-hidden="true"></i> Open source,
            with an honest status
          </h3>
          <p>
            Most projects are open source on GitHub, and each one carries a
            status in the project index: active, occasional, experimental or
            archived. That shows at a glance which projects receive regular
            updates, which are maintained when needed, and which are finished
            work, such as the code from my bachelor thesis on detecting
            misleading cryptocurrency ads.
          </p>
        </article>
      </div>
      <p class="section-description index-outro">
        This website is a project too. The tree in the background is generated
        in your browser with Three.js from a random seed that changes every day,
        and it grows from a thin sapling into a full crown as you scroll.
      </p>
    </section>

    <section
      class="panel panel-right panel-inset"
      aria-labelledby="elsewhere-title"
      data-scene-focus="0.7"
      data-snap="center"
      use:reveal
    >
      <p class="section-kicker">Elsewhere</p>
      <h2 id="elsewhere-title">Continue exploring.</h2>
      <p class="section-description">
        Places where the work, code and conversations live.
      </p>
      <div class="social-list">
        {#each socials as social}
          <a
            class="social-entry"
            href={social.href}
            target="_blank"
            rel="noreferrer"
          >
            <i class={`${social.icon} social-icon`} aria-hidden="true"></i>
            <span>
              <strong>{social.name}</strong><small>{social.detail}</small>
            </span>
            <i
              class="fa-solid fa-arrow-up-right-from-square social-arrow"
              aria-hidden="true"
            ></i>
          </a>
        {/each}
      </div>
    </section>

    <!-- A full screen of open space: the text sits top-left and the grown tree (and its birds) get the rest. -->
    <section
      class="closing"
      aria-labelledby="closing-title"
      data-snap="start"
      data-scene-end
      use:reveal
    >
      <p class="section-kicker">Build · Explore · Create</p>
      <h2 id="closing-title">
        There is always<br /><span>another idea to grow.</span>
      </h2>
      <a class="button-primary" href="/projects">
        Discover the project index <i
          class="fa-solid fa-arrow-right"
          aria-hidden="true"
        ></i>
      </a>
    </section>
  </div>
</main>

<style>
  .home-page {
    position: relative;
    z-index: 1;
  }
  /* Content hugs the left edge so the tree keeps the right side of the screen. */
  .wide-container {
    width: min(1380px, calc(100% - 64px));
    margin-inline: auto;
  }
  .hero {
    min-height: 100svh;
    position: relative;
    display: flex;
    align-items: center;
    padding-top: 76px;
    padding-bottom: 6rem;
  }
  .hero-content {
    position: relative;
    z-index: 2;
    max-width: 700px;
  }
  .eyebrow,
  .section-kicker {
    margin: 0;
    color: #b7c0c4;
    font-size: 0.74rem;
    font-weight: 500;
    letter-spacing: 0.19em;
    text-transform: uppercase;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }
  .hero h1 {
    margin: 1.15rem 0 1.1rem;
    color: #f4f5f4;
    font-size: clamp(3.2rem, 6.4vw, 6rem);
    line-height: 0.98;
    letter-spacing: -0.045em;
    font-weight: 560;
    text-shadow: 0 2px 30px rgba(0, 0, 0, 0.25);
  }
  .hero h1 span {
    color: #83cb92;
    font-weight: 700;
  }
  .hero-description {
    margin: 0;
    color: rgba(235, 239, 240, 0.84);
    font-size: clamp(1rem, 1.35vw, 1.1rem);
    line-height: 1.72;
  }
  .hero-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 1.6rem;
    margin-top: 2rem;
  }
  .button-primary {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 0.7rem 1.25rem;
    border-radius: 999px;
    background: #80cb91;
    color: #102017;
    text-decoration: none;
    font-size: 0.86rem;
    font-weight: 650;
    transition:
      background 0.2s,
      transform 0.2s;
  }
  .button-primary:hover {
    background: #9cdbab;
    transform: translateY(-2px);
  }
  .button-primary i {
    font-size: 0.9rem;
    transition: transform 0.2s;
  }
  .button-primary:hover i,
  .text-link:hover i {
    transform: translateX(3px);
  }
  .text-link {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    color: rgba(240, 244, 241, 0.9);
    text-decoration: none;
    font-size: 0.88rem;
    font-weight: 600;
  }
  .text-link i {
    color: #88cf98;
    font-size: 0.9rem;
    transition: transform 0.2s;
  }
  .text-link:hover {
    color: #fff;
  }
  .scroll-cue {
    position: absolute;
    bottom: 1.8rem;
    left: 50%;
    color: rgba(255, 255, 255, 0.8);
    font-size: 1.15rem;
    animation: cue 2.4s ease-in-out infinite;
  }
  @keyframes cue {
    0%,
    100% {
      transform: translate(-50%, 0);
    }
    50% {
      transform: translate(-50%, 6px);
    }
  }

  .panels {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 24vh;
    padding-top: 22vh;
  }
  /* Sections zig-zag (right, left, right, left) while the tree pans away from whichever side holds the content. */
  .panel-right {
    align-self: flex-end;
  }
  .panel-inset {
    width: min(520px, 100%);
    margin-right: 2vw;
  }
  .panel-left {
    width: min(620px, 100%);
    margin-left: 2vw;
  }
  .panel-indent {
    margin-left: 7vw;
  }
  /* Longer reading section: wider, with its topics in two columns. */
  .panel-wide {
    width: min(880px, 100%);
  }
  .index-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.4rem 2rem;
    margin: 0.4rem 0 1.4rem;
  }
  .index-grid h3 {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin: 0 0 0.5rem;
    color: var(--text-main);
    font-size: 1.02rem;
    font-weight: 620;
    letter-spacing: -0.01em;
  }
  .index-grid h3 i {
    color: var(--brand-400);
    font-size: 0.9rem;
  }
  .index-grid p {
    margin: 0;
    color: #b9c2c4;
    font-size: 0.88rem;
    line-height: 1.7;
  }
  .index-outro {
    margin-bottom: 0;
  }
  :global(.reveal-pending) {
    opacity: 0;
    transition:
      opacity 0.8s ease,
      transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1);
  }
  :global(.reveal-pending.panel-right) {
    transform: translateX(48px);
  }
  :global(.reveal-pending.panel-left),
  :global(.reveal-pending.closing) {
    transform: translateX(-48px);
  }
  :global(.reveal-pending.revealed) {
    opacity: 1;
    transform: none;
  }
  /* Frosted, neutral panels: readable over any part of the scene without hiding it. */
  .panel {
    width: min(680px, 100%);
    padding: clamp(1.5rem, 3vw, 2.4rem);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 20px;
    background: rgba(13, 18, 25, 0.62);
    backdrop-filter: blur(16px) saturate(1.15);
    -webkit-backdrop-filter: blur(16px) saturate(1.15);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
  }
  .section-kicker {
    color: #83c992;
    font-size: 0.68rem;
    letter-spacing: 0.16em;
  }
  .panel h2,
  .closing h2 {
    margin: 0.6rem 0 0.8rem;
    color: var(--text-main);
    font-size: clamp(2rem, 3.6vw, 3rem);
    line-height: 1.05;
    letter-spacing: -0.04em;
    font-weight: 580;
  }
  .panel h2 span,
  .closing h2 span {
    color: var(--brand-400);
  }
  .section-description {
    max-width: 56ch;
    margin: 0 0 1.4rem;
    color: #c3cbcd;
    font-size: 0.95rem;
    line-height: 1.75;
  }
  .project-list {
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  .project-entry {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    gap: 1rem;
    padding: 1.5rem 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  .project-index {
    padding-top: 0.2rem;
    color: var(--text-soft);
    font: 0.74rem var(--font-mono);
  }
  .project-category,
  .project-technologies {
    margin: 0;
    color: #9aa7aa;
    font: 0.66rem var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .project-main h3 {
    margin: 0.4rem 0;
    color: var(--text-main);
    font-size: clamp(1.3rem, 2.2vw, 1.7rem);
    letter-spacing: -0.03em;
  }
  .project-description {
    margin: 0 0 0.7rem;
    color: #c3cbcd;
    font-size: 0.9rem;
    line-height: 1.7;
  }
  .project-technologies {
    text-transform: none;
    letter-spacing: 0;
  }
  .project-links {
    display: flex;
    flex-wrap: wrap;
    gap: 1.3rem;
    margin-top: 0.9rem;
  }
  .project-links a {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    color: var(--text-main);
    text-decoration: none;
    font-size: 0.82rem;
    font-weight: 600;
  }
  .project-links a i {
    color: #83c992;
    font-size: 0.85rem;
  }
  .project-links a:hover {
    color: #9cdbab;
  }
  .panel-footer-link {
    margin-top: 1.4rem;
  }
  .category-list {
    margin-bottom: 1.6rem;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  .category-entry {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 0.25rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    text-decoration: none;
    transition:
      padding 0.2s,
      background 0.2s;
  }
  .category-entry:hover {
    padding-left: 0.7rem;
    background: rgba(255, 255, 255, 0.03);
  }
  .category-icon {
    width: 38px;
    height: 38px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: rgba(131, 201, 146, 0.12);
    color: #8fd09d;
    font-size: 0.95rem;
  }
  .category-copy {
    flex: 1;
  }
  .category-copy strong,
  .category-copy small {
    display: block;
  }
  .category-copy strong {
    color: var(--text-main);
    font-size: 0.96rem;
    font-weight: 600;
  }
  .category-copy small {
    margin-top: 0.15rem;
    color: #a9b4b6;
    font-size: 0.78rem;
  }
  .category-copy .category-examples {
    color: #7f8b8e;
    font-size: 0.72rem;
  }
  .category-arrow {
    color: #83c992;
    font-size: 0.9rem;
    transition: transform 0.2s;
  }
  .category-entry:hover .category-arrow {
    transform: translateX(3px);
  }
  .social-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.7rem;
  }
  .social-entry {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.95rem 1rem;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.03);
    text-decoration: none;
    transition:
      border-color 0.2s,
      background 0.2s;
  }
  .social-entry:hover {
    border-color: rgba(131, 201, 146, 0.45);
    background: rgba(131, 201, 146, 0.07);
  }
  .social-entry span {
    flex: 1;
  }
  .social-entry strong,
  .social-entry small {
    display: block;
  }
  .social-entry strong {
    color: var(--text-main);
    font-size: 0.9rem;
  }
  .social-entry small {
    margin-top: 0.1rem;
    color: #a2adb0;
    font-size: 0.74rem;
  }
  .social-icon {
    width: 22px;
    color: #e7ece8;
    font-size: 1.2rem;
    text-align: center;
  }
  .social-arrow {
    color: #83c992;
    font-size: 0.78rem;
  }
  .closing {
    width: min(640px, 100%);
    min-height: 100svh;
    padding-top: clamp(6rem, 14vh, 9rem);
  }
  .closing h2 {
    font-size: clamp(2.4rem, 5vw, 4.2rem);
    text-shadow: 0 2px 30px rgba(0, 0, 0, 0.35);
  }
  .closing .button-primary {
    margin-top: 0.8rem;
  }
  @media (max-width: 760px) {
    .index-grid {
      grid-template-columns: 1fr;
    }
    .wide-container {
      width: calc(100% - 32px);
    }
    .hero {
      align-items: flex-start;
      padding-top: 7rem;
    }
    .hero h1 {
      font-size: clamp(2.6rem, 12.5vw, 4.4rem);
    }
    .hero-actions {
      gap: 1.1rem;
    }
    .panels {
      gap: 40vh;
    }
    .panel {
      border-radius: 16px;
    }
    .panel-right,
    .panel-left,
    .panel-inset,
    .panel-indent {
      margin-inline: 0;
    }
    .social-list {
      grid-template-columns: 1fr;
    }
    .project-entry {
      grid-template-columns: 26px minmax(0, 1fr);
      gap: 0.6rem;
    }
  }
</style>

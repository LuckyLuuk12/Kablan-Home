<script lang="ts">
  import InlineAd from "$lib/components/InlineAd.svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import Sidebars from "$lib/components/Sidebars.svelte";

  const features = [
    {
      icon: "fa-solid fa-code",
      title: "Web Applications",
      description:
        "Custom web apps that combine clean user flow with practical backend power.",
    },
    {
      icon: "fa-solid fa-cube",
      title: "Minecraft Tools",
      description:
        "Launchers, plugins, utilities, and protocol tooling with strong usability.",
    },
    {
      icon: "fa-solid fa-toolbox",
      title: "Developer Utilities",
      description:
        "Focused productivity tools for creators and software workflows.",
    },
    {
      icon: "fa-solid fa-sliders",
      title: "Configurable by Default",
      description:
        "Projects are built around flexibility so users can shape their own workflow.",
    },
  ];

  const stats = [
    { number: "10+", label: "Active Tools" },
    { number: "5+", label: "Core Stacks" },
    { number: "100%", label: "Configurable by Design" },
  ];
</script>

<svelte:head>
  <title>Kablan - Software Engineering & Web Development</title>
  <meta
    name="description"
    content="I build practical, developer- and user-friendly tooling with configurable workflows and clean architecture."
  />
</svelte:head>

<Navbar />

<div class="page-wrapper">
  <Sidebars />

  <main class="main-content">
    <section class="section-band hero-band is-flat" data-reveal>
      <div class="page-container hero-layout">
        <div class="hero-copy">
          <div class="hero-badge">
            <i class="fa-solid fa-sparkles"></i>
            Practical tooling for developers and users.
          </div>

          <h1 class="hero-title">
            I build
            <span class="accent-text">useful, configurable tooling</span>
          </h1>

          <p class="hero-description">
            This is my discoverability hub for developer tools, user-facing
            utilities, and internal workflow helpers. The focus is simple:
            configurable products that are widely compatible, structured well,
            and optimized for real use.
          </p>

          <div class="hero-actions">
            <a href="/projects" class="btn-primary">
              View Projects
              <i class="fa-solid fa-arrow-right"></i>
            </a>

            <a href="/about" class="btn-outline"> About Me </a>
          </div>
        </div>

        <aside class="hero-aside glass-panel">
          <p class="aside-kicker">Current focus</p>
          <h2>Building small, purposeful products</h2>
          <p>
            I focus on targeted web experiences, Minecraft tooling, and
            developer utilities with strong defaults, clear structure, and
            compatibility across real-world environments.
          </p>

          <div class="aside-stats">
            {#each stats as stat}
              <div class="stat-card" data-reveal>
                <div class="stat-number">{stat.number}</div>
                <div class="stat-label">{stat.label}</div>
              </div>
            {/each}
          </div>
        </aside>
      </div>
    </section>

    <section class="section-band" data-reveal>
      <div class="page-container content-grid">
        <div class="section-heading-row">
          <div>
            <p class="section-kicker">What I build</p>
            <h2 class="section-title">A small set of focused lanes</h2>
          </div>
          <p class="section-lead">
            I keep this organized around a few clear categories so people can
            quickly find tooling that fits their workflow.
          </p>
        </div>

        <div class="features-grid">
          {#each features as feature}
            <article class="feature-card glass-panel" data-reveal>
              <div class="feature-icon">
                <i class={feature.icon}></i>
              </div>
              <h3 class="feature-title">{feature.title}</h3>
              <p class="feature-description">{feature.description}</p>
            </article>
          {/each}
        </div>
      </div>
    </section>

    <InlineAd />

    <section class="section-band cta-band wide-panel" data-reveal>
      <div class="page-container cta-layout">
        <div>
          <p class="section-kicker">Next step</p>
          <h2 class="cta-title">Start with one project, then branch out</h2>
          <p class="cta-description">
            Explore by category, jump straight into the tools, or read the blog
            for deeper implementation notes and design decisions.
          </p>
        </div>

        <div class="cta-actions">
          <a href="/projects" class="btn-primary large">
            Browse Project Index
            <i class="fa-solid fa-grid-2"></i>
          </a>

          <a
            href="https://luuks-lab.kablan.nl"
            target="_blank"
            class="btn-outline"
          >
            Read the Blog
            <i class="fa-solid fa-book-open"></i>
          </a>
        </div>
      </div>
    </section>
  </main>
</div>

<style>
  .page-wrapper {
    position: relative;
    width: 100%;
    max-width: 100vw;
    overflow-x: hidden;
  }

  .main-content {
    position: relative;
    width: 100%;
    max-width: 100vw;
    overflow-x: hidden;
    padding: 0 0 0;
  }

  .hero-band {
    padding-top: 4.5rem;
    padding-bottom: 3.5rem;
  }

  .hero-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(320px, 0.9fr);
    gap: 1.5rem;
    align-items: stretch;
  }

  .hero-copy {
    display: grid;
    align-content: center;
    padding: 1.8rem 0;
  }

  .hero-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.52rem 1.3rem;
    margin-bottom: 1.4rem;
    border-radius: 999px;
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.12);
    color: var(--brand-300);
    font-size: 0.86rem;
    font-weight: 600;
  }

  .hero-title {
    font-size: clamp(2.4rem, 6.5vw, 4.3rem);
    line-height: 1.06;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text-main);
    max-width: 12ch;
  }

  .accent-text {
    background: linear-gradient(125deg, var(--brand-400), var(--accent-500));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .hero-description {
    margin: 1.25rem 0 0;
    max-width: 60ch;
    font-size: clamp(1.02rem, 1.7vw, 1.2rem);
    line-height: 1.72;
    color: var(--text-muted);
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 0.85rem;
    margin-top: 1.9rem;
  }

  .btn-primary,
  .btn-secondary,
  .btn-outline {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.52rem;
    text-decoration: none;
    padding: 0.9rem 1.5rem;
    border-radius: 11px;
    font-size: 0.98rem;
    font-weight: 650;
    transition:
      transform 0.22s ease,
      box-shadow 0.22s ease,
      border-color 0.22s ease,
      background 0.22s ease;
  }

  .btn-primary {
    background: linear-gradient(135deg, var(--brand-500), var(--brand-600));
    color: #fff;
    border: 1px solid var(--line-strong);
    box-shadow: 0 12px 24px rgba(88, 101, 242, 0.25);
  }

  .btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 18px 34px rgba(88, 101, 242, 0.32);
  }

  .btn-secondary {
    background: rgba(49, 182, 255, 0.1);
    color: var(--accent-500);
    border: 1px solid rgba(49, 182, 255, 0.45);
  }

  .btn-secondary:hover {
    transform: translateY(-2px);
    background: rgba(49, 182, 255, 0.18);
  }

  .btn-outline {
    background: rgba(88, 101, 242, 0.07);
    color: var(--text-main);
    border: 1px solid var(--line-soft);
  }

  .btn-outline:hover {
    transform: translateY(-2px);
    background: rgba(88, 101, 242, 0.12);
    border-color: var(--line-strong);
  }

  .hero-aside {
    padding: 1.5rem;
    display: grid;
    align-content: space-between;
    gap: 1.2rem;
    min-height: 100%;
  }

  .aside-kicker,
  .section-kicker {
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--text-soft);
  }

  .hero-aside h2 {
    margin: 0;
    color: var(--text-main);
    font-size: 1.45rem;
    line-height: 1.15;
    letter-spacing: -0.02em;
  }

  .hero-aside p {
    color: var(--text-muted);
    line-height: 1.65;
    margin: 0;
  }

  .aside-stats {
    display: grid;
    gap: 0.85rem;
  }

  .stat-card {
    padding: 1rem 1.05rem;
    border-radius: 0.9rem;
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.06);
  }

  .stat-number {
    font-size: 2rem;
    line-height: 1;
    font-weight: 800;
    margin-bottom: 0.4rem;
    background: linear-gradient(130deg, var(--brand-400), var(--accent-500));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .stat-label {
    color: var(--text-soft);
    text-transform: uppercase;
    font-size: 0.77rem;
    letter-spacing: 0.11em;
    font-weight: 650;
  }

  .section-heading-row {
    display: grid;
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 0.8fr);
    gap: 1rem;
    align-items: end;
  }

  .section-title {
    margin: 0.35rem 0 0;
    font-size: clamp(1.9rem, 4vw, 2.75rem);
    font-weight: 750;
    letter-spacing: -0.02em;
    color: var(--text-main);
  }

  .section-lead {
    margin: 0;
    color: var(--text-muted);
    line-height: 1.7;
  }

  .features-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
    margin-top: 1.5rem;
  }

  .feature-card {
    padding: 1.5rem;
    transition:
      transform 0.25s ease,
      border-color 0.25s ease,
      box-shadow 0.25s ease;
  }

  .feature-card:hover {
    transform: translateY(-4px);
    border-color: var(--line-strong);
    box-shadow: var(--shadow-soft);
  }

  .feature-icon {
    width: 2.9rem;
    height: 2.9rem;
    border-radius: 0.75rem;
    display: grid;
    place-items: center;
    margin-bottom: 0.9rem;
    background: linear-gradient(135deg, var(--brand-500), var(--accent-500));
    color: #fff;
    font-size: 1.15rem;
  }

  .feature-title {
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--text-main);
    margin-bottom: 0.45rem;
  }

  .feature-description {
    color: var(--text-muted);
    line-height: 1.6;
    font-size: 0.95rem;
  }

  .cta-band {
    padding-top: 2rem;
    padding-bottom: 4rem;
  }

  .cta-layout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.25rem;
    padding: 2rem 0;
  }

  .cta-title {
    color: var(--text-main);
    font-size: clamp(1.85rem, 4.8vw, 2.9rem);
    line-height: 1.1;
    font-weight: 760;
    margin-bottom: 0.8rem;
  }

  .cta-description {
    color: var(--text-muted);
    font-size: 1.03rem;
    margin-top: 0.75rem;
  }

  .cta-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  @media (max-width: 768px) {
    .hero-band,
    .cta-band {
      padding-top: 2.5rem;
      padding-bottom: 2.5rem;
    }

    .hero-layout,
    .section-heading-row,
    .cta-layout {
      grid-template-columns: 1fr;
      display: grid;
    }

    .hero-copy {
      padding: 0;
    }

    .hero-title {
      max-width: none;
    }

    .hero-actions {
      flex-direction: column;
      align-items: flex-start;
    }

    .btn-primary,
    .btn-outline {
      width: 100%;
      justify-content: center;
    }

    .hero-aside,
    .cta-layout {
      padding: 0;
    }

    .features-grid {
      grid-template-columns: 1fr;
      margin-top: 1rem;
    }

    .cta-actions {
      justify-content: flex-start;
      width: 100%;
    }

    .cta-actions a {
      width: 100%;
    }

    .section-title {
      font-size: clamp(1.6rem, 7vw, 2.2rem);
    }
  }
</style>

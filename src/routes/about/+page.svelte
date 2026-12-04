<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
  const principles = [
    "Configurability that supports real workflows",
    "Useful outcomes before feature count",
    "Systems that remain understandable and maintainable",
    "Compatibility considered from the beginning",
  ];
  const areas = [
    {
      icon: "fa-solid fa-code",
      title: "Software engineering",
      description:
        "Designing and building applications with attention to architecture, performance and maintainability.",
    },
    {
      icon: "fa-solid fa-cubes",
      title: "Minecraft ecosystem",
      description:
        "Launchers, plugins and utilities for players, server owners and developers.",
    },
    {
      icon: "fa-solid fa-screwdriver-wrench",
      title: "Developer tooling",
      description:
        "Small, focused tools that remove friction from technical workflows.",
    },
  ];
  const contacts = [
    {
      href: "/discord",
      icon: "fa-brands fa-discord",
      label: "Discord",
      detail: "Community & messages",
    },
    {
      href: "/github",
      icon: "fa-brands fa-github",
      label: "GitHub",
      detail: "Source code",
    },
    {
      href: "/linkedin",
      icon: "fa-brands fa-linkedin-in",
      label: "LinkedIn",
      detail: "Professional profile",
    },
  ];
</script>

<Seo
  title="About Luuk Kablan | Software Engineer"
  description="Learn more about Luuk Kablan on the About page: a software engineer focused on developer tooling, internal software, desktop applications, compiler-related projects and Minecraft tools. Find contact information and professional links."
  path="/about"
  image="/og-image.png"
/>

<!-- A 12-column grid that uses the full width; the roots scene shows through the frosted panels. -->
<main id="top" class="about-page wide-container">
  <header class="about-heading">
    <p class="kicker">The roots · A short introduction</p>
    <h1>Hi, I’m Luuk<span>.</span></h1>
    <p class="about-lead">
      I’m a software developer interested in the systems behind useful products:
      how they are structured, how they behave, and how they can stay adaptable
      as they grow.
    </p>
  </header>

  <aside
    class="frost-panel panel principles"
    aria-labelledby="principles-title"
  >
    <p class="kicker" id="principles-title">Working principles</p>
    {#each principles as principle, i}
      <div class="principle">
        <span>{String(i + 1).padStart(2, "0")}</span>
        <p>{principle}</p>
      </div>
    {/each}
  </aside>

  <section class="frost-panel panel approach" aria-labelledby="approach-title">
    <p class="kicker">The approach</p>
    <h2 id="approach-title">Make the useful thing work exceptionally well.</h2>
    <p>
      I build software across web applications, developer workflows and the
      Minecraft ecosystem. The projects vary in size, but I tend to approach
      them in a similar way: understand the problem, keep the structure
      deliberate, and make the result practical to use.
    </p>
    <p>
      Kablan.nl is not intended to be a complete résumé. It is an index that
      connects the things I build with the people who might find them useful.
    </p>
    <div class="actions">
      <a class="text-link" href="/projects">
        Explore projects <i class="fa-solid fa-arrow-right" aria-hidden="true"
        ></i>
      </a>
      <a class="text-link" href="/github" target="_blank" rel="noreferrer">
        <i class="fa-brands fa-github" aria-hidden="true"></i> GitHub
        <i
          class="fa-solid fa-arrow-up-right-from-square small"
          aria-hidden="true"
        ></i>
      </a>
    </div>
  </section>

  <section
    class="frost-panel panel contact"
    id="contact"
    aria-labelledby="contact-title"
  >
    <p class="kicker">Get in touch</p>
    <h2 id="contact-title">Have something concrete in mind?</h2>
    <p class="panel-lead">
      For questions, collaboration or project-related discussion, these are the
      easiest ways to reach me.
    </p>
    <div class="contact-links">
      {#each contacts as contact}
        <a href={contact.href} target="_blank" rel="noreferrer">
          <i class={`${contact.icon} contact-icon`} aria-hidden="true"></i>
          <span>
            <strong>{contact.label}</strong><small>{contact.detail}</small>
          </span>
          <i
            class="fa-solid fa-arrow-up-right-from-square contact-arrow"
            aria-hidden="true"
          ></i>
        </a>
      {/each}
    </div>
  </section>

  <section class="frost-panel panel areas" aria-labelledby="areas-title">
    <p class="kicker">Areas of interest</p>
    <h2 id="areas-title">
      Different problems. <span>Shared engineering mindset.</span>
    </h2>
    <div class="area-list">
      {#each areas as area}
        <article>
          <span class="area-icon">
            <i class={area.icon} aria-hidden="true"></i>
          </span>
          <div>
            <h3>{area.title}</h3>
            <p>{area.description}</p>
          </div>
        </article>
      {/each}
    </div>
  </section>
</main>

<style>
  .wide-container {
    width: min(1380px, calc(100% - 64px));
    margin-inline: auto;
  }
  .about-page {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 1.4rem;
    align-items: start;
    padding-bottom: 2rem;
  }
  .about-heading {
    grid-column: 1 / span 7;
  }
  .principles {
    grid-column: 8 / span 5;
    align-self: end;
  }
  /* Same height as the contact panel beside it; the links sit at the bottom. */
  .approach {
    grid-column: 1 / span 7;
    align-self: stretch;
    display: flex;
    flex-direction: column;
  }
  .contact {
    grid-column: 8 / span 5;
    align-self: stretch;
  }
  .areas {
    grid-column: 1 / -1;
  }
  .kicker {
    margin: 0;
    color: #83c992;
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .about-heading {
    padding: clamp(4rem, 12vh, 8rem) 0 2.5rem;
  }
  .about-heading h1 {
    margin: 0.8rem 0 1rem;
    color: #f4f5f4;
    font-size: clamp(3.4rem, 8vw, 6.4rem);
    line-height: 0.98;
    letter-spacing: -0.05em;
    text-shadow: 0 2px 30px rgba(0, 0, 0, 0.35);
  }
  .about-heading h1 span {
    color: #83cb92;
  }
  .about-lead {
    max-width: 60ch;
    margin: 0;
    color: rgba(235, 239, 240, 0.86);
    font-size: clamp(1.05rem, 1.6vw, 1.22rem);
    line-height: 1.75;
  }
  .panel {
    padding: clamp(1.5rem, 3vw, 2.4rem);
    border-radius: 20px;
  }
  .panel h2 {
    margin: 0.6rem 0 0.9rem;
    color: var(--text-main);
    font-size: clamp(1.8rem, 3.2vw, 2.6rem);
    line-height: 1.08;
    letter-spacing: -0.035em;
  }
  .panel h2 span {
    color: var(--brand-400);
  }
  .panel-lead,
  .approach > p:not(.kicker) {
    max-width: 62ch;
    margin: 0.8rem 0;
    color: #c3cbcd;
    font-size: 0.95rem;
    line-height: 1.8;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    margin-top: auto;
    padding-top: 1.4rem;
  }
  .text-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--text-main);
    text-decoration: none;
    font-size: 0.88rem;
    font-weight: 600;
  }
  .text-link i {
    color: #88cf98;
  }
  .text-link i.small {
    font-size: 0.75rem;
  }
  .text-link:hover {
    color: #fff;
  }
  .principle {
    display: grid;
    grid-template-columns: 30px 1fr;
    gap: 0.6rem;
    padding: 0.85rem 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  }
  .principle:last-child {
    border-bottom: 0;
  }
  .principle > span {
    color: #c9a66c;
    font: 0.72rem var(--font-mono);
    padding-top: 0.15rem;
  }
  .principle p {
    margin: 0;
    color: var(--text-main);
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .principles .kicker {
    margin-bottom: 0.3rem;
  }
  .principles {
    padding-bottom: 1rem;
  }
  .area-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.9rem;
    margin-top: 1.2rem;
  }
  .area-list article {
    padding: 1.1rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.03);
  }
  .area-icon {
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: rgba(131, 201, 146, 0.12);
    color: #8fd09d;
  }
  .area-list h3 {
    margin: 0.9rem 0 0.35rem;
    color: var(--text-main);
    font-size: 1rem;
  }
  .area-list p {
    margin: 0;
    color: #a9b4b6;
    font-size: 0.84rem;
    line-height: 1.65;
  }
  .contact-links {
    display: grid;
    gap: 0.7rem;
    margin-top: 1.2rem;
  }
  .contact-links a {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.95rem 1rem;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.03);
    text-decoration: none;
    transition:
      border-color 0.2s,
      background 0.2s;
  }
  .contact-links a:hover {
    border-color: rgba(131, 201, 146, 0.45);
    background: rgba(131, 201, 146, 0.07);
  }
  .contact-links span {
    flex: 1;
    min-width: 0;
  }
  .contact-links strong,
  .contact-links small {
    display: block;
  }
  .contact-links strong {
    color: var(--text-main);
    font-size: 0.9rem;
  }
  .contact-links small {
    color: #a2adb0;
    font-size: 0.74rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .contact-icon {
    width: 22px;
    color: #e7ece8;
    font-size: 1.15rem;
    text-align: center;
  }
  .contact-arrow {
    color: #83c992;
    font-size: 0.75rem;
  }
  @media (max-width: 860px) {
    .about-page > * {
      grid-column: 1 / -1;
    }
    .principles {
      align-self: start;
    }
    .area-list {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 760px) {
    .wide-container {
      width: calc(100% - 32px);
    }
    .about-heading {
      padding-top: 3rem;
    }
  }
</style>

<script lang="ts">
  /**
   * Centralized SEO and social metadata for a page.
   *
   * Every page should provide its own title, description and canonical path.
   * The default social image is the site's main Open Graph image.
   */
  export let title: string;
  export let description: string;

  /** Canonical path, e.g. "/projects". Query parameters are excluded. */
  export let path = "/";

  /** Absolute URL or path relative to the site's origin. */
  export let image = "/og-image.png";

  /** Alternative text describing the social preview image. */
  export let imageAlt =
    "Kablan, the personal website of Luuk Kablan, Software Engineer.";

  /** Social preview image dimensions. */
  export let imageWidth = 1200;
  export let imageHeight = 630;

  /** MIME type of the social preview image. */
  export let imageType = "image/png";

  /** Prevent search engines from indexing this page. */
  export let noIndex = false;

  const ORIGIN = "https://kablan.nl";
  const AUTHOR = "Luuk Kablan";

  /**
   * Resolve a relative or absolute URL against the website origin.
   */
  function resolveUrl(value: string): string {
    return new URL(value, `${ORIGIN}/`).href;
  }

  $: canonicalUrl = resolveUrl(path);
  $: imageUrl = resolveUrl(image);
</script>

<svelte:head>
  <title>{title}</title>

  <meta name="author" content={AUTHOR} />
  <meta name="description" content={description} />
  <meta
    name="robots"
    content={noIndex ? "noindex, nofollow" : "index, follow"}
  />

  <link rel="canonical" href={canonicalUrl} />

  <!-- Open Graph -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Kablan" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />

  <meta property="og:image" content={imageUrl} />
  <meta property="og:image:secure_url" content={imageUrl} />
  <meta property="og:image:type" content={imageType} />
  <meta property="og:image:width" content={String(imageWidth)} />
  <meta property="og:image:height" content={String(imageHeight)} />
  <meta property="og:image:alt" content={imageAlt} />

  <!-- Twitter / X -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
  <meta name="twitter:image:alt" content={imageAlt} />
</svelte:head>

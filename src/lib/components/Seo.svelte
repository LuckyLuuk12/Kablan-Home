<script lang="ts">
  /**
   * The one place a page's search/social metadata is written, so every page has
   * exactly one title, description, canonical URL and Open Graph/Twitter set.
   */
  export let title: string;
  export let description: string;
  /** Path of the canonical URL, e.g. "/projects". */
  export let path = '/';
  export let image = '/icon-512.png';

  const ORIGIN = 'https://kablan.nl';
  $: url = ORIGIN + path;
  $: imageUrl = image.startsWith('http') ? image : ORIGIN + image;
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  <meta property="og:site_name" content="Kablan" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="og:type" content="website" />
  <meta property="og:image" content={imageUrl} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
</svelte:head>

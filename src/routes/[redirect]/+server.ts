import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Redirect mapping - add more redirects here as needed
const redirects: Record<string, string> = {
  linkedin: 'https://linkedin.com/in/luuk-kablan',
  github: 'https://github.com/LuckyLuuk12',
  donate: 'https://ko-fi.com/luckyluuk',
  kofi: 'https://ko-fi.com/luckyluuk',
  modrinth: 'https://modrinth.com/user/LuckyLuuk_',
  discord: 'https://discord.gg/qRTevFvHbx',
  dm: 'https://discord.com/users/463695638094282772',
  crates: 'https://crates.io/users/LuckyLuuk12'
};

export const GET: RequestHandler = ({ params }) => {
  const { redirect: slug } = params;
  const targetUrl = redirects[slug.toLowerCase()];

  if (targetUrl) {
    // 308 Permanent Redirect preserves the request method
    throw redirect(308, targetUrl);
  }

  // If no matching redirect found, redirect to home
  throw redirect(307, '/');
};

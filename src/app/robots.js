export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/preview/', '/horizon-lab'],
    },
    sitemap: 'https://www.studio-maaijen.nl/sitemap.xml',
  }
}

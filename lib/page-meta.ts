export function pageMeta(title: string, description: string) {
  return { meta: [
    { title: `${title} · LuAI` }, { name: 'description', content: description },
    { property: 'og:title', content: `${title} · LuAI` }, { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] };
}

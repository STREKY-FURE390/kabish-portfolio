const files = import.meta.glob('./assets/art/*.webp', { eager: true, query: '?url', import: 'default' })

export const art = (name) => files[`./assets/art/${name}.webp`]

const cache = new Map()
export function loadImage(name) {
  if (!cache.has(name)) {
    const img = new Image()
    img.src = art(name)
    cache.set(
      name,
      img.decode().then(() => img),
    )
  }
  return cache.get(name)
}

export async function loadAll(names, onProgress) {
  let done = 0
  const pairs = await Promise.all(
    names.map(async (n) => {
      const img = await loadImage(n)
      onProgress?.(++done / names.length)
      return [n, img]
    }),
  )
  return Object.fromEntries(pairs)
}

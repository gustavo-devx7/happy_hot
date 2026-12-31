export function modelMediaPath(src: string, slug: string) {
  return src.replace(/^\/(?:images|media)\/[^/]+\/(.+)$/, `/modelos/${slug}/$1`)
}

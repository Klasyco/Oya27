export const deployVersion = process.env.NEXT_PUBLIC_DEPLOY_VERSION!

export function versionImage(url: string) {
  return url + (url.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(deployVersion)
}

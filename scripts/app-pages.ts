/** One start page and one install file for each app, made from the site's own as it is built ("Apps: give each app its own address so each installs on its own"). */
export interface AppPage { name: string; description: string }

/** The install file's name for an app, beside the site's start page. */
export const manifestName = (app: string): string => 'manifest-' + app + '.webmanifest'

/** The site's start page as the app's own, for the folder `app/` below it: its name, icon and install file, and every file named from one folder up. */
export function appStartPage(html: string, app: string, { name, description }: AppPage): string {
  const page = html
    .replace(/href="\.\/manifest\.webmanifest"/, `href="./${manifestName(app)}"`)
    .replace(/href="\.\/apple-touch-icon\.png"/, `href="./icons/${app}-180.png"`)
    .replace(/(name="apple-mobile-web-app-title" content=")[^"]*/, `$1${name}`)
    .replace(/(name="description" content=")[^"]*/, `$1${description}`)
    .replace(/<title>[^<]*/, `<title>${name}`)
  for (const part of [manifestName(app), `icons/${app}-180.png`, `content="${name}"`, `<title>${name}</title>`])
    if (!page.includes(part)) throw new Error(`The start page has no place for ${part}`)
  return page.replace(/(src|href)="\.\//g, '$1="../')
}

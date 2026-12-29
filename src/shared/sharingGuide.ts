/** What each app's guide and How it works page say about sharing, in one place, as it works the same in every app. */

export interface GuideSection { heading: string; paragraphs: string[] }

/** `why` is why someone would share this app; `ticks` what there is to tick; `apart` what is shared only when ticked, or ''; `also` anything only this app has to say. */
export function sharingGuide({ why, ticks, apart, also = [] }: { why: string; ticks: string; apart: string; also?: string[] }): GuideSection {
  return {
    heading: 'Sharing with someone',
    paragraphs: [
      why + ', choose "Use Google Drive" in Settings, then go to "Share with someone" there. Type the other person\'s Google address, tick what they get and press "Share". Google emails them a link.',
      ticks + ' "Everything, and anything I add later" ticks the lot.' + (apart === '' ? '' : ' ' + apart) + ' They never get what you leave unticked. To change it later, press their address under "Shared with".',
      'They open the link, sign in to Google Drive in the app with their own account, press "Accept" and choose the one file Google shows them. Google then emails you a link too: open it and press "Accept", so their changes can come in. Of theirs, you get only what you shared and what they tick for you.',
      'Under "Whose changes count", choose "Both of ours" and the newest change to a thing wins, or "I decide on their changes" and each one waits for you. "Changes to review" in the menu counts them and shows what is different: press "Accept" or "Refuse", for one or for all. Accepting keeps what you changed meanwhile, unless you both changed the same thing, which the page says.',
      'When someone else decides, your change shows for you straight away, marked "Waiting for" and their address. If the two of you change the same thing at the same time, before the apps have passed it on, the newest is kept. If they refuse it, the thing goes back to how they have it, and "Shared changes" in the menu says so. Something new that they refuse stays with you only.',
      'Changes pass between you within two minutes while both of you have the app open, or when each of you presses "Sync now". Something shared that one of you deletes goes for both, unless the other decides and refuses. They can never change your file in Drive, only their own.',
      'If you untick something, or move it into something you do not share, they keep the copy they have and it stops being updated. "Stop sharing" ends it both ways, and each of you keeps what you have.',
      ...also,
    ],
  }
}

/** How sharing works inside. */
export const SHARING_WORKS = 'When you share with someone, the app makes a separate file for them in your Google Drive, with "-for-" and their address in its name, and lets them read that file only. It holds what you ticked, what you decided about their changes, and nothing about the rest. Their app reads it, and yours reads the one they made for you. If your app decides on their changes, it holds each one back until you accept it. A small file in your own Drive, sharing.json, lists who you share each app with, what each person gets and what you decided. If the other person\'s file cannot be found on checks about a minute apart, they have stopped sharing, so the app takes their access to your file away too; Google Drive saying it is too busy does not count. Nothing is kept anywhere else.'

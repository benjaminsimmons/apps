/** The page a training video is filmed on: the app in a frame, with captions under it, and a pointer, rings and cards over it. */

export const WIDTH = 1280
export const HEIGHT = 720
/** The captions' strip at the bottom, which the app never goes under. */
export const STRIP = 84

export function stageHtml(app: string): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Training video</title><style>
  * { box-sizing: border-box; margin: 0 }
  body { width: ${String(WIDTH)}px; height: ${String(HEIGHT)}px; overflow: hidden; background: #14213d; color: #fff; font-family: system-ui, sans-serif }
  iframe { display: block; width: ${String(WIDTH)}px; height: ${String(HEIGHT - STRIP)}px; border: 0; background: #fff }
  #strip { display: flex; align-items: center; gap: 24px; height: ${String(STRIP)}px; padding: 0 32px }
  #chapter { flex: 0 0 210px; font-size: 17px; font-weight: 600; color: #9cc2ff }
  #caption { flex: 1; font-size: 23px; line-height: 1.3 }
  #card { position: fixed; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 20px; background: #14213d; text-align: center }
  #card strong { font-size: 68px } #card span { font-size: 30px; color: #cfe0ff } #card em { max-width: 900px; min-height: 64px; margin-top: 36px; font-size: 23px; font-style: normal }
  #ring { position: fixed; display: none; border: 4px solid #e0532f; border-radius: 10px }
  #pointer { position: fixed; left: 0; top: 0; width: 30px; height: 30px; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .6)) }
  #pointer.down { scale: .8 }
  </style><iframe title="The app" src="${app}"></iframe>
  <div id="strip"><div id="chapter"></div><div id="caption"></div></div>
  <div id="ring"></div>
  <svg id="pointer" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1 4 7-3 1.500-4-7-5 5z" fill="#111" stroke="#fff" stroke-width="1.500"/></svg>
  <div id="card"><strong></strong><span></span><em></em></div></html>`
}

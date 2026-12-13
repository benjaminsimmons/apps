// The Google Picker step of the Drive sharing test: the second person picks the shared folder once,
// which with the drive.file scope grants this app access to what was picked. Then "Run the read checks"
// shows whether that covers the files in it, and "Later: add a second outbox" then the checks again shows
// whether it covers a file the owner adds afterwards. Needs picker-key.js (git-ignored) for the browser key.
{ // a block, so the step can be loaded again without a page reload
const APP_ID = '840422606157'
function loadPicker() {
  return new Promise((resolve) => {
    const s = document.createElement('script')
    s.src = 'https://apis.google.com/js/api.js'
    s.onload = () => gapi.load('picker', resolve)
    document.head.append(s)
  })
}
const pickButton = document.createElement('button')
pickButton.id = 'pick'
pickButton.textContent = 'Pick the shared folder (Google Picker)'
$('check').before(pickButton)
pickButton.onclick = async () => {
  if (!tokens.reader) { log('Sign in as the second person first.'); return }
  await loadPicker()
  // Open straight on one named file, as the real app would from the file ID in the invite.
  const view = new google.picker.DocsView(google.picker.ViewId.DOCS).setFileIds(ids.devices)
  new google.picker.PickerBuilder()
    .addView(view)
    .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
    .setOAuthToken(tokens.reader)
    .setAuthUser($('readerWho').textContent) // run as the second person, not the browser's first account
    .setDeveloperKey(window.PICKER_KEY)
    .setAppId(APP_ID)
    .setCallback((data) => {
      if (data.action !== google.picker.Action.PICKED) return
      const picked = data.docs.map((d) => d.name + ' (' + d.id + ')').join(', ')
      log('Second person picked: ' + picked)
      result('Picker', 'Opened on devices.json and picked it', data.docs.length === 1 && data.docs[0].id === ids.devices, picked)
    })
    .build()
    .setVisible(true)
}
log('Picker step loaded.')
}

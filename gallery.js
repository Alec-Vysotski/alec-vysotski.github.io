const viewer = document.querySelector('dialog')
const enlarged = viewer.querySelector('img')
const caption = viewer.querySelector('.caption')

for (const print of document.querySelectorAll('figure')) {
  const source = print.querySelector('img')
  const label = print.querySelector('figcaption')?.textContent || ''
  const open = document.createElement('button')
  open.className = 'zoom'
  open.setAttribute('aria-label', 'Enlarge photo: ' + (label || source.alt))
  function hideFailedPhoto() {
    source.hidden = true
    open.hidden = true
    if (!label) print.hidden = true
  }
  source.addEventListener('error', hideFailedPhoto)
  if (source.complete && !source.naturalWidth) hideFailedPhoto()
  if (!print.closest('.chapter')) continue
  open.addEventListener('click', () => {
    enlarged.width = source.width
    enlarged.height = source.height
    enlarged.src = source.src
    enlarged.alt = source.alt
    caption.textContent = label
    caption.hidden = !label
    viewer.showModal()
  })
  print.append(open)
}

viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close()
})

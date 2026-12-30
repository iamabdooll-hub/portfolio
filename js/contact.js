// The Contact page: the copy button, the local time and the form.

// ---------------------------------------------------------------- Copy the email address
const copyButton = document.getElementById('copy-email')
const copyNote = copyButton.querySelector('.copy-note')

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(profile.email)
    copyNote.textContent = 'Copied to your clipboard'
  } catch {
    copyNote.textContent = 'Copying is blocked here. Select the address instead.'
  }
  setTimeout(() => { copyNote.textContent = 'Click to copy' }, 2600)
})

// ---------------------------------------------------------------- The time where you are
function showTime() {
  document.getElementById('local-time').textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: profile.timeZone }).format(new Date())
}
showTime()
setInterval(showTime, 5000)

// ---------------------------------------------------------------- The form
const form = document.getElementById('contact-form')
const topicButtons = [...document.querySelectorAll('#topics button')]
const say = (text) => { document.getElementById('form-status').textContent = text }
let topic = topicButtons[0].textContent

if (profile.contactFormEndpoint) document.getElementById('send').textContent = 'Send message'

topicButtons.forEach((button) => button.addEventListener('click', () => {
  topic = button.textContent
  topicButtons.forEach((item) => item.setAttribute('aria-pressed', item === button))
}))

/** Marks the fields that need attention, and explains why. */
function showErrors(errors) {
  document.getElementById('form-errors').textContent = errors.map(([, text]) => text).join(' ')
  ;['name', 'email'].forEach((field) => {
    const input = form.elements[field]
    if (errors.some(([name]) => name === field)) {
      input.setAttribute('aria-invalid', 'true')
      input.setAttribute('aria-describedby', 'form-errors')
    } else {
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
    }
  })
  if (errors.length) form.elements[errors[0][0]].focus()
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const name = form.elements.name.value.trim()
  const email = form.elements.email.value.trim()
  const message = form.elements.message.value.trim()

  const errors = []
  if (!name) errors.push(['name', 'Add your name.'])
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push(['email', 'Add an email address like name@example.com.'])
  showErrors(errors)
  if (errors.length) return

  // Without a form address in data/profile.js, open the visitor's email app with the message written.
  if (!profile.contactFormEndpoint) {
    const text = `Hello ${profile.nickname}, my name is ${name}. I would like to talk about ${topic}.${message ? `\n\n${message}` : ''}\n\nYou can reach me at ${email}.`
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(`Portfolio enquiry about ${topic}`)}&body=${encodeURIComponent(text)}`
    say(`Your email app should now be open with the message ready to send. If nothing opened, write to ${profile.email}.`)
    return
  }

  say('Sending your message.')
  try {
    const body = new FormData(form)
    body.set('topic', topic)
    const response = await fetch(profile.contactFormEndpoint, { method: 'POST', body, headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error('Not accepted')
    form.reset()
    say('Message sent. Thank you, I will reply by email.')
  } catch {
    say(`The message was not sent. Check your connection and try again, or write to ${profile.email}.`)
  }
})

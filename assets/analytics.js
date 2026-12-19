// Only log a visible visit to the published homepage. The README uses /get/.
(() => {
  if (location.origin !== 'https://tangty11.github.io' ||
      !['/', '/index.html'].includes(location.pathname)) return

  function recordVisit() {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', recordVisit)

    fetch('https://abacus.jasoncameron.dev/hit/tangty11.github.io/homepage', {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true
    }).catch(() => {})

    // Retain the site's original Google Analytics property for historical continuity.
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('js', new Date())
    window.gtag('config', 'G-3DN8Q2XBQK')
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-3DN8Q2XBQK'
    document.head.append(script)
  }
  document.addEventListener('visibilitychange', recordVisit)
  recordVisit()
})()

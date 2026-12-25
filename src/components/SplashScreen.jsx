import { useEffect, useState } from 'react'
import { useDocuments } from '../context/DocumentsContext'
import logoMark from '../assets/logo-mark.png'

const MIN_VISIBLE_MS = 1400

export default function SplashScreen() {
  const { loading } = useDocuments()
  const [visible, setVisible] = useState(true)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    document.getElementById('boot-splash')?.remove()
  }, [])

  useEffect(() => {
    if (loading) return undefined
    const wait = Math.max(350, MIN_VISIBLE_MS - performance.now())
    const hideTimer = window.setTimeout(() => setLeaving(true), wait)
    return () => window.clearTimeout(hideTimer)
  }, [loading])

  useEffect(() => {
    if (!leaving) return undefined
    const doneTimer = window.setTimeout(() => setVisible(false), 420)
    return () => window.clearTimeout(doneTimer)
  }, [leaving])

  if (!visible) return null

  return (
    <div className={`splash${leaving ? ' splash-leave' : ''}`} role="status" aria-live="polite">
      <img src={logoMark} alt="" />
      <strong>DOC INTELLIGENCE</strong>
    </div>
  )
}

'use client'
import { useState } from 'react'

/** Кнопки «поделиться»: системное меню телефона, WhatsApp, Telegram, картинка для сторис, ссылка. */
export default function ShareYear({ text, url, image, fileName, labels }: { text: string; url: string; image: string; fileName: string; labels: { share: string; story: string; copy: string; copied: string } }) {
  const [copied, setCopied] = useState(false)
  const both = `${text}\n${url}`
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200) } catch { /* буфер недоступен */ }
  }
  async function share() {
    if (!navigator.share) return copy()
    try { await navigator.share({ text, url }) } catch { /* человек закрыл окно */ }
  }
  return (
    <div className="topics">
      <button type="button" className="btn solid" onClick={share}>{labels.share}</button>
      <a className="btn quiet" href={`https://wa.me/?text=${encodeURIComponent(both)}`} target="_blank" rel="noopener">WhatsApp</a>
      <a className="btn quiet" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">Telegram</a>
      <a className="btn quiet" href={image} download={fileName}>{labels.story}</a>
      <button type="button" className="btn quiet" onClick={copy} aria-live="polite">{copied ? labels.copied : labels.copy}</button>
    </div>
  )
}

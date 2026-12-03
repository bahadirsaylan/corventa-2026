import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import styles from './InfoModal.module.css'

interface InfoModalProps {
  title: string
  description: string
  onClose: () => void
  /** 2026-11-29 — ayar ekranları: tüm ekranın üstünde (portal + fixed), geniş ve okunaklı (büyük/küçük harf korunur) */
  variant?: 'default' | 'settings'
}

export default function InfoModal({ title, description, onClose, variant = 'default' }: InfoModalProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const settings = variant === 'settings'
  const content = (
    <div className={settings ? `${styles.overlay} ${styles.overlayFixed}` : styles.overlay} onClick={onClose}>
      <div className={settings ? `${styles.modal} ${styles.modalWide}` : styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <span className={styles.modalTitle}>{title}</span>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ⊗
          </button>
        </div>
        <p className={settings ? `${styles.modalDescription} ${styles.modalDescriptionWide}` : styles.modalDescription}>{description}</p>
      </div>
    </div>
  )
  return settings ? createPortal(content, document.body) : content
}

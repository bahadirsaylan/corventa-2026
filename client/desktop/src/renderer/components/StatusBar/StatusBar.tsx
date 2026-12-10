import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './StatusBar.module.css'
import touchIcon from '@/assets/images/touch.png'
import { Icon } from '@/components/Icon'

interface StatusBarProps {
  backTo?: string
  onBack?: () => void
  onConfirm?: () => void
  confirmDisabled?: boolean
  /** Opsiyonel bilgi notu — touch ikonunun hemen solunda, alt panelde gösterilir (ikon yerinde kalır). */
  hint?: ReactNode
  /** (2026-12-10) Geri düğmesinin sağında ortalanan içerik (ör. malzeme sertliği seçimi) */
  center?: ReactNode
}

export default function StatusBar({ backTo, onBack, onConfirm, confirmDisabled = false, hint, center }: StatusBarProps) {
  const navigate = useNavigate()

  function handleBack() {
    if (onBack) onBack()
    else if (backTo) navigate(backTo)
  }

  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        <button
          className={styles.backBtn}
          onClick={handleBack}
          aria-label="Go back"
        >
          <Icon name="back" size="xxl" />
        </button>
        {center}
        {hint && <div className={styles.hint}>{hint}</div>}
      </div>

      <div className={styles.right}>
        <button
          className={styles.confirmBtn}
          disabled={confirmDisabled}
          onClick={onConfirm}
          aria-label="Confirm"
        >
          <img src={touchIcon} alt="Touch to confirm" className={styles.touchIcon} />
        </button>
      </div>
    </div>
  )
}

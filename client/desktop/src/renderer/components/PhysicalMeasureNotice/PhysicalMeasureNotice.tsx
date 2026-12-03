// 2026-12-02 (kullanıcı): büküm parametrelerinin girildiği ekranların (dairesel / çok açılı / serpantin / sıvama) en üstünde
// dikkat çekici sabit uyarı — pencere yok, sadece şerit.
import { useT } from '@/i18n'
import { Icon } from '@/components/Icon'
import styles from './PhysicalMeasureNotice.module.css'

export default function PhysicalMeasureNotice() {
  const t = useT()
  return (
    <div className={styles.notice} role="note">
      <Icon name="warning" size="lg" />
      <span>{t('BÜKMEK İSTEDİĞİNİZ PARÇANIN FİZİKSEL ÖLÇÜMÜNDEN EMİN OLUN')}</span>
    </div>
  )
}

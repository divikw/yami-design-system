'use client'

import { useId, useRef, useState } from 'react'
import { Drawer } from '../components/Drawer'
import styles from './header-h5-v1/H5V1Preview.module.css'

type StorefrontLocale = 'en' | 'zh'

const mobileLogo = new URL('../assets/logos/yami-ui-en-mobile-fill.svg', import.meta.url).href
const darkMobileLogo = new URL('../assets/logos/yami-ui-en-mobile-fill-inverse.svg', import.meta.url).href
const bestSellersIcon = new URL('../assets/icons/category/best-sellers.svg', import.meta.url).href
const chinaIcon = new URL('../assets/icons/area/china.svg', import.meta.url).href
const japanIcon = new URL('../assets/icons/area/japan.svg', import.meta.url).href
const koreaIcon = new URL('../assets/icons/area/korea.svg', import.meta.url).href
const allArtwork = new URL('./header-h5-v1/assets/all.png', import.meta.url).href
const arrowIcon = new URL('./header-h5-v1/assets/arrow-right.svg', import.meta.url).href
const beautyArtwork = new URL('./header-h5-v1/assets/beauty.png', import.meta.url).href
const categoriesIcon = new URL('./header-h5-v1/assets/categories.svg', import.meta.url).href
const giftIcon = new URL('./header-h5-v1/assets/gift.svg', import.meta.url).href
const menuIcon = new URL('./header-h5-v1/assets/menu.svg', import.meta.url).href
const southeastAsiaIcon = new URL('./header-h5-v1/assets/southeast-asia.png', import.meta.url).href

export const storefronts = [
  { layout: 'home', artwork: allArtwork, en: ['All', 'Shop all categories in one go'], zh: ['全站', '一站逛遍全部品类'] },
  { layout: 'listing', artwork: beautyArtwork, en: ['Beauty', 'Get inspired by top beauty trends'], zh: ['美妆', '探索热门美妆趋势'] },
] as const

const shoppingEntries = (categoryHref?: string) => [
  { icon: categoriesIcon, en: 'Shop by Categories', zh: '按分类浏览', href: categoryHref },
  { icon: bestSellersIcon, en: 'Best Sellers', zh: '热销榜单' },
  { icon: giftIcon, en: 'Gifts', zh: '礼品' },
]

const regionEntries = [
  { icon: japanIcon, en: 'Japan', zh: '日本馆' },
  { icon: koreaIcon, en: 'Korea', zh: '韩国馆' },
  { icon: chinaIcon, en: 'Greater China Region', zh: '大中华馆' },
  { icon: southeastAsiaIcon, en: 'Southeast Asia', zh: '东南亚馆' },
]

export function MobileLogo() {
  return (
    <span className={styles.logo}>
      <img className={styles.logoLight} src={mobileLogo} alt="YAMI" width={84} height={32} />
      <img className={styles.logoDark} src={darkMobileLogo} alt="YAMI" width={84} height={32} />
    </span>
  )
}

function MenuEntries({ entries, locale }: { entries: { icon: string; en: string; zh: string; href?: string }[]; locale: StorefrontLocale }) {
  return (
    <ul className={styles.menuList} role="list">
      {entries.map((entry) => {
        const content = <><img className={styles.icon} src={entry.icon} alt="" width={24} height={24} />{entry[locale]}</>
        return <li key={entry.en} className={entry.href ? undefined : styles.menuItem}>
          {entry.href ? <a href={entry.href} target="_self" className={styles.menuItem}>{content}</a> : content}
        </li>
      })}
    </ul>
  )
}

export function StorefrontCard({ entry, locale, v1 }: { entry: typeof storefronts[number]; locale: StorefrontLocale; v1?: boolean }) {
  const [title, description] = entry[locale]
  return (
    <>
      <span className={styles.storefrontText}>
        <span className={styles.storefrontTitle}>
          {v1 && entry.layout === 'home' && locale === 'en' ? 'ALL' : title}
          <img className={styles.icon} src={arrowIcon} alt="" width={14} height={14} />
        </span>
        <span className={styles.storefrontDescription}>{description}</span>
      </span>
      <img className={styles.artwork} src={entry.artwork} alt="" width={112} height={64} />
    </>
  )
}

export function StorefrontMenu({ locale, categoryHref }: { locale: StorefrontLocale; categoryHref?: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const zh = locale === 'zh'
  return (
    <>
      <button
        ref={menuButton}
        type="button"
        className={styles.menuButton}
        aria-label={zh ? '打开导航菜单' : 'Open navigation menu'}
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
        onClick={() => setMenuOpen(true)}
      >
        <img className={styles.icon} src={menuIcon} alt="" width={24} height={24} />
      </button>
      <Drawer
        id={menuId}
        className={styles.panel}
        data-slot="storefront-navigation-drawer"
        lang={locale}
        open={menuOpen}
        swipeDirection="left"
        title={zh ? '导航菜单' : 'Navigation menu'}
        titleContent={<MobileLogo />}
        closeLabel={zh ? '关闭导航菜单' : 'Close navigation menu'}
        onClose={() => setMenuOpen(false)}
        finalFocus={menuButton}
        contentPadding="none"
      >
        <div className={styles.panelContent}>
          <ul className={styles.storefronts} role="list">
            {storefronts.map((entry) => (
              <li className={styles.storefront} key={entry.layout}>
                <StorefrontCard entry={entry} locale={locale} v1 />
              </li>
            ))}
          </ul>
          <MenuEntries entries={shoppingEntries(categoryHref)} locale={locale} />
          <hr className={styles.divider} />
          <MenuEntries entries={regionEntries} locale={locale} />
        </div>
      </Drawer>
    </>
  )
}

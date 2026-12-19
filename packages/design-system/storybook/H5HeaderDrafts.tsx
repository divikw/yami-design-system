'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import styles from './header-h5-v1/H5V1Preview.module.css'
import v2Styles from './header-h5-v2/H5V2Draft.module.css'
import { MobileLogo, StorefrontCard, StorefrontMenu, storefronts } from './StorefrontMenu'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '../components/Popover'
import { HeaderSearch } from '../components/Header/HeaderSearch'
import { type HeaderLocale, headerStorefront } from '../components/Header/fixtures'

const cartIcon = new URL('../assets/icons/base/cart.svg', import.meta.url).href
const shareIcon = new URL('../assets/icons/action/share.svg', import.meta.url).href
const flagIcon = new URL('../assets/icons/area/united-states-flag.svg', import.meta.url).href
const searchIcon = new URL('./header-h5-v1/assets/search.svg', import.meta.url).href
const zipcodeIcon = new URL('./header-h5-v1/assets/zipcode.svg', import.meta.url).href
const chevronIcon = new URL('./header-h5-v2/assets/chevron.svg', import.meta.url).href

export function H5HomeDraftHeader({ version, locale, categoryHref }: { version: 'v1' | 'v2'; locale: HeaderLocale; categoryHref?: string }) {
  const wrapper = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<'home' | 'listing'>('home')

  useLayoutEffect(() => {
    const node = wrapper.current
    if (!node) return
    const update = () => node.toggleAttribute('data-scrolled', window.scrollY > 0)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <div ref={wrapper} className={styles.homeDraftHeader} data-slot="sticky-storefront-header">
      {version === 'v1'
        ? <H5V1Header layout="home" locale={locale} categoryHref={categoryHref} />
        : <H5V2Header layout={layout} locale={locale} onStorefrontChange={setLayout} />}
    </div>
  )
}

function HomeSearch({ locale }: { locale: HeaderLocale }) {
  const site = headerStorefront[locale]
  return (
    <div className={styles.searchRow}>
      <HeaderSearch
        variant="mobile"
        placeholder={site.searchPlaceholder}
        searchLabel={site.searchLabel}
        value={undefined}
        onValueChange={undefined}
        onSubmit={undefined}
      />
    </div>
  )
}

export function H5V1Header({ layout, locale, categoryHref, searchHref, cartHref }: {
  layout: 'home' | 'beauty' | 'standard' | 'content'
  locale: HeaderLocale
  categoryHref?: string
  searchHref?: string
  cartHref?: string
}) {
  const site = headerStorefront[locale]
  const zh = locale === 'zh'

  return (
    <header lang={locale} className={styles.header} aria-label={site.ariaLabel} data-layout={layout}>
      <div className={styles.bar}>
        <StorefrontMenu locale={locale} categoryHref={categoryHref} />
        <MobileLogo />
        <div className={styles.actions}>
          {layout !== 'content' && (
            <span className={styles.zipcode} aria-label={`${site.zipcode.label} ${site.zipcode.code}`} role="img">
              <img className={styles.icon} src={zipcodeIcon} alt="" width={24} height={24} />
              {site.zipcode.code}
            </span>
          )}
          {layout === 'home' && (
            <span className={styles.language} role="img" aria-label={site.localeName}>
              <img src={flagIcon} alt="" width={24} height={24} />
              {site.localeCode}
            </span>
          )}
          {(layout === 'beauty' || layout === 'standard') && (
            <a className={styles.action} href={searchHref}>
              <img className={styles.icon} src={searchIcon} alt={site.searchLabel} width={24} height={24} />
            </a>
          )}
          {layout === 'content' && (
            <span className={styles.action}>
              <img className={styles.icon} src={shareIcon} alt={zh ? '分享' : 'Share'} width={24} height={24} />
            </span>
          )}
          {(layout === 'standard' || layout === 'content') && (
            <a className={styles.action} href={cartHref}>
              <img className={styles.icon} src={cartIcon} alt={site.cart} width={24} height={24} />
            </a>
          )}
        </div>
      </div>
      {layout === 'home' && <HomeSearch locale={locale} />}
    </header>
  )
}

export function H5V2Header({ layout, locale, onStorefrontChange }: {
  layout: 'home' | 'pdp' | 'scrolled' | 'listing'
  locale: HeaderLocale
  onStorefrontChange: (layout: (typeof storefronts)[number]['layout']) => void
}) {
  const headerBar = useRef<HTMLDivElement>(null)
  const usedSwitcher = useRef(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [showSwitcherHint, setShowSwitcherHint] = useState(false)
  const site = headerStorefront[locale]
  const zh = locale === 'zh'
  const switchLabel = zh ? '切换首页' : 'Switch storefront'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (usedSwitcher.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      setShowSwitcherHint(true)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [])

  function onSwitcherOpenChange(open: boolean) {
    setSwitcherOpen(open)
    if (open) {
      usedSwitcher.current = true
      setShowSwitcherHint(false)
    }
  }

  return (
    <Popover open={switcherOpen} onOpenChange={onSwitcherOpenChange}>
      <header lang={locale} className={`${styles.header} ${v2Styles.header}`} aria-label={site.ariaLabel} data-layout={layout}
        data-phone-preview-extend-status={switcherOpen ? '' : undefined}>
        <div ref={headerBar} className={`${styles.bar} ${v2Styles.bar}`}>
          <div className={v2Styles.brand}>
            <MobileLogo />
            <PopoverTrigger className={v2Styles.trigger} aria-label={switchLabel}>
              <span className={v2Styles.arrow} data-show-hint={showSwitcherHint || undefined}>
                <img className={styles.icon} src={chevronIcon} alt="" width={14} height={14} onAnimationEnd={() => setShowSwitcherHint(false)} />
              </span>
            </PopoverTrigger>
          </div>
          <div className={styles.actions}>
            <span className={styles.zipcode} aria-label={`${site.zipcode.label} ${site.zipcode.code}`} role="img">
              <img className={styles.icon} src={zipcodeIcon} alt="" width={24} height={24} />
              {site.zipcode.code}
            </span>
            {layout === 'home' ? (
              <span className={styles.language} role="img" aria-label={site.localeName}>
                <img src={flagIcon} alt="" width={24} height={24} />
                {site.localeCode}
              </span>
            ) : (
              <span className={styles.action}>
                <img className={styles.icon} src={searchIcon} alt={site.searchLabel} width={24} height={24} />
              </span>
            )}
            {layout === 'pdp' && (
              <span className={styles.action}>
                <img className={styles.icon} src={cartIcon} alt={site.cart} width={24} height={24} />
              </span>
            )}
          </div>
        </div>
        {layout === 'home' && <HomeSearch locale={locale} />}
      </header>
      {switcherOpen && <div className={v2Styles.backdrop} aria-hidden="true" />}
      <PopoverContent
        className={v2Styles.switcher}
        aria-label={switchLabel}
        lang={locale}
        anchor={headerBar}
        side="bottom"
        align="center"
        sideOffset={0}
        collisionAvoidance={{ side: 'none', align: 'none', fallbackAxisSide: 'none' }}
      >
        {storefronts.map((entry) => (
          <PopoverClose
            key={entry.layout}
            className={`${styles.storefront} ${v2Styles.storefrontButton}`}
            onClick={() => onStorefrontChange(entry.layout)}
          >
            <StorefrontCard entry={entry} locale={locale} />
          </PopoverClose>
        ))}
      </PopoverContent>
    </Popover>
  )
}

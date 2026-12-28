'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ResponsiveImage } from '../ResponsiveImage'

import styles from './Header.module.css'
import type { HeaderSearchProps, HeaderSearchTag } from './Header.types'

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="8.75" cy="8.75" r="5.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="m12.75 12.75 3.75 3.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Search field with a 40px desktop pill and two 36px mobile appearances.
 * Both mobile appearances support inline editing or a dedicated search page.
 *
 * Deliberately not composed from `Input`: the header field is a pill
 * (`--radius-button-primary`) with an embedded submit control and no embedded
 * label, while `Input` is an 8px labelled form field with helper, clear, and
 * error machinery. See usage.md → "Why the search field is not an Input".
 */
export function HeaderSearch({
  placeholder,
  value,
  onValueChange,
  onSubmit,
  searchLabel,
  panel,
  openHref,
  variant = 'pc',
  appearance = 'emphasis',
  scanLabel,
  onScan,
  open,
  onOpenChange,
}: HeaderSearchProps) {
  const isMobile = variant === 'mobile'
  const standard = isMobile && appearance === 'standard'
  const [draftValue, setDraftValue] = useState(value ?? '')
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const isOpen = open ?? uncontrolledOpen
  function setIsOpen(nextOpen: boolean) {
    if (open === undefined) setUncontrolledOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }
  const [recentCleared, setRecentCleared] = useState(false)
  const [pointerFocus, setPointerFocus] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelId = useId()
  const query = value ?? draftValue
  const canOpenPanel = !isMobile && panel !== undefined

  useEffect(() => {
    const doc = inputRef.current?.ownerDocument
    if (!isMobile || !doc) return

    // Editable inputs can match :focus-visible even after a pointer click.
    const onPointerDown = () => setPointerFocus(true)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) setPointerFocus(false)
    }
    doc.addEventListener('pointerdown', onPointerDown, true)
    doc.addEventListener('keydown', onKeyDown, true)
    return () => {
      doc.removeEventListener('pointerdown', onPointerDown, true)
      doc.removeEventListener('keydown', onKeyDown, true)
    }
  }, [isMobile, openHref])

  function updateValue(nextValue: string) {
    if (value === undefined) setDraftValue(nextValue)
    onValueChange?.(nextValue)
  }

  function chooseQuery(nextValue: string) {
    updateValue(nextValue)
    inputRef.current?.focus()
  }

  function renderTag(tag: HeaderSearchTag, key: string) {
    const content = (
      <>
        {tag.image && (
          <span className={styles.searchTagImage} data-slot="header-search-tag-image">
            <ResponsiveImage
              source={tag.image.src}
              alt={tag.image.alt}
              width={32}
              height={32}
            />
          </span>
        )}
        {tag.label}
        {tag.badge && <em>{tag.badge}</em>}
      </>
    )

    return tag.href ? (
      <a
        className={tag.image ? styles.searchTagWithImage : undefined}
        key={key}
        href={tag.href}
      >
        {content}
      </a>
    ) : (
      <button
        className={tag.image ? styles.searchTagWithImage : undefined}
        key={key}
        type="button"
        onClick={() => chooseQuery(tag.label)}
      >
        {content}
      </button>
    )
  }

  const discoveryGroups = panel
    ? [
        {
          id: 'popular',
          title: panel.popularTitle,
          tags: panel.popular,
        },
        {
          id: 'hot-deals',
          title: panel.hotDealsTitle,
          tags: panel.hotDeals,
        },
      ]
    : []

  const scan = isMobile && scanLabel && (
    <button
      className={styles.searchScan}
      data-slot="header-search-scan"
      type="button"
      aria-label={scanLabel}
      disabled={!onScan}
      onClick={onScan}
    >
      <span className={styles.searchScanIcon} aria-hidden="true" />
    </button>
  )

  const icon = standard ? <span className={styles.searchIcon} aria-hidden="true" /> : <SearchIcon />

  if (isMobile && openHref) {
    const prompt = query || placeholder
    const promptText = (
      <span
        className={`${styles.searchField} ${styles.searchPrompt}`}
        data-placeholder={!query || undefined}
        aria-hidden="true"
      >
        {prompt}
      </span>
    )
    const link = (
      <a
        className={standard ? styles.searchLink : styles.searchSubmit}
        data-slot="header-search-field"
        href={openHref}
        aria-label={prompt && prompt !== searchLabel ? `${searchLabel}: ${prompt}` : searchLabel}
      >
        {icon}
        {standard && promptText}
      </a>
    )
    return (
      <div
        className={`${styles.search} ${styles.searchMobile} ${styles.searchDestination}`}
        data-slot="header-search"
        data-variant={variant}
        data-appearance={appearance}
        role="search"
        aria-label={searchLabel}
      >
        {standard ? link : promptText}
        {scan}
        {!standard && link}
      </div>
    )
  }

  return (
    <form
      className={isMobile ? `${styles.search} ${styles.searchMobile}` : styles.search}
      data-slot="header-search"
      data-variant={variant}
      data-appearance={isMobile ? appearance : undefined}
      data-open={isOpen || undefined}
      role="search"
      aria-label={searchLabel}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setIsOpen(false)
          inputRef.current?.blur()
        }
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const field = event.currentTarget.elements.namedItem('q')
        setIsOpen(false)
        onSubmit?.(field instanceof HTMLInputElement ? field.value : '')
      }}
    >
      <input
        ref={inputRef}
        className={styles.searchField}
        data-slot="header-search-field"
        data-pointer-focus={isMobile && pointerFocus || undefined}
        name="q"
        type="search"
        autoComplete="off"
        placeholder={placeholder}
        role={canOpenPanel ? 'combobox' : undefined}
        aria-label={searchLabel}
        aria-expanded={canOpenPanel ? isOpen : undefined}
        aria-controls={canOpenPanel ? panelId : undefined}
        aria-haspopup={canOpenPanel ? 'dialog' : undefined}
        value={query}
        onFocus={canOpenPanel ? () => setIsOpen(true) : undefined}
        onChange={(event) => updateValue(event.currentTarget.value)}
      />
      {scan}
      <button className={styles.searchSubmit} type="submit" aria-label={searchLabel}>
        {icon}
      </button>

      {canOpenPanel && isOpen && (
        <>
          <button
            className={styles.searchScrim}
            type="button"
            aria-label={`Close ${searchLabel.toLowerCase()}`}
            onClick={() => setIsOpen(false)}
          />
          <div
            className={styles.searchPanel}
            data-slot="header-search-panel"
            data-state={query.trim() ? 'suggestions' : 'discovery'}
            id={panelId}
            role="dialog"
            aria-label={`${searchLabel} suggestions`}
          >
            {query.trim() ? (
              <div className={styles.searchSuggestionGrid}>
                {panel.suggestions.map((suggestion, index) => {
                  const matchLength = Math.min(query.trim().length, suggestion.label.length)
                  return (
                    <button
                      key={suggestion.label}
                      className={styles.searchSuggestion}
                      data-selected={index === 0 || undefined}
                      type="button"
                      onClick={() => chooseQuery(suggestion.label)}
                    >
                      <span className={styles.searchSuggestionMedia}>
                        <ResponsiveImage
                          source={suggestion.image.src}
                          alt={suggestion.image.alt}
                          width={200}
                          height={200}
                        />
                      </span>
                      <span className={styles.searchSuggestionLabel}>
                        {suggestion.label.slice(0, matchLength)}
                        <strong>{suggestion.label.slice(matchLength)}</strong>
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <>
                {!recentCleared && panel.recent.length > 0 && (
                  <section className={styles.searchPanelSection}>
                    <div className={styles.searchPanelHeading}>
                      <h2>{panel.recentTitle}</h2>
                      <button type="button" onClick={() => setRecentCleared(true)}>
                        {panel.clearLabel}
                      </button>
                    </div>
                    <div className={styles.searchTags}>
                      {panel.recent.map((recent, index) => {
                        const tag = typeof recent === 'string' ? { label: recent } : recent
                        return renderTag(tag, `recent-${tag.label}-${index}`)
                      })}
                    </div>
                  </section>
                )}
                {discoveryGroups.map((group) => (
                  <section
                    className={styles.searchPanelSection}
                    data-search-group={group.id}
                    key={group.id}
                  >
                    <div className={styles.searchPanelHeading}>
                      <h2>{group.title}</h2>
                    </div>
                    <div className={styles.searchTags}>
                      {group.tags.map((tag, index) =>
                        renderTag(tag, `${group.id}-${tag.label}-${index}`),
                      )}
                    </div>
                  </section>
                ))}
              </>
            )}
          </div>
        </>
      )}
    </form>
  )
}

'use client'

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'

type Props<T extends string> = {
  label: string
  labelId?: string
  name?: string
  options: readonly T[]
  value?: T | ''
  onChange?: (value: T) => void
  display?: (value: T) => string
  placeholder?: string
  disabled?: boolean
  required?: boolean
}

export default function SelectField<T extends string>({
  label, labelId, name, options, value, onChange, display = item => item,
  placeholder, disabled, required,
}: Props<T>) {
  const id = useId()
  const listId = id + '-list'
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [local, setLocal] = useState<T | ''>(placeholder ? '' : options[0])
  const selected = value ?? local
  const [active, setActive] = useState<number | null>(null)
  const open = active !== null
  const current = Math.max(0, options.findIndex(option => option === selected))

  useLayoutEffect(() => {
    const trigger = button.current
    const menu = list.current
    if (!open || !trigger || !menu) return

    // Use viewport coordinates so the menu can extend past a form or dialog.
    const place = () => {
      const box = trigger.getBoundingClientRect()
      const viewport = window.visualViewport
      const top = viewport?.offsetTop ?? 0
      const height = viewport?.height ?? window.innerHeight
      const above = box.top - top - 12
      const below = top + height - box.bottom - 12
      if (above < -12 || below < -12) { setActive(null); return }
      const flip = below < 260 && above > below
      menu.style.width = box.width + 'px'
      menu.style.left = box.left + 'px'
      menu.style.maxHeight = Math.min(260, flip ? above : below) + 'px'
      menu.style.top = (flip ? box.top - menu.offsetHeight - 6 : box.bottom + 6) + 'px'
    }
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !trigger.contains(event.target) && !menu.contains(event.target)) setActive(null)
    }
    place()
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    window.visualViewport?.addEventListener('resize', place)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('focusin', dismiss)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      window.visualViewport?.removeEventListener('resize', place)
    }
  }, [open])

  useLayoutEffect(() => {
    if (active !== null) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function choose(option: T) {
    setLocal(option)
    onChange?.(option)
    setActive(null)
    button.current?.focus({ preventScroll: true })
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event
    if (key === 'Tab') { setActive(null); return }
    if (key === 'Escape' && !open) return
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', 'Enter', ' '].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    if (key === 'Escape') setActive(null)
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(options.length - 1)
    else if (active === null) setActive(current)
    else if (key === 'ArrowDown') setActive(Math.min(active + 1, options.length - 1))
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0))
    else choose(options[active])
  }

  return <div className="min-w-0 text-sm font-semibold wrap-anywhere">
    {!labelId && <label id={id + '-label'} htmlFor={id} className="block text-field">{label}</label>}
    {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
    <button type="button" id={id} ref={button} role="combobox" disabled={disabled}
      aria-labelledby={labelId ?? id + '-label'} aria-required={required} aria-expanded={open}
      aria-controls={open ? listId : undefined} aria-activedescendant={open ? listId + active : undefined}
      onKeyDown={navigate} onClick={() => setActive(open ? null : current)}
      className="mt-1.5 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input-edge bg-input px-3 py-2 text-left text-base text-strong aria-expanded:border-gold lg:text-sm">
      <span className="min-w-0">{selected ? display(selected) : placeholder}</span>
      <ChevronDown aria-hidden size={18} className={`shrink-0 text-gold motion-safe:transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <ul id={listId} ref={list} role="listbox" aria-label={label}
      className="fixed z-[1100] overflow-y-auto overscroll-contain rounded-xl border border-input-edge bg-panel p-1 text-strong shadow-xl">
      {options.map((option, i) => <li key={option} id={listId + i} role="option" aria-selected={option === selected}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}
        className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-button-hover ${i === active ? 'bg-active text-gold' : ''}`}>
        <span className="min-w-0">{display(option)}</span>{option === selected && <Check aria-hidden size={17} className="shrink-0 text-gold" />}
      </li>)}
    </ul>}
  </div>
}

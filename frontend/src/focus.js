const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

function identity(element) {
  if (!element || element === document.body) return null
  const attributes = ['id', 'name', 'data-action', 'data-page', 'data-name', 'data-id', 'data-tab']
  const values = attributes
    .filter((name) => element.hasAttribute(name))
    .map((name) => [name, element.getAttribute(name)])
  if (!values.length) return null
  if (element.matches('input[type="radio"], input[type="checkbox"]'))
    values.push(['value', element.value])
  return { tag: element.tagName, values, form: element.form?.id || '' }
}

function find(root, target) {
  if (!target) return null
  return [...root.querySelectorAll(target.tag)].find(
    (element) =>
      (!target.form || element.form?.id === target.form) &&
      target.values.every(([name, value]) => element.getAttribute(name) === value),
  )
}

function controls(dialog) {
  return [...dialog.querySelectorAll(focusable)].filter(
    (element) => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length,
  )
}

// The app replaces its shell on updates. Resolve focus by identity in the new DOM.
export function createFocusManager(root) {
  let stack = []
  let originalOverflow = null
  const openers = new Map()

  return {
    capture() {
      const active = document.activeElement
      return {
        target: root.contains(active) ? identity(active) : null,
        selection:
          typeof active?.selectionStart === 'number'
            ? [active.selectionStart, active.selectionEnd]
            : null,
      }
    },
    restore(snapshot) {
      const dialogs = [...root.querySelectorAll('[role="dialog"]')]
      const next = dialogs.map((dialog) => dialog.getAttribute('aria-labelledby'))
      const previousTop = stack.at(-1)
      const top = dialogs.at(-1)
      const topId = next.at(-1)
      if (topId && !stack.includes(topId)) openers.set(topId, snapshot.target)

      // Make every branch outside the top dialog inert, including a lower dialog.
      if (top) {
        for (let branch = top; branch && branch !== root; branch = branch.parentElement) {
          for (const sibling of branch.parentElement.children) {
            if (sibling !== branch) sibling.inert = true
          }
        }
        if (originalOverflow === null) originalOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      } else if (originalOverflow !== null) {
        document.body.style.overflow = originalOverflow
        originalOverflow = null
      }

      let target
      if (previousTop && previousTop !== topId && !next.includes(previousTop))
        target = find(root, openers.get(previousTop))
      else if (previousTop === topId) target = find(top || root, snapshot.target)
      if (top && (!target || !top.contains(target) || target.disabled))
        target = top.querySelector('[autofocus]:not(:disabled)') || controls(top)[0] || top
      if (top && target === top) top.tabIndex = -1
      if (target && !target.disabled && !target.closest('[inert]')) {
        target.focus({ preventScroll: true })
        if (snapshot.selection && target === find(root, snapshot.target))
          target.setSelectionRange?.(...snapshot.selection)
      }
      for (const key of stack) if (!next.includes(key)) openers.delete(key)
      stack = next
    },
    trap(event) {
      if (event.key !== 'Tab') return false
      const dialog = [...root.querySelectorAll('[role="dialog"]')].at(-1)
      if (!dialog) return false
      const items = controls(dialog)
      const first = items[0] || dialog
      const last = items.at(-1) || dialog
      if (
        !items.length ||
        !dialog.contains(document.activeElement) ||
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)
      ) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return true
      }
      return false
    },
  }
}

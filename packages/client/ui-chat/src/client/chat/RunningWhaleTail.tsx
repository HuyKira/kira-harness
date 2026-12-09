/** Kira AI logo running status indicator for the active Chat turn. */
import { FishLogo } from '@deepseek-ai/dsh-client-ui-primitives/client'
import css from './ChatView.module.css'

/**
 * Render the decorative running icon using the Kira AI brand mark.
 * @returns Kira AI logo indicator for an active agent turn.
 */
export function RunningWhaleTail() {
  return (
    <span className={css.runningIcon} aria-hidden="true">
      <FishLogo size={16} />
    </span>
  )
}

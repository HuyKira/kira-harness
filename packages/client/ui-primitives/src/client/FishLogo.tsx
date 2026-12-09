import type { IconProps } from './icons/props.ts'
import { KIRA_LOGO_DATA_URI } from './kira-logo-data.ts'

/** Native viewBox dimensions for the brand mark (square 1:1 for the Kira AI logo). */
export const FISH_LOGO_VIEWBOX = { width: 24, height: 24 }

/** Legacy path export retained for type-compatible consumers; brand surfaces render the Kira AI logo image. */
export const FISH_LOGO_PATH = 'M12 2L22 12L12 22L2 12Z'

/**
 * Render the Kira AI brand logo mark.
 * @param props.size - width and height in px (default 24).
 * @param props.className - extra class for layout placement.
 * @returns the Kira AI logo image element (aria-hidden; pair with the wordmark for accessibility).
 */
export function FishLogo({ size = 24, className }: IconProps) {
  return (
    <img
      src={KIRA_LOGO_DATA_URI}
      width={size}
      height={size}
      className={className}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        display: 'block',
        width: size,
        height: size,
        borderRadius: Math.max(4, Math.round(size * 0.22)),
        objectFit: 'cover',
        flexShrink: 0,
      }}
    />
  )
}

/** Alias for {@link FishLogo} using the Kira brand name. */
export const KiraLogo = FishLogo

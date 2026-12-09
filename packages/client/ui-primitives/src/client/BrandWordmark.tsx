import type { IconProps } from './icons/props.ts'
import { KIRA_LOGO_DATA_URI } from './kira-logo-data.ts'

/** Display options for the official Kira Harness brand wordmark. */
export interface BrandWordmarkProps extends IconProps {
  /** Whether to include the leading Kira AI logo mark; defaults to true. */
  includeMark?: boolean | undefined
}

/**
 * Render the Kira Harness brand wordmark.
 * @param props.size - height in px (default 24; width follows the selected artwork).
 * @param props.className - extra class for layout placement.
 * @param props.includeMark - whether to include the leading Kira AI logo mark.
 * @returns the Kira Harness wordmark svg (aria-hidden decorative brand art).
 */
export function BrandWordmark({ size = 24, className, includeMark = true }: BrandWordmarkProps) {
  const width = includeMark ? 132 : 104
  return (
    <svg
      width={(size * width) / 24}
      height={size}
      className={className}
      viewBox={includeMark ? '0 0 132 24' : '28 0 104 24'}
      fill="none"
      aria-hidden="true"
    >
      {includeMark && (
        <image href={KIRA_LOGO_DATA_URI} x="0" y="1" width="22" height="22" />
      )}
      <text
        x="30"
        y="17.5"
        fill="currentColor"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        fontSize="16"
        fontWeight="700"
        letterSpacing="-0.02em"
      >
        Kira
      </text>
      <rect x="68" y="5.5" width="58" height="14" rx="2.5" fill="currentColor" />
      <text
        x="97"
        y="15.4"
        textAnchor="middle"
        fill="var(--dsw-alias-label-primary-inverted)"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        fontSize="8.2"
        fontWeight="700"
        letterSpacing="0.08em"
      >
        HARNESS
      </text>
    </svg>
  )
}

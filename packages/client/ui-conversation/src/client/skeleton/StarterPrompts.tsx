/** Blank-session Vietnamese/English starter task cards mounted under the hero composer. */
import { memo } from 'react'
import css from './StarterPrompts.module.css'

interface StarterTask {
  readonly id: string
  readonly iconKind: 'web' | 'code' | 'seo' | 'video'
  readonly titleVi: string
  readonly descVi: string
  readonly promptVi: string
  readonly titleEn: string
  readonly descEn: string
  readonly promptEn: string
}

const STARTER_TASKS: readonly StarterTask[] = [
  {
    id: 'landing-page',
    iconKind: 'web',
    titleVi: 'Tạo web landing page',
    descVi: 'Thiết kế trang giới thiệu hiện đại bằng HTML/CSS/JS và mở xem trước trực tiếp.',
    promptVi: 'Thiết kế một trang landing page hiện đại bằng HTML/CSS/JS cho [tên sản phẩm/dịch vụ], giao diện responsive đẹp mắt, có phần giới thiệu, tính năng nổi bật, bảng giá và form đăng ký, rồi mở xem trước trực tiếp.',
    titleEn: 'Build a landing page',
    descEn: 'Design a responsive HTML/CSS/JS landing page with live preview.',
    promptEn: 'Build a modern responsive HTML/CSS/JS landing page for [product or service] with hero section, features, pricing, and signup form, then open a live preview.',
  },
  {
    id: 'review-fix',
    iconKind: 'code',
    titleVi: 'Review & sửa lỗi dự án',
    descVi: 'Quét mã nguồn hiện tại, phát hiện lỗi tiềm ẩn và tối ưu hiệu năng.',
    promptVi: 'Quét cấu trúc thư mục hiện tại, chỉ ra các lỗi tiềm ẩn hoặc điểm cần tối ưu về hiệu năng và bảo mật, đề xuất phương án sửa ngắn gọn và thực hiện sau khi tôi xác nhận.',
    titleEn: 'Review & fix codebase',
    descEn: 'Scan the current workspace for bugs, security risks, and optimizations.',
    promptEn: 'Inspect the current workspace, identify potential bugs or performance/security issues, propose concise fixes, and apply them after my confirmation.',
  },
  {
    id: 'seo-image',
    iconKind: 'seo',
    titleVi: 'Viết bài SEO kèm ảnh minh họa',
    descVi: 'Soạn bài chuẩn SEO tiếng Việt và tạo ảnh minh họa bằng Kira AI.',
    promptVi: 'Viết bài chuẩn SEO khoảng 1.800 từ bằng tiếng Việt về chủ đề [chủ đề của bạn], chia bố cục H2/H3 rõ ràng, đồng thời tạo 1 ảnh minh họa sắc nét bằng Kira AI và lưu vào workspace.',
    titleEn: 'Write SEO article + image',
    descEn: 'Draft a structured SEO article and generate an illustration with Kira AI.',
    promptEn: 'Write a well-structured SEO article about [your topic] and generate a matching illustration with Kira AI saved to the workspace.',
  },
  {
    id: 'tiktok-stickman',
    iconKind: 'video',
    titleVi: 'Làm video TikTok người que',
    descVi: 'Viết kịch bản 5 cảnh kèm lời thoại tự nhiên để dựng video người que.',
    promptVi: 'Lên kịch bản 5 cảnh ngắn khoảng 30 giây cho video TikTok phong cách người que về chủ đề [chủ đề của bạn], kèm lời thoại tiếng Việt tự nhiên và mô tả hình ảnh từng cảnh để dựng bằng plugin Video người que.',
    titleEn: 'Create stickman TikTok script',
    descEn: 'Plan a 5-scene short video script ready for the Stickman Video studio.',
    promptEn: 'Create a 5-scene 30-second stickman video script about [your topic] with narration and scene visuals ready for the Stickman Video plugin.',
  },
]

function TaskIcon({ kind }: { readonly kind: StarterTask['iconKind'] }) {
  if (kind === 'web') {
    return (
      <span className={`${css.icon ?? ''} ${css.iconWeb ?? ''}`} aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M2 5.8h12" />
          <circle cx="4.3" cy="4.2" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="6.3" cy="4.2" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      </span>
    )
  }
  if (kind === 'code') {
    return (
      <span className={`${css.icon ?? ''} ${css.iconCode ?? ''}`} aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 4.5 2.5 8l3 3.5M10.5 4.5l3 3.5-3 3.5M9 3.5 7 12.5" />
        </svg>
      </span>
    )
  }
  if (kind === 'seo') {
    return (
      <span className={`${css.icon ?? ''} ${css.iconSeo ?? ''}`} aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3h10v10H3z" />
          <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" />
        </svg>
      </span>
    )
  }
  return (
    <span className={`${css.icon ?? ''} ${css.iconVideo ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3.5" width="9" height="9" rx="1.8" />
        <path d="m11 6.5 3-1.8v6.6L11 9.5" />
      </svg>
    </span>
  )
}

export interface StarterPromptsProps {
  readonly onPick: (prompt: string) => void
}

function isVietnameseUi(): boolean {
  const lang = typeof document !== 'undefined'
    ? (document.documentElement.lang || navigator.language || 'vi')
    : 'vi'
  return lang.toLowerCase().startsWith('vi')
}

/**
 * 2x2 grid of quick starter task cards displayed beneath the empty hero composer.
 */
export const StarterPrompts = memo(function StarterPrompts({ onPick }: StarterPromptsProps) {
  const vi = isVietnameseUi()
  return (
    <div className={css.grid ?? ''} data-starter-prompts="">
      {STARTER_TASKS.map(task => (
        <button
          key={task.id}
          type="button"
          className={css.card ?? ''}
          onClick={() => { onPick(vi ? task.promptVi : task.promptEn) }}
        >
          <TaskIcon kind={task.iconKind} />
          <span className={css.body ?? ''}>
            <span className={css.title ?? ''}>{vi ? task.titleVi : task.titleEn}</span>
            <span className={css.desc ?? ''}>{vi ? task.descVi : task.descEn}</span>
          </span>
        </button>
      ))}
    </div>
  )
})

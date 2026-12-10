window.__ModuleLoader__.load({
  id: '@deepseek-ai/dsh-kira-gallery',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'kira-gallery'

    const en = {
      panel: 'Media gallery',
      title: 'Media gallery',
      subtitle: 'All images, voices, videos, and stickman assets created in this workspace.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      searchPlaceholder: 'Search by filename or project…',
      tabAll: 'All',
      tabImage: 'Images',
      tabAudio: 'Voices',
      tabVideo: 'Videos',
      tabStickman: 'Stickman',
      empty: 'No media files found in kira-images/, kira-voices/, kira-videos/, or kira-stickman/.',
      emptyFilter: 'No media matches the current filter.',
      download: 'Download',
      copyPath: 'Copy path',
      copied: 'Copied path to clipboard.',
      delete: 'Delete',
      deleteTitle: 'Delete media file?',
      deleteDesc: 'This permanently deletes "{name}" from your workspace. This cannot be undone.',
      cancel: 'Cancel',
      confirmDelete: 'Delete permanently',
      deleting: 'Deleting…',
      deleted: 'Deleted "{name}".',
      close: 'Close',
      loadFailed: 'Could not load media gallery',
      deleteFailed: 'Could not delete file',
      catImage: 'Image',
      catAudio: 'Voice',
      catVideo: 'Video',
      catStickman: 'Stickman',
    }

    const vi = {
      panel: 'Thư viện',
      title: 'Thư viện media',
      subtitle: 'Tất cả ảnh, giọng đọc, video và dự án người que được tạo trong không gian làm việc này.',
      refresh: 'Làm mới',
      refreshing: 'Đang tải…',
      searchPlaceholder: 'Tìm theo tên file hoặc dự án…',
      tabAll: 'Tất cả',
      tabImage: 'Ảnh',
      tabAudio: 'Giọng đọc',
      tabVideo: 'Video',
      tabStickman: 'Người que',
      empty: 'Chưa có file media nào trong kira-images/, kira-voices/, kira-videos/ hoặc kira-stickman/.',
      emptyFilter: 'Không tìm thấy file media nào khớp bộ lọc.',
      download: 'Tải về',
      copyPath: 'Chép đường dẫn',
      copied: 'Đã sao chép đường dẫn.',
      delete: 'Xóa',
      deleteTitle: 'Xóa file media?',
      deleteDesc: 'Thao tác này sẽ xóa vĩnh viễn "{name}" khỏi máy tính. Không thể hoàn tác.',
      cancel: 'Hủy',
      confirmDelete: 'Xóa vĩnh viễn',
      deleting: 'Đang xóa…',
      deleted: 'Đã xóa "{name}".',
      close: 'Đóng',
      loadFailed: 'Không thể tải thư viện media',
      deleteFailed: 'Không thể xóa file',
      catImage: 'Ảnh',
      catAudio: 'Giọng đọc',
      catVideo: 'Video',
      catStickman: 'Người que',
    }

    const CSS_TEXT = `
.kg-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.5}
.kg-content{width:100%;max-width:1240px;margin:0 auto;padding:26px clamp(20px,3.5vw,40px) 48px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px}
.kg-header{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px}
.kg-heading{display:flex;flex-direction:column;gap:4px}
.kg-heading h1{margin:0;font-size:20px;line-height:28px;font-weight:600}
.kg-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px}
.kg-cwd{font-size:11.5px;color:var(--dsw-alias-label-tertiary);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
.kg-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.kg-tabs{display:flex;flex-wrap:wrap;gap:6px}
.kg-tab{height:32px;padding:0 12px;border-radius:999px;border:0.5px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}
.kg-tab:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-l1)}
.kg-tab-active{background:#7c3aed;border-color:#7c3aed;color:#ffffff}
.kg-tab-active:hover{background:#6d28d9;border-color:#6d28d9;color:#ffffff}
.kg-tab-count{font-size:11px;opacity:.85;padding:1px 6px;border-radius:999px;background:rgba(128,128,128,.2)}
.kg-tab-active .kg-tab-count{background:rgba(255,255,255,.22);color:#ffffff;opacity:1}
.kg-search-row{display:flex;align-items:center;gap:8px;flex:1 1 240px;max-width:360px}
.kg-search{flex:1;height:32px;padding:0 12px;border-radius:8px;border:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-l1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.kg-search:focus{border-color:var(--dsw-alias-brand-primary,#247bbf)}
.kg-btn{height:32px;padding:0 12px;border-radius:8px;border:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-l1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.kg-btn:hover:not(:disabled){filter:brightness(1.08)}
.kg-btn:disabled{opacity:.55;cursor:default}
.kg-btn-danger{color:#f87171;border-color:rgba(248,113,113,.35)}
.kg-btn-danger:hover:not(:disabled){background:rgba(248,113,113,.12)}
.kg-btn-danger-solid{background:#dc2626;border-color:#dc2626;color:#fff}
.kg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.kg-card{display:flex;flex-direction:column;border-radius:12px;border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-l1);overflow:hidden;transition:border-color 140ms ease,transform 140ms ease}
.kg-card:hover{border-color:var(--dsw-alias-border-l1)}
.kg-preview{position:relative;width:100%;aspect-ratio:16/10;background:#0d0e12;display:flex;align-items:center;justify-content:center;overflow:hidden}
.kg-preview img{width:100%;height:100%;object-fit:cover;display:block;cursor:zoom-in}
.kg-preview video{width:100%;height:100%;object-fit:contain;background:#000}
.kg-audio-box{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;box-sizing:border-box;background:linear-gradient(135deg,rgba(14,165,233,.14),rgba(139,92,246,.14))}
.kg-audio-box audio{width:100%;height:34px}
.kg-badge{position:absolute;top:8px;left:8px;font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.68);color:#fff;backdrop-filter:blur(6px)}
.kg-body{display:flex;flex-direction:column;gap:8px;padding:12px}
.kg-name{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kg-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--dsw-alias-label-tertiary)}
.kg-card-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:0.5px solid var(--dsw-alias-border-l2)}
.kg-card-actions a,.kg-card-actions button{height:27px;padding:0 9px;border-radius:6px;border:0.5px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}
.kg-card-actions a:hover,.kg-card-actions button:hover{color:var(--dsw-alias-label-primary);background:rgba(255,255,255,.06)}
.kg-card-actions .kg-del{margin-left:auto;color:#f87171;border-color:rgba(248,113,113,.3)}
.kg-card-actions .kg-del:hover{background:rgba(248,113,113,.14);color:#fca5a5}
.kg-empty{padding:48px 24px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13.5px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px}
.kg-error{padding:12px 14px;border-radius:10px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);color:#fca5a5;font-size:13px}
.kg-toast{position:fixed;bottom:24px;right:24px;z-index:9999;padding:10px 16px;border-radius:10px;background:#18181b;border:1px solid rgba(255,255,255,.16);color:#f4f4f5;font-size:13px;box-shadow:0 12px 32px rgba(0,0,0,.45)}
.kg-overlay{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.78);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px}
.kg-lightbox{position:relative;max-width:92vw;max-height:88vh;display:flex;flex-direction:column;align-items:center;gap:12px}
.kg-lightbox img{max-width:90vw;max-height:78vh;border-radius:10px;box-shadow:0 16px 48px rgba(0,0,0,.6)}
.kg-lightbox-bar{display:flex;align-items:center;gap:10px;color:#f4f4f5;font-size:13px}
.kg-modal{width:100%;max-width:420px;padding:20px;border-radius:14px;background:var(--dsw-alias-bg-l1,#18181b);border:1px solid var(--dsw-alias-border-l1,rgba(255,255,255,.14));box-shadow:0 20px 60px rgba(0,0,0,.55);display:flex;flex-direction:column;gap:14px}
.kg-modal h3{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.kg-modal p{margin:0;font-size:13px;color:var(--dsw-alias-label-secondary);line-height:1.5}
.kg-modal-footer{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
`

    async function callHost(connection, method, payload, signal) {
      const result = await connection.rpc.call('/kira-gallery', method, payload, signal)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    }

    function fileUrl(filePath) {
      return new URL(`api/file?path=${encodeURIComponent(filePath)}`, document.baseURI).href
    }

    function formatSize(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    function formatTime(ms) {
      try {
        return new Date(ms).toLocaleString('vi-VN', {
          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
        })
      } catch {
        return ''
      }
    }

    const GalleryContext = React.createContext(null)

    function MediaGallery({ t }) {
      const env = React.useContext(GalleryContext)
      const [items, setItems] = React.useState([])
      const [counts, setCounts] = React.useState({ all: 0, image: 0, audio: 0, video: 0, stickman: 0 })
      const [cwd, setCwd] = React.useState('')
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState('')
      const [tab, setTab] = React.useState('all')
      const [query, setQuery] = React.useState('')
      const [lightboxItem, setLightboxItem] = React.useState(null)
      const [deleteTarget, setDeleteTarget] = React.useState(null)
      const [deleting, setDeleting] = React.useState(false)
      const [toast, setToast] = React.useState('')
      const toastTimerRef = React.useRef(null)

      const showToast = React.useCallback((msg) => {
        setToast(msg)
        if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current)
        toastTimerRef.current = setTimeout(() => { setToast('') }, 2600)
      }, [])

      const loadGallery = React.useCallback(async () => {
        if (!env) return
        setLoading(true)
        setError('')
        try {
          const res = await callHost(env.connection, 'list', { sessionId: env.currentSessionId() })
          setItems(Array.isArray(res.items) ? res.items : [])
          if (res.counts) setCounts(res.counts)
          if (typeof res.cwd === 'string') setCwd(res.cwd)
        } catch (err) {
          setError(`${t('loadFailed')}: ${err instanceof Error ? err.message : String(err)}`)
        } finally {
          setLoading(false)
        }
      }, [env, t])

      React.useEffect(() => {
        void loadGallery()
      }, [loadGallery])

      React.useEffect(() => {
        if (lightboxItem === null) return
        const onKey = (e) => {
          if (e.key === 'Escape') setLightboxItem(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [lightboxItem])

      const filtered = React.useMemo(() => {
        const q = query.trim().toLowerCase()
        return items.filter((item) => {
          if (tab !== 'all' && item.category !== tab) return false
          if (q === '') return true
          return item.name.toLowerCase().includes(q)
            || item.relativePath.toLowerCase().includes(q)
            || (item.projectName && item.projectName.toLowerCase().includes(q))
        })
      }, [items, tab, query])

      const handleCopyPath = async (item) => {
        try {
          await navigator.clipboard.writeText(item.path)
          showToast(t('copied'))
        } catch {
          showToast(item.path)
        }
      }

      const handleConfirmDelete = async () => {
        if (!env || !deleteTarget || deleting) return
        setDeleting(true)
        try {
          await callHost(env.connection, 'delete', {
            sessionId: env.currentSessionId(),
            path: deleteTarget.path,
          })
          const removedName = deleteTarget.name
          setDeleteTarget(null)
          showToast(t('deleted', { name: removedName }))
          await loadGallery()
        } catch (err) {
          setError(`${t('deleteFailed')}: ${err instanceof Error ? err.message : String(err)}`)
          setDeleteTarget(null)
        } finally {
          setDeleting(false)
        }
      }

      const categoryLabel = (cat) => {
        if (cat === 'image') return t('catImage')
        if (cat === 'audio') return t('catAudio')
        if (cat === 'video') return t('catVideo')
        return t('catStickman')
      }

      const tabs = [
        { id: 'all', label: t('tabAll'), count: counts.all },
        { id: 'image', label: t('tabImage'), count: counts.image },
        { id: 'audio', label: t('tabAudio'), count: counts.audio },
        { id: 'video', label: t('tabVideo'), count: counts.video },
        { id: 'stickman', label: t('tabStickman'), count: counts.stickman },
      ]

      return h('div', { className: 'kg-page' },
        h('style', null, CSS_TEXT),
        h('div', { className: 'kg-content' },
          h('div', { className: 'kg-header' },
            h('div', { className: 'kg-heading' },
              h('h1', null, t('title')),
              h('p', null, t('subtitle')),
              cwd ? h('div', { className: 'kg-cwd' }, cwd) : null,
            ),
            h('button', {
              type: 'button',
              className: 'kg-btn',
              disabled: loading,
              onClick: () => { void loadGallery() },
            }, loading ? t('refreshing') : t('refresh')),
          ),
          h('div', { className: 'kg-toolbar' },
            h('div', { className: 'kg-tabs', role: 'tablist' },
              tabs.map(entry => h('button', {
                key: entry.id,
                type: 'button',
                role: 'tab',
                'aria-selected': tab === entry.id,
                className: `kg-tab ${tab === entry.id ? 'kg-tab-active' : ''}`,
                onClick: () => setTab(entry.id),
              },
                h('span', null, entry.label),
                h('span', { className: 'kg-tab-count' }, String(entry.count ?? 0)),
              )),
            ),
            h('div', { className: 'kg-search-row' },
              h('input', {
                type: 'search',
                className: 'kg-search',
                value: query,
                placeholder: t('searchPlaceholder'),
                onChange: e => setQuery(e.target.value),
              }),
            ),
          ),
          error ? h('div', { className: 'kg-error' }, error) : null,
          filtered.length === 0
            ? h('div', { className: 'kg-empty' }, items.length === 0 ? t('empty') : t('emptyFilter'))
            : h('div', { className: 'kg-grid' },
              filtered.map((item) => {
                const url = fileUrl(item.path)
                return h('div', { key: item.id, className: 'kg-card' },
                  h('div', { className: 'kg-preview' },
                    item.mediaKind === 'image'
                      ? h('img', {
                        src: url,
                        alt: item.name,
                        loading: 'lazy',
                        onClick: () => setLightboxItem(item),
                      })
                      : item.mediaKind === 'video'
                        ? h('video', { src: url, controls: true, preload: 'metadata' })
                        : h('div', { className: 'kg-audio-box' },
                          h('svg', { viewBox: '0 0 24 24', width: 32, height: 32, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 },
                            h('path', { d: 'M9 18V5l12-2v13' }),
                            h('circle', { cx: 6, cy: 18, r: 3 }),
                            h('circle', { cx: 18, cy: 16, r: 3 }),
                          ),
                          h('audio', { src: url, controls: true, preload: 'metadata' }),
                        ),
                    h('span', { className: 'kg-badge' },
                      item.projectName ? `${categoryLabel(item.category)} · ${item.projectName}` : categoryLabel(item.category),
                    ),
                  ),
                  h('div', { className: 'kg-body' },
                    h('div', { className: 'kg-name', title: item.relativePath }, item.name),
                    h('div', { className: 'kg-meta' },
                      h('span', null, formatSize(item.size)),
                      h('span', null, formatTime(item.mtimeMs)),
                    ),
                    h('div', { className: 'kg-card-actions' },
                      h('a', { href: url, download: item.name }, t('download')),
                      h('button', {
                        type: 'button',
                        onClick: () => { void handleCopyPath(item) },
                      }, t('copyPath')),
                      h('button', {
                        type: 'button',
                        className: 'kg-del',
                        onClick: () => setDeleteTarget(item),
                      }, t('delete')),
                    ),
                  ),
                )
              }),
            ),
        ),
        lightboxItem
          ? h('div', {
            className: 'kg-overlay',
            onClick: () => setLightboxItem(null),
          },
            h('div', {
              className: 'kg-lightbox',
              onClick: e => e.stopPropagation(),
            },
              h('img', { src: fileUrl(lightboxItem.path), alt: lightboxItem.name }),
              h('div', { className: 'kg-lightbox-bar' },
                h('span', null, lightboxItem.relativePath),
                h('a', { className: 'kg-btn', href: fileUrl(lightboxItem.path), download: lightboxItem.name }, t('download')),
                h('button', { type: 'button', className: 'kg-btn', onClick: () => setLightboxItem(null) }, t('close')),
              ),
            ),
          )
          : null,
        deleteTarget
          ? h('div', {
            className: 'kg-overlay',
            onClick: () => { if (!deleting) setDeleteTarget(null) },
          },
            h('div', {
              className: 'kg-modal',
              role: 'dialog',
              'aria-modal': true,
              onClick: e => e.stopPropagation(),
            },
              h('h3', null, t('deleteTitle')),
              h('p', null, t('deleteDesc', { name: deleteTarget.name })),
              h('div', { className: 'kg-modal-footer' },
                h('button', {
                  type: 'button',
                  className: 'kg-btn',
                  disabled: deleting,
                  onClick: () => setDeleteTarget(null),
                }, t('cancel')),
                h('button', {
                  type: 'button',
                  className: 'kg-btn kg-btn-danger-solid',
                  disabled: deleting,
                  onClick: () => { void handleConfirmDelete() },
                }, deleting ? t('deleting') : t('confirmDelete')),
              ),
            ),
          )
          : null,
        toast ? h('div', { className: 'kg-toast', role: 'status' }, toast) : null,
      )
    }

    function GalleryIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
        h('rect', { x: 2, y: 2, width: 5, height: 5, rx: 1.2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 9, y: 2, width: 5, height: 5, rx: 1.2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 2, y: 9, width: 5, height: 5, rx: 1.2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 9, y: 9, width: 5, height: 5, rx: 1.2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
      )
    }

    return {
      inject: ['slots', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        const connection = ctx.get('connection')
        if (connection === undefined) throw new Error('kira-gallery: the Client connection service is unavailable')
        ctx.effect(() => ctx.locale.register(NS, { en, zh: en, vi }), 'kira-gallery: dictionaries')
        const t = ctx.locale.bind(NS)
        const currentSessionId = () => {
          const sessions = ctx.get('sessions')
          if (sessions === undefined) return undefined
          const list = sessions.list.getSnapshot()
          const retained = Object.values(list.byId).find(row => (row.retainedBy.mainView ?? 0) > 0)
          if (retained !== undefined) return retained.id
          return list.ids.length === 1 ? list.ids[0] : undefined
        }
        const env = { connection, currentSessionId }
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'kira-gallery',
          locale: NS,
        }, props => h(GalleryContext.Provider, { value: env }, h(MediaGallery, props))))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'kira-gallery',
          order: 11,
          locale: NS,
          label: () => t('panel'),
        }, GalleryIcon))
      },
    }
  },
})

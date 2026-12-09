window.__ModuleLoader__.load({
  id: '@deepseek-ai/dsh-kira-image',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'kira-image'

    const en = {
      'panel': 'Image studio',
      'title': 'Image studio',
      'subtitle': 'Create a picture with the Kira AI image API and save it into your workspace.',
      'prompt': 'Prompt',
      'promptPlaceholder': 'A cyberpunk city in the rain, neon reflections, cinematic lighting',
      'model': 'Model',
      'ratio': 'Aspect ratio',
      'reference': 'Reference images',
      'referenceHint': 'Optional: restyle an existing picture (image-to-image).',
      'addReference': 'Add image',
      'remove': 'Remove',
      'generate': 'Generate',
      'generating': 'Generating…',
      'ready': 'KIRA_API_KEY is configured.',
      'notReady': 'No KIRA_API_KEY is configured. Add one on the Models page, then retry.',
      'failed': 'Image generation failed',
      'emptyPrompt': 'Enter a prompt first.',
      'saved': 'Saved to {path}',
      'result': 'Result',
      'noResult': 'Generated images appear here.',
      'outputHint': 'Images are written to {directory} in the workspace.',
      'cancel': 'Cancel',
      'cancelled': 'Cancelled.',
    }

    const vi = {
      'panel': 'Tạo ảnh',
      'title': 'Tạo ảnh',
      'subtitle': 'Tạo hình ảnh bằng Kira AI và lưu vào workspace.',
      'prompt': 'Mô tả',
      'promptPlaceholder': 'Thành phố cyberpunk dưới mưa, ánh đèn neon phản chiếu, ánh sáng điện ảnh',
      'model': 'Mô hình',
      'ratio': 'Tỉ lệ khung hình',
      'reference': 'Ảnh tham chiếu',
      'referenceHint': 'Tùy chọn: biến đổi phong cách một ảnh có sẵn (image-to-image).',
      'addReference': 'Thêm ảnh',
      'remove': 'Xóa',
      'generate': 'Tạo ảnh',
      'generating': 'Đang tạo…',
      'ready': 'Đã có KIRA_API_KEY.',
      'notReady': 'Chưa có KIRA_API_KEY. Hãy thêm key ở trang Models rồi thử lại.',
      'failed': 'Tạo ảnh thất bại',
      'emptyPrompt': 'Hãy nhập mô tả trước.',
      'saved': 'Đã lưu vào {path}',
      'result': 'Kết quả',
      'noResult': 'Ảnh tạo xong sẽ hiện ở đây.',
      'outputHint': 'Ảnh được lưu vào {directory} trong workspace.',
      'cancel': 'Hủy',
      'cancelled': 'Đã hủy.',
    }

    const CSS_TEXT = `
.ki-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.ki-content{width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px;box-sizing:border-box;display:flex;flex-direction:column;gap:20px}
.ki-heading{display:flex;flex-direction:column;gap:4px}
.ki-heading h1{margin:0;font-size:20px;line-height:28px;font-weight:500}
.ki-heading h2{margin:0;font-size:16px;line-height:24px;font-weight:500}
.ki-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.ki-card{display:flex;flex-direction:column;gap:16px;padding:20px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.ki-field{display:flex;flex-direction:column;gap:6px}
.ki-field label{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.ki-field small{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.ki-textarea,.ki-select{width:100%;box-sizing:border-box;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.ki-textarea{min-height:96px;resize:vertical}
.ki-textarea:focus,.ki-select:focus{border-color:var(--dsw-alias-brand-primary,#247bbf);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 25%,transparent)}
.ki-row{display:flex;flex-wrap:wrap;gap:12px}
.ki-row .ki-field{flex:1 1 200px}
.ki-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.ki-primary{height:32px;padding:0 14px;border:none;border-radius:8px;background:var(--dsw-alias-brand-primary,#247bbf);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:13px;cursor:pointer}
.ki-primary:disabled{opacity:.55;cursor:default}
.ki-secondary{height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
.ki-status{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.ki-error{color:var(--dsw-alias-label-danger,#d33);font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.ki-refs{display:flex;flex-wrap:wrap;gap:10px}
.ki-ref{position:relative;width:96px;height:96px;border-radius:8px;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.ki-ref img{width:100%;height:100%;object-fit:cover;display:block}
.ki-ref button{position:absolute;top:2px;right:2px;width:20px;height:20px;border:none;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:12px;line-height:1;cursor:pointer}
.ki-result{display:flex;flex-direction:column;gap:8px}
.ki-result img{max-width:100%;max-height:480px;border-radius:8px;border:0.5px solid var(--dsw-alias-border-l2);align-self:flex-start}
.ki-empty{padding:32px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px}
`

    /**
     * One RPC call to the Host half over the private connection channel.
     * @param connection the Client connection service.
     * @param method the channel method name.
     * @param payload the JSON payload.
     * @param signal cancellation owned by the caller.
     * @returns the Host's resolved value.
     */
    async function callHost(connection, method, payload, signal) {
      const result = await connection.rpc.call('/kira-image', method, payload, signal)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    }

    /**
     * Read one picked file as base64 without its data URL prefix.
     * @param file the picked image file.
     * @returns the base64 payload and a preview URL.
     */
    function readImageFile(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => { reject(reader.error ?? new Error('Could not read the image.')) }
        reader.onload = () => {
          const text = String(reader.result ?? '')
          const comma = text.indexOf(',')
          resolve({ name: file.name, base64: comma === -1 ? text : text.slice(comma + 1), preview: text })
        }
        reader.readAsDataURL(file)
      })
    }

    /**
     * Browser URL of one saved workspace file through the authenticated file route.
     * @param path absolute path in the Host filesystem.
     * @returns the document-relative image URL.
     */
    function fileUrl(path) {
      return new URL(`api/file?path=${encodeURIComponent(path)}`, document.baseURI).href
    }

    const StudioContext = React.createContext(null)

    /**
     * The image studio page: form on top, generated result below.
     * @param props slot props carrying the locale seat.
     * @returns the page element tree.
     */
    function ImageStudio({ t }) {
      const { connection, currentSessionId } = React.useContext(StudioContext)
      const [prompt, setPrompt] = React.useState('')
      const [model, setModel] = React.useState('kira-3.0-image')
      const [ratio, setRatio] = React.useState('1:1')
      const [references, setReferences] = React.useState([])
      const [info, setInfo] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [result, setResult] = React.useState(null)
      const controller = React.useRef(null)

      React.useEffect(() => {
        let live = true
        const abort = new AbortController()
        callHost(connection, 'status', { sessionId: currentSessionId() }, abort.signal)
          .then((value) => { if (live) setInfo(value) })
          .catch(() => { if (live) setInfo({ ready: false }) })
        return () => { live = false; abort.abort() }
      }, [connection, currentSessionId])

      React.useEffect(() => () => { controller.current?.abort() }, [])

      const modelOptions = Array.isArray(info?.modelOptions) && info.modelOptions.length > 0
        ? info.modelOptions
        : (info?.models ?? ['kira-3.0-image', 'kira-2.5-image', 'kira-2.0-image']).map(id => ({ id, name: id }))
      const ratios = info?.aspectRatios ?? ['1:1', '16:9', '9:16', '4:3', '3:4']

      const addReferences = async (event) => {
        const files = [...(event.target.files ?? [])]
        event.target.value = ''
        try {
          const read = await Promise.all(files.map(readImageFile))
          setReferences(current => [...current, ...read].slice(0, 4))
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : String(failure))
        }
      }

      const generate = async () => {
        if (prompt.trim() === '') { setError(t('emptyPrompt')); return }
        const abort = new AbortController()
        controller.current = abort
        setBusy(true)
        setError(null)
        try {
          const value = await callHost(connection, 'generate', {
            sessionId: currentSessionId(),
            prompt,
            model,
            aspectRatio: ratio,
            ...references.length === 0 ? {} : { referenceImages: references.map(reference => reference.base64) },
          }, abort.signal)
          setResult(value)
        } catch (failure) {
          setError(abort.signal.aborted ? t('cancelled') : `${t('failed')}: ${failure instanceof Error ? failure.message : String(failure)}`)
        } finally {
          controller.current = null
          setBusy(false)
        }
      }

      return h('div', { className: 'ki-page' },
        h('style', null, CSS_TEXT),
        h('div', { className: 'ki-content' },
          h('div', { className: 'ki-heading' },
            h('h1', null, t('title')),
            h('p', null, t('subtitle'))),
          h('div', { className: 'ki-card' },
            h('div', { className: 'ki-field' },
              h('label', { htmlFor: 'ki-prompt' }, t('prompt')),
              h('textarea', {
                id: 'ki-prompt', className: 'ki-textarea', value: prompt, disabled: busy,
                placeholder: t('promptPlaceholder'),
                onChange: event => setPrompt(event.target.value),
              })),
            h('div', { className: 'ki-row' },
              h('div', { className: 'ki-field' },
                h('label', { htmlFor: 'ki-model' }, t('model')),
                h('select', {
                  id: 'ki-model', className: 'ki-select', value: model, disabled: busy,
                  onChange: event => setModel(event.target.value),
                }, modelOptions.map(entry => h('option', { key: entry.id, value: entry.id },
                  entry.name && entry.name !== entry.id ? `${entry.name} (${entry.id})` : entry.id)))),
              h('div', { className: 'ki-field' },
                h('label', { htmlFor: 'ki-ratio' }, t('ratio')),
                h('select', {
                  id: 'ki-ratio', className: 'ki-select', value: ratio, disabled: busy,
                  onChange: event => setRatio(event.target.value),
                }, ratios.map(entry => h('option', { key: entry, value: entry }, entry))))),
            h('div', { className: 'ki-field' },
              h('label', null, t('reference')),
              h('div', { className: 'ki-refs' },
                references.map((reference, index) => h('div', { className: 'ki-ref', key: `${reference.name}-${index}` },
                  h('img', { src: reference.preview, alt: reference.name }),
                  h('button', {
                    type: 'button', title: t('remove'), 'aria-label': t('remove'), disabled: busy,
                    onClick: () => { setReferences(current => current.filter((_entry, position) => position !== index)) },
                  }, '×'))),
                h('label', { className: 'ki-secondary', style: { display: 'inline-flex', alignItems: 'center', cursor: busy ? 'default' : 'pointer' } },
                  t('addReference'),
                  h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', multiple: true, disabled: busy, hidden: true, onChange: addReferences }))),
              h('small', null, t('referenceHint'))),
            h('div', { className: 'ki-actions' },
              h('button', { type: 'button', className: 'ki-primary', disabled: busy || info?.ready === false, onClick: generate },
                busy ? t('generating') : t('generate')),
              busy ? h('button', { type: 'button', className: 'ki-secondary', onClick: () => { controller.current?.abort() } }, t('cancel')) : null,
              h('span', { className: 'ki-status' },
                info === null
                  ? ''
                  : info.ready === false
                    ? t('notReady')
                    : `${t('ready')} ${t('outputHint', { directory: info.cwd === undefined ? (info.outputDirectory ?? 'kira-images') : `${info.cwd}/${info.outputDirectory ?? 'kira-images'}` })}`)),
            error === null ? null : h('div', { className: 'ki-error', role: 'alert' }, error)),
          h('div', { className: 'ki-result' },
            h('div', { className: 'ki-heading' }, h('h2', null, t('result'))),
            result === null
              ? h('div', { className: 'ki-empty' }, t('noResult'))
              : h(React.Fragment, null,
                h('img', { src: fileUrl(result.path), alt: result.prompt ?? 'Generated image' }),
                h('span', { className: 'ki-status' },
                  `${t('saved', { path: result.path })}${result.width === undefined ? '' : ` · ${result.width}×${result.height}`} · ${result.model}`)))))
    }

    /** Decorative gallery glyph for the sidebar panel row. */
    function StudioIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
        h('path', { d: 'M2 3.5h12v9H2z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('circle', { cx: 5.5, cy: 6.5, r: 1.1, fill: 'currentColor' }),
        h('path', { d: 'M2.6 11.6 6 8.4l2.2 2.1 2.4-2.6 2.8 3.3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round' }))
    }

    return {
      inject: ['slots', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        const connection = ctx.get('connection')
        if (connection === undefined) throw new Error('kira-image: the Client connection service is unavailable')
        ctx.effect(() => ctx.locale.register(NS, { en, vi }), 'kira-image: dictionaries')
        const t = ctx.locale.bind(NS)
        // A global panel has no Session prop, so the page saves into the Session the
        // user is looking at: the one the main view retains, else the only open one.
        // Read at gesture time, not at render time, so switching Sessions needs no remount.
        const currentSessionId = () => {
          const sessions = ctx.get('sessions')
          if (sessions === undefined) return undefined
          const list = sessions.list.getSnapshot()
          const retained = Object.values(list.byId).find(row => (row.retainedBy.mainView ?? 0) > 0)
          if (retained !== undefined) return retained.id
          return list.ids.length === 1 ? list.ids[0] : undefined
        }
        const studio = { connection, currentSessionId }
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'kira-image',
          locale: NS,
        }, props => h(StudioContext.Provider, { value: studio }, h(ImageStudio, props))))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'kira-image',
          order: 12,
          locale: NS,
          label: () => t('panel'),
        }, StudioIcon))
      },
    }
  },
})

window.__ModuleLoader__.load({
  id: '@deepseek-ai/dsh-kira-tts',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'kira-tts'

    const en = {
      'panel': 'Voice studio',
      'title': 'Kira Voices',
      'subtitle': 'Convert text into natural, high-quality speech with Kira AI and save it into your workspace.',
      'input': 'Text content',
      'inputPlaceholder': 'Enter the text you want to convert into speech…',
      'model': 'AI model',
      'voice': 'Voice',
      'voiceList': 'Available voices',
      'generate': 'Generate speech',
      'generating': 'Generating…',
      'ready': 'KIRA_API_KEY is configured.',
      'notReady': 'No KIRA_API_KEY is configured. Add one on the Models page, then retry.',
      'failed': 'Speech generation failed',
      'emptyInput': 'Enter text to synthesize first.',
      'saved': 'Saved to {path}',
      'result': 'Result',
      'noResult': 'Generated speech audio appears here.',
      'outputHint': 'Audio files are written to {directory} in the workspace.',
      'download': 'Download audio',
      'cancel': 'Cancel',
      'cancelled': 'Cancelled.',
      'chars': '{count}/{max} characters',
    }

    const vi = {
      'panel': 'Tạo giọng đọc',
      'title': 'Tạo giọng đọc Kira AI',
      'subtitle': 'Chuyển đổi văn bản thành giọng nói tự nhiên chất lượng cao bằng Kira AI và lưu vào workspace.',
      'input': 'Nội dung văn bản',
      'inputPlaceholder': 'Nhập nội dung văn bản bạn muốn chuyển đổi thành giọng nói tại đây…',
      'model': 'Mô hình AI',
      'voice': 'Giọng đọc',
      'voiceList': 'Danh sách giọng đọc',
      'generate': 'Tạo giọng đọc ngay',
      'generating': 'Đang tạo giọng đọc…',
      'ready': 'Đã có KIRA_API_KEY.',
      'notReady': 'Chưa có KIRA_API_KEY. Hãy thêm key ở trang Mô hình rồi thử lại.',
      'failed': 'Tạo giọng đọc thất bại',
      'emptyInput': 'Hãy nhập nội dung văn bản trước.',
      'saved': 'Đã lưu vào {path}',
      'result': 'Kết quả',
      'noResult': 'File giọng đọc tạo xong sẽ hiện ở đây.',
      'outputHint': 'File âm thanh được lưu vào {directory} trong workspace.',
      'download': 'Tải audio về',
      'cancel': 'Hủy',
      'cancelled': 'Đã hủy.',
      'chars': '{count}/{max} ký tự',
    }

    const FALLBACK_VOICES = [
      { name: 'Kore', descVi: 'Mạnh mẽ', descEn: 'Powerful' },
      { name: 'Aoede', descVi: 'Thoải mái', descEn: 'Relaxed' },
      { name: 'Fenrir', descVi: 'Sôi nổi', descEn: 'Energetic' },
      { name: 'Puck', descVi: 'Tự tin', descEn: 'Confident' },
      { name: 'Charon', descVi: 'Thông tin', descEn: 'Informative' },
    ]

    const CSS_TEXT = `
.kt-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.kt-content{width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px;box-sizing:border-box;display:flex;flex-direction:column;gap:20px}
.kt-heading{display:flex;flex-direction:column;gap:4px}
.kt-heading h1{margin:0;font-size:20px;line-height:28px;font-weight:500}
.kt-heading h2{margin:0;font-size:16px;line-height:24px;font-weight:500}
.kt-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.kt-card{display:flex;flex-direction:column;gap:16px;padding:20px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.kt-field{display:flex;flex-direction:column;gap:6px}
.kt-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.kt-field label{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.kt-field small{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.kt-textarea,.kt-select{width:100%;box-sizing:border-box;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.kt-textarea{min-height:112px;resize:vertical}
.kt-textarea:focus,.kt-select:focus{border-color:var(--dsw-alias-brand-primary,#247bbf);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 25%,transparent)}
.kt-row{display:flex;flex-wrap:wrap;gap:12px}
.kt-row .kt-field{flex:1 1 220px}
.kt-voices{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;max-height:200px;overflow:auto;padding:2px}
.kt-voice-btn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;font:inherit;font-size:12px;transition:border-color .15s,background .15s}
.kt-voice-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary,#247bbf)}
.kt-voice-btn[data-active="true"]{border-color:var(--dsw-alias-brand-primary,#247bbf);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 12%,var(--dsw-alias-bg-base))}
.kt-voice-name{font-weight:600;font-size:13px}
.kt-voice-desc{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.kt-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.kt-primary{height:32px;padding:0 14px;border:none;border-radius:8px;background:var(--dsw-alias-brand-primary,#247bbf);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.kt-primary:disabled{opacity:.55;cursor:default}
.kt-secondary{height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.kt-status{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.kt-error{color:var(--dsw-alias-label-danger,#d33);font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.kt-result{display:flex;flex-direction:column;gap:10px}
.kt-player-card{display:flex;flex-direction:column;gap:12px;padding:16px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.kt-player-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.kt-player-row audio{flex:1 1 260px;height:40px}
.kt-quote{padding:10px 12px;border-radius:8px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l2);font-size:13px;color:var(--dsw-alias-label-secondary);font-style:italic;white-space:pre-wrap}
.kt-empty{padding:32px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px}
`

    async function callHost(connection, method, payload, signal) {
      const result = await connection.rpc.call('/kira-tts', method, payload, signal)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    }

    function fileUrl(path) {
      return new URL(`api/file?path=${encodeURIComponent(path)}`, document.baseURI).href
    }

    const StudioContext = React.createContext(null)

    function VoiceStudio({ t }) {
      const { connection, currentSessionId, isVietnamese } = React.useContext(StudioContext)
      const [input, setInput] = React.useState('')
      const [model, setModel] = React.useState('kira-3.0-flash-tts')
      const [voice, setVoice] = React.useState('Kore')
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
        : (info?.models ?? ['kira-3.0-flash-tts', 'kira-2.0-flash-tts']).map(id => ({ id, name: id }))
      const voices = Array.isArray(info?.voices) && info.voices.length > 0 ? info.voices : FALLBACK_VOICES
      const maxChars = typeof info?.maxChars === 'number' ? info.maxChars : 4000
      const useVi = isVietnamese()

      const generate = async () => {
        if (input.trim() === '') { setError(t('emptyInput')); return }
        const abort = new AbortController()
        controller.current = abort
        setBusy(true)
        setError(null)
        try {
          const value = await callHost(connection, 'generate', {
            sessionId: currentSessionId(),
            input,
            model,
            voice,
          }, abort.signal)
          setResult(value)
        } catch (failure) {
          setError(abort.signal.aborted ? t('cancelled') : `${t('failed')}: ${failure instanceof Error ? failure.message : String(failure)}`)
        } finally {
          controller.current = null
          setBusy(false)
        }
      }

      return h('div', { className: 'kt-page' },
        h('style', null, CSS_TEXT),
        h('div', { className: 'kt-content' },
          h('div', { className: 'kt-heading' },
            h('h1', null, t('title')),
            h('p', null, t('subtitle'))),
          h('div', { className: 'kt-card' },
            h('div', { className: 'kt-field' },
              h('div', { className: 'kt-field-head' },
                h('label', { htmlFor: 'kt-input' }, t('input')),
                h('small', null, t('chars', { count: input.length, max: maxChars }))),
              h('textarea', {
                id: 'kt-input', className: 'kt-textarea', value: input, disabled: busy, maxLength: maxChars,
                placeholder: t('inputPlaceholder'),
                onChange: event => setInput(event.target.value),
              })),
            h('div', { className: 'kt-row' },
              h('div', { className: 'kt-field' },
                h('label', { htmlFor: 'kt-model' }, t('model')),
                h('select', {
                  id: 'kt-model', className: 'kt-select', value: model, disabled: busy,
                  onChange: event => setModel(event.target.value),
                }, modelOptions.map(entry => h('option', { key: entry.id, value: entry.id },
                  entry.name && entry.name !== entry.id ? `${entry.name} (${entry.id})` : entry.id)))),
              h('div', { className: 'kt-field' },
                h('label', { htmlFor: 'kt-voice' }, t('voice')),
                h('select', {
                  id: 'kt-voice', className: 'kt-select', value: voice, disabled: busy,
                  onChange: event => setVoice(event.target.value),
                }, voices.map(entry => h('option', { key: entry.name, value: entry.name },
                  `${entry.name} (${useVi ? entry.descVi : entry.descEn})`))))),
            h('div', { className: 'kt-field' },
              h('label', null, t('voiceList')),
              h('div', { className: 'kt-voices' },
                voices.map(entry => h('button', {
                  key: entry.name,
                  type: 'button',
                  className: 'kt-voice-btn',
                  'data-active': entry.name === voice ? 'true' : 'false',
                  disabled: busy,
                  onClick: () => setVoice(entry.name),
                },
                h('span', { className: 'kt-voice-name' }, entry.name),
                h('span', { className: 'kt-voice-desc' }, useVi ? entry.descVi : entry.descEn))))),
            h('div', { className: 'kt-actions' },
              h('button', { type: 'button', className: 'kt-primary', disabled: busy || info?.ready === false, onClick: generate },
                busy ? t('generating') : t('generate')),
              busy ? h('button', { type: 'button', className: 'kt-secondary', onClick: () => { controller.current?.abort() } }, t('cancel')) : null,
              h('span', { className: 'kt-status' },
                info === null
                  ? ''
                  : info.ready === false
                    ? t('notReady')
                    : `${t('ready')} ${t('outputHint', { directory: info.cwd === undefined ? (info.outputDirectory ?? 'kira-voices') : `${info.cwd}/${info.outputDirectory ?? 'kira-voices'}` })}`)),
            error === null ? null : h('div', { className: 'kt-error', role: 'alert' }, error)),
          h('div', { className: 'kt-result' },
            h('div', { className: 'kt-heading' }, h('h2', null, t('result'))),
            result === null
              ? h('div', { className: 'kt-empty' }, t('noResult'))
              : h('div', { className: 'kt-player-card' },
                h('div', { className: 'kt-quote' }, result.input),
                h('div', { className: 'kt-player-row' },
                  h('audio', { controls: true, src: fileUrl(result.path) }),
                  h('a', { className: 'kt-primary', href: fileUrl(result.path), download: result.path.split('/').pop() ?? 'kira-voice.wav' }, t('download'))),
                h('span', { className: 'kt-status' },
                  `${t('saved', { path: result.path })} · ${result.voice} · ${result.model}`)))))
    }

    /** Decorative speaker glyph for the sidebar panel row. */
    function VoiceIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
        h('path', { d: 'M2.5 6h2.6L8.5 3v10l-3.4-3H2.5z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round' }),
        h('path', { d: 'M11 5.6a3.4 3.4 0 0 1 0 4.8M12.9 3.9a5.8 5.8 0 0 1 0 8.2', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }))
    }

    return {
      inject: ['slots', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        const connection = ctx.get('connection')
        if (connection === undefined) throw new Error('kira-tts: the Client connection service is unavailable')
        ctx.effect(() => ctx.locale.register(NS, { en, vi }), 'kira-tts: dictionaries')
        const t = ctx.locale.bind(NS)
        const isVietnamese = () => String(ctx.locale.current ?? 'vi').toLowerCase().startsWith('vi')
        const currentSessionId = () => {
          const sessions = ctx.get('sessions')
          if (sessions === undefined) return undefined
          const list = sessions.list.getSnapshot()
          const retained = Object.values(list.byId).find(row => (row.retainedBy.mainView ?? 0) > 0)
          if (retained !== undefined) return retained.id
          return list.ids.length === 1 ? list.ids[0] : undefined
        }
        const studio = { connection, currentSessionId, isVietnamese }
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'kira-tts',
          locale: NS,
        }, props => h(StudioContext.Provider, { value: studio }, h(VoiceStudio, props))))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'kira-tts',
          order: 13,
          locale: NS,
          label: () => t('panel'),
        }, VoiceIcon))
      },
    }
  },
})

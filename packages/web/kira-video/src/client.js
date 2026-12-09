window.__ModuleLoader__.load({
  id: '@deepseek-ai/dsh-kira-video',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'kira-video'

    const en = {
      'panel': 'Video studio',
      'title': 'Kira AI video studio',
      'subtitle': 'Generate cinematic videos from text or reference images with Kira AI and save them into your workspace.',
      'suggestions': 'Prompt ideas',
      'sug1Title': 'Nature landscape',
      'sug1Prompt': 'A lush green valley at sunset, soft mist drifting between mountain peaks, slow wide drone flycam shot, cinematic',
      'sug2Title': '3D Pixar animation',
      'sug2Prompt': 'A cute little rabbit eating a carrot in a glowing fairytale forest, 3D Pixar animation style, ultra detailed',
      'sug3Title': 'Cyberpunk city',
      'sug3Prompt': 'Futuristic cyberpunk street glowing with purple and cyan neon lights, light rain reflecting on wet pavement, cinematic',
      'sug4Title': 'Water droplet macro',
      'sug4Prompt': 'Close-up of a water droplet falling onto a still surface, creating slow artistic ripples, macro studio lighting',
      'prompt': 'Prompt',
      'promptPlaceholder': 'Describe the video scene, camera motion, lighting, and style…',
      'model': 'AI model',
      'ratio': 'Aspect ratio',
      'duration': 'Duration',
      'resolution': 'Resolution',
      'audio': 'Audio',
      'audioOn': 'With audio',
      'audioOff': 'Silent',
      'reference': 'Reference images',
      'referenceHint': 'Optional: attach reference images for image-to-video generation.',
      'addReference': 'Add image',
      'remove': 'Remove',
      'generate': 'Generate video',
      'generating': 'Generating…',
      'statusInit': 'Submitting video task…',
      'statusProcessing': 'Rendering video frames ({seconds}s elapsed)…',
      'statusDesc': 'AI is rendering your video. Keep this tab open until completion.',
      'ready': 'KIRA_API_KEY is configured.',
      'notReady': 'No KIRA_API_KEY is configured. Add one on the Models page, then retry.',
      'failed': 'Video generation failed',
      'emptyPrompt': 'Enter a video prompt first.',
      'saved': 'Saved to {path}',
      'result': 'Result',
      'noResult': 'Generated videos appear here.',
      'outputHint': 'Videos are written to {directory} in the workspace.',
      'download': 'Download MP4',
      'cancel': 'Cancel',
      'cancelled': 'Cancelled.',
    }

    const vi = {
      'panel': 'Tạo video',
      'title': 'Tạo video với Kira AI',
      'subtitle': 'Dựng chuyển động điện ảnh từ mô tả văn bản hoặc ảnh tham chiếu bằng Kira AI và lưu vào workspace.',
      'suggestions': 'Gợi ý nhanh',
      'sug1Title': 'Phong cảnh thiên nhiên',
      'sug1Prompt': 'Một thung lũng xanh mướt lúc hoàng hôn, sương mù nhẹ lững lờ trôi giữa các dãy núi, góc máy flycam góc rộng bay chậm, cinematic',
      'sug2Title': 'Hoạt hình 3D Pixar',
      'sug2Prompt': 'Một chú thỏ nhỏ dễ thương đang ăn cà rốt trong khu rừng cổ tích lung linh ánh sáng, phong cách hoạt hình 3D Pixar, siêu chi tiết',
      'sug3Title': 'Thành phố Cyberpunk',
      'sug3Prompt': 'Đường phố phong cách cyberpunk tương lai rực rỡ đèn neon màu tím và xanh, mưa rơi nhẹ phản chiếu trên mặt đường ẩm ướt, cinematic',
      'sug4Title': 'Nghệ thuật giọt nước',
      'sug4Prompt': 'Cận cảnh một giọt nước rơi xuống mặt nước phẳng lặng, tạo ra những gợn sóng nghệ thuật lan tỏa chậm rãi, ánh sáng macro nghệ thuật',
      'prompt': 'Mô tả video',
      'promptPlaceholder': 'Mô tả cảnh quay, chuyển động camera, ánh sáng và phong cách video bạn muốn tạo…',
      'model': 'Mô hình AI',
      'ratio': 'Tỉ lệ khung hình',
      'duration': 'Thời lượng',
      'resolution': 'Độ phân giải',
      'audio': 'Âm thanh',
      'audioOn': 'Có âm thanh',
      'audioOff': 'Không tiếng',
      'reference': 'Ảnh tham chiếu',
      'referenceHint': 'Tùy chọn: đính kèm ảnh tham chiếu để tạo video từ ảnh (image-to-video).',
      'addReference': 'Thêm ảnh',
      'remove': 'Xóa',
      'generate': 'Bắt đầu tạo video',
      'generating': 'Đang tạo video…',
      'statusInit': 'Đang khởi tạo tác vụ tạo video…',
      'statusProcessing': 'AI đang dựng các khung hình ({seconds}s)…',
      'statusDesc': 'Quá trình tạo video thường mất 30–120 giây. Vui lòng giữ trang mở cho tới khi hoàn tất.',
      'ready': 'Đã có KIRA_API_KEY.',
      'notReady': 'Chưa có KIRA_API_KEY. Hãy thêm key ở trang Mô hình rồi thử lại.',
      'failed': 'Tạo video thất bại',
      'emptyPrompt': 'Hãy nhập mô tả video trước.',
      'saved': 'Đã lưu vào {path}',
      'result': 'Kết quả',
      'noResult': 'Video tạo xong sẽ hiện ở đây.',
      'outputHint': 'Video được lưu vào {directory} trong workspace.',
      'download': 'Tải video MP4',
      'cancel': 'Hủy',
      'cancelled': 'Đã hủy.',
    }

    const CSS_TEXT = `
.kv-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.kv-content{width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px;box-sizing:border-box;display:flex;flex-direction:column;gap:20px}
.kv-heading{display:flex;flex-direction:column;gap:4px}
.kv-heading h1{margin:0;font-size:20px;line-height:28px;font-weight:500}
.kv-heading h2{margin:0;font-size:16px;line-height:24px;font-weight:500}
.kv-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.kv-suggestions{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.kv-sug-btn{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-l1);color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;font:inherit;transition:border-color .15s}
.kv-sug-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary,#247bbf)}
.kv-sug-title{font-size:13px;font-weight:600}
.kv-sug-desc{font-size:11px;color:var(--dsw-alias-label-tertiary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kv-card{display:flex;flex-direction:column;gap:16px;padding:20px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.kv-field{display:flex;flex-direction:column;gap:6px}
.kv-field label{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.kv-field small{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.kv-textarea,.kv-select{width:100%;box-sizing:border-box;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.kv-textarea{min-height:96px;resize:vertical}
.kv-textarea:focus,.kv-select:focus{border-color:var(--dsw-alias-brand-primary,#247bbf);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 25%,transparent)}
.kv-row{display:flex;flex-wrap:wrap;gap:12px}
.kv-row .kv-field{flex:1 1 150px}
.kv-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.kv-primary{height:32px;padding:0 14px;border:none;border-radius:8px;background:var(--dsw-alias-brand-primary,#247bbf);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.kv-primary:disabled{opacity:.55;cursor:default}
.kv-secondary{height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
.kv-status{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.kv-error{color:var(--dsw-alias-label-danger,#d33);font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.kv-progress-box{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:10px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l2)}
.kv-progress-head{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:500}
.kv-progress-track{height:6px;width:100%;border-radius:999px;background:var(--dsw-alias-border-l2);overflow:hidden}
.kv-progress-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#247bbf);transition:width .4s ease}
.kv-refs{display:flex;flex-wrap:wrap;gap:10px}
.kv-ref{position:relative;width:96px;height:96px;border-radius:8px;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.kv-ref img{width:100%;height:100%;object-fit:cover;display:block}
.kv-ref button{position:absolute;top:2px;right:2px;width:20px;height:20px;border:none;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:12px;line-height:1;cursor:pointer}
.kv-result{display:flex;flex-direction:column;gap:10px}
.kv-video-card{display:flex;flex-direction:column;gap:10px;padding:16px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.kv-video-card video{width:100%;max-height:480px;border-radius:8px;background:#000}
.kv-empty{padding:32px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px}
`

    async function callHost(connection, method, payload, signal) {
      const result = await connection.rpc.call('/kira-video', method, payload, signal)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    }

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

    function fileUrl(path) {
      return new URL(`api/file?path=${encodeURIComponent(path)}`, document.baseURI).href
    }

    function sleep(ms, signal) {
      return new Promise((resolve, reject) => {
        if (signal.aborted) { reject(new Error('Aborted')); return }
        const timer = setTimeout(() => {
          signal.removeEventListener('abort', onAbort)
          resolve()
        }, ms)
        const onAbort = () => {
          clearTimeout(timer)
          reject(new Error('Aborted'))
        }
        signal.addEventListener('abort', onAbort, { once: true })
      })
    }

    const StudioContext = React.createContext(null)

    function VideoStudio({ t }) {
      const { connection, currentSessionId } = React.useContext(StudioContext)
      const [prompt, setPrompt] = React.useState('')
      const [model, setModel] = React.useState('kira-3.0-video')
      const [ratio, setRatio] = React.useState('16:9')
      const [duration, setDuration] = React.useState(6)
      const [resolution, setResolution] = React.useState('720p')
      const [audio, setAudio] = React.useState(true)
      const [references, setReferences] = React.useState([])
      const [info, setInfo] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [progress, setProgress] = React.useState(0)
      const [elapsedSec, setElapsedSec] = React.useState(0)
      const [stage, setStage] = React.useState('idle')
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
        : (info?.models ?? ['kira-3.0-video', 'kira-3.0-video-flash']).map(id => ({ id, name: id }))
      const ratios = info?.aspectRatios ?? ['16:9', '9:16', '1:1', '4:3', '3:4']
      const durations = info?.durations ?? [4, 6, 8, 10]
      const resolutions = info?.resolutions ?? ['480p', '720p', '1080p', '4K']

      const suggestions = [
        { title: t('sug1Title'), prompt: t('sug1Prompt') },
        { title: t('sug2Title'), prompt: t('sug2Prompt') },
        { title: t('sug3Title'), prompt: t('sug3Prompt') },
        { title: t('sug4Title'), prompt: t('sug4Prompt') },
      ]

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
        setStage('init')
        setProgress(5)
        setElapsedSec(0)

        const startedAt = Date.now()
        const tick = setInterval(() => {
          setElapsedSec(Math.floor((Date.now() - startedAt) / 1000))
        }, 1000)

        try {
          const sessionId = currentSessionId()
          const started = await callHost(connection, 'start', {
            sessionId,
            prompt,
            model,
            aspectRatio: ratio,
            durationSeconds: duration,
            resolution,
            audio,
            ...references.length === 0 ? {} : { referenceImages: references.map(ref => ref.base64) },
          }, abort.signal)

          if (started.done) {
            setProgress(100)
            setResult(started)
            return
          }

          setStage('processing')
          setProgress(Math.max(12, Number(started.progress) || 12))
          const deadline = Date.now() + 10 * 60_000
          let current = started
          while (Date.now() < deadline) {
            await sleep(4000, abort.signal)
            const polled = await callHost(connection, 'poll', {
              sessionId,
              id: current.id,
              operationName: current.operationName,
              model: current.model ?? model,
              aspectRatio: current.aspectRatio ?? ratio,
              durationSeconds: current.durationSeconds ?? duration,
              resolution: current.resolution ?? resolution,
              prompt: current.prompt ?? prompt,
            }, abort.signal)
            if (polled.done) {
              setProgress(100)
              setResult(polled)
              return
            }
            const pct = typeof polled.progress === 'number' && polled.progress > 0
              ? Math.min(95, polled.progress)
              : Math.min(92, Math.floor(15 + ((Date.now() - startedAt) / 1000) * 0.8))
            setProgress(pct)
          }
          throw new Error('Video generation timed out after 10 minutes.')
        } catch (failure) {
          setError(abort.signal.aborted ? t('cancelled') : `${t('failed')}: ${failure instanceof Error ? failure.message : String(failure)}`)
        } finally {
          clearInterval(tick)
          controller.current = null
          setBusy(false)
          setStage('idle')
        }
      }

      return h('div', { className: 'kv-page' },
        h('style', null, CSS_TEXT),
        h('div', { className: 'kv-content' },
          h('div', { className: 'kv-heading' },
            h('h1', null, t('title')),
            h('p', null, t('subtitle'))),
          h('div', { className: 'kv-suggestions' },
            suggestions.map((item, idx) => h('button', {
              key: idx,
              type: 'button',
              className: 'kv-sug-btn',
              disabled: busy,
              onClick: () => setPrompt(item.prompt),
            },
            h('span', { className: 'kv-sug-title' }, item.title),
            h('span', { className: 'kv-sug-desc' }, item.prompt)))),
          h('div', { className: 'kv-card' },
            h('div', { className: 'kv-field' },
              h('label', { htmlFor: 'kv-prompt' }, t('prompt')),
              h('textarea', {
                id: 'kv-prompt', className: 'kv-textarea', value: prompt, disabled: busy,
                placeholder: t('promptPlaceholder'),
                onChange: event => setPrompt(event.target.value),
              })),
            h('div', { className: 'kv-row' },
              h('div', { className: 'kv-field' },
                h('label', { htmlFor: 'kv-model' }, t('model')),
                h('select', {
                  id: 'kv-model', className: 'kv-select', value: model, disabled: busy,
                  onChange: event => setModel(event.target.value),
                }, modelOptions.map(entry => h('option', { key: entry.id, value: entry.id },
                  entry.name && entry.name !== entry.id ? `${entry.name} (${entry.id})` : entry.id)))),
              h('div', { className: 'kv-field' },
                h('label', { htmlFor: 'kv-ratio' }, t('ratio')),
                h('select', {
                  id: 'kv-ratio', className: 'kv-select', value: ratio, disabled: busy,
                  onChange: event => setRatio(event.target.value),
                }, ratios.map(entry => h('option', { key: entry, value: entry }, entry)))),
              h('div', { className: 'kv-field' },
                h('label', { htmlFor: 'kv-duration' }, t('duration')),
                h('select', {
                  id: 'kv-duration', className: 'kv-select', value: String(duration), disabled: busy,
                  onChange: event => setDuration(Number(event.target.value)),
                }, durations.map(sec => h('option', { key: sec, value: String(sec) }, `${sec}s`)))),
              h('div', { className: 'kv-field' },
                h('label', { htmlFor: 'kv-resolution' }, t('resolution')),
                h('select', {
                  id: 'kv-resolution', className: 'kv-select', value: resolution, disabled: busy,
                  onChange: event => setResolution(event.target.value),
                }, resolutions.map(res => h('option', { key: res, value: res }, res)))),
              h('div', { className: 'kv-field' },
                h('label', { htmlFor: 'kv-audio' }, t('audio')),
                h('select', {
                  id: 'kv-audio', className: 'kv-select', value: audio ? 'true' : 'false', disabled: busy,
                  onChange: event => setAudio(event.target.value === 'true'),
                },
                h('option', { value: 'true' }, t('audioOn')),
                h('option', { value: 'false' }, t('audioOff'))))),
            h('div', { className: 'kv-field' },
              h('label', null, t('reference')),
              h('div', { className: 'kv-refs' },
                references.map((reference, index) => h('div', { className: 'kv-ref', key: `${reference.name}-${index}` },
                  h('img', { src: reference.preview, alt: reference.name }),
                  h('button', {
                    type: 'button', title: t('remove'), 'aria-label': t('remove'), disabled: busy,
                    onClick: () => { setReferences(current => current.filter((_entry, position) => position !== index)) },
                  }, '×'))),
                h('label', { className: 'kv-secondary', style: { display: 'inline-flex', alignItems: 'center', cursor: busy ? 'default' : 'pointer' } },
                  t('addReference'),
                  h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true, disabled: busy, hidden: true, onChange: addReferences }))),
              h('small', null, t('referenceHint'))),
            busy ? h('div', { className: 'kv-progress-box' },
              h('div', { className: 'kv-progress-head' },
                h('span', null, stage === 'init' ? t('statusInit') : t('statusProcessing', { seconds: elapsedSec })),
                h('span', null, `${progress}%`)),
              h('div', { className: 'kv-progress-track' },
                h('div', { className: 'kv-progress-fill', style: { width: `${progress}%` } })),
              h('span', { className: 'kv-status' }, t('statusDesc'))) : null,
            h('div', { className: 'kv-actions' },
              h('button', { type: 'button', className: 'kv-primary', disabled: busy || info?.ready === false, onClick: generate },
                busy ? t('generating') : t('generate')),
              busy ? h('button', { type: 'button', className: 'kv-secondary', onClick: () => { controller.current?.abort() } }, t('cancel')) : null,
              h('span', { className: 'kv-status' },
                info === null
                  ? ''
                  : info.ready === false
                    ? t('notReady')
                    : `${t('ready')} ${t('outputHint', { directory: info.cwd === undefined ? (info.outputDirectory ?? 'kira-videos') : `${info.cwd}/${info.outputDirectory ?? 'kira-videos'}` })}`)),
            error === null ? null : h('div', { className: 'kv-error', role: 'alert' }, error)),
          h('div', { className: 'kv-result' },
            h('div', { className: 'kv-heading' }, h('h2', null, t('result'))),
            result === null
              ? h('div', { className: 'kv-empty' }, t('noResult'))
              : h('div', { className: 'kv-video-card' },
                h('video', { controls: true, playsInline: true, src: fileUrl(result.path) }),
                h('div', { className: 'kv-actions' },
                  h('a', { className: 'kv-primary', href: fileUrl(result.path), download: result.path.split('/').pop() ?? 'kira-video.mp4' }, t('download')),
                  h('span', { className: 'kv-status' },
                    `${t('saved', { path: result.path })} · ${result.aspectRatio} · ${result.durationSeconds}s · ${result.model}`))))))
    }

    /** Decorative film camera glyph for the sidebar panel row. */
    function VideoIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
        h('rect', { x: 1.8, y: 3.5, width: 8.4, height: 9, rx: 1.5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M10.2 6.5 14.2 4.3v7.4l-4-2.2z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round' }))
    }

    return {
      inject: ['slots', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        const connection = ctx.get('connection')
        if (connection === undefined) throw new Error('kira-video: the Client connection service is unavailable')
        ctx.effect(() => ctx.locale.register(NS, { en, vi }), 'kira-video: dictionaries')
        const t = ctx.locale.bind(NS)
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
          key: 'kira-video',
          locale: NS,
        }, props => h(StudioContext.Provider, { value: studio }, h(VideoStudio, props))))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'kira-video',
          order: 14,
          locale: NS,
          label: () => t('panel'),
        }, VideoIcon))
      },
    }
  },
})

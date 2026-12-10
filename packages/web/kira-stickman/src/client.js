window.__ModuleLoader__.load({
  id: '@deepseek-ai/dsh-kira-stickman',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'kira-stickman'

    const en = {
      'panel': 'Stickman video',
      'title': 'Kira Stickman Video Studio',
      'subtitle': 'Enter a topic → AI writes the multi-scene script, draws stickman illustrations, synthesizes voiceover, edits on timeline, and exports MP4.',
      'existingProjects': 'Recent projects',
      'newProject': 'Create new project…',
      'topic': 'Video topic / idea',
      'topicPlaceholder': 'e.g. 5 morning habits that change your life, or Why procrastination happens…',
      'description': 'Detailed description / script brief (optional)',
      'descriptionPlaceholder': 'Describe key points, storyline, tone (humorous, serious, storytelling), target audience, or CTA you want in the script…',
      'style': 'Visual style',
      'ratio': 'Aspect ratio',
      'sceneCount': 'Scenes',
      'voice': 'Voice',
      'modelsToggle': 'AI model settings',
      'chatModel': 'Script model (Chat)',
      'imageModel': 'Illustration model (Image)',
      'videoModel': 'Motion model (Video)',
      'ttsModel': 'Voiceover model (TTS)',
      'genScript': '1. Generate AI script',
      'generatingScript': 'Writing script…',
      'characterBase': 'Character consistency prompt',
      'saveScript': 'Save edits',
      'savedScript': 'Saved.',
      'genAllImages': '2. Generate all images',
      'genAllAudio': '3. Generate all voiceovers',
      'genAllVideos': '4. Animate all scenes (optional)',
      'exportMp4': '5. Export MP4',
      'subtitles': 'Burn subtitles',
      'cancel': 'Cancel',
      'sceneLabel': 'Scene {n}',
      'imagePrompt': 'Image prompt',
      'motionPrompt': 'Motion prompt',
      'voiceoverText': 'Voiceover narration',
      'genImage': 'Generate image',
      'regenImage': 'Regenerate image',
      'genAudio': 'Generate voice',
      'regenAudio': 'Regenerate voice',
      'genVideo': 'Animate video',
      'regenVideo': 'Re-animate',
      'finalResult': 'Exported MP4 video',
      'downloadMp4': 'Download MP4',
      'ready': 'KIRA_API_KEY is configured.',
      'notReady': 'No KIRA_API_KEY is configured. Add one on the Models page first.',
      'noFfmpeg': 'FFmpeg not found on this machine — install ffmpeg to export final MP4.',
      'emptyTopic': 'Enter a topic first.',
      'cancelled': 'Cancelled.',
      'progressBatch': '{task} ({done}/{total})…',
      'exporting': 'Rendering final MP4 with FFmpeg…',
      'savedPath': 'Saved to {path}',
      'tabScenes': 'Script & assets',
      'tabEditor': 'Timeline editor',
      'edClipSettings': 'Selected clip',
      'edEnabled': 'Include in video',
      'edMoveLeft': 'Move left',
      'edMoveRight': 'Move right',
      'edSpeed': 'Playback speed',
      'edTrimStart': 'Trim start (s)',
      'edTrimDur': 'Custom duration (0 = auto)',
      'edMuteOrig': 'Mute original AI video audio',
      'edTransition': 'Scene transition',
      'edTransType': 'Effect',
      'edTransDur': 'Duration (s)',
      'edSubSettings': 'Subtitle style',
      'edFontSize': 'Font size',
      'edTextColor': 'Text color',
      'edOutlineColor': 'Outline color',
      'edPosition': 'Position',
      'edPosBottom': 'Bottom',
      'edPosCenter': 'Center',
      'edPosTop': 'Top',
      'edWordsPerLine': 'Words/line',
      'edVideoTrack': 'Video / Image track',
      'edAudioTrack': 'Voiceover track',
      'edSaveTimeline': 'Save timeline',
      'edTotalEst': 'Estimated total: {sec}s',
      'edNoMedia': 'No image/video yet — generate in Script & assets tab.',
    }

    const vi = {
      'panel': 'Video người que',
      'title': 'Tạo video người que (KiraVeo)',
      'subtitle': 'Nhập chủ đề → AI tự viết kịch bản phân cảnh, vẽ ảnh người que, đọc lời dẫn TTS, biên tập timeline và xuất MP4 hoàn chỉnh.',
      'existingProjects': 'Dự án đã tạo',
      'newProject': '— Tạo dự án mới —',
      'topic': 'Chủ đề video',
      'topicPlaceholder': 'VD: 5 thói quen buổi sáng thay đổi cuộc đời, hoặc Vì sao con người hay trì hoãn…',
      'description': 'Mô tả chi tiết / Yêu cầu kịch bản (tùy chọn)',
      'descriptionPlaceholder': 'Nhập ý chính, cốt truyện, giọng văn (hài hước, truyền cảm hứng, châm biếm…), đối tượng người xem hoặc lời kêu gọi hành động để AI viết kịch bản sát ý nhất…',
      'style': 'Phong cách',
      'ratio': 'Tỉ lệ khung hình',
      'sceneCount': 'Số phân cảnh',
      'voice': 'Giọng đọc',
      'modelsToggle': 'Cấu hình model AI',
      'chatModel': 'Model viết kịch bản (Chat)',
      'imageModel': 'Model vẽ ảnh (Image)',
      'videoModel': 'Model tạo chuyển động (Video)',
      'ttsModel': 'Model giọng đọc (TTS)',
      'genScript': '1. Tạo kịch bản AI',
      'generatingScript': 'Đang viết kịch bản…',
      'characterBase': 'Mô tả nhân vật nhất quán',
      'saveScript': 'Lưu kịch bản',
      'savedScript': 'Đã lưu dự án.',
      'genAllImages': '2. Tạo tất cả ảnh',
      'genAllAudio': '3. Tạo tất cả giọng đọc',
      'genAllVideos': '4. Tạo video chuyển động (tùy chọn)',
      'exportMp4': '5. Xuất video MP4',
      'subtitles': 'Gắn phụ đề',
      'cancel': 'Hủy',
      'sceneLabel': 'Cảnh {n}',
      'imagePrompt': 'Prompt vẽ ảnh minh họa',
      'motionPrompt': 'Prompt chuyển động',
      'voiceoverText': 'Lời dẫn giọng đọc',
      'genImage': 'Tạo ảnh',
      'regenImage': 'Tạo lại ảnh',
      'genAudio': 'Tạo giọng đọc',
      'regenAudio': 'Đọc lại',
      'genVideo': 'Tạo video AI',
      'regenVideo': 'Tạo lại video',
      'finalResult': 'Video MP4 hoàn chỉnh',
      'downloadMp4': 'Tải video MP4',
      'ready': 'Đã có KIRA_API_KEY.',
      'notReady': 'Chưa có KIRA_API_KEY. Hãy thêm key ở trang Mô hình trước.',
      'noFfmpeg': 'Máy chưa cài FFmpeg — hãy cài ffmpeg (brew install ffmpeg) để xuất MP4.',
      'emptyTopic': 'Hãy nhập chủ đề video trước.',
      'cancelled': 'Đã hủy.',
      'progressBatch': '{task} ({done}/{total})…',
      'exporting': 'Đang render video MP4 bằng FFmpeg…',
      'savedPath': 'Đã lưu tại {path}',
      'tabScenes': '1. Kịch bản & Tài nguyên',
      'tabEditor': '2. Biên tập Timeline (Editor)',
      'edClipSettings': 'Chỉnh sửa clip đang chọn',
      'edEnabled': 'Hiển thị cảnh này trong video',
      'edMoveLeft': '← Sang trái',
      'edMoveRight': 'Sang phải →',
      'edSpeed': 'Tốc độ phát',
      'edTrimStart': 'Cắt đầu (giây)',
      'edTrimDur': 'Thời lượng (0 = tự động)',
      'edMuteOrig': 'Tắt âm thanh gốc của video AI',
      'edTransition': 'Hiệu ứng chuyển cảnh',
      'edTransType': 'Kiểu chuyển cảnh',
      'edTransDur': 'Thời gian chuyển (giây)',
      'edSubSettings': 'Tùy chỉnh phụ đề',
      'edFontSize': 'Cỡ chữ',
      'edTextColor': 'Màu chữ',
      'edOutlineColor': 'Màu viền',
      'edPosition': 'Vị trí',
      'edPosBottom': 'Phía dưới',
      'edPosCenter': 'Chính giữa',
      'edPosTop': 'Phía trên',
      'edWordsPerLine': 'Số từ / dòng',
      'edVideoTrack': 'Track Hình ảnh / Video',
      'edAudioTrack': 'Track Giọng đọc (Audio)',
      'edSaveTimeline': 'Lưu Timeline',
      'edTotalEst': 'Tổng thời lượng dự kiến: {sec}s',
      'edNoMedia': 'Cảnh này chưa có ảnh/video — hãy tạo ở tab Kịch bản & Tài nguyên.',
    }

    const TRANSITION_OPTIONS = [
      { value: 'none', labelVi: 'Không chuyển cảnh', labelEn: 'None' },
      { value: 'fade', labelVi: 'Mờ dần (Fade)', labelEn: 'Fade' },
      { value: 'slideleft', labelVi: 'Trượt trái (Slide Left)', labelEn: 'Slide Left' },
      { value: 'slideright', labelVi: 'Trượt phải (Slide Right)', labelEn: 'Slide Right' },
      { value: 'slideup', labelVi: 'Trượt lên (Slide Up)', labelEn: 'Slide Up' },
      { value: 'slidedown', labelVi: 'Trượt xuống (Slide Down)', labelEn: 'Slide Down' },
      { value: 'zoomin', labelVi: 'Phóng mượt (Smooth Up)', labelEn: 'Smooth Zoom' },
      { value: 'wipeleft', labelVi: 'Gạt ngang (Wipe)', labelEn: 'Wipe Left' },
    ]

    const CSS_TEXT = `
.ks-page{display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.ks-content{width:100%;max-width:calc(1080px + 2 * clamp(20px,4vw,44px));margin:0 auto;padding:24px clamp(20px,4vw,44px) 56px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px}
.ks-top{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.ks-heading{display:flex;flex-direction:column;gap:4px;max-width:680px}
.ks-heading h1{margin:0;font-size:20px;line-height:28px;font-weight:600}
.ks-heading h2{margin:0;font-size:16px;line-height:24px;font-weight:600}
.ks-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.ks-card{display:flex;flex-direction:column;gap:14px;padding:18px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.ks-field{display:flex;flex-direction:column;gap:5px}
.ks-field label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.ks-input,.ks-textarea,.ks-select{width:100%;box-sizing:border-box;padding:7px 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.ks-textarea{min-height:68px;resize:vertical}
.ks-input:focus,.ks-textarea:focus,.ks-select:focus{border-color:var(--dsw-alias-brand-primary,#247bbf);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 25%,transparent)}
.ks-row{display:flex;flex-wrap:wrap;gap:12px}
.ks-row .ks-field{flex:1 1 160px}
.ks-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ks-primary{height:32px;padding:0 14px;border:none;border-radius:8px;background:var(--dsw-alias-brand-primary,#247bbf);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:13px;font-weight:500;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.ks-primary:disabled{opacity:.55;cursor:default}
.ks-accent{height:32px;padding:0 14px;border:none;border-radius:8px;background:#ea580c;color:#fff;font:inherit;font-size:13px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.ks-accent:disabled{opacity:.55;cursor:default}
.ks-secondary{height:32px;padding:0 12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.ks-secondary:disabled{opacity:.5;cursor:default}
.ks-mini{height:26px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;cursor:pointer}
.ks-mini[data-active="true"]{background:#ea580c;border-color:#ea580c;color:#fff}
.ks-status{font-size:12px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.ks-error{color:var(--dsw-alias-label-danger,#d33);font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.ks-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 12%,var(--dsw-alias-bg-l1));border:0.5px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#247bbf) 35%,transparent);font-size:13px}
.ks-tabs{display:inline-flex;gap:4px;padding:4px;border-radius:10px;background:var(--dsw-alias-bg-l1);border:0.5px solid var(--dsw-alias-border-l2);align-self:flex-start}
.ks-tab{height:32px;padding:0 14px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:500;cursor:pointer}
.ks-tab[data-active="true"]{background:#ea580c;color:#fff;font-weight:600}
.ks-scenes{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
.ks-scene{display:flex;flex-direction:column;gap:10px;padding:14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-l1)}
.ks-scene-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ks-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:color-mix(in srgb,#ea580c 16%,transparent);color:#ea580c}
.ks-media-box{display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;min-height:140px;border-radius:8px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l2);overflow:hidden;padding:6px}
.ks-media-box img,.ks-media-box video{max-width:100%;max-height:240px;border-radius:6px;display:block}
.ks-scene audio{width:100%;height:34px}
.ks-final video{width:100%;max-height:520px;border-radius:10px;background:#000}
.ks-check{display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;user-select:none}
.ks-details summary{cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary);user-select:none}
.ks-editor-grid{display:grid;grid-template-columns:minmax(260px,360px) 1fr;gap:16px;align-items:start}
@media (max-width:860px){.ks-editor-grid{grid-template-columns:1fr}}
.ks-stage-wrap{display:flex;flex-direction:column;gap:10px;align-items:center}
.ks-stage{position:relative;width:100%;background:#090b10;border-radius:12px;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l2);display:flex;align-items:center;justify-content:center}
.ks-stage-916{max-width:270px;aspect-ratio:9/16}
.ks-stage-169{aspect-ratio:16/9}
.ks-stage img,.ks-stage video{width:100%;height:100%;object-fit:contain;display:block}
.ks-sub-preview{position:absolute;left:10px;right:10px;text-align:center;font-weight:800;line-height:1.25;pointer-events:none;word-break:break-word;padding:4px 6px}
.ks-inspector{display:flex;flex-direction:column;gap:12px}
.ks-ins-group{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:10px;background:var(--dsw-alias-bg-base);border:0.5px solid var(--dsw-alias-border-l2)}
.ks-ins-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:var(--dsw-alias-label-secondary)}
.ks-timeline-box{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;background:var(--dsw-alias-bg-l1);border:0.5px solid var(--dsw-alias-border-l2)}
.ks-track-label{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);text-transform:uppercase;letter-spacing:.03em}
.ks-track-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px}
.ks-clip{flex:0 0 148px;display:flex;flex-direction:column;gap:5px;padding:8px;border-radius:9px;background:var(--dsw-alias-bg-base);border:1.5px solid var(--dsw-alias-border-l2);cursor:pointer;transition:border-color .15s,opacity .15s}
.ks-clip[data-selected="true"]{border-color:#ea580c;background:color-mix(in srgb,#ea580c 8%,var(--dsw-alias-bg-base))}
.ks-clip[data-enabled="false"]{opacity:.42}
.ks-clip-thumb{width:100%;height:72px;border-radius:6px;background:#0d1017;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ks-clip-thumb img,.ks-clip-thumb video{width:100%;height:100%;object-fit:cover;display:block}
.ks-clip-meta{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600}
.ks-audio-bar{flex:0 0 148px;padding:6px 8px;border-radius:7px;background:color-mix(in srgb,#0ea5e9 14%,var(--dsw-alias-bg-base));border:0.5px solid color-mix(in srgb,#0ea5e9 35%,transparent);font-size:11px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.ks-audio-bar[data-empty="true"]{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l2);opacity:.45}
.ks-color-input{width:42px;height:30px;padding:2px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);cursor:pointer}
`

    function buildDefaultTimeline(project) {
      const existing = project?.timelineConfig
      const existingMap = new Map(
        Array.isArray(existing?.clips) ? existing.clips.map(c => [Number(c.sceneNumber), c]) : [],
      )
      const orderedSceneNumbers = Array.isArray(existing?.clips) && existing.clips.length > 0
        ? existing.clips.map(c => Number(c.sceneNumber))
        : []
      for (const s of (project?.scenes ?? [])) {
        if (!orderedSceneNumbers.includes(s.sceneNumber)) orderedSceneNumbers.push(s.sceneNumber)
      }
      const validSet = new Set((project?.scenes ?? []).map(s => s.sceneNumber))
      const clips = orderedSceneNumbers
        .filter(n => validSet.has(n))
        .map(n => {
          const prev = existingMap.get(n)
          return {
            sceneNumber: n,
            enabled: prev?.enabled !== false,
            speed: Number(prev?.speed) || 1.0,
            trimStart: Number(prev?.trimStart) || 0,
            trimDuration: Number(prev?.trimDuration) || 0,
            muteOriginalAudio: prev?.muteOriginalAudio !== false,
          }
        })
      return {
        clips,
        transition: {
          type: existing?.transition?.type ?? 'none',
          duration: Number(existing?.transition?.duration) || 0.4,
        },
        subtitle: {
          enabled: existing?.subtitle?.enabled !== false,
          fontSize: Number(existing?.subtitle?.fontSize) || 56,
          primaryColor: existing?.subtitle?.primaryColor ?? '#ffffff',
          outlineColor: existing?.subtitle?.outlineColor ?? '#111111',
          position: existing?.subtitle?.position ?? 'bottom',
          wordsPerLine: Number(existing?.subtitle?.wordsPerLine) || 5,
        },
      }
    }

    async function callHost(connection, method, payload, signal) {
      const result = await connection.rpc.call('/kira-stickman', method, payload, signal)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    }

    function fileUrl(filePath, bust = '') {
      const suffix = bust ? `&t=${encodeURIComponent(bust)}` : ''
      return new URL(`api/file?path=${encodeURIComponent(filePath)}${suffix}`, document.baseURI).href
    }

    const StudioContext = React.createContext(null)

    function StickmanStudio({ t }) {
      const { connection, currentSessionId, isVietnamese } = React.useContext(StudioContext)
      const [info, setInfo] = React.useState(null)
      const [topic, setTopic] = React.useState('')
      const [description, setDescription] = React.useState('')
      const [style, setStyle] = React.useState('stickman')
      const [aspectRatio, setAspectRatio] = React.useState('9:16')
      const [sceneCount, setSceneCount] = React.useState(6)
      const [voice, setVoice] = React.useState('Kore')
      const [chatModel, setChatModel] = React.useState('kira-3.5-flash')
      const [imageModel, setImageModel] = React.useState('kira-3.0-image')
      const [videoModel, setVideoModel] = React.useState('kira-3.0-video-flash')
      const [ttsModel, setTtsModel] = React.useState('kira-3.0-flash-tts')

      const [project, setProject] = React.useState(null)
      const [timeline, setTimeline] = React.useState(null)
      const [activeTab, setActiveTab] = React.useState('scenes')
      const [selectedSceneNum, setSelectedSceneNum] = React.useState(null)
      const [busyLabel, setBusyLabel] = React.useState(null)
      const [sceneBusy, setSceneBusy] = React.useState({})
      const [notice, setNotice] = React.useState(null)
      const [error, setError] = React.useState(null)
      const controller = React.useRef(null)

      const applyLoadedProject = React.useCallback((loaded) => {
        setProject(loaded)
        const nextTl = buildDefaultTimeline(loaded)
        setTimeline(nextTl)
        setSelectedSceneNum(prev =>
          nextTl.clips.some(c => c.sceneNumber === prev) ? prev : (nextTl.clips[0]?.sceneNumber ?? null))
      }, [])

      const refreshStatus = React.useCallback(async () => {
        try {
          const value = await callHost(connection, 'status', { sessionId: currentSessionId() })
          setInfo(value)
        } catch {
          setInfo({ ready: false })
        }
      }, [connection, currentSessionId])

      React.useEffect(() => {
        refreshStatus()
        return () => { controller.current?.abort() }
      }, [refreshStatus])

      const useVi = isVietnamese()
      const busy = busyLabel !== null
      const chatModels = info?.chatModels ?? [{ id: 'kira-3.5-flash', name: 'Kira 3.5 Flash' }]
      const imageModels = info?.imageModels ?? [{ id: 'kira-3.0-image', name: 'Kira 3.0 Image' }]
      const videoModels = info?.videoModels ?? [{ id: 'kira-3.0-video-flash', name: 'Kira 3.0 Video Flash' }]
      const ttsModels = info?.ttsModels ?? [{ id: 'kira-3.0-flash-tts', name: 'Kira 3.0 TTS' }]
      const voices = info?.voices ?? [{ name: 'Kore', descVi: 'Mạnh mẽ', descEn: 'Powerful' }]
      const styles = info?.styles ?? [{ id: 'stickman', labelVi: 'Người que tối giản (Stickman)', labelEn: 'Minimalist Stickman' }]
      const projects = info?.projects ?? []

      const handleSelectProject = async (projectId) => {
        if (!projectId) { setProject(null); setTimeline(null); return }
        setError(null)
        try {
          const loaded = await callHost(connection, 'loadProject', { sessionId: currentSessionId(), projectId })
          applyLoadedProject(loaded)
          setTopic(loaded.topic ?? '')
          setDescription(loaded.description ?? '')
          setStyle(loaded.style ?? 'stickman')
          setAspectRatio(loaded.aspectRatio ?? '9:16')
          setVoice(loaded.voice ?? 'Kore')
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        }
      }

      const handleGenerateScript = async () => {
        if (topic.trim() === '') { setError(t('emptyTopic')); return }
        const abort = new AbortController()
        controller.current = abort
        setBusyLabel(t('generatingScript'))
        setError(null)
        setNotice(null)
        try {
          const created = await callHost(connection, 'generateScript', {
            sessionId: currentSessionId(),
            topic,
            description,
            style,
            aspectRatio,
            sceneCount,
            voice,
            chatModel,
            imageModel,
            videoModel,
            ttsModel,
          }, abort.signal)
          applyLoadedProject(created)
          setActiveTab('scenes')
          refreshStatus()
        } catch (err) {
          setError(abort.signal.aborted ? t('cancelled') : (err instanceof Error ? err.message : String(err)))
        } finally {
          controller.current = null
          setBusyLabel(null)
        }
      }

      const updateSceneField = (sceneNumber, field, value) => {
        setProject(prev => {
          if (!prev) return prev
          return {
            ...prev,
            scenes: prev.scenes.map(s => s.sceneNumber === sceneNumber ? { ...s, [field]: value } : s),
          }
        })
      }

      const updateClip = (sceneNumber, patch) => {
        setTimeline(prev => {
          if (!prev) return prev
          return {
            ...prev,
            clips: prev.clips.map(c => c.sceneNumber === sceneNumber ? { ...c, ...patch } : c),
          }
        })
      }

      const moveClip = (sceneNumber, delta) => {
        setTimeline(prev => {
          if (!prev) return prev
          const idx = prev.clips.findIndex(c => c.sceneNumber === sceneNumber)
          const target = idx + delta
          if (idx === -1 || target < 0 || target >= prev.clips.length) return prev
          const next = [...prev.clips]
          const [moved] = next.splice(idx, 1)
          next.splice(target, 0, moved)
          return { ...prev, clips: next }
        })
      }

      const handleSaveProject = async () => {
        if (!project) return
        setError(null)
        try {
          const saved = await callHost(connection, 'saveProject', {
            sessionId: currentSessionId(),
            project: { ...project, timelineConfig: timeline ?? undefined },
          })
          applyLoadedProject(saved)
          setNotice(t('savedScript'))
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        }
      }

      const runSingleScene = async (method, sceneNumber, extra = {}) => {
        if (!project) return
        const key = `${method}:${sceneNumber}`
        setSceneBusy(prev => ({ ...prev, [key]: true }))
        setError(null)
        try {
          await callHost(connection, 'saveProject', {
            sessionId: currentSessionId(),
            project: { ...project, timelineConfig: timeline ?? undefined },
          })
          const updated = await callHost(connection, method, {
            sessionId: currentSessionId(),
            projectId: project.id,
            sceneNumber,
            imageModel,
            ttsModel,
            videoModel,
            voice,
            ...extra,
          })
          applyLoadedProject(updated)
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        } finally {
          setSceneBusy(prev => { const next = { ...prev }; delete next[key]; return next })
        }
      }

      const runBatch = async (method, taskLabel) => {
        if (!project || project.scenes.length === 0) return
        const abort = new AbortController()
        controller.current = abort
        setError(null)
        setNotice(null)
        try {
          await callHost(connection, 'saveProject', {
            sessionId: currentSessionId(),
            project: { ...project, timelineConfig: timeline ?? undefined },
          }, abort.signal)
          const total = project.scenes.length
          for (let i = 0; i < total; i += 1) {
            const s = project.scenes[i]
            setBusyLabel(t('progressBatch', { task: taskLabel, done: i + 1, total }))
            const updated = await callHost(connection, method, {
              sessionId: currentSessionId(),
              projectId: project.id,
              sceneNumber: s.sceneNumber,
              imageModel,
              ttsModel,
              videoModel,
              voice,
            }, abort.signal)
            applyLoadedProject(updated)
          }
        } catch (err) {
          setError(abort.signal.aborted ? t('cancelled') : (err instanceof Error ? err.message : String(err)))
        } finally {
          controller.current = null
          setBusyLabel(null)
        }
      }

      const handleExport = async () => {
        if (!project) return
        const abort = new AbortController()
        controller.current = abort
        setBusyLabel(t('exporting'))
        setError(null)
        setNotice(null)
        try {
          const activeTimeline = timeline ?? buildDefaultTimeline(project)
          await callHost(connection, 'saveProject', {
            sessionId: currentSessionId(),
            project: { ...project, timelineConfig: activeTimeline },
          }, abort.signal)
          const exported = await callHost(connection, 'exportVideo', {
            sessionId: currentSessionId(),
            projectId: project.id,
            timelineConfig: activeTimeline,
          }, abort.signal)
          applyLoadedProject(exported.project)
          setNotice(t('savedPath', { path: exported.path }))
          refreshStatus()
        } catch (err) {
          setError(abort.signal.aborted ? t('cancelled') : (err instanceof Error ? err.message : String(err)))
        } finally {
          controller.current = null
          setBusyLabel(null)
        }
      }

      const sceneMap = new Map((project?.scenes ?? []).map(s => [s.sceneNumber, s]))
      const tl = timeline ?? (project ? buildDefaultTimeline(project) : null)
      const selectedClip = tl?.clips.find(c => c.sceneNumber === selectedSceneNum) ?? tl?.clips[0] ?? null
      const selectedScene = selectedClip ? sceneMap.get(selectedClip.sceneNumber) : null
      const estTotalSec = (tl?.clips ?? []).reduce((sum, c) => {
        if (!c.enabled) return sum
        const sc = sceneMap.get(c.sceneNumber)
        if (!sc) return sum
        const dur = c.trimDuration > 0 ? c.trimDuration : (sc.audioDuration > 0 ? sc.audioDuration + 0.25 : 5 / (c.speed || 1))
        return sum + dur
      }, 0)

      const previewSubWords = selectedScene?.voiceoverText
        ? selectedScene.voiceoverText.trim().split(/\s+/u).slice(0, tl?.subtitle?.wordsPerLine ?? 5).join(' ')
        : ''
      const previewSubStyle = tl ? {
        color: tl.subtitle.primaryColor,
        fontSize: `${Math.max(12, Math.round((tl.subtitle.fontSize || 56) * 0.34))}px`,
        textShadow: `0 2px 4px ${tl.subtitle.outlineColor}, 1px 1px 0 ${tl.subtitle.outlineColor}, -1px -1px 0 ${tl.subtitle.outlineColor}`,
        ...(tl.subtitle.position === 'top'
          ? { top: '14px' }
          : tl.subtitle.position === 'center'
            ? { top: '50%', transform: 'translateY(-50%)' }
            : { bottom: '18px' }),
      } : {}

      return h('div', { className: 'ks-page' },
        h('style', null, CSS_TEXT),
        h('div', { className: 'ks-content' },
          h('div', { className: 'ks-top' },
            h('div', { className: 'ks-heading' },
              h('h1', null, t('title')),
              h('p', null, t('subtitle'))),
            projects.length > 0 ? h('div', { className: 'ks-field', style: { minWidth: 230 } },
              h('label', { htmlFor: 'ks-proj' }, t('existingProjects')),
              h('select', {
                id: 'ks-proj', className: 'ks-select', value: project?.id ?? '', disabled: busy,
                onChange: e => handleSelectProject(e.target.value),
              },
              h('option', { value: '' }, t('newProject')),
              projects.map(p => h('option', { key: p.id, value: p.id }, `${p.topic} (${p.sceneCount} cảnh)`)))) : null),

          h('div', { className: 'ks-card' },
            h('div', { className: 'ks-field' },
              h('label', { htmlFor: 'ks-topic' }, t('topic')),
              h('input', {
                id: 'ks-topic', className: 'ks-input', type: 'text', value: topic, disabled: busy,
                placeholder: t('topicPlaceholder'),
                onChange: e => setTopic(e.target.value),
              })),
            h('div', { className: 'ks-field' },
              h('label', { htmlFor: 'ks-desc' }, t('description')),
              h('textarea', {
                id: 'ks-desc', className: 'ks-textarea', value: description, disabled: busy,
                placeholder: t('descriptionPlaceholder'),
                onChange: e => setDescription(e.target.value),
              })),
            h('div', { className: 'ks-row' },
              h('div', { className: 'ks-field' },
                h('label', { htmlFor: 'ks-style' }, t('style')),
                h('select', { id: 'ks-style', className: 'ks-select', value: style, disabled: busy, onChange: e => setStyle(e.target.value) },
                  styles.map(s => h('option', { key: s.id, value: s.id }, useVi ? s.labelVi : s.labelEn)))),
              h('div', { className: 'ks-field' },
                h('label', { htmlFor: 'ks-ratio' }, t('ratio')),
                h('select', { id: 'ks-ratio', className: 'ks-select', value: aspectRatio, disabled: busy, onChange: e => setAspectRatio(e.target.value) },
                  h('option', { value: '9:16' }, '9:16 (Shorts / TikTok)'),
                  h('option', { value: '16:9' }, '16:9 (YouTube)'))),
              h('div', { className: 'ks-field' },
                h('label', { htmlFor: 'ks-count' }, t('sceneCount')),
                h('input', {
                  id: 'ks-count', className: 'ks-input', type: 'number', min: 2, max: 20, value: sceneCount, disabled: busy,
                  onChange: e => setSceneCount(Number(e.target.value)),
                })),
              h('div', { className: 'ks-field' },
                h('label', { htmlFor: 'ks-voice' }, t('voice')),
                h('select', { id: 'ks-voice', className: 'ks-select', value: voice, disabled: busy, onChange: e => setVoice(e.target.value) },
                  voices.map(v => h('option', { key: v.name, value: v.name }, `${v.name} (${useVi ? v.descVi : v.descEn})`))))),
            h('details', { className: 'ks-details' },
              h('summary', null, t('modelsToggle')),
              h('div', { className: 'ks-row', style: { marginTop: 10 } },
                h('div', { className: 'ks-field' },
                  h('label', null, t('chatModel')),
                  h('select', { className: 'ks-select', value: chatModel, disabled: busy, onChange: e => setChatModel(e.target.value) },
                    chatModels.map(m => h('option', { key: m.id, value: m.id }, `${m.name} (${m.id})`)))),
                h('div', { className: 'ks-field' },
                  h('label', null, t('imageModel')),
                  h('select', { className: 'ks-select', value: imageModel, disabled: busy, onChange: e => setImageModel(e.target.value) },
                    imageModels.map(m => h('option', { key: m.id, value: m.id }, `${m.name} (${m.id})`)))),
                h('div', { className: 'ks-field' },
                  h('label', null, t('videoModel')),
                  h('select', { className: 'ks-select', value: videoModel, disabled: busy, onChange: e => setVideoModel(e.target.value) },
                    videoModels.map(m => h('option', { key: m.id, value: m.id }, `${m.name} (${m.id})`)))),
                h('div', { className: 'ks-field' },
                  h('label', null, t('ttsModel')),
                  h('select', { className: 'ks-select', value: ttsModel, disabled: busy, onChange: e => setTtsModel(e.target.value) },
                    ttsModels.map(m => h('option', { key: m.id, value: m.id }, `${m.name} (${m.id})`)))))),
            h('div', { className: 'ks-actions' },
              h('button', { type: 'button', className: 'ks-accent', disabled: busy || info?.ready === false, onClick: handleGenerateScript },
                t('genScript')),
              h('span', { className: 'ks-status' },
                info === null ? '' : info.ready === false ? t('notReady') : (info.ffmpegReady === false ? `${t('ready')} ${t('noFfmpeg')}` : t('ready'))))),

          busy ? h('div', { className: 'ks-banner' },
            h('span', null, busyLabel),
            h('button', { type: 'button', className: 'ks-secondary', onClick: () => controller.current?.abort() }, t('cancel'))) : null,
          error ? h('div', { className: 'ks-error', role: 'alert' }, error) : null,
          notice ? h('div', { className: 'ks-status' }, notice) : null,

          project && tl ? h(React.Fragment, null,
            h('div', { className: 'ks-tabs' },
              h('button', { type: 'button', className: 'ks-tab', 'data-active': activeTab === 'scenes' ? 'true' : 'false', onClick: () => setActiveTab('scenes') }, t('tabScenes')),
              h('button', { type: 'button', className: 'ks-tab', 'data-active': activeTab === 'editor' ? 'true' : 'false', onClick: () => setActiveTab('editor') }, t('tabEditor'))),

            project.finalVideoPath ? h('div', { className: 'ks-card ks-final' },
              h('div', { className: 'ks-heading' }, h('h2', null, t('finalResult'))),
              h('video', { controls: true, playsInline: true, src: fileUrl(project.finalVideoPath, project.updatedAt) }),
              h('div', { className: 'ks-actions' },
                h('a', { className: 'ks-primary', href: fileUrl(project.finalVideoPath), download: `${project.id}.mp4` }, t('downloadMp4')),
                h('span', { className: 'ks-status' }, t('savedPath', { path: project.finalVideoPath })))) : null,

            activeTab === 'scenes' ? h(React.Fragment, null,
              h('div', { className: 'ks-card' },
                h('div', { className: 'ks-field' },
                  h('label', null, t('characterBase')),
                  h('textarea', {
                    className: 'ks-textarea', value: project.characterBasePrompt ?? '', disabled: busy,
                    onChange: e => setProject(prev => prev ? { ...prev, characterBasePrompt: e.target.value } : prev),
                  })),
                h('div', { className: 'ks-actions' },
                  h('button', { type: 'button', className: 'ks-secondary', disabled: busy, onClick: handleSaveProject }, t('saveScript')),
                  h('button', { type: 'button', className: 'ks-primary', disabled: busy, onClick: () => runBatch('generateSceneImage', t('genAllImages')) }, t('genAllImages')),
                  h('button', { type: 'button', className: 'ks-primary', disabled: busy, onClick: () => runBatch('generateSceneAudio', t('genAllAudio')) }, t('genAllAudio')),
                  h('button', { type: 'button', className: 'ks-secondary', disabled: busy, onClick: () => runBatch('generateSceneVideo', t('genAllVideos')) }, t('genAllVideos')),
                  h('button', { type: 'button', className: 'ks-accent', disabled: busy || info?.ffmpegReady === false, onClick: handleExport }, t('exportMp4')))),

              h('div', { className: 'ks-scenes' },
                project.scenes.map(scene => {
                  const imgBusy = Boolean(sceneBusy[`generateSceneImage:${scene.sceneNumber}`])
                  const audBusy = Boolean(sceneBusy[`generateSceneAudio:${scene.sceneNumber}`])
                  const vidBusy = Boolean(sceneBusy[`generateSceneVideo:${scene.sceneNumber}`])
                  const anyBusy = busy || imgBusy || audBusy || vidBusy
                  return h('div', { key: scene.sceneNumber, className: 'ks-scene' },
                    h('div', { className: 'ks-scene-head' },
                      h('span', { className: 'ks-badge' }, t('sceneLabel', { n: scene.sceneNumber })),
                      scene.audioDuration > 0 ? h('span', { className: 'ks-status' }, `${scene.audioDuration}s`) : null),
                    h('div', { className: 'ks-media-box' },
                      scene.videoPath
                        ? h('video', { controls: true, playsInline: true, src: fileUrl(scene.videoPath, project.updatedAt) })
                        : scene.imagePath
                          ? h('img', { src: fileUrl(scene.imagePath, project.updatedAt), alt: `Scene ${scene.sceneNumber}` })
                          : h('span', { className: 'ks-status' }, '—')),
                    scene.audioPath ? h('audio', { controls: true, src: fileUrl(scene.audioPath, project.updatedAt) }) : null,
                    h('div', { className: 'ks-field' },
                      h('label', null, t('voiceoverText')),
                      h('textarea', {
                        className: 'ks-textarea', value: scene.voiceoverText ?? '', disabled: anyBusy,
                        onChange: e => updateSceneField(scene.sceneNumber, 'voiceoverText', e.target.value),
                      })),
                    h('div', { className: 'ks-field' },
                      h('label', null, t('imagePrompt')),
                      h('textarea', {
                        className: 'ks-textarea', value: scene.imagePrompt ?? '', disabled: anyBusy,
                        onChange: e => updateSceneField(scene.sceneNumber, 'imagePrompt', e.target.value),
                      })),
                    h('div', { className: 'ks-field' },
                      h('label', null, t('motionPrompt')),
                      h('input', {
                        className: 'ks-input', type: 'text', value: scene.motionPrompt ?? '', disabled: anyBusy,
                        onChange: e => updateSceneField(scene.sceneNumber, 'motionPrompt', e.target.value),
                      })),
                    h('div', { className: 'ks-actions' },
                      h('button', { type: 'button', className: 'ks-secondary', disabled: anyBusy, onClick: () => runSingleScene('generateSceneImage', scene.sceneNumber) },
                        imgBusy ? '…' : (scene.imagePath ? t('regenImage') : t('genImage'))),
                      h('button', { type: 'button', className: 'ks-secondary', disabled: anyBusy, onClick: () => runSingleScene('generateSceneAudio', scene.sceneNumber) },
                        audBusy ? '…' : (scene.audioPath ? t('regenAudio') : t('genAudio'))),
                      h('button', { type: 'button', className: 'ks-secondary', disabled: anyBusy, onClick: () => runSingleScene('generateSceneVideo', scene.sceneNumber) },
                        vidBusy ? '…' : (scene.videoPath ? t('regenVideo') : t('genVideo')))))
                })))
              : h(React.Fragment, null,
                h('div', { className: 'ks-card' },
                  h('div', { className: 'ks-editor-grid' },
                    h('div', { className: 'ks-stage-wrap' },
                      h('div', { className: `ks-stage ${project.aspectRatio === '16:9' ? 'ks-stage-169' : 'ks-stage-916'}` },
                        selectedScene?.videoPath
                          ? h('video', { key: selectedScene.videoPath, controls: true, playsInline: true, src: fileUrl(selectedScene.videoPath, project.updatedAt) })
                          : selectedScene?.imagePath
                            ? h('img', { src: fileUrl(selectedScene.imagePath, project.updatedAt), alt: `Scene ${selectedScene.sceneNumber}` })
                            : h('span', { className: 'ks-status', style: { padding: 16, textAlign: 'center' } }, t('edNoMedia')),
                        tl.subtitle.enabled && previewSubWords
                          ? h('div', { className: 'ks-sub-preview', style: previewSubStyle }, previewSubWords)
                          : null),
                      selectedScene?.audioPath ? h('audio', { controls: true, style: { width: '100%', height: 34 }, src: fileUrl(selectedScene.audioPath, project.updatedAt) }) : null,
                      h('span', { className: 'ks-status' }, t('edTotalEst', { sec: estTotalSec.toFixed(1) }))),

                    h('div', { className: 'ks-inspector' },
                      selectedClip ? h('div', { className: 'ks-ins-group' },
                        h('div', { className: 'ks-scene-head' },
                          h('span', { className: 'ks-ins-title' }, `${t('edClipSettings')} · ${t('sceneLabel', { n: selectedClip.sceneNumber })}`),
                          h('div', { className: 'ks-actions', style: { gap: 6 } },
                            h('button', { type: 'button', className: 'ks-mini', disabled: busy, onClick: () => moveClip(selectedClip.sceneNumber, -1) }, t('edMoveLeft')),
                            h('button', { type: 'button', className: 'ks-mini', disabled: busy, onClick: () => moveClip(selectedClip.sceneNumber, 1) }, t('edMoveRight')))),
                        h('label', { className: 'ks-check' },
                          h('input', { type: 'checkbox', checked: selectedClip.enabled, disabled: busy, onChange: e => updateClip(selectedClip.sceneNumber, { enabled: e.target.checked }) }),
                          t('edEnabled')),
                        h('div', { className: 'ks-field' },
                          h('label', null, `${t('edSpeed')}: ${selectedClip.speed.toFixed(2)}x`),
                          h('div', { className: 'ks-actions', style: { gap: 6 } },
                            h('input', {
                              type: 'range', min: 0.5, max: 2.0, step: 0.05, value: selectedClip.speed, disabled: busy, style: { flex: 1 },
                              onChange: e => updateClip(selectedClip.sceneNumber, { speed: Number(e.target.value) }),
                            }),
                            [0.75, 1.0, 1.25, 1.5].map(v => h('button', {
                              key: v, type: 'button', className: 'ks-mini', 'data-active': Math.abs(selectedClip.speed - v) < 0.01 ? 'true' : 'false',
                              disabled: busy, onClick: () => updateClip(selectedClip.sceneNumber, { speed: v }),
                            }, `${v}x`)))),
                        h('div', { className: 'ks-row' },
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edTrimStart')),
                            h('input', {
                              className: 'ks-input', type: 'number', min: 0, max: 30, step: 0.1, value: selectedClip.trimStart, disabled: busy,
                              onChange: e => updateClip(selectedClip.sceneNumber, { trimStart: Math.max(0, Number(e.target.value) || 0) }),
                            })),
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edTrimDur')),
                            h('input', {
                              className: 'ks-input', type: 'number', min: 0, max: 60, step: 0.5, value: selectedClip.trimDuration, disabled: busy,
                              onChange: e => updateClip(selectedClip.sceneNumber, { trimDuration: Math.max(0, Number(e.target.value) || 0) }),
                            }))),
                        h('label', { className: 'ks-check' },
                          h('input', { type: 'checkbox', checked: selectedClip.muteOriginalAudio, disabled: busy, onChange: e => updateClip(selectedClip.sceneNumber, { muteOriginalAudio: e.target.checked }) }),
                          t('edMuteOrig'))) : null,

                      h('div', { className: 'ks-ins-group' },
                        h('span', { className: 'ks-ins-title' }, t('edTransition')),
                        h('div', { className: 'ks-row' },
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edTransType')),
                            h('select', {
                              className: 'ks-select', value: tl.transition.type, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, transition: { ...prev.transition, type: e.target.value } } : prev),
                            }, TRANSITION_OPTIONS.map(opt => h('option', { key: opt.value, value: opt.value }, useVi ? opt.labelVi : opt.labelEn)))),
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edTransDur')),
                            h('input', {
                              className: 'ks-input', type: 'number', min: 0.2, max: 1.0, step: 0.1, value: tl.transition.duration, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, transition: { ...prev.transition, duration: Math.min(1, Math.max(0.2, Number(e.target.value) || 0.4)) } } : prev),
                            })))),

                      h('div', { className: 'ks-ins-group' },
                        h('span', { className: 'ks-ins-title' }, t('edSubSettings')),
                        h('label', { className: 'ks-check' },
                          h('input', {
                            type: 'checkbox', checked: tl.subtitle.enabled, disabled: busy,
                            onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, enabled: e.target.checked } } : prev),
                          }),
                          t('subtitles')),
                        h('div', { className: 'ks-row' },
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edFontSize')),
                            h('input', {
                              className: 'ks-input', type: 'number', min: 28, max: 88, value: tl.subtitle.fontSize, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, fontSize: Number(e.target.value) || 56 } } : prev),
                            })),
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edPosition')),
                            h('select', {
                              className: 'ks-select', value: tl.subtitle.position, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, position: e.target.value } } : prev),
                            },
                            h('option', { value: 'bottom' }, t('edPosBottom')),
                            h('option', { value: 'center' }, t('edPosCenter')),
                            h('option', { value: 'top' }, t('edPosTop')))),
                          h('div', { className: 'ks-field' },
                            h('label', null, t('edWordsPerLine')),
                            h('input', {
                              className: 'ks-input', type: 'number', min: 2, max: 10, value: tl.subtitle.wordsPerLine, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, wordsPerLine: Number(e.target.value) || 5 } } : prev),
                            })),
                          h('div', { className: 'ks-field', style: { flex: '0 0 auto' } },
                            h('label', null, t('edTextColor')),
                            h('input', {
                              className: 'ks-color-input', type: 'color', value: tl.subtitle.primaryColor, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, primaryColor: e.target.value } } : prev),
                            })),
                          h('div', { className: 'ks-field', style: { flex: '0 0 auto' } },
                            h('label', null, t('edOutlineColor')),
                            h('input', {
                              className: 'ks-color-input', type: 'color', value: tl.subtitle.outlineColor, disabled: busy,
                              onChange: e => setTimeline(prev => prev ? { ...prev, subtitle: { ...prev.subtitle, outlineColor: e.target.value } } : prev),
                            }))))))),

                h('div', { className: 'ks-timeline-box' },
                  h('span', { className: 'ks-track-label' }, t('edVideoTrack')),
                  h('div', { className: 'ks-track-strip' },
                    tl.clips.map(clip => {
                      const sc = sceneMap.get(clip.sceneNumber)
                      const dur = clip.trimDuration > 0 ? clip.trimDuration : (sc?.audioDuration > 0 ? sc.audioDuration : 5)
                      return h('div', {
                        key: clip.sceneNumber,
                        className: 'ks-clip',
                        'data-selected': selectedClip?.sceneNumber === clip.sceneNumber ? 'true' : 'false',
                        'data-enabled': clip.enabled ? 'true' : 'false',
                        onClick: () => setSelectedSceneNum(clip.sceneNumber),
                      },
                      h('div', { className: 'ks-clip-thumb' },
                        sc?.imagePath
                          ? h('img', { src: fileUrl(sc.imagePath, project.updatedAt), alt: `Scene ${clip.sceneNumber}` })
                          : (sc?.videoPath ? 'MP4' : '—')),
                      h('div', { className: 'ks-clip-meta' },
                        h('span', null, t('sceneLabel', { n: clip.sceneNumber })),
                        h('span', { className: 'ks-status' }, `${clip.speed.toFixed(1)}x · ${dur.toFixed(1)}s`)))
                    })),
                  h('span', { className: 'ks-track-label' }, t('edAudioTrack')),
                  h('div', { className: 'ks-track-strip' },
                    tl.clips.map(clip => {
                      const sc = sceneMap.get(clip.sceneNumber)
                      return h('div', {
                        key: `a-${clip.sceneNumber}`,
                        className: 'ks-audio-bar',
                        'data-empty': sc?.audioPath ? 'false' : 'true',
                        onClick: () => setSelectedSceneNum(clip.sceneNumber),
                      }, sc?.audioPath ? `🎙 ${sc.voiceoverText || t('sceneLabel', { n: clip.sceneNumber })}` : `— ${t('sceneLabel', { n: clip.sceneNumber })}`)
                    })),
                  h('div', { className: 'ks-actions' },
                    h('button', { type: 'button', className: 'ks-secondary', disabled: busy, onClick: handleSaveProject }, t('edSaveTimeline')),
                    h('button', { type: 'button', className: 'ks-accent', disabled: busy || info?.ffmpegReady === false, onClick: handleExport }, t('exportMp4')))))) : null))
    }

    /** Stickman glyph for the sidebar panel row. */
    function StickmanIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true },
        h('circle', { cx: 8, cy: 3.3, r: 1.8, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M8 5.2v4.6M4.8 7.5 8 6.4l3.2 1.1M8 9.8l-2.3 3.7M8 9.8l2.3 3.7', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    return {
      inject: ['slots', 'locale', 'connection', 'sessions'],
      apply(ctx) {
        const connection = ctx.get('connection')
        if (connection === undefined) throw new Error('kira-stickman: the Client connection service is unavailable')
        ctx.effect(() => ctx.locale.register(NS, { en, vi }), 'kira-stickman: dictionaries')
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
          key: 'kira-stickman',
          locale: NS,
        }, props => h(StudioContext.Provider, { value: studio }, h(StickmanStudio, props))))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'kira-stickman',
          order: 15,
          locale: NS,
          label: () => t('panel'),
        }, StickmanIcon))
      },
    }
  },
})

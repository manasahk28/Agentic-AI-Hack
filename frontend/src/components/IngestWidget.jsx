import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Loader, CheckCircle, AlertCircle, Upload, Mic, Video } from 'lucide-react'
import toast from 'react-hot-toast'
import { ingestText, transcribeAudio } from '../lib/api'

const EXAMPLE_TRANSCRIPT = `Customer Success team session notes from Enterprise client:

"Our team is struggling with the onboarding process. New users frequently get lost when trying to connect their first data source. 
We've had at least 5 requests this month asking for clearer instructions. The current flow is confusing - there are too many 
steps and the UI doesn't clearly indicate what to do next.

Additionally, users want better search capabilities when looking through historical data. The current search is too basic and 
doesn't support filtering by date range or tags. Search results aren't always relevant either.

One more issue: our executives want to collaborate on dashboards but there's no real-time collaboration feature. Everyone has 
to export and re-import, which is very manual. This is blocking several deals in the enterprise segment."`;

export default function IngestWidget({ onNewInsights = () => { } }) {
  const [sourceType, setSourceType] = useState('transcript')
  const [mode, setMode] = useState('text') // 'text', 'audio', 'video'
  const [text, setText] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [success, setSuccess] = useState(false)
  const [results, setResults] = useState([])

  const characterCount = text.length
  const MIN_CHARS = 50
  const isValid = mode === 'text' ? characterCount >= MIN_CHARS : !!selectedFile

  const sourceTypeOptions = [
    { id: 'transcript', label: 'Transcript' },
    { id: 'ticket', label: 'Ticket' },
    { id: 'survey', label: 'Survey' },
  ]

  const modes = [
    { id: 'text', label: '📝 Paste Text', icon: null },
    { id: 'audio', label: '🎙️ Upload Audio', icon: Mic },
    { id: 'video', label: '🎬 Upload Video', icon: Video },
  ]

  const audioFormats = ['mp3', 'wav', 'm4a', 'ogg', 'webm', 'mpga']
  const videoFormats = ['mp4', 'webm', 'mpeg']
  const acceptedFormats = mode === 'audio' ? audioFormats : videoFormats

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const fileExt = file.name.split('.').pop().toLowerCase()
    const fileSizeMb = file.size / (1024 * 1024)

    // Validate format
    if (!acceptedFormats.includes(fileExt)) {
      toast.error(`Unsupported format: .${fileExt}. Try: ${acceptedFormats.join(', ')}`)
      return
    }

    // Validate size (25MB limit)
    if (fileSizeMb > 25) {
      toast.error(`File too large: ${fileSizeMb.toFixed(1)}MB. Max: 25MB`)
      return
    }

    setSelectedFile(file)
    toast.success(`✓ Selected ${file.name}`)
  }

  const handleTranscribeAndExtract = async () => {
    if (!selectedFile) {
      toast.error('No file selected')
      return
    }

    setTranscribing(true)
    setLoading(false)
    
    try {
      // Step 1: Transcribe with Whisper
      toast.loading('🎙️ Transcribing with Whisper AI...')
      console.log('[Transcribe] Starting transcription...')
      
      const transcribeResponse = await transcribeAudio(selectedFile)
      const transcribedText = transcribeResponse.transcript
      
      console.log('[Transcribe] Got transcript:', transcribedText.substring(0, 100))
      setTranscript(transcribedText)
      setTranscribing(false)

      // Step 2: Extract insights
      toast.loading('✓ Transcribed! Now extracting insights...')
      setLoading(true)
      console.log('[Extract] Starting extraction...')

      const ingestResponse = await ingestText(transcribedText, 'transcript')
      console.log('[Extract] Got response:', ingestResponse)
      
      setResults(ingestResponse.insights || [])
      setSuccess(true)

      // Call parent callback to refresh dashboard (await it if async)
      console.log('[Callback] Calling onNewInsights...')
      if (onNewInsights) {
        await onNewInsights()
      }
      console.log('[Callback] onNewInsights completed')

      // Show success toast
      const insightCount = (ingestResponse.insights || []).length
      toast.success(`✓ Audio transcribed & ${insightCount} insights extracted!`)

      // Reset form
      setSelectedFile(null)
      setText('')
      setTranscript('')

      // Reset success state after 2s
      setTimeout(() => setSuccess(false), 2000)
      
    } catch (error) {
      console.error('[ERROR] Transcription/extraction failed:', error)
      
      // Extract the most specific error message
      let errorMsg = 'Transcription failed'
      
      if (error.message) {
        errorMsg = error.message
      } else if (error.response?.data?.detail) {
        errorMsg = error.response.data.detail
      } else if (error.response?.statusText) {
        errorMsg = error.response.statusText
      }
      
      console.error('[ERROR] Full error details:', {
        status: error.response?.status,
        message: errorMsg,
        data: error.response?.data,
        fullError: error
      })
      
      toast.error(`[Error] ${errorMsg}`)
      setSuccess(false)
      
    } finally {
      console.log('[Finally] Cleaning up state...')
      setTranscribing(false)
      setLoading(false)
      console.log('[Finally] Done')
    }
  }

  const handleExtract = async () => {
    if (!isValid) {
      toast.error(`Minimum ${MIN_CHARS} characters required`)
      return
    }

    setLoading(true)
    try {
      console.log('[Extract] Starting text extraction...')
      const response = await ingestText(text, sourceType)
      console.log('[Extract] Got response:', response)
      
      setResults(response.insights || [])
      setSuccess(true)
      setText('')

      // Call parent callback to refresh dashboard (await if async)
      console.log('[Callback] Calling onNewInsights...')
      if (onNewInsights) {
        await onNewInsights()
      }
      console.log('[Callback] onNewInsights completed')

      // Show success toast
      const insightCount = (response.insights || []).length
      toast.success(`✓ Extracted ${insightCount} insights`)

      // Reset success state after 1.5s
      setTimeout(() => setSuccess(false), 1500)
      
    } catch (error) {
      console.error('[ERROR] Extraction failed:', error)
      toast.error('Failed to extract insights. Please try again.')
      setSuccess(false)
      
    } finally {
      console.log('[Finally] Cleaning up extraction...')
      setLoading(false)
      console.log('[Finally] Done')
    }
  }

  const handleLoadExample = () => {
    setText(EXAMPLE_TRANSCRIPT)
  }

  return (
    <motion.div
      className="h-full flex flex-col gap-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >

      <div className="sticky top-16 z-10 space-y-4 pb-4 border-b border-border">
        <h2 className="text-lg font-bold text-text-primary">Extract Insights</h2>

        {/* Mode Selector */}
        <div className="flex gap-2 flex-wrap">
          {modes.map((m) => (
            <motion.button
              key={m.id}
              onClick={() => {
                setMode(m.id)
                setSelectedFile(null)
                setText('')
                setTranscript('')
              }}
              className={`
                px-3 py-1.5 text-xs font-medium rounded-full transition-all
                ${mode === m.id
                  ? 'bg-indigo-500 text-white'
                  : 'bg-bg-primary border border-border text-text-muted hover:border-accent'
                }
              `}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {m.label}
            </motion.button>
          ))}
        </div>

        {/* Source Type Selector (Text mode only) */}
        {mode === 'text' && (
          <div className="flex gap-2">
            {sourceTypeOptions.map((opt) => (
              <motion.button
                key={opt.id}
                onClick={() => setSourceType(opt.id)}
                className={`
                  px-3 py-1 text-xs font-medium rounded-full transition-all
                  ${sourceType === opt.id
                    ? 'bg-indigo-500 text-white'
                    : 'bg-bg-primary border border-border text-text-muted hover:border-accent'
                  }
                `}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>
        )}

        {/* Text Mode */}
        {mode === 'text' && (
          <>
            {/* Textarea */}
            <div className="relative">
              <textarea
                id="ingest-text"
                name="ingest-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste customer transcript, ticket, or survey response..."
                className={`
                  w-full min-h-32 p-3 rounded-lg
                  bg-bg-primary border
                  text-text-primary text-sm
                  resize-none focus:outline-none
                  transition-all
                  ${isValid
                    ? 'border-accent'
                    : characterCount > 0
                      ? 'border-yellow-500/50'
                      : 'border-border'
                  }
                  focus:ring-2 focus:ring-indigo-500/20
                `}
                disabled={loading || success}
              />

              {/* Character Counter */}
              <div className="absolute bottom-2 right-2 text-xs text-text-muted">
                {characterCount}/{MIN_CHARS}
              </div>
            </div>

            {/* Extract Button */}
            <motion.button
              onClick={handleExtract}
              disabled={!isValid || loading || success}
              className={`
                w-full py-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2
                transition-all
                ${success
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : isValid && !loading
                    ? 'bg-indigo-500 text-white hover:bg-indigo-600 active:scale-95'
                    : 'bg-bg-elevated text-text-muted opacity-50 cursor-not-allowed'
                }
              `}
              whileHover={isValid && !loading && !success ? { scale: 1.02 } : {}}
              whileTap={isValid && !loading && !success ? { scale: 0.98 } : {}}
            >
              {success ? (
                <>
                  <CheckCircle size={18} />
                  <span>Done!</span>
                </>
              ) : loading ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    <Loader size={18} />
                  </motion.div>
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Send size={18} />
                  <span>Extract Insights</span>
                </>
              )}
            </motion.button>

            {/* Load Example Button */}
            <button
              onClick={handleLoadExample}
              disabled={loading || success}
              className="w-full py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 
                         border border-indigo-200 rounded hover:border-indigo-300 
                         transition-all disabled:opacity-50"
            >
              Load Example
            </button>
          </>
        )}

        {/* Audio/Video Mode */}
        {(mode === 'audio' || mode === 'video') && (
          <>
            {/* File Upload Area */}
            <div>
              <input
                type="file"
                id="file-upload"
                onChange={handleFileUpload}
                accept={acceptedFormats.map((f) => `.${f}`).join(',')}
                className="hidden"
                disabled={transcribing || loading}
              />
              <label
                htmlFor="file-upload"
                className="flex items-center justify-center w-full min-h-40 p-6 border-2 border-dashed border-indigo-300 rounded-xl 
                           bg-indigo-50 hover:bg-indigo-100 transition-all cursor-pointer
                           disabled:opacity-50"
              >
                <div className="text-center">
                  {mode === 'audio' ? (
                    <Mic size={32} className="text-indigo-600 mx-auto mb-3" />
                  ) : (
                    <Video size={32} className="text-indigo-600 mx-auto mb-3" />
                  )}
                  <p className="text-sm font-medium text-text-primary mb-1">
                    Drop your {mode} file here or click to browse
                  </p>
                  <p className="text-xs text-text-muted mb-2">
                    Formats: {acceptedFormats.join(', ')}
                  </p>
                  <p className="text-xs text-indigo-600 font-semibold">
                    Max 25MB — Groq Whisper limit
                  </p>
                </div>
              </label>
            </div>

            {/* Selected File Display */}
            {selectedFile && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-bg-primary border border-indigo-200 rounded-lg"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle size={18} className="text-green-500" />
                  <span className="text-sm font-medium text-text-primary">
                    {selectedFile.name}
                  </span>
                  <span className="text-xs text-text-muted ml-auto">
                    {(selectedFile.size / (1024 * 1024)).toFixed(1)}MB
                  </span>
                </div>

                {/* Transcribe Button */}
                <motion.button
                  onClick={handleTranscribeAndExtract}
                  disabled={transcribing || loading}
                  className={`
                    w-full py-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2
                    transition-all
                    ${success
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : (transcribing || loading)
                        ? 'bg-indigo-500/50 text-white cursor-not-allowed'
                        : 'bg-indigo-500 text-white hover:bg-indigo-600 active:scale-95'
                    }
                  `}
                  whileHover={(transcribing || loading || success) ? {} : { scale: 1.02 }}
                  whileTap={(transcribing || loading || success) ? {} : { scale: 0.98 }}
                >
                  {success ? (
                    <>
                      <CheckCircle size={18} />
                      <span>Done!</span>
                    </>
                  ) : transcribing || loading ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        <Loader size={18} />
                      </motion.div>
                      <span>{transcribing ? 'Transcribing...' : 'Extracting...'}</span>
                    </>
                  ) : (
                    <>
                      <Upload size={18} />
                      <span>Transcribe & Extract</span>
                    </>
                  )}
                </motion.button>
              </motion.div>
            )}

            {/* Transcript Display */}
            {transcript && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <p className="text-xs text-text-muted font-semibold">📄 Transcript</p>
                <textarea
                  value={transcript}
                  readOnly
                  className="w-full min-h-24 p-3 rounded-lg bg-green-50 border-2 border-green-300 
                             text-text-primary text-sm resize-none focus:outline-none"
                />
              </motion.div>
            )}
          </>
        )}
      </div>

      {/* Results Preview */}
      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            className="flex-1 overflow-y-auto space-y-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <p className="text-xs text-text-muted font-semibold">Latest Insights ({results.length})</p>

            {results.slice(0, 3).map((insight, idx) => (
              <motion.div
                key={idx}
                className="p-3 bg-bg-primary border border-border/50 rounded-lg text-xs space-y-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                {/* Theme Pill */}
                {insight.theme && (
                  <span className="inline-block px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded text-xs font-medium">
                    {insight.theme}
                  </span>
                )}

                {/* Pain Point */}
                <p className="text-text-primary font-medium leading-tight">
                  {insight.pain_point || 'No title'}
                </p>

                {/* Severity + Segment */}
                <div className="flex items-center gap-2 text-text-muted">
                  {insight.severity && (
                    <div className="flex items-center gap-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor:
                            insight.severity >= 4
                              ? '#EF4444'
                              : insight.severity >= 3
                                ? '#EAB308'
                                : insight.severity >= 2
                                  ? '#84CC16'
                                  : '#22C55E',
                        }}
                      />
                      <span>Severity {insight.severity}</span>
                    </div>
                  )}
                  {insight.segment && (
                    <span className="px-1.5 py-0.5 bg-bg-elevated rounded text-xs capitalize">
                      {insight.segment}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


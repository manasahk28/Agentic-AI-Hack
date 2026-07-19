import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Send, Loader, MessageCircle, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import { queryInsights } from '../lib/api'

const SUGGESTED_QUERIES = [
  'What are the top pain points in onboarding?',
  'Which segment is most affected by search issues?',
  'Show me critical feedback about data export',
]

export default function QueryBar() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [answer, setAnswer] = useState(null)
  const [showResults, setShowResults] = useState(false)

  const handleSubmit = async () => {
    if (!input.trim()) {
      toast.error('Please enter a question')
      return
    }

    setLoading(true)
    try {
      const response = await queryInsights(input)
      setAnswer({
        query: input,
        answer: response.answer || '',
        sources: response.sources || [],
        timestamp: new Date(),
      })
      setShowResults(true)
      setInput('')
    } catch (error) {
      console.error('Query error:', error)
      toast.error('Failed to answer question. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestedClick = (query) => {
    setInput(query)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleClearResults = () => {
    setShowResults(false)
    setAnswer(null)
  }

  return (
    <motion.div
      className="w-full space-y-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* Search Bar */}
      <div
        className={`
          relative rounded-lg border
          transition-all duration-300
          ${
            loading
              ? 'border-indigo-500 shadow-lg shadow-indigo-500/20'
              : showResults
                ? 'border-gray-200'
                : 'border-gray-200 hover:border-indigo-300'
          }
        `}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <Search size={18} className="text-text-muted flex-shrink-0" />
          <input
            id="query-input"
            name="query-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your customer insights..."
            className="flex-1 bg-transparent text-text-primary placeholder-text-muted text-sm outline-none"
            disabled={loading}
          />
          <motion.button
            onClick={handleSubmit}
            disabled={!input.trim() || loading}
            className={`
              p-2 rounded-lg transition-all flex-shrink-0
              ${
                input.trim() && !loading
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                  : 'bg-gray-100 text-text-muted opacity-50 cursor-not-allowed'
              }
            `}
            whileHover={input.trim() && !loading ? { scale: 1.05 } : {}}
            whileTap={input.trim() && !loading ? { scale: 0.95 } : {}}
          >
            {loading ? (
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
                <Loader size={18} />
              </motion.div>
            ) : (
              <Send size={18} />
            )}
          </motion.button>
        </div>
      </div>

      {/* Suggested Queries */}
      <AnimatePresence>
        {!showResults && input === '' && (
          <motion.div
            className="flex flex-wrap gap-2"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {SUGGESTED_QUERIES.map((query, idx) => (
              <motion.button
                key={idx}
                onClick={() => handleSuggestedClick(query)}
                className="px-3 py-1 text-sm text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-full hover:border-indigo-300 hover:bg-indigo-100 transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {query}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Panel */}
      <AnimatePresence>
        {showResults && answer && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3 }}
            className="rounded-lg bg-white border border-gray-200 overflow-hidden"
          >
            {/* Answer Section */}
            <div className="p-6 space-y-4">
              {/* Query Display */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <MessageCircle size={18} className="text-indigo-600 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-text-muted">Question</p>
                    <p className="text-text-primary font-medium mt-1">{answer.query}</p>
                  </div>
                </div>
                <motion.button
                  onClick={handleClearResults}
                  className="text-text-muted hover:text-text-primary transition-colors px-3 py-1 rounded-lg hover:bg-gray-100"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  ✕
                </motion.button>
              </div>

              {/* Answer Display */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <p className="text-xs text-text-muted font-semibold mb-2 uppercase">Answer</p>
                <p className="text-text-primary text-sm leading-relaxed">{answer.answer}</p>
              </div>
            </div>

            {/* Source Insights Section */}
            {answer.sources && answer.sources.length > 0 && (
              <div className="bg-gray-50 border-t border-gray-200 p-6 space-y-4">
                <div>
                  <p className="text-xs text-text-muted font-semibold mb-3 uppercase">Supporting Evidence</p>
                </div>
                <div className="space-y-3">
                  {answer.sources.map((source, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                      className="bg-white border border-gray-200 rounded-lg p-3 hover:border-indigo-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-text-primary">{source.title || 'Insight'}</p>
                          <p className="text-xs text-text-muted mt-1">{source.description || source.content || 'Supporting insight'}</p>
                          {source.frequency && (
                            <p className="text-xs text-indigo-600 font-medium mt-2">
                              Mentioned {source.frequency} times
                            </p>
                          )}
                        </div>
                        {source.url && (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:text-indigo-700 flex-shrink-0 mt-1"
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 flex items-center justify-between">
              <p className="text-xs text-text-muted">
                Answered {answer.timestamp ? new Date(answer.timestamp).toLocaleTimeString() : 'just now'}
              </p>
              <motion.button
                onClick={handleClearResults}
                className="text-xs px-3 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                New Query
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

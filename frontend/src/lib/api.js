import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

/**
 * Ingest raw text and extract insights
 */
export const ingestText = async (sourceText, sourceType = 'transcript') => {
  const response = await api.post('/ingest', {
    source_text: sourceText,
    source_type: sourceType,
  })
  return response.data
}

/**
 * Get aggregated themes with impact scores
 */
export const getThemes = async (filters = {}) => {
  const response = await api.get('/themes', { params: filters })
  return response.data
}

/**
 * Get filterable list of insights
 */
export const getInsights = async (filters = {}) => {
  const response = await api.get('/insights', { params: filters })
  return response.data
}

/**
 * Get dashboard KPIs
 */
export const getStats = async () => {
  const response = await api.get('/stats')
  return response.data
}

/**
 * Query insights with natural language
 */
export const queryInsights = async (question) => {
  const response = await api.post('/query', {
    question,
  })
  return response.data
}

/**
 * Generate PM roadmap brief
 */
export const generateBrief = async (segment = undefined) => {
  const response = await api.post('/brief', segment ? { segment } : {})
  return response.data
}

/**
 * Get theme volume trends
 */
export const getTrends = async () => {
  const response = await api.get('/trends')
  return response.data
}

/**
 * Transcribe audio/video file using Groq Whisper API
 */
export const transcribeAudio = async (file) => {
  // Validate file exists
  if (!file) {
    throw new Error('No file provided for transcription')
  }

  // Validate file size (25MB limit)
  const MAX_SIZE = 25 * 1024 * 1024
  if (file.size > MAX_SIZE) {
    throw new Error(`File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 25MB`)
  }

  // Validate file type
  const SUPPORTED_TYPES = [
    'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/webm',
    'audio/flac', 'audio/mpga', 'audio/opus',
    'video/mp4', 'video/webm', 'video/mpeg'
  ]
  
  const supportedExtensions = ['mp3', 'wav', 'mp4', 'ogg', 'webm', 'flac', 'mpga', 'opus', 'mpeg', 'm4a']
  const fileExt = file.name.split('.').pop().toLowerCase()
  
  if (!supportedExtensions.includes(fileExt)) {
    throw new Error(`Unsupported file format: .${fileExt}. Supported: ${supportedExtensions.join(', ')}`)
  }

  const formData = new FormData()
  formData.append('file', file)
  
  try {
    // Use the configured api instance but override headers for multipart
    const response = await api.post('/transcribe', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 120000, // 2 minute timeout for large files
    })
    return response.data
  } catch (error) {
    // Provide detailed error messages
    if (error.response?.status === 400) {
      throw new Error(`Invalid file: ${error.response.data?.detail || 'Unknown error'}`)
    } else if (error.response?.status === 413) {
      throw new Error(`File too large: ${error.response.data?.detail || 'Exceeds 25MB limit'}`)
    } else if (error.response?.status === 500) {
      throw new Error(`Transcription service error: ${error.response.data?.detail || 'Please try again'}`)
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Transcription timed out. Try a shorter audio file.')
    } else {
      throw error
    }
  }
}

/**
 * Delete an insight by ID
 */
export const deleteInsight = async (insightId) => {
  const response = await api.delete(`/insights/${insightId}`)
  return response.data
}

export default api


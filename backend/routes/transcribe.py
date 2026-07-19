"""
Transcribe route - Convert audio/video files to text using Groq Whisper API.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from groq import Groq
import os
import logging
from pathlib import Path
import tempfile

logger = logging.getLogger(__name__)
router = APIRouter()

# Initialize Groq client
try:
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
except Exception as e:
    logger.error(f"Failed to initialize Groq client: {e}")
    groq_client = None

# Supported audio/video formats
SUPPORTED_FORMATS = {
    "audio": ["mp3", "wav", "m4a", "ogg", "webm", "mpga", "flac", "opus"],
    "video": ["mp4", "webm", "mpeg"],
}

# 25MB limit (Groq Whisper API limit)
MAX_FILE_SIZE = 25 * 1024 * 1024


@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcribe audio or video file using Groq Whisper API.
    
    Accepts: .mp3, .mp4, .wav, .m4a, .ogg, .webm, .mpeg, .mpga, .flac, .opus
    Max size: 25MB
    """
    temp_file_path = None
    try:
        if not groq_client:
            logger.error("Groq API key not configured")
            raise HTTPException(status_code=500, detail="Groq API not configured. Set GROQ_API_KEY environment variable.")

        # Validate filename
        if not file.filename:
            logger.warning("No filename provided in upload")
            raise HTTPException(status_code=400, detail="No filename provided")

        # Get file extension
        file_ext = file.filename.split(".")[-1].lower()
        
        # Check if format is supported
        all_supported = SUPPORTED_FORMATS["audio"] + SUPPORTED_FORMATS["video"]
        if file_ext not in all_supported:
            logger.warning(f"Unsupported format: {file_ext}")
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format: .{file_ext}. Supported: {', '.join(all_supported)}"
            )

        # Read file content
        file_content = await file.read()
        file_size_mb = len(file_content) / (1024 * 1024)

        # Validate file is not empty
        if len(file_content) == 0:
            logger.warning(f"Empty file uploaded: {file.filename}")
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )

        # Validate file size
        if len(file_content) > MAX_FILE_SIZE:
            logger.warning(f"File too large: {file_size_mb:.1f}MB")
            raise HTTPException(
                status_code=413,
                detail=f"File too large: {file_size_mb:.1f}MB. Maximum: 25MB (Groq Whisper limit)"
            )

        logger.info(f"Transcribing {file.filename} ({file_size_mb:.1f}MB)...")

        # Create a temporary file for Groq API
        try:
            # Save to temp file with original extension (Groq needs the extension)
            with tempfile.NamedTemporaryFile(suffix=f".{file_ext}", delete=False) as temp_file:
                temp_file.write(file_content)
                temp_file_path = temp_file.name
            
            logger.debug(f"Temp file created at {temp_file_path}")
            
            # Open and transcribe using Groq API
            try:
                with open(temp_file_path, 'rb') as audio_file:
                    logger.debug(f"Sending to Groq API: {temp_file_path}")
                    transcription = groq_client.audio.transcriptions.create(
                        file=audio_file,
                        model="whisper-large-v3-turbo",
                        temperature=0.0,
                        language="en"
                    )

                
                # Extract transcript text
                transcript_text = transcription.text if hasattr(transcription, 'text') else str(transcription)
                
                if not transcript_text:
                    logger.warning(f"Empty transcription result for {file.filename}")
                    transcript_text = "[No speech detected]"
                
            except AttributeError as e:
                logger.error(f"Groq Whisper API not available in this SDK version: {e}")
                # Fallback: return error message
                raise HTTPException(
                    status_code=500,
                    detail=f"Groq Whisper transcription API not available. Please upgrade groq package: pip install --upgrade groq"
                )
            except Exception as groq_error:
                logger.error(f"Groq API error: {str(groq_error)}", exc_info=True)
                raise HTTPException(
                    status_code=500,
                    detail=f"Groq transcription failed: {str(groq_error)}"
                )

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"File processing error: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"File processing failed: {str(e)}"
            )
        finally:
            # Clean up temp file
            if temp_file_path and os.path.exists(temp_file_path):
                try:
                    os.remove(temp_file_path)
                    logger.debug(f"Temp file deleted: {temp_file_path}")
                except Exception as cleanup_error:
                    logger.warning(f"Failed to delete temp file {temp_file_path}: {cleanup_error}")

        logger.info(f"[OK] Successfully transcribed {file.filename}")

        return {
            "transcript": transcript_text,
            "filename": file.filename,
            "file_size_mb": round(file_size_mb, 2),
            "model": "whisper-large-v3-turbo",
            "language": "en",
            "status": "success"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in transcribe_audio: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Transcription error: {str(e)}")


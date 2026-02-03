"""
Video Services - Transcript Fetching Module
Handles extracting transcripts from YouTube URLs and video files.
Updated for youtube-transcript-api v1.2.4
"""
import re
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import TranscriptsDisabled, NoTranscriptFound


def extract_video_id(url: str) -> str | None:
    """
    Extracts the YouTube video ID from various URL formats.
    Supports: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID
    """
    patterns = [
        r'(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})',
        r'(?:youtu\.be\/)([a-zA-Z0-9_-]{11})',
        r'(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})',
        r'(?:youtube\.com\/v\/)([a-zA-Z0-9_-]{11})',
        r'^([a-zA-Z0-9_-]{11})$',  # Direct video ID
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    return None


def fetch_youtube_transcript(video_id: str, languages: list[str] = None) -> dict:
    """
    Fetches the transcript for a YouTube video.
    
    Args:
        video_id: The YouTube video ID (11 characters).
        languages: Preferred languages for the transcript (default: ['en']).
    
    Returns:
        A dict with 'transcript' (full text) and 'segments' (timestamped).
    """
    if languages is None:
        languages = ['en']
    
    try:
        # New API in v1.x - create instance and fetch
        api = YouTubeTranscriptApi()
        transcript = api.fetch(video_id, languages=languages)
        
        # Build full text from snippets
        full_text = " ".join([snippet.text.replace('\n', ' ') for snippet in transcript.snippets])
        
        # Build segments with timestamps
        segments = [
            {
                "start": snippet.start,
                "duration": snippet.duration,
                "text": snippet.text
            }
            for snippet in transcript.snippets
        ]
        
        return {
            "success": True,
            "transcript": full_text,
            "segments": segments
        }
    
    except TranscriptsDisabled:
        return {"success": False, "error": "Transcripts are disabled for this video."}
    except NoTranscriptFound:
        return {"success": False, "error": "No transcript found for this video. Try a video with captions enabled."}
    except Exception as e:
        error_msg = str(e)
        return {"success": False, "error": f"Failed to fetch transcript: {error_msg}"}


def get_transcript_from_url(url: str) -> dict:
    """
    Convenience function: extracts video ID from URL and fetches transcript.
    """
    video_id = extract_video_id(url)
    if not video_id:
        return {"success": False, "error": "Invalid YouTube URL. Could not extract video ID."}
    
    return fetch_youtube_transcript(video_id)

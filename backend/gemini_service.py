"""
Gemini Service - AI Processing Module
Handles summarization and quiz generation using Google Gemini.
"""
import google.generativeai as genai
import os
import json


def configure_gemini():
    """Configure the Gemini API with the API key from environment."""
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        print("Warning: GOOGLE_API_KEY not found in environment variables.")
        return False
    genai.configure(api_key=api_key)
    return True


import time
import random

def retry_api_call(func, *args, retries=3, delay=2, **kwargs):
    """Retries an API call with exponential backoff."""
    for attempt in range(retries):
        try:
            return func(*args, **kwargs)
        except Exception as e:
            if "429" in str(e) or "quota" in str(e).lower():
                if attempt < retries - 1:
                    sleep_time = delay * (2 ** attempt) + random.uniform(0, 1)
                    print(f"Rate limited. Retrying in {sleep_time:.2f}s...")
                    time.sleep(sleep_time)
                    continue
            raise e

def summarize_text(text: str, max_words: int = 150) -> dict:
    """
    Summarizes the given text using Gemini.
    """
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    prompt = f"""
    Analyze the following text and provide:
    1. "summary": A concise summary (approximately {max_words} words).
    2. "key_points": A list of 5-7 key takeaways from the content.
    
    Text to analyze:
    ---
    {text}
    ---
    
    Return ONLY valid JSON.
    """
    
    try:
        response = retry_api_call(
            model.generate_content,
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        result = json.loads(response.text)
        return {
            "success": True,
            "summary": result.get("summary", ""),
            "key_points": result.get("key_points", [])
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def generate_quiz(text: str, num_questions: int = 5) -> dict:
    """
    Generates a multiple-choice quiz from the given text using Gemini.
    """
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    prompt = f"""
    Based on the following text, create {num_questions} multiple choice quiz questions.
    
    Each question should have:
    - "question": The question text.
    - "options": A list of exactly 4 options (A, B, C, D).
    - "answer": The correct option letter (e.g., "A").
    - "explanation": A brief explanation of why this is the correct answer.
    
    Text:
    ---
    {text}
    ---
    
    Return ONLY valid JSON with a "quiz" array.
    """
    
    try:
        response = retry_api_call(
            model.generate_content,
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        result = json.loads(response.text)
        return {
            "success": True,
            "quiz": result.get("quiz", [])
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


# Legacy function for backward compatibility with file uploads
def upload_file_to_gemini(path: str):
    """Uploads a file to Gemini for processing."""
    import time
    video_file = genai.upload_file(path=path)
    while video_file.state.name == "PROCESSING":
        print('.', end='')
        time.sleep(2)
        video_file = genai.get_file(video_file.name)
    
    if video_file.state.name == "FAILED":
        raise ValueError("Video processing failed.")
    
    return video_file


def transcribe_video_file(video_file) -> dict:
    """
    Transcribes a video file that has been uploaded to Gemini.
    
    Args:
        video_file: A Gemini file object from upload_file_to_gemini.
    
    Returns:
        A dict with 'transcript'.
    """
    model = genai.GenerativeModel('gemini-2.0-flash')
    
    prompt = """
    Transcribe all spoken content in this video as accurately as possible.
    Return ONLY valid JSON with a "transcript" field containing the full text.
    """
    
    try:
        response = model.generate_content(
            [video_file, prompt],
            generation_config={"response_mime_type": "application/json"}
        )
        result = json.loads(response.text)
        return {
            "success": True,
            "transcript": result.get("transcript", "")
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

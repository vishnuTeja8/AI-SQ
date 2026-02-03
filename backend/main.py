"""
AI Video Summarizer - Main API Server
FastAPI backend for video transcription, summarization, and quiz generation.
"""
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import shutil
import os
import uuid
import json

from database import init_db, get_db_connection
from gemini_service import (
    configure_gemini, 
    upload_file_to_gemini, 
    transcribe_video_file,
    summarize_text, 
    generate_quiz
)
from video_services import get_transcript_from_url, extract_video_id
from dotenv import load_dotenv

load_dotenv()
configure_gemini()

app = FastAPI(title="AI Video Summarizer", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static mount for video playback if local
os.makedirs("uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="uploads"), name="static")


# Request Models
class YouTubeRequest(BaseModel):
    url: str


@app.on_event("startup")
def startup_event():
    init_db()


# ===================== PROCESSING TASKS =====================

def process_youtube_task(url: str, video_id: str):
    """Background task to process a YouTube video."""
    try:
        print(f"[{video_id}] Starting YouTube processing...")
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("UPDATE videos SET status = ? WHERE id = ?", ("processing", video_id))
        conn.commit()
        conn.close()

        # Step 1: Fetch Transcript
        print(f"[{video_id}] Fetching transcript...")
        transcript_result = get_transcript_from_url(url)
        if not transcript_result["success"]:
            raise Exception(transcript_result["error"])
        
        transcript = transcript_result["transcript"]
        
        # Step 2: Summarize
        print(f"[{video_id}] Generating summary...")
        summary_result = summarize_text(transcript)
        if not summary_result["success"]:
            raise Exception(summary_result["error"])
        
        # Step 3: Generate Quiz
        print(f"[{video_id}] Generating quiz...")
        quiz_result = generate_quiz(transcript)
        if not quiz_result["success"]:
            raise Exception(quiz_result["error"])
        
        # Update DB
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("""
            UPDATE videos 
            SET status = 'completed', 
                summary = ?, 
                transcript = ?, 
                key_points = ?, 
                quiz_data = ?
            WHERE id = ?
        """, (
            summary_result.get("summary"),
            transcript,
            json.dumps(summary_result.get("key_points")),
            json.dumps(quiz_result.get("quiz")),
            video_id
        ))
        conn.commit()
        conn.close()
        print(f"[{video_id}] Processing complete!")

    except Exception as e:
        print(f"[{video_id}] Error: {e}")
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("UPDATE videos SET status = 'failed' WHERE id = ?", (video_id,))
        conn.commit()
        conn.close()


def process_file_task(file_path: str, video_id: str):
    """Background task to process an uploaded video file."""
    try:
        print(f"[{video_id}] Starting file processing...")
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("UPDATE videos SET status = ? WHERE id = ?", ("processing", video_id))
        conn.commit()
        conn.close()

        # Step 1: Upload to Gemini and Transcribe
        print(f"[{video_id}] Uploading and transcribing...")
        gemini_file = upload_file_to_gemini(file_path)
        transcript_result = transcribe_video_file(gemini_file)
        if not transcript_result["success"]:
            raise Exception(transcript_result["error"])
        
        transcript = transcript_result["transcript"]
        
        # Step 2: Summarize
        print(f"[{video_id}] Generating summary...")
        summary_result = summarize_text(transcript)
        if not summary_result["success"]:
            raise Exception(summary_result["error"])
        
        # Step 3: Generate Quiz
        print(f"[{video_id}] Generating quiz...")
        quiz_result = generate_quiz(transcript)
        if not quiz_result["success"]:
            raise Exception(quiz_result["error"])
        
        # Update DB
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("""
            UPDATE videos 
            SET status = 'completed', 
                summary = ?, 
                transcript = ?, 
                key_points = ?, 
                quiz_data = ?
            WHERE id = ?
        """, (
            summary_result.get("summary"),
            transcript,
            json.dumps(summary_result.get("key_points")),
            json.dumps(quiz_result.get("quiz")),
            video_id
        ))
        conn.commit()
        conn.close()
        print(f"[{video_id}] Processing complete!")

    except Exception as e:
        print(f"[{video_id}] Error: {e}")
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("UPDATE videos SET status = 'failed' WHERE id = ?", (video_id,))
        conn.commit()
        conn.close()


# ===================== API ENDPOINTS =====================

@app.post("/upload")
async def upload_video(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    """Upload a video file for processing."""
    video_id = str(uuid.uuid4())
    file_extension = file.filename.split(".")[-1]
    file_name = f"{video_id}.{file_extension}"
    file_path = f"uploads/{file_name}"

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    conn = get_db_connection()
    c = conn.cursor()
    c.execute(
        "INSERT INTO videos (id, filename, status, upload_time) VALUES (?, ?, ?, datetime('now'))", 
        (video_id, file.filename, "uploaded")
    )
    conn.commit()
    conn.close()

    background_tasks.add_task(process_file_task, file_path, video_id)

    return {"id": video_id, "status": "uploaded", "message": "Video uploaded, processing started."}


@app.post("/youtube")
async def process_youtube(background_tasks: BackgroundTasks, request: YouTubeRequest):
    """Process a YouTube video by URL."""
    url = request.url
    yt_video_id = extract_video_id(url)
    
    if not yt_video_id:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")
    
    video_id = str(uuid.uuid4())
    
    conn = get_db_connection()
    c = conn.cursor()
    c.execute(
        "INSERT INTO videos (id, filename, status, upload_time) VALUES (?, ?, ?, datetime('now'))", 
        (video_id, f"YouTube: {yt_video_id}", "uploaded")
    )
    conn.commit()
    conn.close()

    background_tasks.add_task(process_youtube_task, url, video_id)

    return {"id": video_id, "status": "uploaded", "message": "YouTube video processing started."}


@app.get("/videos")
def get_videos():
    """Get list of all processed videos."""
    conn = get_db_connection()
    videos = conn.execute(
        "SELECT id, filename, status, upload_time, summary FROM videos ORDER BY upload_time DESC"
    ).fetchall()
    conn.close()
    return [
        {
            "id": v["id"], 
            "filename": v["filename"], 
            "status": v["status"], 
            "upload_time": v["upload_time"], 
            "summary": v["summary"]
        } 
        for v in videos
    ]


@app.get("/videos/{video_id}")
def get_video(video_id: str):
    """Get details for a specific video."""
    conn = get_db_connection()
    video = conn.execute("SELECT * FROM videos WHERE id = ?", (video_id,)).fetchone()
    conn.close()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    
    result = {k: video[k] for k in video.keys()}
    
    # Parse JSON fields
    if result.get("key_points"):
        try:
            result["key_points"] = json.loads(result["key_points"])
        except:
            pass
    if result.get("quiz_data"):
        try:
            result["quiz_data"] = json.loads(result["quiz_data"])
        except:
            pass
    
    return result

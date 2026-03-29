import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import chat, explore, jobs, history, analytics
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="Career Discovery AI",
    description="AI-driven career guidance — voice, profiling, jobs, analytics",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router)
app.include_router(explore.router)
app.include_router(jobs.router)
app.include_router(history.router)
app.include_router(analytics.router)


@app.get("/")
def health_check():
    return {"status": "running", "version": "2.0.0"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

import os
import httpx

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

app = FastAPI(title="BranchGuard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")
GITHUB_API = "https://api.github.com"


def get_github_headers():
    if not GITHUB_TOKEN:
        raise HTTPException(
            status_code=500,
            detail="GitHub token is not configured"
        )

    return {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }


@app.get("/")
def home():
    return {"message": "Welcome to BranchGuard API"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "project": "BranchGuard"
    }


@app.get("/api/github/repos")
async def get_repositories():
    headers = get_github_headers()

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API}/user/repos",
            headers=headers,
            params={"sort": "updated", "per_page": 100}
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail="Unable to fetch GitHub repositories"
        )

    return [
        {
            "id": repo["id"],
            "name": repo["name"],
            "full_name": repo["full_name"],
            "private": repo["private"],
            "description": repo["description"],
            "html_url": repo["html_url"],
            "default_branch": repo["default_branch"]
        }
        for repo in response.json()
    ]


@app.get("/api/github/repos/{owner}/{repo}/branches")
async def get_branches(owner: str, repo: str):
    headers = get_github_headers()

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/branches",
            headers=headers
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=response.status_code,
            detail="Unable to fetch repository branches"
        )

    return [
        {
            "name": branch["name"],
            "protected": branch["protected"]
        }
        for branch in response.json()
    ]

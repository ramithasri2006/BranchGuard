
import os
from urllib.parse import quote

import httpx

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

app = FastAPI(title="BranchGuard API")
class BranchProtectionSettings(BaseModel):
    required_approving_review_count: int = 1
    require_code_owner_reviews: bool = False
    dismiss_stale_reviews: bool = True
    require_status_checks: bool = False
    strict_status_checks: bool = False
    enforce_admins: bool = False
    allow_force_pushes: bool = False
    allow_deletions: bool = False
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


@app.get(
    "/api/github/repos/{owner}/{repo}/branches/{branch}/protection"
)
async def get_branch_protection(
    owner: str,
    repo: str,
    branch: str
):
    headers = get_github_headers()

    encoded_branch = quote(branch, safe="")

    async with httpx.AsyncClient() as client:

        # First verify that the branch exists.
        branch_response = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/branches/{encoded_branch}",
            headers=headers
        )

        if branch_response.status_code == 404:
            raise HTTPException(
                status_code=404,
                detail="Repository or branch not found"
            )

        if branch_response.status_code != 200:
            raise HTTPException(
                status_code=branch_response.status_code,
                detail="Unable to verify repository branch"
            )

        # Check the branch protection settings.
        protection_response = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/branches/{encoded_branch}/protection",
            headers=headers
        )

    if protection_response.status_code == 404:
        return {
            "repository": f"{owner}/{repo}",
            "branch": branch,
            "protected": False,
            "message": "This branch does not have protection rules."
        }

    if protection_response.status_code != 200:
       print("GitHub status:", protection_response.status_code)
       print("GitHub error:", protection_response.text)

       raise HTTPException(
        status_code=protection_response.status_code,
        detail="Unable to retrieve branch protection settings"
       )

    return {
        "repository": f"{owner}/{repo}",
        "branch": branch,
        "protected": True,
        "rules": protection_response.json()
    }

@app.put("/api/github/repos/{owner}/{repo}/branches/{branch}/protection")
async def update_branch_protection(
    owner: str,
    repo: str,
    branch: str,
    settings: BranchProtectionSettings
):
    headers = get_github_headers()
    encoded_branch = quote(branch, safe="")

    protection_data = {
        "required_status_checks": (
            {
                "strict": settings.strict_status_checks,
                "contexts": []
            }
            if settings.require_status_checks
            else None
        ),
        "enforce_admins": settings.enforce_admins,
        "required_pull_request_reviews": {
            "dismiss_stale_reviews": settings.dismiss_stale_reviews,
            "require_code_owner_reviews": settings.require_code_owner_reviews,
            "required_approving_review_count":
                settings.required_approving_review_count
        },
        "restrictions": None,
        "allow_force_pushes": settings.allow_force_pushes,
        "allow_deletions": settings.allow_deletions
    }

    async with httpx.AsyncClient() as client:
        response = await client.put(
            f"{GITHUB_API}/repos/{owner}/{repo}/branches/{encoded_branch}/protection",
            headers=headers,
            json=protection_data
        )

    if response.status_code not in (200, 201):
        print("GitHub status:", response.status_code)
        print("GitHub error:", response.text)

        raise HTTPException(
            status_code=response.status_code,
            detail="Unable to update branch protection settings"
        )

    return {
        "message": "Branch protection rules updated successfully",
        "repository": f"{owner}/{repo}",
        "branch": branch,
        "protected": True,
        "rules": response.json()
    }


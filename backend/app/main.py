from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from . import checker
from .models import CheckRequest, QuestionsRequest, SkinCheckRequest

app = FastAPI(title="PreDiagnose API")


@app.exception_handler(checker.InvalidCheck)
async def invalid_check(_: Request, error: checker.InvalidCheck):
    return JSONResponse({"errors": error.errors}, status_code=422)


@app.get("/api/catalog")
def catalog():
    return {
        "symptom_groups": checker.KNOWLEDGE["symptom_groups"],
        "danger_signs": checker.KNOWLEDGE["danger_signs"],
        "skin_features": checker.KNOWLEDGE["skin"]["features"],
    }


@app.post("/api/questions")
def questions(request: QuestionsRequest):
    return checker.questions_for(request.child, request.symptoms)


@app.post("/api/checks")
def run_check(request: CheckRequest):
    """Calculate a result. Nothing is stored."""
    return checker.run_check(request)


@app.post("/api/skin-checks")
def run_skin_check(request: SkinCheckRequest):
    """Calculate a skin result from the caregiver's description. Nothing is stored."""
    return checker.run_skin_check(request)

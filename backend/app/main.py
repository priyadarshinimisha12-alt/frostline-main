from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Literal

from simulation.network_builder import build_himadri_network
from simulation.hydraulic_engine import run_hydraulic_simulation
from simulation.winter_risk_engine import calculate_winter_risk
from simulation.response_optimizer import compare_response_strategies
app = FastAPI(
    title="FROSTLINE API",
    description="Winter Water Infrastructure Intelligence Platform",
    version="0.1.0"
)


class SimulationRequest(BaseModel):
   scenario: Literal[
    "baseline",
    "partial_restriction",
    "severe_restriction"
] = "baseline"


@app.get("/")
def home():
    return {
        "project": "FROSTLINE",
        "village": "HIMADRI-01",
        "status": "Backend running"
    }


@app.get("/api/v1/network")
def get_network():
    wn = build_himadri_network()

    return {
        "village": "HIMADRI-01",
        "reservoirs": list(wn.reservoir_name_list),
        "junctions": list(wn.junction_name_list),
        "pipelines": list(wn.pipe_name_list)
    }


@app.post("/api/v1/simulate")
def simulate(request: SimulationRequest):
    try:
        return run_hydraulic_simulation(request.scenario)
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
from mangum import Mangum
class WinterRiskRequest(BaseModel):
    temperature: float
    exposure_level: Literal["high", "medium", "low"]
    insulation_status: Literal["insulated", "partial", "uninsulated"]


@app.post("/api/v1/winter-risk")
def winter_risk(request: WinterRiskRequest):
    return calculate_winter_risk(
        request.temperature,
        request.exposure_level,
        request.insulation_status
    )


@app.get("/api/v1/response-comparison")
def response_comparison():
    return compare_response_strategies()
handler = Mangum(app)

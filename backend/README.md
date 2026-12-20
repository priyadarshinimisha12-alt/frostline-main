# FROSTLINE
### Winter Water Infrastructure Intelligence & Digital Twin Platform

**FROSTLINE** is a winter water infrastructure intelligence platform designed to simulate water distribution networks, analyse winter-related infrastructure risks, and compare infrastructure response strategies.

The project uses a synthetic village model, HIMADRI-01, representing a water distribution network serving 40 households.

## Key Features

- **Hydraulic Simulation:** Simulates water distribution and pressure conditions using WNTR and EPANET.
- **Scenario Analysis:** Compares baseline, partial restriction, and severe restriction scenarios.
- **Winter Risk Assessment:** Calculates a synthetic winter risk score using temperature, pipe exposure, and insulation status.
- **Response Optimization:** Compares different infrastructure restoration strategies through hydraulic simulation.
- **REST API:** Provides backend functionality through FastAPI and interactive Swagger documentation.

## Technology Stack

| Component | Technology |
|---|---|
| Programming Language | Python 3.12 |
| Backend Framework | FastAPI |
| Hydraulic Simulation | WNTR / EPANET |
| API Documentation | Swagger UI |
| AWS Deployment Preparation | AWS SAM |
| Intended Cloud Runtime | AWS Lambda |
| Intended API Access | Amazon API Gateway |
| Intended Monitoring | Amazon CloudWatch |
| Intended Storage | Amazon S3 |

## Project Structure

```text
backend/
├── app/
│   ├── __init__.py
│   └── main.py
├── simulation/
│   ├── __init__.py
│   ├── network_builder.py
│   ├── hydraulic_engine.py
│   ├── winter_risk_engine.py
│   └── response_optimizer.py
├── requirements.txt
├── template.yaml
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend health check |
| GET | `/api/v1/network` | Retrieves water network information |
| POST | `/api/v1/simulate` | Runs hydraulic simulation |
| POST | `/api/v1/winter-risk` | Calculates winter risk |
| GET | `/api/v1/response-comparison` | Compares response strategies |

## Running the Backend

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the FastAPI server

```bash
python -m uvicorn app.main:app --reload
```

### 3. Open API documentation

Visit:

```text
http://127.0.0.1:8000/docs
```

## Winter Risk Assessment

The winter risk engine considers:

- Temperature conditions
- Pipe exposure level
- Insulation status

It produces a numerical risk score and classifies the result as Low, Moderate, or High.

## Response Strategy Comparison

The response optimizer evaluates four simulated strategies:

- No Action
- Partial Repair
- Major Repair
- Full Restoration

Each strategy is evaluated through hydraulic simulation to compare minimum network pressure.

## AWS Architecture

The backend has been prepared for serverless deployment using AWS SAM.

Planned cloud architecture:

- AWS Lambda – Backend execution
- Amazon API Gateway – API access
- Amazon S3 – Data storage
- Amazon CloudWatch – Monitoring and logging

The SAM template has been built and validated locally. Actual AWS cloud deployment and service integration are pending.

## Project Scope and Limitations

FROSTLINE currently uses a synthetic water distribution network and model-based simulation.

The winter risk scoring system is an initial synthetic model and should not be interpreted as a validated real-world pipe-freezing prediction system.

## Project Goal

To explore how digital twins, hydraulic simulation, and risk analytics can support more informed winter water infrastructure planning and response decisions.

---

**Project:** FROSTLINE  
**Model Village:** HIMADRI-01  
**Platform:** Python + FastAPI + WNTR + AWS SAM
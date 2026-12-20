# FROSTLINE
### Winter Water Infrastructure Intelligence & Digital Twin Platform

**Understand. Simulate. Prevent. Respond.**

FROSTLINE is a winter infrastructure intelligence platform designed to help remote and high-altitude communities understand, simulate and manage disruptions in their water distribution networks.

The platform combines an interactive village network model, winter infrastructure exposure assessment, hydraulic simulation, fault diagnosis and response-strategy comparison.

Using a synthetic Himalayan village named **HIMADRI-01**, FROSTLINE demonstrates how infrastructure operators can explore network dependencies, assess vulnerable assets and evaluate the consequences of hypothetical water distribution failures.

> FROSTLINE is a decision-support and engineering simulation platform. It does not claim to physically detect frozen pipelines or replace real-world infrastructure inspection.

---

## Project at a Glance

| Category | Details |
|---|---|
| Project | FROSTLINE |
| Domain | Infrastructure Intelligence / Water Management |
| Frontend | Next.js, React, TypeScript |
| Backend | Python, FastAPI |
| Hydraulic Simulation | WNTR, EPANET |
| Network Visualisation | Leaflet, React Leaflet |
| Fault Diagnosis | Explainable topology-based algorithm |
| Winter Risk | Rule-based exposure assessment |
| Sample Environment | HIMADRI-01 |
| Cloud Deployment Preparation | AWS SAM and AWS Lambda |

## The Problem

Winter conditions can create serious challenges for water distribution infrastructure, particularly in remote and high-altitude communities.

Exposed pipelines, insufficient insulation, pipeline restrictions, damaged valves and other infrastructure failures can disrupt the water supply.

A single infrastructure failure can affect multiple households and distribution branches.

Maintenance teams need more than household complaints. They need to understand:

- Which infrastructure components are vulnerable?
- Which households depend on a particular pipeline?
- What happens when a pipeline becomes restricted or unavailable?
- How does a disruption affect pressure and water distribution?
- Which intervention can minimise service disruption?
- How can infrastructure be better prepared for winter?

FROSTLINE explores these challenges through a digital representation of a village water distribution network and engineering-based simulation tools.

## Our Solution

FROSTLINE creates a virtual representation of a village water distribution system and provides tools to analyse its behaviour under hypothetical winter-related disruptions.

The platform focuses on five major capabilities:

1. Water Network Digital Twin
2. Winter Infrastructure Risk Assessment
3. Hydraulic Simulation
4. Response Strategy Comparison
5. Infrastructure Resilience Analysis

---

## Key Features

### 1. Water Network Digital Twin

An interactive representation of the HIMADRI-01 village water distribution network.

Features include:

- Interactive geographical network map.
- Water source and reservoir representation.
- Pipeline and junction visualisation.
- Household connections.
- Infrastructure asset inspection.
- Pipeline attributes and network relationships.
- Downstream dependency exploration.

Operators can explore infrastructure components and understand their relationships within the distribution network.

### 2. Winter Infrastructure Risk Assessment

A rule-based assessment of infrastructure exposure during winter.

The assessment considers available attributes such as:

- Temperature.
- Pipeline exposure.
- Insulation status.
- Infrastructure characteristics.

Features include:

- Asset-wise exposure scoring.
- Risk classifications.
- Contributing-factor explanations.
- Infrastructure inspection prioritisation.

The current scoring system is a prototype heuristic, not a calibrated probability of pipeline freezing.

### 3. Household Reporting and Fault Diagnosis

FROSTLINE includes a reporting interface for household water-supply conditions.

Supported report types:

- No water.
- Low pressure.
- Normal flow.
- Visible leakage.

The fault-localisation engine analyses household reports and network topology to rank probable pipeline failure locations.

Its capabilities include:

- Downstream household analysis.
- Affected and normal-flow evidence comparison.
- Probable pipeline ranking.
- Supporting evidence generation.
- Field-inspection recommendations.

The system identifies probable locations for investigation. It does not physically confirm infrastructure faults.

### 4. Hydraulic Simulation

The Python backend uses WNTR and EPANET for hydraulic simulation of the synthetic water distribution network.

Currently supported backend scenarios:

| Scenario | Description |
|---|---|
| `baseline` | Normal network operating conditions |
| `partial_restriction` | Simulated partial pipeline restriction |
| `severe_restriction` | Simulated severe pipeline restriction |

Simulation outputs include:

- Node pressure values.
- Pipeline flow rates.
- Minimum junction pressure.

These simulations help evaluate how hypothetical infrastructure restrictions affect network behaviour.

### 5. Response Strategy Comparison

The backend includes a prototype response-comparison engine.

It evaluates four configured network strategies:

- No Action.
- Partial Repair.
- Major Repair.
- Full Restoration.

The current implementation compares minimum junction pressure across these configurations.

The strategy configurations are prototypes and require further hydraulic validation before being used for real operational decisions.

### 6. Role-Based User Experience

The frontend provides three demonstration roles:

| Role | Functionality |
|---|---|
| Resident | Submit and review household water reports |
| Operator | Explore infrastructure, review reports, run diagnosis and manage work orders |
| Field Technician | View assigned work, inspect assets and update repair progress |

Additional interface features include:

- Guided first-time onboarding.
- Interactive maps.
- Asset management.
- Incident management.
- Work-order tracking.
- Responsive user interface.

---

## How FROSTLINE Works

```mermaid
flowchart TD
    A[HIMADRI-01 Network Model] --> B[Digital Twin]
    B --> C[Infrastructure Exploration]
    C --> D[Winter Exposure Assessment]
    D --> E[Household Reports]
    E --> F[Fault Localisation]
    B --> G[Hydraulic Simulation]
    G --> H[Pressure and Flow Analysis]
    H --> I[Response Strategy Comparison]
    I --> J[Infrastructure Resilience Evaluation]
    F --> K[Field Inspection]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend Framework | Next.js 16, React 19 |
| Programming Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Routing | Next.js App Router |
| Maps | Leaflet, React Leaflet |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend Framework | FastAPI |
| Backend Language | Python 3.12 |
| Data Validation | Pydantic |
| Hydraulic Modelling | WNTR, EPANET |
| Network Analysis | NetworkX |
| Data Processing | NumPy, Pandas |
| Database Tooling | PostgreSQL driver, Drizzle ORM |
| Cloud Preparation | AWS SAM, AWS Lambda, Mangum |

---

## Architecture

```text
FROSTLINE
│
├── Frontend
│   ├── Next.js Application
│   ├── React Components
│   ├── Interactive Digital Twin
│   ├── Winter Risk Interface
│   ├── Fault Diagnosis
│   ├── Simulation Interface
│   └── Work Order Management
│
├── Backend
│   ├── FastAPI Application
│   ├── Network Builder
│   ├── Hydraulic Engine
│   ├── Winter Risk Engine
│   └── Response Optimizer
│
└── Simulation Layer
    ├── WNTR
    ├── EPANET
    └── Hydraulic Analysis
```

## Repository Structure

```text
FROSTLINE/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── context/
│   │   ├── data/
│   │   ├── db/
│   │   ├── engine/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── package.json
│   └── next.config.ts
│
├── backend/
│   ├── app/
│   │   └── main.py
│   │
│   ├── simulation/
│   │   ├── network_builder.py
│   │   ├── hydraulic_engine.py
│   │   ├── winter_risk_engine.py
│   │   └── response_optimizer.py
│   │
│   ├── requirements.txt
│   ├── template.yaml
│   └── README.md
│
└── README.md
```

---

## Backend API Overview

The FastAPI backend currently exposes the following endpoints.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend health and project information |
| GET | `/api/v1/network` | Retrieve synthetic network information |
| POST | `/api/v1/simulate` | Execute a hydraulic simulation |
| POST | `/api/v1/winter-risk` | Calculate winter exposure assessment |
| GET | `/api/v1/response-comparison` | Compare configured response strategies |

### 1. Network Information

```http
GET /
GET /api/v1/network
```

The network endpoint currently returns the synthetic network's reservoir, junction and pipeline identifiers.

### 2. Hydraulic Simulation

```http
POST /api/v1/simulate
```

Example request:

```json
{
  "scenario": "partial_restriction"
}
```

Supported scenarios:

- `baseline`
- `partial_restriction`
- `severe_restriction`

The response includes hydraulic simulation information such as node pressure, link flow and minimum junction pressure.

### 3. Winter Risk Assessment

```http
POST /api/v1/winter-risk
```

Example request:

```json
{
  "temperature": -10,
  "exposure_level": "high",
  "insulation_status": "uninsulated"
}
```

Supported values:

- Exposure: `high`, `medium`, `low`
- Insulation: `insulated`, `partial`, `uninsulated`

The response contains a winter risk score and risk classification.

### 4. Response Comparison

```http
GET /api/v1/response-comparison
```

Returns the minimum junction pressure for the four configured response strategies.

### Interactive API Documentation

Once the backend is running, visit:

```text
http://127.0.0.1:8000/docs
```

---

## Frontend Routes

| Route | Description |
|---|---|
| `/` | Product landing page |
| `/sign-in` | Demonstration sign-in |
| `/dashboard` | Operator dashboard |
| `/network` | Interactive village network |
| `/assets` | Infrastructure asset management |
| `/reports` | Household report management |
| `/diagnosis` | Fault localisation and evidence |
| `/simulation` | Demonstration scenarios |
| `/work-orders` | Maintenance management |
| `/resident` | Resident reporting portal |
| `/help` | User guide and onboarding |

---

## Demo Access

The frontend currently includes predefined demonstration accounts.

| Role | Email | Password |
|---|---|---|
| Resident | `resident@frostline.demo` | `frostline-demo` |
| Operator | `operator@frostline.demo` | `frostline-demo` |
| Field Technician | `technician@frostline.demo` | `frostline-demo` |

These accounts are intended for local project demonstration only and must not be used as production credentials.

---

## Getting Started

### Prerequisites

- Node.js compatible with the installed Next.js version.
- npm.
- Python 3.12.
- Git.
- Compatible WNTR and EPANET runtime dependencies.

### 1. Clone the Repository

```bash
git clone https://github.com/Janhavi-Jha/FROSTLINE.git

cd FROSTLINE
```

### 2. Run the Frontend

```bash
cd frontend

npm install

npm run dev
```

Open the application:

```text
http://localhost:3000
```

Available commands:

```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

### 3. Run the Backend

Open a new terminal from the repository root.

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment.

**Windows CMD:**

```cmd
.venv\Scripts\activate.bat
```

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

---

## Configuration

The frontend uses Next.js route handlers and an Axios service layer.

Relevant environment variables in the current implementation:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Optional frontend API base URL |
| `DATABASE_URL` | PostgreSQL connection configuration |
| `FROSTLINE_ENGINE_URL` | Optional upstream diagnosis service URL |

Create a local `.env.local` only when required.

Never commit environment files containing passwords, database credentials, API keys or AWS secrets.

The hydraulic simulation API and the existing TypeScript fault-diagnosis service are separate components. They should not be treated as interchangeable endpoints.

---

## Data Model and Persistence

The project currently uses synthetic HIMADRI-01 network data and predefined demonstration scenarios.

Current storage arrangements:

| Data | Current implementation |
|---|---|
| Village seed data | Frontend TypeScript |
| Infrastructure seed data | Frontend TypeScript |
| Demonstration scenarios | Frontend TypeScript |
| Household reports | Browser localStorage |
| Work orders | Browser localStorage |
| Asset overrides | Browser localStorage |
| Hydraulic network | Python WNTR network builder |
| Hydraulic simulation results | Returned by FastAPI; no persistent result store configured |
| PostgreSQL schema | Database tooling present; application tables not yet defined |

---

## AWS Deployment Preparation

The backend includes an AWS SAM template for serverless deployment preparation.

The application uses FastAPI with Mangum to support a Lambda-compatible execution environment.

Planned AWS integration includes:

- AWS Lambda for hydraulic simulation execution.
- Amazon S3 for network models and simulation output files.
- Amazon CloudWatch for execution monitoring.
- AWS SAM for infrastructure deployment.

The presence of an AWS SAM template does not mean the application has already been deployed to AWS.

Deployment requires AWS credentials, validated packaging, correct IAM permissions and successful deployment testing.

Typical SAM commands:

```bash
cd backend

sam validate --lint

sam build

sam local start-api
```

For deployment:

```bash
sam deploy --guided
```

Review deployment configuration and AWS resource costs before deploying.

Never commit AWS access keys or secret credentials.

---

## Known Limitations

- HIMADRI-01 is a synthetic demonstration village and not a surveyed real-world water network.
- Frontend and backend network identifiers and topologies require further alignment.
- The frontend's predefined report-based scenarios and backend hydraulic simulations currently operate as separate workflows.
- Winter risk calculations are prototype rule-based assessments and have not been validated against field measurements.
- The hydraulic backend currently supports baseline, partial restriction and severe restriction scenarios.
- The response optimizer compares predefined prototype configurations rather than solving general intervention optimisation problems.
- Authentication currently uses demonstration accounts rather than production-grade authentication.
- Reports, assets and work orders use browser-local storage and are not synchronised across devices.
- Application database tables and migrations are not yet fully implemented.
- No physical IoT sensors or live infrastructure telemetry are currently integrated.
- The system does not physically detect frozen pipelines.
- A complete automated frontend/backend integration test suite is still required.
- AWS deployment is prepared but not yet verified as a live production deployment.

---

## Roadmap

- [ ] Align frontend and backend network identifiers and topology.
- [ ] Integrate the Digital Twin with the canonical hydraulic network model.
- [ ] Connect the Scenario Lab to real WNTR/EPANET simulation results.
- [ ] Implement configurable pipeline, valve, reservoir and pump failure scenarios.
- [ ] Add baseline versus disrupted network comparisons.
- [ ] Improve response strategy optimisation using valid hydraulic configurations.
- [ ] Expand resilience analytics using simulation outputs.
- [ ] Implement persistent PostgreSQL tables and migrations.
- [ ] Add secure authentication and backend role-based authorisation.
- [ ] Synchronise reports, assets and work orders across users.
- [ ] Add automated unit and integration testing.
- [ ] Improve winter exposure assessment using validated engineering criteria.
- [ ] Complete AWS SAM deployment and monitoring.
- [ ] Explore S3-based simulation artefact storage.
- [ ] Expand support for multiple village networks.

---

## Acknowledgements

FROSTLINE builds on the following technologies and open-source projects:

- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [WNTR](https://github.com/USEPA/WNTR)
- [EPANET](https://www.epa.gov/water-research/epanet)
- [Leaflet](https://leafletjs.com/)
- [AWS SAM](https://docs.aws.amazon.com/serverless-application-model/)
- [Mangum](https://github.com/Kludex/mangum)

## Team

**Developed collaboratively by Team Ctrl + Slay.**

---

**FROSTLINE**

*Winter Water Infrastructure Intelligence & Digital Twin Platform*

**Understand. Simulate. Prevent. Respond.**

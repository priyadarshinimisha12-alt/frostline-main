
def calculate_winter_risk(
    temperature,
    exposure_level,
    insulation_status
):
    risk_score = 0

    # Temperature risk
    if temperature <= -10:
        risk_score += 50
    elif temperature <= 0:
        risk_score += 35
    elif temperature <= 5:
        risk_score += 20
    else:
        risk_score += 5

    # Pipe exposure risk
    exposure_scores = {
        "high": 30,
        "medium": 20,
        "low": 10
    }

    risk_score += exposure_scores.get(
        exposure_level.lower(), 10
    )

    # Insulation risk
    if insulation_status.lower() == "uninsulated":
        risk_score += 20
    elif insulation_status.lower() == "partial":
        risk_score += 10

    risk_score = min(risk_score, 100)

    if risk_score >= 75:
        risk_level = "High"
    elif risk_score >= 45:
        risk_level = "Moderate"
    else:
        risk_level = "Low"

    return {
        "winter_risk_score": risk_score,
        "risk_level": risk_level
    }

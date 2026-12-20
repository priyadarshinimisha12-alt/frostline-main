
import wntr
from simulation.network_builder import build_himadri_network


def compare_response_strategies():

    strategies = {
        "No Action": 0.35,
        "Partial Repair": 0.60,
        "Major Repair": 0.80,
        "Full Restoration": 1.00
    }

    results = []

    for strategy, diameter_factor in strategies.items():

        wn = build_himadri_network()

        pipe = wn.get_link("P2")
        pipe.diameter *= diameter_factor

        simulator = wntr.sim.WNTRSimulator(wn)
        simulation_results = simulator.run_sim()

        pressure_data = simulation_results.node["pressure"].iloc[-1]

        junction_pressures = [
            float(pressure_data[name])
            for name in wn.junction_name_list
        ]

        minimum_pressure = round(
            min(junction_pressures), 3
        )

        results.append({
            "strategy": strategy,
            "minimum_pressure": minimum_pressure
        })

    return {
        "scenario": "Severe Restriction Response Comparison",
        "strategies": results
    }

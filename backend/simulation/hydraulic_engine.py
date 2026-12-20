import wntr
from simulation.network_builder import build_himadri_network


def run_hydraulic_simulation(scenario="baseline"):
    wn = build_himadri_network()

    if scenario == "partial_restriction":
        pipe = wn.get_link("P2")
        pipe.diameter *= 0.60

    elif scenario == "severe_restriction":
        pipe = wn.get_link("P2")
        pipe.diameter *= 0.35


    simulator = wntr.sim.WNTRSimulator(wn)
    results = simulator.run_sim()

    pressure_data = results.node["pressure"].iloc[-1]
    flow_data = results.link["flowrate"].iloc[-1]

    pressures = {
        name: round(float(value), 3)
        for name, value in pressure_data.items()
    }

    flows = {
        name: round(float(value), 5)
        for name, value in flow_data.items()
    }

    junction_pressures = [
        pressures[name] for name in wn.junction_name_list
    ]

    return {
        "scenario": scenario,
        "pressures": pressures,
        "flows": flows,
        "minimum_pressure": round(min(junction_pressures), 3)
    }

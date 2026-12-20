
import wntr


def build_himadri_network():
    wn = wntr.network.WaterNetworkModel()

    wn.add_reservoir("R1", base_head=100)

    wn.add_junction("J1", base_demand=0, elevation=10)
    wn.add_junction("J2", base_demand=0, elevation=15)

    wn.add_pipe("P1", "R1", "J1", length=1000,
                diameter=0.20, roughness=100)

    wn.add_pipe("P2", "J1", "J2", length=500,
                diameter=0.15, roughness=100)

    for i in range(1, 9):
        cluster = f"C{i:02d}"
        wn.add_junction(cluster, base_demand=0, elevation=15 + (i % 3))

        wn.add_pipe(f"CP{i:02d}", "J2", cluster,
                    length=150, diameter=0.08, roughness=100)

    for i in range(1, 41):
        cluster_number = ((i - 1) // 5) + 1
        household = f"H{i:02d}"
        cluster = f"C{cluster_number:02d}"

        wn.add_junction(household, base_demand=0.0002,
                        elevation=15 + (i % 5))

        wn.add_pipe(f"HP{i:02d}", cluster, household,
                    length=50, diameter=0.04, roughness=100)

    wn.options.time.duration = 0

    return wn

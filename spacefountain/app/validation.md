# Validation

`npm run test:run` checks the following.

| Check | Compared with | Tolerance |
|---|---|---|
| Air density and pressure at 0, 11, 20, 50, 100 km | US Standard Atmosphere 1976 | 0.5% or better |
| Sphere drag at low, middle and free-molecular limits | Stokes, textbook and kinetic theory | 5%, range, range |
| No tower and no losses | Ballistic flight | 1e-4 m/s |
| Base thrust | All weight plus anchor tension | 1 in 100,000 |
| Beam power | Sum of modelled losses | 1 in 100,000 |
| Halving and doubling the grid | Itself | 1 in 10,000 |
| Buckling height of the beam model | Greenhill, `(7.837 EI/w)^(1/3)` | 2% |
| Bench head settling | Static balance | 5 mm |

## By hand

Bench rig: 20 mm steel balls weigh 32.9 g, so 30 a second is 0.986 kg/s. At 1.89 m they arrive at 9.11 m/s and leave at `9.11 exp(-0.05 pi) = 7.79`. Lift is `0.986 x (9.11 + 7.79) = 16.7 N`, the weight of the 1.7 kg head.

None of this has been compared with hardware. The bench rig exists to do that.

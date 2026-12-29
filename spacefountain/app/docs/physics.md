# Physics model

SI units throughout. Every equation here is in `src/core` and shown live in the Math tab.

## Streams and tower (`fountain.ts`)

Mass flow `mdot` goes up at speed `u(z)` and down at `w(z)`. Couplers take lift `f_u` and `f_d` per metre.

- Rising: `u du/dz = -g(z) - f_u u / mdot - D(u)/m`
- Falling: `w dw/dz = -g(z) - f_d w / mdot + D(w)/m`
- Every metre weightless: `f_u + f_d + gas = mu g(z)`
- Couplers powered by the rising stream: `f_d w = eta f_u u`
- Bends: `v_out = v_in exp(-theta / (L/D))`
- Push on the head: `F = mdot (u_H + w_H)`

The two speeds are tied at the head, so both are integrated from the head down with RK4 and the head speed is solved to match the launch speed.

Two whole-system laws are tested, not assumed:

- Momentum: `mdot (u_0 + w_0)` equals head, tower and in-flight pellet weight plus anchor tension.
- Energy: beam power equals coupler, bend and gas losses.

## Environment

- US Standard Atmosphere 1976, with the published table from 86 to 500 km.
- Inverse-square gravity.
- Sphere drag from Morrison (2013) in continuum flow, bridged to free-molecular drag on Knudsen number.
- Wind: 1/7 power law near the ground and a Gaussian jet stream at 11 km.

## Sideways stability (`lateral.ts`)

`m y_tt + EI y'''' + (P y')' = q_wind + q_control`

`P(z)` is the whole weight above `z`, pellets included. A stream forced round a curve pushes outward by its momentum flow, so the stream lifts the tower but gives it no sideways stiffness. Past the self-buckling height, `(7.837 EI / w)^(1/3)`, the tower needs active control. The Coriolis pushes on the two streams cancel and leave a small twist.

## Bench rig (`bench.ts`)

Balls fly freely in sea-level air and turn in a friction bend. Lift on a head moving at `h'` is `mdot (u - h')^2 / u (1 + exp(-k pi))`. Lift fades with height, so the head finds its own level.

## Assumptions to challenge first

These are guesses or idealisations. They decide whether the full-size tower is possible.

1. **Bend lift-to-drag of 3000** and **coupler efficiency of 98%** at up to 3.2 km/s are targets, not measured values.
2. **Side control** is an ideal actuator with limited force and no delay. How to supply that force along 100 km is unsolved here.
3. The lateral model has 100 segments. Shorter ripples are assumed to be handled locally by the couplers.
4. Pellets keep perfect spacing. Drift, collisions and wear are not modelled.
5. The tower is uniform. It has no taper, joints, fatigue, icing or lightning.
6. Tube pumps, magnet cooling and climbers are not in the power figure.
7. Collapse treats sections as separate pieces with no contact between them.
8. The bend friction of 0.05 and motor efficiency of 45% on the bench rig are starting guesses. Measure them.

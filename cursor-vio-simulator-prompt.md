# Build: Synthetic Monocular Camera + IMU Simulator for VIO/SLAM Development

## Goal

Build a React + Three.js web app that simulates a monocular camera rigidly
mounted on a moving body, inside a closed, feature-textured room. The app
must emit **synchronized synthetic camera frames and IMU measurements**,
plus **ground-truth pose and ground-truth 3D feature-point positions**, so
a VIO/SLAM pipeline can be developed and validated before real hardware
data is available.

This is not just a visualization toy — the IMU and camera data must be
physically derived from the simulated rigid-body motion, and the export
format must be directly consumable by existing VIO systems (VINS-Mono,
OpenVINS, Kimera, ORB-SLAM3 all support the **EuRoC MAV dataset format**,
so target that as the export layout).

## Tech Stack

- React (Vite)
- `@react-three/fiber` + `@react-three/drei` (Three.js via React)
- `zustand` for simulation state (pose, velocity, recording state)
- `jszip` for packaging exported datasets client-side
- Plain Canvas 2D for the live IMU strip-chart (no need for a charting lib)

## Scene Requirements

1. A closed rectangular room (box interior, walls + floor + ceiling),
   dimensions configurable (default 6m x 6m x 3m).
2. Every interior surface uses a **feature-rich texture** — high spatial-frequency,
   non-repetitive, well-textured for feature detectors (ORB/FAST/SIFT-like)
   to find corners on. Implementation:
   - Look for `/public/textures/room-texture.jpg` first (this is where I'll drop
     my real reference image).
   - If absent, procedurally generate a fallback texture on a `<canvas>`:
     a dense random grid of distinct shapes (checkerboard corners + AprilTag-style
     square markers + random grayscale noise patches) so there's no ambiguity
     even without a real image.
   - Wrap this in a single `getRoomTexture()` loader so swapping in a real
     image later is a one-line change.
3. Place a known set of **3D feature points** at fixed, hardcoded world
   coordinates on the walls/floor (e.g. the corners of the printed markers).
   Since this is synthetic, we know their true 3D positions exactly — export
   this as the ground-truth map for evaluating the mapping module later.

## Camera Model

- The "monocular camera" is a `PerspectiveCamera` rigidly attached to a
  simulated body frame (position `p`, orientation quaternion `q`).
- Render **two views** from the same scene:
  1. **Sensor feed** (small offscreen canvas / render target) — this is
     the actual first-person view the camera "sees." This is what gets
     captured as frames.
  2. **Debug/world view** (third-person orbit view) — shows the room,
     the camera frustum, the live trajectory trail, and the ground-truth
     feature points. Useful for visually confirming behavior; not exported.
- Expose and export camera intrinsics (fx, fy, cx, cy, resolution) as a
  fixed config — no distortion needed since it's synthetic, but leave a
  hook for a simple barrel-distortion shader pass later if needed.

## Control Scheme (Keyboard)

- Arrow Up/Down → forward/backward thrust (body-frame X)
- Arrow Left/Right → yaw rate
- `A` / `D` → strafe left/right
- `W` / `S` → pitch (or use for elevation, your choice) — pick one and note it
- `Q` / `E` → roll
- Do **not** teleport the camera on keypress. Keys set a target body-frame
  acceleration / angular velocity; integrate motion smoothly with damping.
  This is important — realistic, continuous motion is what makes the
  differentiated IMU signal meaningful. Sudden position jumps will produce
  garbage IMU spikes.

## Motion Integration & IMU Derivation (the core physics — implement carefully)

Maintain simulation state per physics tick (fixed timestep, e.g. 200 Hz):

- Position `p(t)`, velocity `v(t)` (world frame)
- Orientation quaternion `q(t)`, angular velocity `ω(t)` (body frame)

Each tick:
```
a_body = controlInput.acceleration        // from keyboard, body frame
a_world = q.rotate(a_body)
v += a_world * dt
p += v * dt

ω = controlInput.angularVelocity          // body frame, from keyboard
q = integrateQuaternion(q, ω, dt)         // e.g. exponential map / small-angle update
```

Derive IMU measurements from this same state (do not re-differentiate
rendered frames — use the analytic values you already have):

- **Gyroscope**: `ω_meas = ω + bias_gyro + noise_gyro`
- **Accelerometer**: measures *specific force*, i.e. true acceleration minus
  gravity, expressed in the body frame:
  `a_meas = R(q)^T * (a_world - g_world) + bias_accel + noise_accel`
  where `g_world = [0, -9.81, 0]` (or your up-axis convention).
- Bias: slow random-walk drift per axis (small, configurable).
- Noise: zero-mean Gaussian, configurable standard deviation per axis for
  both gyro and accel.
- IMU should run faster than the camera (default: camera 30 Hz, IMU 200 Hz)
  — this rate mismatch is realistic and something the fusion module will
  need to handle, matching real sensor behavior.

Log the exact, noise-free `p(t)` and `q(t)` at every camera timestamp as
**ground truth trajectory** — this is what you'll diff the VIO output against.

## Data Export Format (EuRoC-style layout)

On "Export Dataset," package via JSZip into:

```
dataset/
  mav0/
    cam0/
      data/
        <timestamp_ns>.png        (one per captured frame)
      data.csv                    (timestamp, filename)
      sensor.yaml                 (intrinsics, resolution, camera model)
    imu0/
      data.csv                    (timestamp, gyro_x/y/z, accel_x/y/z)
      sensor.yaml                 (noise density, bias params, rate)
    body.yaml                     (camera-IMU extrinsics T_bs)
    groundtruth/
      data.csv                    (timestamp, p_xyz, q_wxyz, v_xyz)
    map_groundtruth.csv           (extra: known 3D feature point positions —
                                    not part of the EuRoC spec, but useful
                                    for evaluating your mapping module)
```

Since extrinsics and intrinsics are synthetic and known exactly, hardcode
them into the exported yaml rather than trying to "calibrate" anything.

## UI Layout

- Left: debug/world 3D view (orbit-controllable, shows frustum + trail + feature dots)
- Right: sensor feed (raw first-person camera view, this is "what the camera sees")
- Bottom strip: live IMU accel/gyro plot (scrolling canvas line chart)
- Control panel:
  - Start/Stop recording
  - Camera rate / IMU rate inputs
  - Noise & bias sliders (gyro, accel)
  - "Export Dataset" button (triggers zip download)
  - Current pose readout (position, orientation, velocity) for debugging

## Suggested File Structure

```
src/
  App.jsx
  components/
    WorldView.jsx        // debug third-person scene
    SensorView.jsx        // first-person captured feed
    ControlsPanel.jsx
    IMUStripChart.jsx
  engine/
    PoseIntegrator.js      // rigid body integration
    IMUModel.js            // specific-force + gyro derivation, noise/bias
    CameraModel.js         // intrinsics, frame capture
    DatasetExporter.js      // EuRoC-format zip builder
  hooks/
    useKeyboardControls.js
    useSimulationLoop.js    // fixed-timestep tick driving PoseIntegrator + IMUModel
  textures/
    getRoomTexture.js       // loads /public/textures/room-texture.jpg or procedural fallback
  store/
    simStore.js             // zustand store: pose, velocity, recording state, config
```

## Build Order (do this incrementally, verify each phase before moving on)

1. Room scene + texture (real or procedural) + orbit debug view.
2. Keyboard control → smooth body-frame velocity/angular-velocity integration.
3. IMU model wired to the same integrator state, with live strip chart.
4. First-person sensor view rendered to its own canvas at fixed camera rate.
5. Recording: buffer frames + IMU samples + ground truth with timestamps.
6. EuRoC-format export (zip download).
7. Polish: noise/bias sliders, feature-point ground-truth overlay, config panel.

## Notes / Assumptions to flag back to me if wrong

- No reference texture image was available when this prompt was written —
  using a procedural feature-rich fallback until I drop in the real one.
- Assuming a single up-axis convention (Y-up, Three.js default) throughout
  gravity and pose math — flag if you switch this.
- Assuming fixed, known camera-IMU extrinsics (rigid rigid-body mount, no
  calibration step needed) since everything is synthetic ground truth.

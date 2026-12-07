// ravgo.dev/work: the briefing page you share mid-interview.
// Unlisted (not in the menu, hidden from search engines). Each entry becomes
// one folder with its own link, e.g. ravgo.dev/work#monte-carlo, so you can
// jump straight to whatever you're asked about.
//
// media: a list of any of these (shown in order; the first is the big one)
//   { img: '/work/pid/demo.webp', caption: '...' }      a picture, put the file in public/work/...
//   { video: '/work/pid/valves.mp4', caption: '...' }   a short clip (keep it small; loops muted)
//   { youtube: 'VIDEO_ID', caption: '...' }             the id from youtube.com/watch?v=VIDEO_ID
// Leave media empty and the folder shows a placeholder for it.
//
// stats: big numbers, as [label, value]. links: [label, url].

export const intro = {
  title: 'Work',
  lede: 'The plots, clips and data behind my projects. Jump to any folder, everything here is one click deep.',
}

export const work = [
  {
    id: 'pid',
    title: 'P&ID Control Software',
    where: 'SARP | Ground support',
    when: '2026 – now',
    role: 'Project lead',
    summary: 'Operator software that automates test procedures and drives the valves on our liquid propellant systems, verified on real hardware with live telemetry.',
    stats: [['Front end', '~10k lines'], ['Stack', 'React | gRPC'], ['Tested on', 'Real valves']],
    media: [],
    todo: 'Demo clip of the tool actuating valves | screenshot of the node graph',
    links: [],
  },
  {
    id: 'monte-carlo',
    title: 'State Estimation',
    where: 'SARP | Flight software',
    when: '2026 – now',
    role: 'Sensor fusion lead',
    summary: 'Embedded C state-estimation library for the flight computer: a Kalman filter core and event detection that needs 2 of 3 independent signals to agree.',
    stats: [['Monte Carlo', '200 flights'], ['Events caught', '100%'], ['Footprint', '2.9 KB'], ['Rate', '400 Hz']],
    media: [],
    todo: 'Monte Carlo plots: estimated vs. true altitude, event timing spread across runs',
    links: [],
  },
  {
    id: 'mekf',
    title: 'Quaternion MEKF',
    where: 'SARP | In progress',
    when: '2026 – now',
    role: 'Sensor fusion lead',
    summary: 'Extending the filter to full 3D attitude with a multiplicative EKF, to predict apogee and landing site in flight.',
    stats: [['Target', 'STM32'], ['Predicts', 'Apogee | landing']],
    media: [],
    todo: 'Attitude estimate vs. truth plot, landing-site prediction scatter',
    links: [],
  },
  {
    id: 'interferometer',
    title: 'Static Friction as a Spring',
    where: 'Bellevue College | Optics lab',
    when: 'Spring 2026',
    role: 'Undergraduate researcher',
    summary: 'Built a Michelson interferometer to measure whether static friction acts as a Hookean spring. Loading and unloading agreed within uncertainty.',
    stats: [['Stiffness k', '1.263 ± 0.015 GN/m'], ['Resolution', '300 nm'], ['Iterations', '4']],
    media: [],
    todo: 'Force vs. displacement fit with error bars | photo of the setup | link to the paper',
    links: [],
  },
  {
    id: 'astro',
    title: 'Deep-Sky Imaging',
    where: 'Personal',
    when: 'Ongoing',
    role: 'Builder',
    summary: 'A custom imaging rig with closed-loop autoguiding, a motorized focuser, a cooled full-spectrum camera and a 3D-printed Newtonian.',
    stats: [['Tracked', 'C/2025 A6'], ['Data', 'Months of photometry']],
    media: [],
    todo: 'Best astro shots | comet brightness-over-time plot | photo of the rig',
    links: [],
  },
  {
    id: 'robot',
    title: 'Self-Balancing Robot',
    where: 'Middle school science fair',
    when: 'Where it started',
    role: 'Everything',
    summary: 'My first control system: a PID loop on a microcontroller keeping a two-wheeled robot upright on stepper motors.',
    stats: [['Control', 'PID'], ['Drive', 'Steppers']],
    media: [],
    todo: 'YouTube video of the build',
    links: [],
  },
]

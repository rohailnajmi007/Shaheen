// Background music (owner 2026-11-22): plays from the first click / key press (browsers
// block sound before that), through the menus and the flight, one track after another,
// in random order (owner 2026-12-10: was a fixed order from a fixed first song). Player in the bottom right (src/ui/music.js):
// title, play / pause, next.
// Add a song: put the file in public/audio/ and add a line here (title as shown; start =
// seconds into the file where it begins playing; era = which era's playlist it is in:
// 'modern' (default) or '1965' (owner 2026-11-22: the 1965 songs play only when the 1965
// era is picked on the start screen or a 1965 jet is flying).
// vol: louder in the menus, the pre-flight briefing and the debrief; flightVol: quieter in
// the background while flying (owner). Every flight or mission starts on a new random song
// (owner 2026-12-10). noRepeat: a song isn't picked again until this many others have played
// (1: never the last two). fadeS: fade in / out (starts,
// stops, track changes, louder / quieter); duck: music level while the crash song plays (0 = silent).
export const MUSIC = {
  vol: 0.6,
  flightVol: 0.2,
  fadeS: 1.2,
  duck: 0,
  noRepeat: 1,
  tracks: [
    { title: 'Aasmaan', file: '/audio/aasmaan.mp4', start: 0 },
    { title: 'Sher Dil', file: '/audio/sherdil.mp4', start: 24 },
    { title: 'Jazba', file: '/audio/jazba.mp4', start: 23 },
    { title: 'Main Urra', file: '/audio/mainurra.mp4', start: 0 },
    { title: 'In Fizaon Sai Aage', file: '/audio/fizaonsaiaage.mp4', start: 186 }, // owner 2026-12-10: from 3:06
    { title: 'Jilawatan', file: '/audio/jilawatan.mp4', start: 152 }, // owner 2026-12-10: from 2:32
    { title: 'Aesay Hum Jiyen', file: '/audio/aesayhumjiyen.mp4', start: 65, era: '1965' },
    { title: 'In Fizaon Se Aagay', file: '/audio/fizaonseaagay.mp4', start: 78, era: '1965' },
  ],
};

/* Wili's Veil: ambient sound. Everything is synthesised live with the Web Audio API, no audio files.
 *
 * API
 *   Sound.init()            call only after a user gesture; does nothing unless localStorage 'wv-sound' === 'on'
 *   Sound.setScene(name)    'plan' | 'theatre' | 'hall' | 'pit' | 'foyer' | 'backstage' | 'archive' | 'street' | 'act1' | 'act2',
 *                           4-6 s crossfade ('plan' = orchestra tuning up; 'theatre' = the corridors between the rooms)
 *   Sound.swell()           ~3 s orchestral swell (curtain to dust); returns seconds, 0 if silent
 *   Sound.playMotif(name)   'giselle' | 'love' | 'wilis': Adam's theme as Adam's full phrase (8-9 bars, to its cadence) with its harmony,
 *                           small orchestra; Promise of seconds
 *   Sound.stopMotif()       fade out a motif in progress
 *   Sound.setProgress(p)    0..1 along the road; Act I fades into Act II around 0.45
 *   Sound.setSceneCue(i)    plot scene 0..10 on the scene bar (0-6 Act I, 7-10 Act II), -1 = none: the music Adam wrote for
 *                           that scene (see CUES), slow, on a small orchestra over the act's ambience; 0.6 s settle then a
 *                           5 s equal-power crossfade; heard only in act1/act2
 *   Sound.mute(bool)        fade out / in; the context is suspended while muted or while the tab is hidden
 *
 * Design: one master (quiet) -> soft limiter -> output. One generated-impulse-response reverb shared by all layers.
 * Layers (theatre / act1 / act2) each have a fade gain. A layer only builds its persistent sources while it is audible
 * and tears them down after it has been silent for a while. Transient voices (bells, chirps, phrase notes) are capped.
 * Every envelope attacks over at least 80 ms, so nothing clicks or startles.
 *
 * Rooms (comment 67h): every room of the hall has its own ambience layer (audience talk and glasses in the hall, the
 * crowd in the foyer, boards, ropes and steps backstage, a clock in the archive, rain and carriages on the street), and
 * the theme bed plays in all of them, heard through each room's walls (BED_AT).
 *
 * Themes: transcribed Adam motifs (see MOTIFS) surface rarely inside the phrase layer, on by
 * default; Sound.useMotifs(false) turns them off. All other phrases are original modal figures, not quotations.
 */
const Sound = (() => {
  'use strict';

  const MAX_TRANSIENT = 28;          // celesta, harp and glass voices are light (one to four sines each)
  const MASTER_LEVEL = 0.42;        // overall level, kept low (lowered from 0.6 after a listen: too loud) (about -24 LUFS-ish, check with Sound.level())
  let vol = 1;                       // the visitor's volume, 0..1, on top of the master level (Sound.volume)
  const BED_LEVEL = 1;               // the theme bed, against the pit's full theme
  const MIN_ATTACK = 0.08;           // seconds; no envelope is faster than this
  const ACT2_AT = 0.45;
  const DRONE_LEVEL = 0.35;          // comment 66f: less hum, the place itself (birds, leaves, water, night insects) carries the scene              // progress where Act I hands over to Act II

  // ---- Motifs from Adam's score. [semitones above the motif's tonic or null for a rest, beats (quarter = 1)] ----
  // Only transcribed motifs (notes !== null) ever play. Each surfaces rarely (MOTIF_CHANCE per phrase), stretched 3-6x.
  const MOTIF_CHANCE = 0.3;
  const MOTIFS = {
    // Source: Adam, Giselle, ou les Wilis, piano reduction by Cornette, Meissonnier, Paris 1841 (plate J.M. 1311),
    // IMSLP #706471, PDF p. 19 (printed p. 9), No. 3 "Entrée de Giselle", section "Andante (Scène d'amour)",
    // bars 1-3 of the Andante (pickup + 2 bars), right hand. Key signature G major (1 sharp), common time.
    // Tonic = G5 as written; plays transposed to the layer root. Certainty: high (re-read at 600 dpi).
    love: { name: "Love theme (Scène d'amour, Act I)", act: 'act1', verified: true, certainty: 'medium',
      notes: [[4, 0.75], [5, 0.25],
              [2, 0.5], [null, 0.5], [-6, 0.75], [-3, 0.25], [-5, 0.5], [null, 0.5], [2, 0.75], [4, 0.25],
              [0, 0.5], [null, 0.5], [-6, 0.75], [-3, 0.25], [-5, 0.5], [null, 0.5], [-1, 0.75], [0, 0.25]] },
    // Source: same edition, PDF p. 18 (printed p. 8), No. 3 "Entrée de Giselle", "All.o moto di danza (Entrée de Giselle)",
    // bars 1-4 of the Allegro, right hand, top voice. Key signature G major (1 sharp), 6/8 (dotted quarter = 1.5 beats).
    // Tonic = G5 as written. Bar 1 D5 tied (5 eighths) + D5; bars 2-3 D5 rest B5 twice; bar 4 B5 G#5 A5 B5(quarter) A5.
    // Certainty: high (re-read at 600 dpi; the phrase runs on below).
    giselle: { name: "Giselle's entrance (Act I)", act: 'act1', verified: true, certainty: 'medium',
      notes: [[-5, 2.5], [-5, 0.5],
              [-5, 0.5], [null, 0.5], [4, 0.5], [-5, 0.5], [null, 0.5], [4, 0.5],
              [-5, 0.5], [null, 0.5], [4, 0.5], [-5, 0.5], [null, 0.5], [4, 0.5],
              [4, 0.5], [1, 0.5], [2, 0.5], [4, 1], [2, 0.5]] },
    // Source: same edition, PDF p. 72 (printed p. 62), No. 10 "Apparition et scène de Myrtha", Andante, 3/4,
    // melody 8va (upper voice), system 2 bar 5 to system 3 bar 2 (bars 5-8). Key signature E-flat major (3 flats).
    // Tonic = Eb5 as written (sounds an octave higher). Bar 5 Eb5(half) G5 | G5(tied) F5 Eb5 | Eb5(tied) D5 C5 | C5(half) Bb4.
    // Ties merged. Certainty: high (re-read at 600 dpi; the period runs on below).
    wilis: { name: "Myrtha / the Wilis (Act II)", act: 'act2', verified: true, certainty: 'medium',
      notes: [[0, 2], [4, 2], [2, 1], [0, 2], [-1, 1], [-3, 1], [-3, 2], [-5, 1]] },
    // Source: same edition, PDF p. 25 (printed p. 15), "Valse", All.o con moto, 3/4, key signature D major (2 sharps),
    // right hand, bars 2-5 (bar 1 is a rest). Tonic = D5 as written. Bar 2 rest, G#5-A5 twice; bar 3 D6 F#5 G5 (trill);
    // bar 4 A5, G#5-A5 twice; bar 5 D6 F#5. Certainty: medium (the 16th-plus-8th rhythm of the pairs is read, not sure).
    valse: { name: 'Valse (Act I)', act: 'act1', verified: true, certainty: 'medium',
      notes: [[6, 0.25], [7, 0.5], [null, 0.25], [6, 0.25], [7, 0.5], [null, 0.25],
              [12, 0.5], [null, 0.5], [4, 0.5], [null, 0.5], [5, 1],
              [7, 0.5], [null, 0.5], [6, 0.25], [7, 0.5], [null, 0.25], [6, 0.25], [7, 0.5], [null, 0.25],
              [12, 0.5], [null, 0.5], [4, 1]] },
    // Source: same edition, PDF p. 32 (printed p. 22), No. 5 "La Chasse", Allegro "(Bruit de chasse)", 6/8, D major,
    // left hand, horn call in thirds, top voice, bars 1-3. Tonic = D4 as written. Bar 1 E4 (dotted quarter) F#4, rest, D4;
    // bar 2 the same; bar 3 E4, rest, F#4, A4 (quarter), F#4. Read at 4x with the ledger lines counted:
    // confirmed, and bar 4 (A4 G4 F#4 E4) read; bars 5-8 repeat 1-4 (phrase below). Certainty: medium.
    chasse: { name: 'The hunt (La Chasse, Act I)', act: 'act1', verified: true, certainty: 'medium',
      notes: [[2, 1.5], [4, 0.5], [null, 0.5], [0, 0.5],
              [2, 1.5], [4, 0.5], [null, 0.5], [0, 0.5],
              [2, 0.5], [null, 0.5], [4, 0.5], [7, 1], [4, 0.5]] },
    // Source: same edition, PDF p. 104 (printed p. 94), No. 15 "Grand pas de deux", Andante, common time, C major,
    // right hand, bars 1-2. Tonic = C5 as written. Bar 1 C4 (tied into a 16th) E4 G4 B4, C5 (tied into a 16th) B4 C5 E5;
    // bar 2 G5 (dotted half), A-flat5. Certainty: low (B4 against C5 and the flat in bar 2 are the least sure).
    pdd: { name: 'Grand pas de deux, Andante (Act II)', act: 'act2', verified: true, certainty: 'low',
      notes: [[-12, 1.25], [-8, 0.25], [-5, 0.25], [-1, 0.25], [0, 1.25], [-1, 0.25], [0, 0.25], [4, 0.25], [7, 3], [8, 1]] },
    // ---- The scene numbers: each plot scene plays the music Adam wrote for that moment. Same edition, read
    // bar by bar from 200 dpi renders with the staff lines found and labelled. inner: the other voices of the right hand
    // (or of the horn call), same format, played by violas and second violins. pool: false keeps a figure that is not a
    // tune (a rhythm on one note, a call) out of the act layers' random phrases.
    // Source: PDF p. 14 (printed p. 4), No. 1 "Les Vendanges", Allegro "(Mouv.t joyeux des vendangeurs)", cut time,
    // G major, bars 3-10 (bars 1-2 are the left hand's G-D drone alone). Top voice over thirds that move beneath it;
    // the phrase closes on G in bar 10. Tonic = G4 as written. Certainty: medium (top voice); the thirds are read medium.
    vendanges: { name: 'Les Vendanges (No. 1, Act I)', act: 'act1', verified: true, certainty: 'medium',
      notes: [[4, 2], [2, 1], [0, 1], [7, 8], [7, 1], [9, 1], [7, 2], [7, 1], [null, 1], [2, 1], [0, 1], [7, 7], [9, 1], [11, 2], [12, 1], [null, 1]],
      inner: [
        [[4, 2], [2, 1], [0, 1], [-1, 2], [0, 1], [2, 1], [5, 1], [2, 0.5], [4, 0.5], [5, 1], [4, 1], [2, 3], [5, 1], [4, 2], [2, 1], [0, 1],
          [-1, 2], [0, 1], [2, 1], [4, 1], [2, 0.5], [4, 0.5], [5, 2], [7, 2], [7, 1], [null, 1]],
        [[0, 2], [-1, 1], [-3, 1], [-5, 2], [-3, 1], [-1, 1], [2, 1], [-1, 0.5], [0, 0.5], [2, 1], [0, 1], [-1, 3], [2, 1], [0, 2], [-1, 1], [-3, 1],
          [-5, 2], [-3, 1], [-1, 1], [0, 1], [-1, 0.5], [0, 0.5], [2, 2], [4, 2], [4, 1], [null, 1]]] },
    // Source: PDF p. 30 (printed p. 20), All.o Moderato "(Entrée de la mère de Giselle)", cut time, F major, bars 1-8,
    // the tune in octaves (F4-F5) over a bass-and-chord left hand. Bars 5-7 repeat bars 1-3; bar 8 closes on F.
    // Tonic = F5 as written. Certainty: medium (pitches high); harmony read as F and C7, low.
    berthe: { name: 'Berthe\'s entrance (Act I)', act: 'act1', verified: true, certainty: 'medium', oct: true,
      notes: [[0, 0.5], [null, 0.5], [0, 2], [2, 0.5], [null, 0.5], [0, 0.5], [null, 0.5], [2, 0.5], [null, 0.5], [0, 2],
        [2, 0.5], [null, 0.5], [2, 2], [4, 0.5], [null, 0.5], [2, 0.5], [null, 0.5], [7, 0.5], [null, 0.5], [5, 1], [4, 0.5], [null, 0.5],
        [0, 0.5], [null, 0.5], [0, 2], [2, 0.5], [null, 0.5], [0, 0.5], [null, 0.5], [2, 0.5], [null, 0.5], [0, 2],
        [2, 0.5], [null, 0.5], [2, 2], [4, 0.5], [null, 0.5], [2, 0.5], [null, 0.5], [7, 0.5], [null, 0.5], [0, 0.5], [null, 1.5]] },
    // Source: PDF p. 30 (printed p. 20), All.o "(Tu seras changée en Wilis.)", cut time, the flats cancelled, bars 1-8 up to
    // "(Frayeur générale)": the tune in octaves creeps up by semitones (D-E-flat, E-flat-F-flat, E-F, F-G-flat) over a
    // tremolo G in the bass. Tonic = C5 as written. Certainty: medium (melody); the left-hand chords are not read (low).
    wiliTale: { name: 'Berthe\'s tale: "Tu seras changée en Wili" (Act I)', act: 'act1', verified: true, certainty: 'medium', oct: true,
      notes: [[2, 1], [2, 2], [3, 1], [2, 1], [3, 1], [2, 2], [3, 1], [3, 2], [4, 1], [3, 1], [4, 1], [3, 2],
        [4, 1], [4, 2], [5, 1], [4, 1], [5, 1], [4, 2], [5, 1], [5, 2], [6, 1], [5, 1], [6, 1], [5, 2]] },
    // Source: PDF p. 56 (printed p. 46), No. 8 "Final", Allegro "(Hilarion s'élance au milieu de la foule)", common time,
    // bars 3-6 (bars 5-6 repeat 3-4): sixteenths circling B3 and a B-major arpeggio, the C neighbour sighing onto B
    // (E minor, the reveal). Tonic = B3 as written. Certainty: medium; bars 1-2 (ff chords) and 7 on not transcribed.
    reveal: { name: 'The reveal (No. 8 Final, Act I)', act: 'act1', verified: true, certainty: 'medium', pool: false,
      notes: [[1, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [4, 0.25], [7, 0.25], [4, 0.25], [1, 1], [0, 0.5], [null, 0.5],
        [1, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [4, 0.25], [7, 0.25], [4, 0.25], [1, 1], [0, 0.5], [null, 0.5],
        [1, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [4, 0.25], [7, 0.25], [4, 0.25], [1, 1], [0, 0.5], [null, 0.5],
        [1, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [0, 0.25], [4, 0.25], [7, 0.25], [4, 0.25], [1, 1], [0, 0.5], [null, 0.5]] },
    // Source: PDF p. 42 (printed p. 32), No. 7 "Marche des vignerons", All.o marcato, common time, bar 1: the drum
    // rhythm on A in octaves (A3-A4) that opens the march. Tonic = A4. Certainty: medium; bar 2 on is not transcribed.
    marche: { name: 'Marche des vignerons, opening (No. 7, Act I)', act: 'act1', verified: true, certainty: 'medium', pool: false, oct: true,
      notes: [[0, 1.75], [0, 0.25], [0, 0.5], [null, 0.25], [0, 0.25], [0, 0.5], [null, 0.25], [0, 0.25]] },
    // Source: PDF p. 66 (printed p. 56), No. 9 "La Halte des chasseurs" (Act II opens), Andante sostenuto, common time,
    // bars 1-2: D in octaves (D4-D5), ff: half, double-dotted quarter and sixteenth, whole. Tonic = D5. Certainty:
    // medium; the tremolo chords from bar 3 are not transcribed.
    halte: { name: 'La Halte des chasseurs, the call (No. 9, Act II)', act: 'act2', verified: true, certainty: 'medium', pool: false, oct: true,
      notes: [[0, 2], [0, 1.75], [0, 0.25], [0, 4]] },
    // Source: PDF p. 80 (printed p. 70), No. 10, All.o con moto, 3/8, B-flat major, bars 2-9 (bar 1 rest): the Wilis'
    // dance, staccato, high above a bass-and-chord left hand; bar 9 turns through B natural to C. Tonic = B-flat5 as
    // written. Certainty: medium (pitches above the staff counted by ledger lines); harmony low.
    wdance: { name: 'The Wilis\' dance (No. 10, Act II)', act: 'act2', verified: true, certainty: 'medium',
      notes: [[4, 0.5], [-3, 0.5], [4, 0.5], [null, 0.5], [4, 0.25], [-3, 0.25], [4, 0.5], [0, 0.5], [4, 0.5], [11, 0.5], [11, 1], [4, 0.5],
        [5, 0.5], [-5, 0.5], [5, 0.5], [null, 0.5], [5, 0.25], [-5, 0.25], [5, 0.5], [null, 0.5], [5, 0.5], [4, 0.5], [1, 1], [2, 0.5]] },
    // Source: PDF p. 91 (printed p. 81), Andante "(Albert reste seul)", common time, key signature one flat (D minor),
    // pickup and bars 1-3: A G# A, B-flat A B-flat A, then D in octave leaps. The D6 of bar 3 is tied into the next
    // system, which is not followed (the phrase stops there). Tonic = D5. Certainty: medium; harmony (A7, D minor) low.
    albert: { name: 'Albrecht alone at the grave (Act II)', act: 'act2', verified: true, certainty: 'medium',
      notes: [[7, 0.5], [6, 0.5], [7, 0.5], [8, 1.5], [7, 0.5], [8, 1.5], [7, 0.5], [0, 2], [12, 3], [0, 2], [12, 2]] },
    // Source: PDF p. 104 (printed p. 94), No. 15 "Grand pas de deux", the Andante after the introduction, common time,
    // A-flat major, bars 1-4: A-flat, the E-flat pickup, A-flat held and turned, the climb to F, and the E-flat 7 bar.
    // Tonic = A-flat4. Certainty: low-medium (the 32nd turn in bar 2 and the sixteenths of bar 4 are the least sure).
    adagio: { name: 'Grand pas de deux, the Andante (No. 15, Act II)', act: 'act2', verified: true, certainty: 'low',
      notes: [[0, 1], [null, 2], [-5, 1], [0, 2.375], [0, 0.125], [2, 0.125], [0, 0.125], [-1, 0.125], [0, 0.125], [4, 0.5], [null, 0.25], [9, 0.25],
        [9, 2.5], [7, 0.5], [6, 0.5], [7, 0.5], [11, 1.5], [14, 0.5], [5, 0.5], [9, 0.5], [7, 0.5], [null, 0.25], [4, 0.25]] },
    // Source: PDF p. 114-115 (printed p. 104-105), the last Andante moderato "(Giselle s'affaisse peu à peu)", common
    // time, F major, bars 1-8: C F A, C A, C B-flat A G F#, A G (a half close); then the same again closing on F. After
    // that the tune breaks into sighs as she disappears (not transcribed). Tonic = F5. Certainty: medium.
    finale: { name: 'Giselle sinks back (the end of Act II)', act: 'act2', verified: true, certainty: 'medium',
      notes: [[-5, 2], [0, 1], [4, 1], [7, 2], [4, 2], [7, 1], [5, 0.5], [4, 0.5], [2, 1], [1, 1], [4, 2], [2, 2],
        [-5, 2], [0, 1], [4, 1], [7, 2], [4, 2], [7, 1], [5, 0.5], [4, 0.5], [5, 1], [-1, 1], [0, 2], [null, 2]] },
  };
  // Full phrases (comments 67b, 68, 75): each theme as Adam wrote it, from the first bar to its cadence, re-read bar by
  // bar from the same 1841 edition at 600 dpi. Nothing is invented: no added bars, no guessed notes.
  {
    const L = MOTIFS.love.notes;
    // Love theme, PDF p. 19 system 5 bar 1 to system 6 bar 5; the reprise on p. 20 (systems 3-4) repeats it note for note
    // and confirms the close. Bar 4 climbs chromatically (G#5 A5 A#5 B5 C6 C#6) to the E6 appoggiatura of bar 5; bars 6-7
    // repeat bars 2-3; bar 8 climbs again and turns down to F#5; bar 9 is a turn in 32nds closing on G5 (beat 3).
    const b4 = [[1, 1.5], [2, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [6, 0.5]];
    MOTIFS.love.phrase = [...L,                                                               // pickup, bars 2-3
      ...b4,                                                                                  // bar 4
      [9, 1.5], [7, 0.5], [4, 0.5], [null, 0.5], [4, 0.75], [5, 0.25],                        // bar 5
      ...L.slice(2),                                                                          // bars 6-7 (= 2-3)
      [1, 1.5], [2, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [-1, 0.5],                            // bar 8
      [2, 0.625], [4, 0.125], [2, 0.125], [1, 0.125], [2, 0.75], [4, 0.25], [0, 2]];          // bar 9: the turn, the close
    // Giselle's entrance, PDF p. 18 system 5: bar 5 runs down from D6 in sixteenths; bars 6-7 repeat bars 2-3; bar 8 is
    // bar 4 with a sixteenth turn up to E6; bar 9 closes on G5 (dotted quarter tied to an eighth).
    const G = MOTIFS.giselle.notes, b23 = G.slice(2, 14);
    MOTIFS.giselle.phrase = [...G,                                                            // bars 1-4
      [7, 0.5], [5, 0.25], [4, 0.25], [2, 0.25], [0, 0.25], [-1, 0.5], [2, 0.25], [0, 0.25], [-1, 0.25], [-3, 0.25],   // bar 5
      ...b23,                                                                                 // bars 6-7 (= 2-3)
      [4, 0.5], [1, 0.5], [2, 0.5], [7, 0.5], [9, 0.25], [7, 0.25], [5, 0.25], [2, 0.25],     // bar 8
      [0, 2], [null, 1]];                                                                     // bar 9
    // Myrtha and the Wilis, PDF p. 72 system 2 bar 5 to system 3 bar 6: an eight-bar period. After the transcribed bars
    // the B-flat holds over the dominant (bars 4-6, re-struck in bar 6) and climbs chromatically to E-flat in bar 8.
    const W = MOTIFS.wilis.notes;
    MOTIFS.wilis.phrase = [...W.slice(0, -1), [-5, 4],                                        // bars 1-5, B-flat tied over
      [-5, 2], [-4, 1], [-3, 1], [-2, 1], [-1, 1],                                            // bars 6-7: B-flat, B, C, C#, D
      [0, 1], [-5, 1], [null, 1]];                                                            // bar 8: E-flat, B-flat
    // Valse, PDF p. 25 system 2: bar 5 is bar 3 again (D6 F#5 G5 with its trill); bar 6 B5 over D#5-E5 pairs;
    // bar 7 B5 E5 E5 (trill); bar 8 A5 and thirds climbing from C#5/A4; bar 9 thirds on to E6/C#6; bar 10 lands on F#6/D6
    // (D major) and the tune begins again. The thirds' lower voice is the inner line.
    const V9 = MOTIFS.valse.notes;
    MOTIFS.valse.phrase = [...V9.slice(0, -3), [12, 0.5], [null, 0.5], [4, 0.5], [null, 0.5], [5, 1],             // bars 2-5
      [9, 0.5], [null, 0.5], [1, 0.25], [2, 0.5], [null, 0.25], [1, 0.25], [2, 0.5], [null, 0.25],                    // bar 6
      [9, 0.5], [null, 0.5], [2, 0.5], [null, 0.5], [2, 1],                                                           // bar 7
      [7, 0.5], [null, 0.5], [-1, 0.5], [0, 0.5], [2, 0.5], [4, 0.5],                                                 // bar 8
      [5, 0.5], [7, 0.5], [9, 0.5], [11, 0.5], [12, 0.5], [14, 0.5], [16, 1.5]];                                      // bars 9-10
    MOTIFS.valse.inner = [[[null, 17], [null, 1], [-5, 0.5], [-3, 0.5], [-1, 0.5], [0, 0.5], [2, 0.5], [4, 0.5], [5, 0.5], [7, 0.5], [9, 0.5], [11, 0.5], [12, 1.5]]];
    // La Chasse: bars 5-8 repeat bars 1-4 note for note; bar 4 runs down A4 G4 F#4 to E4 (over A3: a half close).
    const C4 = [...MOTIFS.chasse.notes, [7, 0.5], [5, 0.5], [4, 0.5], [2, 1], [null, 0.5]];
    MOTIFS.chasse.phrase = [...C4, ...C4];
    const C4i = [[-5, 1.5], [0, 0.5], [null, 0.5], [-8, 0.5], [-5, 1.5], [0, 0.5], [null, 0.5], [-8, 0.5],
      [-5, 0.5], [null, 0.5], [0, 0.5], [4, 1], [0, 0.5], [4, 0.5], [2, 0.5], [0, 0.5], [-5, 1], [null, 0.5]];
    MOTIFS.chasse.inner = [[...C4i, ...C4i]];
  }
  const line = (k) => MOTIFS[k].phrase || MOTIFS[k].notes;
  // Original ambient figures used by default (D major pentatonic for Act I, D minor-ish for Act II).
  const FIGURES = {
    act1: [[[0, 1], [4, 1], [7, 1], [4, 1], [9, 2]], [[7, 1], [9, 1], [4, 2], [2, 1], [0, 2]], [[4, 1], [2, 1], [0, 1], [7, 3]]],
    act2: [[[12, 1], [10, 1], [7, 2], [3, 3]], [[7, 1], [8, 1], [3, 1], [0, 3]], [[15, 2], [12, 1], [10, 1], [7, 3]]],
  };

  let ctx = null, master, limiter, analyser, dry, wetIn, wet, reverb, noiseBuf;
  let scene = 'theatre', progress = 0, muted = false, hidden = false, useMotifs = true, active = 0, reserve = 0, motifLog = [], ready = false;
  const layers = {};

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---- Generated resources ----
  function makeNoise(seconds, kind) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown
    }
    // short crossfade at the loop point so the seam does not tick
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[len - f + i] = d[len - f + i] * (1 - k) + d[i] * k; }
    return b;
  }

  // Large dim hall: stereo noise with an exponential decay that darkens over time (one-pole low-pass, cutoff falls).
  function makeImpulse(seconds, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * seconds), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len, k = 0.55 * Math.pow(1 - t, 1.6) + 0.04;       // coefficient shrinks as the tail ages
        lp += k * ((Math.random() * 2 - 1) - lp);
        const pre = i < sr * 0.03 ? i / (sr * 0.03) : 1;                   // 30 ms ramp-in: no hard onset
        d[i] = lp * Math.pow(1 - t, decay) * pre * 2.2;
      }
    }
    return ir;
  }

  // ---- Envelope helper: attack >= MIN_ATTACK, long exponential-ish release ----
  function env(g, t, attack, peak, hold, release) {
    attack = Math.max(MIN_ATTACK, attack);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.setTargetAtTime(0, t + attack + hold, release / 4);
    return t + attack + hold + release;
  }
  function claim(nodes, endTime) {
    active++;
    setTimeout(() => { active--; nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } }); },
      Math.max(0, (endTime - ctx.currentTime) * 1000) + 150);
  }
  let prio = false;                                                   // the tune itself: a few more voices, so the melody is never the note dropped
  const room = () => active < MAX_TRANSIENT + reserve + (prio ? 10 : 0) && ctx && ctx.state === 'running';

  // ---- Transient voices (each plays into a layer bus) ----
  // Soft pad: detuned sine + triangle through a low-pass, slow swell.
  function padVoice(bus, freq, t, dur, vel) {
    if (!room()) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = 'sine'; b.type = 'triangle'; a.frequency.value = freq; b.frequency.value = freq; a.detune.value = 5; b.detune.value = -6;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(4000, freq * 4); lp.Q.value = 0.3;
    a.connect(lp); b.connect(lp); lp.connect(g); g.connect(bus);
    const end = env(g, t, Math.min(1.4, dur * 0.4), vel, dur * 0.4, Math.max(1.5, dur * 0.8));
    a.start(t); b.start(t); a.stop(end); b.stop(end); claim([a, b, lp, g], end);
  }
  // Glass-like FM bell: sine carrier, inharmonic modulator whose index decays.
  function bellVoice(bus, freq, t, vel, ring) {
    if (!room()) return;
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.frequency.value = freq; mod.frequency.value = freq * 3.5;
    mg.gain.setValueAtTime(freq * 1.4, t); mg.gain.setTargetAtTime(freq * 0.05, t + 0.1, ring / 6);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(bus);
    const end = env(g, t, 0.09, vel, 0.05, ring);
    car.start(t); mod.start(t); car.stop(end); mod.stop(end); claim([car, mod, mg, g], end);
  }
  // Breathy flute: band-passed noise plus a quiet sine, slow attack, light vibrato that arrives late.
  function fluteVoice(bus, freq, t, dur, vel) {
    if (!room()) return;
    const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain();
    const g = ctx.createGain(), ng = ctx.createGain();
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2);
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 25;
    ng.gain.value = 5; o.type = 'sine'; o.frequency.value = freq;
    vib.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(freq * 0.006, t + dur * 0.7);
    vib.connect(vg); vg.connect(o.frequency);
    n.connect(bp); bp.connect(ng); ng.connect(g); o.connect(g); g.connect(bus);
    const end = env(g, t, Math.min(1.2, dur * 0.35), vel, dur * 0.4, Math.max(1.2, dur * 0.6));
    n.start(t); o.start(t); vib.start(t); n.stop(end); o.stop(end); vib.stop(end); claim([n, bp, o, vib, vg, g, ng], end);
  }
  // Bird: a tiny chirp, soft 80 ms onset, quick glide.
  function chirp(bus, t, f0, f1, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.28);
    o.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, 0.04, 0.22);
    o.start(t); o.stop(end); claim([o, g], end);
  }
  // Cuckoo or owl: a round sine note with a soft onset and a slight fall (len in seconds).
  function coo(bus, t, f, vel, len = 0.28) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f * 0.97, t + len);
    lp.type = 'lowpass'; lp.frequency.value = f * 3; o.connect(lp); lp.connect(g); g.connect(bus);
    const end = env(g, t, 0.06, vel, len * 0.6, len * 0.6);
    o.start(t); o.stop(end); claim([o, g, lp], end);
  }
  // Cricket: a high tone chopped into a quick burst of pulses.
  function cricket(bus, t, f, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), m = ctx.createGain(), am = ctx.createOscillator(), ad = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; am.type = 'square'; am.frequency.value = rnd(28, 40); ad.gain.value = 0.5; m.gain.value = 0.5;
    am.connect(ad); ad.connect(m.gain); o.connect(m); m.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.01); g.gain.setTargetAtTime(0, t + 0.07, 0.02);
    const end = t + 0.2; o.start(t); am.start(t); o.stop(end); am.stop(end); claim([o, g, m, am, ad], end);
  }
  // Ghost sigh: sine glissando with a long swell, a breath in noise on top.
  function ghostSigh(bus, t, f0) {
    if (!room()) return;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o2.type = 'sine'; o2.detune.value = 9;
    const f1 = f0 * rnd(0.72, 0.9), len = rnd(6, 9);
    [o, o2].forEach((x) => { x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, t + len); x.connect(g); });
    g.connect(bus);
    const end = env(g, t, 2.2, 0.05, len * 0.3, len * 0.6);
    o.start(t); o2.start(t); o.stop(end); o2.stop(end); claim([o, o2, g], end);
  }

  // ---- Foley for the rooms (comment 67h): voices, glasses, steps, rain ----
  // Percussive foley (glass, a heel, a drop, a clock) is the one other exception to MIN_ATTACK: a 2-5 ms onset, always
  // band-passed, so it ticks the way the real thing does and never as a full-band click.
  // Foley has its own small voice pool, so footsteps and glasses never take a note from the music.
  const MAX_FOLEY = 20; let foley = 0;
  const fRoom = () => foley < MAX_FOLEY && ctx && ctx.state === 'running';
  function claimF(nodes, endTime) {
    foley++;
    setTimeout(() => { foley--; nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } }); }, Math.max(0, (endTime - ctx.currentTime) * 1000) + 150);
  }
  function hit(bus, t, o) {                         // a filtered noise burst: o = { f, q, lv, dec, pan, lp }
    if (!fRoom()) return;
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = noiseBuf.pink; bp.type = o.lp ? 'lowpass' : 'bandpass'; bp.frequency.value = o.f; bp.Q.value = o.q || 2; p.pan.value = o.pan || 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.lv, t + 0.003); g.gain.setTargetAtTime(0, t + 0.004, o.dec);
    s.connect(bp); bp.connect(g); g.connect(p); p.connect(bus);
    const end = t + o.dec * 6; s.start(t, rnd(0, 6)); s.stop(end); claimF([s, bp, g, p], end);
  }
  // A step: heel, then the sole a moment later; boards add a hollow low knock. surface: 'stone' | 'boards' | 'parquet'.
  const SURF = { stone: [1400, 0.025, 0], boards: [420, 0.04, 85], parquet: [800, 0.03, 120] };
  function step(bus, t, lv, pan, surface) {
    const [f, dec, knock] = SURF[surface];
    hit(bus, t, { f: f * rnd(0.85, 1.15), q: 1.6, lv, dec, pan });
    hit(bus, t + rnd(0.05, 0.08), { f: f * 1.6, q: 2.5, lv: lv * 0.4, dec: dec * 0.7, pan });
    if (knock && fRoom()) {
      const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
      o.frequency.setValueAtTime(knock * 1.3, t); o.frequency.exponentialRampToValueAtTime(knock, t + 0.05); p.pan.value = pan;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * 1.6, t + 0.005); g.gain.setTargetAtTime(0, t + 0.006, 0.035);
      o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + 0.3); claimF([o, g, p], t + 0.3);
    }
  }
  // Someone walks past: steps that cross the stereo field, loudest at the middle.
  function walk(bus, surface, lv) {
    const n = 7 + ((Math.random() * 9) | 0), pace = rnd(0.46, 0.62), from = rnd(-0.9, 0.9), to = -from * rnd(0.4, 1);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), near = 0.35 + 0.65 * Math.sin(k * Math.PI);
      const at = i * pace + rnd(0, 0.02);                          // made just ahead, so a long walk holds few voices at once
      setTimeout(() => { if (!hidden && !muted) step(bus, ctx.currentTime + 0.05, lv * near * (i % 2 ? 0.85 : 1), from + (to - from) * k, surface); }, at * 1000);
    }
  }
  // Two glasses touch: a few inharmonic partials that ring for half a second, sometimes a third glass joins.
  function clink(bus, t, lv, pan) {
    if (!fRoom()) return;
    const g = ctx.createGain(), p = ctx.createStereoPanner(), hp = ctx.createBiquadFilter(), f = rnd(2300, 3600), os = [];
    hp.type = 'highpass'; hp.frequency.value = 1500; p.pan.value = pan;
    [[1, 1], [2.32, 0.5], [4.25, 0.22]].forEach(([r, a]) => {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * r * rnd(0.995, 1.005); og.gain.value = a;
      o.connect(og); og.connect(hp); os.push(o, og);
    });
    hp.connect(g); g.connect(p); p.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.002); g.gain.setTargetAtTime(0, t + 0.003, rnd(0.09, 0.16));
    const end = t + 1; os.forEach((o) => o.start && (o.start(t), o.stop(end))); claimF(os.concat([hp, g, p]), end);
  }
  // A rope running through a pulley: stick-slip pulses through a wooden resonance, pitch drifting as the load moves.
  function creak(bus, t, lv) {
    if (!fRoom()) return;
    const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), len = rnd(0.5, 1.4), r = rnd(18, 40);
    o.type = 'square'; o.frequency.setValueAtTime(r, t); o.frequency.linearRampToValueAtTime(r * rnd(0.6, 1.6), t + len);
    bp.type = 'bandpass'; bp.frequency.value = rnd(700, 1300); bp.Q.value = 7;
    o.connect(bp); bp.connect(g); g.connect(bus);
    const end = env(g, t, 0.12, lv, len * 0.6, len * 0.5); o.start(t); o.stop(end); claimF([o, bp, g], end);
  }
  // A raindrop in a puddle or on a sill: a tiny rising plink.
  function drop(bus, t, f, lv, pan) {
    if (!fRoom()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.04); p.pan.value = pan;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.003); g.gain.setTargetAtTime(0, t + 0.005, 0.018);
    o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + 0.15); claimF([o, g, p], t + 0.15);
  }
  // Applause somewhere else in the house: claps thickening and thinning over a few seconds.
  function applause(bus, lv, pan) {
    const t0 = ctx.currentTime + 0.1, len = rnd(2.5, 4.5);
    for (let x = 0; x < len; x += rnd(0.018, 0.045)) {
      const k = x / len, a = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.4);
      if (Math.random() < a) setTimeout(() => { if (!hidden && !muted) hit(bus, ctx.currentTime + 0.03, { f: rnd(1100, 2600), q: 1.2, lv: lv * a, dec: 0.012, pan: pan + rnd(-0.4, 0.4) }); }, x * 1000);
    }
  }
  // A hand bell shaken a few times (the call back to the seats, a stage manager's bell).
  function handBell(bus, lv, pan) {
    const n = 6 + ((Math.random() * 6) | 0);
    for (let i = 0; i < n; i++) setTimeout(() => { if (!hidden && !muted) clink(bus, ctx.currentTime + 0.02, lv * (1 - i / n * 0.5), pan); }, i * rnd(85, 110));
  }
  // A talker: one glottal source (sawtooth) through two vowel formants, a syllable envelope and a falling sentence
  // pitch. Persistent nodes, automated per sentence, so a room of talkers costs a few oscillators, not hundreds of
  // voices. Too far and too many to understand: a murmur. o = { pitch, lv, pan, lp }.
  const VOWELS = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [440, 1020], [300, 870], [660, 1720]];
  function talker(L, o) {
    const src = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner();
    src.type = 'sawtooth'; src.frequency.value = o.pitch;
    f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 8; g2.gain.value = 0.55;
    lp.type = 'lowpass'; lp.frequency.value = o.lp || 2600; p.pan.value = o.pan; g.gain.value = 0;
    src.connect(f1); src.connect(f2); f2.connect(g2); f1.connect(g); g2.connect(g); g.connect(lp); lp.connect(p); p.connect(L.bus);
    src.start(); L.srcs.push(src); L.nodes.push(src, f1, f2, g2, g, lp, p);
    L.lfo(p.pan, rnd(0.015, 0.04), 0.15);                            // people move about: each voice drifts a little
    const say = (laugh) => {                                       // one sentence (or a short laugh), scheduled on the params
      let t = ctx.currentTime + 0.05; const n = laugh ? 4 + ((Math.random() * 3) | 0) : 3 + ((Math.random() * 10) | 0);
      const p0 = o.pitch * (laugh ? 1.5 : rnd(1.05, 1.2));
      for (let i = 0; i < n; i++) {
        const d = laugh ? 0.14 : rnd(0.11, 0.24), v = laugh ? VOWELS[0] : pick(VOWELS), k = i / n, lv = o.lv * (laugh ? 1.1 : rnd(0.55, 1));
        src.frequency.setTargetAtTime(p0 * (1 - 0.22 * k) * rnd(0.96, 1.05), t, 0.04);
        f1.frequency.setTargetAtTime(v[0], t, 0.025); f2.frequency.setTargetAtTime(v[1], t, 0.025);
        g.gain.setTargetAtTime(lv, t, 0.02); g.gain.setTargetAtTime(lv * (laugh ? 0.05 : 0.2), t + d * 0.65, 0.025);
        t += d;
      }
      g.gain.setTargetAtTime(0, t, 0.05);
      return t - ctx.currentTime;
    };
    const next = () => { if (!L.on) return; let len = 1; if (!hidden && !muted) len = say(Math.random() < (o.laugh || 0)); L.timers.push(setTimeout(next, (len + rnd(0.3, 2.6)) * 1000)); };
    L.timers.push(setTimeout(next, rnd(0.2, 3) * 1000));
  }
  // The murmur under the talkers: noise through a voice band, fluttering at syllable rate (two LFOs that never line up).
  function babble(L, lv, f) {
    const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.4; g.gain.value = lv;
    n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g);
    L.lfo(g.gain, 3.1, lv * 0.35); L.lfo(g.gain, 4.7, lv * 0.3); L.lfo(bp.frequency, 0.3, f * 0.2);
  }
  // Room tone: low brown noise.
  function roomTone(L, lv, f) {
    const n = L.noise('brown'), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = f; g.gain.value = lv; n.connect(lp); lp.connect(g); g.connect(L.bus); L.nodes.push(lp, g);
  }

  // ---- Orchestra voices (period pitch: A4 = 435 Hz, French diapason normal 1859; Paris 1841 varied) ----
  const A4 = 435, p435 = (m) => A4 * Math.pow(2, (m - 69) / 12);
  const TONE = {
    oboe:  { type: 'sawtooth', lp: 7,   peak: 1300, pkg: 9, att: 0.18, vib: 0.004, vr: 5.2, rel: 0.5,  det: 4 },
    clar:  { type: 'square',   lp: 5,   peak: 900,  pkg: 3, att: 0.1,  vib: 0.003, vr: 4.8, rel: 0.25, det: 3 },
    flute: { type: 'triangle', lp: 6,   peak: 2000, pkg: 2, att: 0.09, vib: 0.004, vr: 5,   rel: 0.22, det: 2 },
    horn:  { type: 'sawtooth', lp: 2.6, peak: 500,  pkg: 4, att: 0.5,  vib: 0.002, vr: 4.2, rel: 0.9,  det: 5 },
    bow:   { type: 'sawtooth', lp: 4.5, peak: 2400, pkg: 3, att: 0.35, vib: 0.004, vr: 5.4, rel: 0.7,  det: 7 },
  };
  // One pitched wind or string voice: two detuned oscillators -> peaking formant -> low-pass, late vibrato, optional slide from `from`.
  function toneVoice(bus, f, t, dur, vel, o) {
    if (!room()) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    a.type = b.type = o.type; a.detune.value = o.det; b.detune.value = -o.det;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, f * o.lp); lp.Q.value = 0.4;
    pk.type = 'peaking'; pk.frequency.value = o.peak; pk.gain.value = o.pkg; pk.Q.value = 1.5;
    if (o.from) [a, b].forEach((x) => { x.frequency.setValueAtTime(o.from, t); x.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.8)); });
    else { a.frequency.value = f; b.frequency.value = f; }
    vib.frequency.value = o.vr; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * o.vib, t + Math.max(0.3, dur * 0.6));
    vib.connect(vg); vg.connect(a.frequency); vg.connect(b.frequency);
    a.connect(pk); b.connect(pk); pk.connect(lp); lp.connect(g); g.connect(bus);
    const att = o.att, end = env(g, t, att, vel, Math.max(0, dur - att), o.rel);
    a.start(t); b.start(t); vib.start(t); a.stop(end); b.stop(end); vib.stop(end); claim([a, b, vib, vg, pk, lp, g], end);
  }
  // Soft timpani tap: sine with a short downward pitch settle.
  function timpVoice(bus, f, t, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.2);
    o.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, 0.02, 1.3);
    o.start(t); o.stop(end); claim([o, g], end);
  }

  // ---- Layers ----
  // A layer owns a fade gain `out`, persistent sources (`srcs`), and event timers.
  function makeLayer(name, wetAmount, build) {
    const L = { name, weight: 0, on: false, timers: [], srcs: [], nodes: [], offTimer: 0 };
    L.out = ctx.createGain(); L.out.gain.value = 0;
    const toDry = ctx.createGain(), toWet = ctx.createGain();
    toDry.gain.value = 1 - wetAmount * 0.5; toWet.gain.value = wetAmount;
    L.out.connect(toDry); toDry.connect(dry); L.out.connect(toWet); toWet.connect(wetIn);
    L.bus = ctx.createGain(); L.bus.connect(L.out);
    L.start = () => { if (L.on) return; L.on = true; build(L); };
    L.stop = () => {
      L.on = false; L.timers.forEach(clearTimeout); L.timers = [];
      L.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* not started */ } });
      L.nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } });
      L.srcs = []; L.nodes = [];
    };
    L.every = (fn, min, max) => {                   // self-rescheduling random event, only while the layer is on
      const tick = () => { if (!L.on) return; if (!hidden && !muted) fn(); L.timers.push(setTimeout(tick, rnd(min, max) * 1000)); };
      L.timers.push(setTimeout(tick, rnd(min, max) * 0.4 * 1000));
    };
    L.osc = (type, f, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(); L.srcs.push(o); L.nodes.push(o); return o; };
    L.noise = (kind) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf[kind]; s.loop = true; s.loopStart = rnd(0, 2); s.start(); L.srcs.push(s); L.nodes.push(s); return s; };
    // slow wobble of any AudioParam: lfo -> depth -> param
    L.lfo = (param, rate, depth) => { const o = ctx.createOscillator(), d = ctx.createGain(); o.frequency.value = rate; d.gain.value = depth; o.connect(d); d.connect(param); o.start(); L.srcs.push(o); L.nodes.push(o, d); };
    L.phrase = (set, bell) => {                       // surface one phrase, stretched 3-6x, out of the drone
      if (cueCur) return;                             // a scene cue carries the melody
      const root = L.root, stretch = rnd(3, 6), beat = 0.5 * stretch;
      const pool = Object.entries(MOTIFS).filter(([, m]) => m.notes && m.act === name && m.pool !== false);
      let src = pick(set);
      if (useMotifs && pool.length && Math.random() < MOTIF_CHANCE) {
        const [key] = pick(pool); src = line(key);
        motifLog.push({ motif: key, at: +ctx.currentTime.toFixed(1), stretch: +stretch.toFixed(2) }); if (motifLog.length > 8) motifLog.shift();
      }
      let t = ctx.currentTime + 0.5;
      src.forEach(([semi, beats]) => {
        const dur = beats * beat;
        if (semi === null) { t += dur; return; }      // rest
        const f = mtof(root + semi);
        if (bell && Math.random() < 0.55) bellVoice(L.bus, f, t, 0.05, dur + 3);
        else if (Math.random() < 0.5) fluteVoice(L.bus, f, t, dur, 0.05);
        else padVoice(L.bus, f, t, dur, 0.045);
        t += dur;
      });
    };
    layers[name] = L; return L;
  }

  function buildLayers() {
    // Plan: an orchestra tuning up. Oboe gives A, strings slide onto it in open-fifth double stops, woodwinds noodle,
    // a horn note, soft timpani tuning; murmur and room tone underneath. Loose and overlapping, never a melody.
    makeLayer('plan', 0.9, (L) => {
      const rt = L.noise('brown'), rlp = ctx.createBiquadFilter(), rg = ctx.createGain();
      rlp.type = 'lowpass'; rlp.frequency.value = 280; rg.gain.value = 0.14; rt.connect(rlp); rlp.connect(rg); rg.connect(L.bus); L.nodes.push(rlp, rg);
      [[600, 0.9, 0.05, 0.17, 0.02], [1800, 1.5, 0.016, 0.23, 0.01], [380, 4, 0.04, 0.11, 0.015]].forEach(([fq, q, lv, rate, dep]) => {   // murmur
        const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = q; g.gain.value = lv;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g);
        L.lfo(g.gain, rate, dep); L.lfo(bp.frequency, rate * 1.7, fq * 0.25);
      });
      const tune = () => {
        const t = ctx.currentTime + 0.2, k = 1 + rnd(-0.0014, 0.0014), P = (m) => p435(m) * k;
        toneVoice(L.bus, P(69), t, 3.4, 0.045, TONE.oboe);                    // the A
        toneVoice(L.bus, P(57), t + 1.1, 2, 0.02, TONE.clar);                // clarinet answers an octave down
        let ts = t + 1.9;
        [[55, 62], [62, 69], [69, 76]].forEach((pair) => {                  // G-D, D-A, A-E open fifths, sliding up from flat
          if (Math.random() < 0.2) return;
          ts += rnd(0.5, 1.2);
          pair.forEach((m) => toneVoice(L.bus, P(m), ts + rnd(0, 0.15), rnd(2, 3), 0.02,
            Object.assign({}, TONE.bow, { from: P(m) * Math.pow(2, -rnd(0.3, 0.9) / 12), glide: rnd(0.6, 1) })));
        });
        toneVoice(L.bus, P(45), ts - 1, 3.2, 0.03, Object.assign({}, TONE.bow, { from: P(45) * 0.97, att: 0.5 }));   // cello A
      };
      const noodle = () => {
        const sc = [0, 2, 4, 5, 7, 9, 11], flute = Math.random() < 0.5, base = flute ? pick([69, 76]) : pick([57, 64]);
        let d = (Math.random() * 7) | 0, dir = Math.random() < 0.5 ? 1 : -1, t = ctx.currentTime + 0.1;
        const n = 3 + ((Math.random() * 3) | 0), step = rnd(0.16, 0.34);
        for (let i = 0; i < n; i++) {
          const m = base + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7];
          toneVoice(L.bus, p435(m), t, step * rnd(0.9, 1.3), 0.03, flute ? TONE.flute : TONE.clar);
          t += step; d += dir * (Math.random() < 0.8 ? 1 : 2); if (Math.random() < 0.15) dir = -dir;
        }
      };
      const run = () => {                                                // a violin runs up or down a scale, quick and unmeasured
        const sc = [0, 2, 4, 5, 7, 9, 11], up = Math.random() < 0.6, n = 7 + ((Math.random() * 6) | 0), base = pick([55, 62, 67]);
        let t = ctx.currentTime + 0.1; const step = rnd(0.06, 0.1);
        for (let i = 0; i < n; i++) {
          const d = up ? i : n - 1 - i, m = base + 12 * Math.floor(d / 7) + sc[d % 7];
          toneVoice(L.bus, p435(m), t, step * 1.6, 0.022, Object.assign({}, TONE.bow, { att: 0.05, rel: 0.12, vr: 6 })); t += step;
        }
      };
      const trill = () => {                                              // a flute worries a note against its neighbour
        const m = pick([76, 79, 81]), n = 8 + ((Math.random() * 8) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { toneVoice(L.bus, p435(m + (i % 2 ? 2 : 0)), t, 0.13, 0.02, TONE.flute); t += 0.085; }
        toneVoice(L.bus, p435(m), t, 0.5, 0.022, TONE.flute);
      };
      const gliss = () => {                                              // the harp runs through its strings
        const sc = [0, 2, 4, 5, 7, 9, 11], base = pick([45, 52, 57]), n = 9 + ((Math.random() * 6) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { harpPluck(L.bus, p435(base + 12 * Math.floor(i / 7) + sc[i % 7]), t, 0.04); t += rnd(0.05, 0.075); }
      };
      const oboeA = () => {                                              // the oboe calls the A twice, the way a leader does
        const t = ctx.currentTime + 0.1;
        toneVoice(L.bus, p435(69), t, 1.4, 0.034, TONE.oboe); toneVoice(L.bus, p435(69), t + 1.9, 2.2, 0.036, TONE.oboe);
      };
      const horn = () => toneVoice(L.bus, p435(pick([57, 53, 50])), ctx.currentTime + 0.1, rnd(2.5, 4), 0.03, TONE.horn);
      const timp = () => {                                               // taps converge on the pitch, as if tuning
        const f = p435(pick([45, 50])), n = 2 + ((Math.random() * 3) | 0); let t = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) { timpVoice(L.bus, f * Math.pow(2, -0.6 * (n - 1 - i) / 12), t, 0.07); t += rnd(0.4, 0.8); }
      };
      L.timers.push(setTimeout(() => { if (L.on && !hidden && !muted) tune(); }, 700));
      L.every(tune, 10, 16); L.every(noodle, 1.3, 3.2); L.every(horn, 6, 12); L.every(timp, 5, 10);
      L.every(run, 4, 9); L.every(trill, 5, 10); L.every(gliss, 7, 14); L.every(oboeA, 8, 14);
    });

    // Theatre: a large dim hall. Room tone, and a faint orchestra-tuning shimmer around A = 430-435 Hz (period nod).
    makeLayer('theatre', 0.85, (L) => {
      const n = L.noise('brown'), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; hp.type = 'highpass'; hp.frequency.value = 35; g.gain.value = 0.07;
      n.connect(lp); lp.connect(hp); hp.connect(g); g.connect(L.bus); L.nodes.push(lp, hp, g);
      const air = L.noise('pink'), bp = ctx.createBiquadFilter(), ag = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.4; ag.gain.value = 0.006;
      air.connect(bp); bp.connect(ag); ag.connect(L.bus); L.nodes.push(bp, ag);
      [430, 431.8, 433.4, 435, 215.5].forEach((f) => {
        const sg = ctx.createGain(); sg.gain.value = 0.0025; sg.connect(L.bus); L.nodes.push(sg);
        const o = L.osc('sine', f, sg); L.lfo(sg.gain, rnd(0.03, 0.08), 0.0016);
        L.every(() => { const base = f > 300 ? rnd(430, 435) : rnd(215, 217.5); o.frequency.setTargetAtTime(base, ctx.currentTime, 4); }, 7, 13);
      });
      // The corridors round the hall: someone passes on the stone now and then, two voices far off.
      const far = ctx.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1800; far.connect(L.bus); L.nodes.push(far);
      L.every(() => walk(far, 'stone', 0.05), 7, 15);
      talker(L, { pitch: 118, lv: 0.006, pan: -0.5, lp: 900 }); talker(L, { pitch: 205, lv: 0.005, pan: 0.6, lp: 900 });
    });

    // The auditorium before the curtain (the hall itself): the audience talking, glasses touching in the boxes,
    // fans and programmes, a seat, a laugh. Several talkers spread across the stereo field over a murmur.
    makeLayer('hall', 0.8, (L) => {
      roomTone(L, 0.06, 240); babble(L, 0.03, 480); babble(L, 0.012, 1500);
      [[112, -0.7], [196, -0.3], [128, 0.2], [222, 0.55], [104, 0.85], [184, -0.05]].forEach(([pitch, pan], i) =>
        talker(L, { pitch: pitch * rnd(0.95, 1.05), lv: 0.011 - i * 0.0008, pan, lp: 2200 - i * 180, laugh: 0.06 }));
      L.every(() => { const t = ctx.currentTime + 0.05, pan = rnd(-0.8, 0.8), lv = rnd(0.012, 0.03);
        clink(L.bus, t, lv, pan); if (Math.random() < 0.5) clink(L.bus, t + rnd(0.04, 0.12), lv * 0.8, pan + rnd(-0.1, 0.1)); }, 1.8, 5);
      L.every(() => { const n = 6 + ((Math.random() * 8) | 0), t = ctx.currentTime + 0.05, pan = rnd(-0.8, 0.8);   // a fan opens, paper rustles
        for (let i = 0; i < n; i++) hit(L.bus, t + i * rnd(0.03, 0.07), { f: rnd(3000, 6000), q: 0.8, lv: 0.006, dec: 0.02, pan }); }, 4, 9);
      L.every(() => creak(L.bus, ctx.currentTime + 0.1, 0.006), 9, 20);                                     // a seat
      { const far = ctx.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1400; far.connect(L.bus); L.nodes.push(far);
        L.every(() => applause(far, 0.03, rnd(-0.6, 0.6)), 50, 110); }                                   // now and then, applause from a box
    });

    // The Foyer: the crowd at the interval, closer and louder than in the hall, laughing, walking on parquet.
    makeLayer('foyer', 0.65, (L) => {
      roomTone(L, 0.05, 260); babble(L, 0.045, 520); babble(L, 0.018, 1300);
      [[108, -0.8], [210, -0.5], [126, -0.15], [236, 0.15], [98, 0.45], [190, 0.7], [140, 0.9], [176, -0.3]].forEach(([pitch, pan], i) =>
        talker(L, { pitch: pitch * rnd(0.95, 1.05), lv: 0.016 - i * 0.0009, pan, lp: 2800 - i * 160, laugh: 0.1 }));
      L.every(() => walk(L.bus, 'parquet', rnd(0.025, 0.05)), 2.5, 6);
      L.every(() => clink(L.bus, ctx.currentTime + 0.05, rnd(0.01, 0.022), rnd(-0.8, 0.8)), 4, 10);
      L.every(() => handBell(L.bus, 0.02, rnd(-0.7, 0.7)), 45, 100);                                     // the bell that calls the house back in
    });

    // Backstage: boards underfoot, the machinists' ropes and pulleys, a hammer somewhere, a few low voices.
    makeLayer('backstage', 0.75, (L) => {
      roomTone(L, 0.08, 200);
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();   // the draught in the flies
        bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.6; g.gain.value = 0.01; n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.05, 0.006); }
      talker(L, { pitch: 102, lv: 0.008, pan: -0.6, lp: 1400 }); talker(L, { pitch: 118, lv: 0.007, pan: 0.5, lp: 1200 });
      L.every(() => walk(L.bus, 'boards', rnd(0.04, 0.08)), 2.5, 7);
      L.every(() => { const t = ctx.currentTime + 0.1, k = 1 + ((Math.random() * 3) | 0); for (let i = 0; i < k; i++) creak(L.bus, t + i * rnd(0.9, 1.6), 0.012); }, 6, 13);
      L.every(() => { const t = ctx.currentTime + 0.1, k = 3 + ((Math.random() * 4) | 0), pan = rnd(-0.9, 0.9);    // a hammer, far off
        for (let i = 0; i < k; i++) hit(L.bus, t + i * rnd(0.42, 0.6), { f: 900, q: 3, lv: 0.03, dec: 0.03, pan }); }, 10, 22);
      L.every(() => handBell(L.bus, 0.016, rnd(-0.5, 0.5)), 40, 90);                                    // the stage manager's bell
      L.every(() => { const t = ctx.currentTime + 0.1; hit(L.bus, t, { f: 160, lp: true, lv: 0.12, dec: 0.06, pan: rnd(-0.6, 0.6) }); step(L.bus, t, 0.02, 0, 'boards'); }, 25, 60);   // a sandbag set down
    });

    // The Archive: a quiet room off the foyer. A clock, a page turned, steps in the corridor outside.
    makeLayer('archive', 0.5, (L) => {
      roomTone(L, 0.05, 180);
      let tick = 0;
      const clock = () => {                                          // a run of 8-16 s of tick-tock on the audio clock, then 30-60 s without
        if (!L.on) return;
        const n = 8 + ((Math.random() * 9) | 0);
        if (!hidden && !muted) { const t = ctx.currentTime + 0.1; for (let i = 0; i < n; i++) hit(L.bus, t + i, { f: tick++ % 2 ? 2100 : 2700, q: 6, lv: 0.03, dec: 0.008, pan: 0.35 }); }
        L.timers.push(setTimeout(clock, (n + rnd(30, 60)) * 1000));
      };
      clock();
      L.every(() => { const t = ctx.currentTime + 0.1;                // a page lifted and laid down
        hit(L.bus, t, { f: 3500, q: 0.7, lv: 0.008, dec: 0.12, pan: -0.2 }); hit(L.bus, t + rnd(0.25, 0.4), { f: 2500, q: 0.8, lv: 0.014, dec: 0.05, pan: -0.15 }); }, 8, 18);
      const far = ctx.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 900; far.connect(L.bus); L.nodes.push(far);
      L.every(() => walk(far, 'stone', 0.06), 9, 18);
      L.every(() => { const t = ctx.currentTime + 0.1, n = 2 + ((Math.random() * 3) | 0);              // the clock strikes
        for (let i = 0; i < n; i++) bellVoice(L.bus, 523 * (i % 2 ? 0.84 : 1), t + i * 1.4, 0.03, 4); }, 60, 120);
    });

    // Rue Le Peletier at night, outside the hall: a light drizzle, gas lamps hissing, a crowd murmuring at the doors,
    // horses on cobbles passing at a walk or a trot, a carriage wheel rumbling by. No music: the music is inside.
    makeLayer('street', 0.6, (L) => {
      const rain = L.noise('pink'), rhp = ctx.createBiquadFilter(), rg = ctx.createGain();
      rhp.type = 'highpass'; rhp.frequency.value = 2400; rg.gain.value = 0.022; rain.connect(rhp); rhp.connect(rg); rg.connect(L.bus); L.nodes.push(rhp, rg);
      L.lfo(rg.gain, 0.05, 0.008);
      const gas = L.noise('pink'), gbp = ctx.createBiquadFilter(), gg = ctx.createGain();
      gbp.type = 'bandpass'; gbp.frequency.value = 5200; gbp.Q.value = 2.5; gg.gain.value = 0.006; gas.connect(gbp); gbp.connect(gg); gg.connect(L.bus); L.nodes.push(gbp, gg);
      const crowd = L.noise('pink'), cbp = ctx.createBiquadFilter(), cg = ctx.createGain();
      cbp.type = 'bandpass'; cbp.frequency.value = 520; cbp.Q.value = 1.2; cg.gain.value = 0.03; crowd.connect(cbp); cbp.connect(cg); cg.connect(L.bus); L.nodes.push(cbp, cg);
      L.lfo(cg.gain, 0.13, 0.014); L.lfo(cbp.frequency, 0.21, 120);
      const city = L.noise('brown'), clp = ctx.createBiquadFilter(), cityg = ctx.createGain();
      clp.type = 'lowpass'; clp.frequency.value = 180; cityg.gain.value = 0.1; city.connect(clp); clp.connect(cityg); cityg.connect(L.bus); L.nodes.push(clp, cityg);
      // Rain on the roofs (a lower band) and drops in the puddles and from a gutter, scattered left to right.
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.5; g.gain.value = 0.02; n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.04, 0.007); }
      L.every(() => { const t = ctx.currentTime + 0.05, k = 3 + ((Math.random() * 5) | 0);
        for (let i = 0; i < k; i++) drop(L.bus, t + rnd(0, 0.5), rnd(1200, 3400), rnd(0.006, 0.016), rnd(-0.9, 0.9)); }, 0.3, 0.7);
      { const f = rnd(1500, 1900); L.every(() => drop(L.bus, ctx.currentTime + 0.05, f * rnd(0.97, 1.03), 0.022, -0.55), 0.9, 1.6); }
      { const far = ctx.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 900; far.connect(L.out); L.nodes.push(far);   // a church bell across the rooftops
        L.every(() => { const t = ctx.currentTime + 0.1, n = 3 + ((Math.random() * 4) | 0), f = rnd(290, 330); for (let i = 0; i < n; i++) bellVoice(far, f, t + i * 2.2, 0.05, 6); }, 55, 120); }
      talker(L, { pitch: 120, lv: 0.008, pan: 0.3, lp: 1500, laugh: 0.05 }); talker(L, { pitch: 200, lv: 0.006, pan: 0.5, lp: 1500 });   // at the doors
      const hoof = (t, lv, pan) => {                                  // one shoe on stone: a short knock and a bright click
        const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
        s.buffer = noiseBuf.pink; s.loopStart = rnd(0, 2); bp.type = 'bandpass'; bp.frequency.value = rnd(900, 1500); bp.Q.value = 4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(lv, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        p.pan.value = pan; s.connect(bp); bp.connect(g); g.connect(p); p.connect(L.bus); s.start(t, rnd(0, 2)); s.stop(t + 0.1);
        setTimeout(() => [s, bp, g, p].forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }), (t - ctx.currentTime + 0.5) * 1000);
      };
      L.every(() => {                                                 // a horse passes left to right (or back), louder in the middle
        const trot = Math.random() < 0.5, step = trot ? 0.17 : 0.27, n = trot ? 34 : 22, dir = Math.random() < 0.5 ? 1 : -1, t0 = ctx.currentTime + 0.1;
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1), near = Math.sin(k * Math.PI), pan = dir * (k * 1.6 - 0.8);
          hoof(t0 + i * step + (i % 2 ? step * 0.35 : 0), 0.012 + 0.05 * near, pan);
        }
        if (Math.random() < 0.75) {                                   // with a carriage: wheels on cobbles under the hooves
          const r = L.noise('brown'), lp = ctx.createBiquadFilter(), g = ctx.createGain(), dur = n * step;
          lp.type = 'lowpass'; lp.frequency.value = 320; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.09, t0 + dur / 2); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
          r.connect(lp); lp.connect(g); g.connect(L.bus);
          setTimeout(() => { try { r.stop(); } catch (e) { /* gone */ } [r, lp, g].forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); }, (dur + 1) * 1000);
        }
      }, 7, 14);
    });

    // Act I: warm, major, airy. Slow D-major drone, distant harvest bells, birds from tiny chirps.
    makeLayer('act1', 0.55, (L) => {
      L.root = 62;                                                   // D4
      [[38, 0.016], [45, 0.012], [50, 0.012], [54, 0.009]].forEach(([m, lv]) => {   // D2 A2 D3 F#3, kept low: the themes carry the scene
        const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = mtof(m);
        g.gain.value = lv * DRONE_LEVEL; lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g); g.connect(L.bus); L.nodes.push(g, lp);
        const a = L.osc('sine', f, lp), b = L.osc('triangle', f, lp); a.detune.value = 4; b.detune.value = -5;
        L.lfo(g.gain, rnd(0.04, 0.09), lv * 0.5 * DRONE_LEVEL);
      });
      // Leaves: high pink noise in slow gusts, the same wind the trees of the print move in.
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.6; g.gain.value = 0.018;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.06, 0.016); L.lfo(bp.frequency, 0.04, 900); }
      // A stream below the village: a low murmur and small drops.
      { const n = L.noise('pink'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.2; g.gain.value = 0.012;
        n.connect(bp); bp.connect(g); g.connect(L.bus); L.nodes.push(bp, g); L.lfo(g.gain, 0.21, 0.004); }
      L.every(() => { const t = ctx.currentTime + 0.05; for (let i = 0; i < 3; i++) { const f = rnd(700, 1300); chirp(L.bus, t + i * rnd(0.05, 0.2), f, f * rnd(1.4, 1.9), 0.008); } }, 0.8, 2.2);
      // A cuckoo far off, a falling minor third, sometimes twice.
      L.every(() => { const t = ctx.currentTime + 0.1, f = rnd(640, 700), k = Math.random() < 0.5 ? 2 : 1;
        for (let i = 0; i < k; i++) { coo(L.out, t + i * 0.9, f, 0.035); coo(L.out, t + i * 0.9 + 0.32, f * 0.84, 0.03); } }, 18, 40);
      const bellBus = ctx.createGain(); bellBus.gain.value = 1; bellBus.connect(L.out); L.nodes.push(bellBus);
      L.every(() => { const m = 62 + pick([0, 2, 4, 7, 9, 12, 14]); bellVoice(bellBus, mtof(m + 12), ctx.currentTime + 0.1, 0.022, 6); }, 9, 20);   // distant harvest bells
      const birdHP = ctx.createBiquadFilter(); birdHP.type = 'highpass'; birdHP.frequency.value = 1500; birdHP.connect(L.out); L.nodes.push(birdHP);
      L.every(() => {                                                // a small flock of chirps
        const k = 2 + ((Math.random() * 3) | 0), base = rnd(2400, 3800);
        for (let i = 0; i < k; i++) { const f0 = base * rnd(0.9, 1.15); chirp(birdHP, ctx.currentTime + 0.1 + i * rnd(0.18, 0.32), f0, f0 * rnd(1.15, 1.5), 0.026); }
      }, 1.5, 5);
      L.every(() => {                                                // a songbird: a rising run, a trill, a call and its answer
        const t0 = ctx.currentTime + 0.1, base = rnd(2200, 3200), seq = pick([[1, 1.12, 1.26, 1.26, 1.5], [1.5, 1.26, 1.5, 1.26, 1, 1], [1, 1.19, 1.5, 1.19, 1.5, 1.78]]);
        let t = t0;
        seq.forEach((r) => { chirp(birdHP, t, base * r, base * r * rnd(1.08, 1.3), 0.032); t += rnd(0.09, 0.15); });
        for (let i = 0; i < 6; i++) { chirp(birdHP, t, base * 1.5, base * 1.62, 0.014); t += 0.06; }   // the trill
        t += 0.5; chirp(birdHP, t, base * 0.8, base * 1.1, 0.016); chirp(birdHP, t + 0.25, base * 0.85, base * 1.2, 0.014);
      }, 4, 10);
      L.every(() => L.phrase(FIGURES.act1, true), 14, 30);
    });

    // Act II: forest. Wind with slow gusts, ghost voices, very low drone, the Wilis' phrase in high fragile tones.
    makeLayer('act2', 0.7, (L) => {
      L.root = 74;                                                   // D5, high and fragile
      // wind: two noise bands with slow gusts
      const w1 = L.noise('pink'), b1 = ctx.createBiquadFilter(), g1 = ctx.createGain();
      b1.type = 'bandpass'; b1.frequency.value = 420; b1.Q.value = 0.7; g1.gain.value = 0.1;
      w1.connect(b1); b1.connect(g1); g1.connect(L.bus); L.nodes.push(b1, g1);
      L.lfo(g1.gain, 0.067, 0.07); L.lfo(b1.frequency, 0.045, 180);
      const w2 = L.noise('pink'), b2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
      b2.type = 'bandpass'; b2.frequency.value = 1350; b2.Q.value = 5; g2.gain.value = 0.016;
      w2.connect(b2); b2.connect(g2); g2.connect(L.bus); L.nodes.push(b2, g2);
      L.lfo(g2.gain, 0.031, 0.014); L.lfo(b2.frequency, 0.052, 260);
      // very low drone, D1 and A1
      [[26, 0.03], [33, 0.018]].forEach(([m, lv]) => {
        lv *= DRONE_LEVEL;
        const g = ctx.createGain(); g.gain.value = lv; g.connect(L.bus); L.nodes.push(g);
        const a = L.osc('sine', mtof(m), g), b = L.osc('triangle', mtof(m), g); a.detune.value = 3; b.detune.value = -4;
        L.lfo(g.gain, 0.05, lv * 0.35);
      });
      // ghost voices: noise through three vowel formants that slowly morph
      const gn = L.noise('pink'), vg = ctx.createGain(); vg.gain.value = 0; vg.connect(L.bus); L.nodes.push(vg);
      const VOW = { ooh: [300, 870, 2240], ah: [700, 1100, 2450], oh: [450, 800, 2830] };
      const forms = [0, 1, 2].map((i) => { const f = ctx.createBiquadFilter(), fg = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 14; f.frequency.value = VOW.ooh[i]; fg.gain.value = [1, 0.5, 0.2][i] * 2.4; gn.connect(f); f.connect(fg); fg.connect(vg); L.nodes.push(f, fg); return f; });
      L.every(() => {
        const v = VOW[pick(Object.keys(VOW))], t = ctx.currentTime;
        forms.forEach((f, i) => f.frequency.setTargetAtTime(v[i] * rnd(0.95, 1.1), t, 2.5));
        vg.gain.setTargetAtTime(rnd(0.05, 0.11), t, 2.4);              // swell in
        vg.gain.setTargetAtTime(0.0, t + rnd(5, 8), 3.2);              // fade back to breath
      }, 11, 22);
      // Night insects: crickets in short pulsed bursts, a little apart, so they answer each other.
      L.every(() => { const t = ctx.currentTime + 0.05, f = rnd(4000, 4700), k = 3 + ((Math.random() * 4) | 0);
        for (let i = 0; i < k; i++) cricket(L.bus, t + i * 0.13, f, 0.012); }, 0.7, 2.4);
      // An owl: a low hoot, a pause, two more.
      L.every(() => { const t = ctx.currentTime + 0.1, f = rnd(360, 410);
        coo(L.out, t, f, 0.03, 0.5); coo(L.out, t + 0.9, f * 0.96, 0.022, 0.25); coo(L.out, t + 1.25, f * 0.96, 0.026, 0.6); }, 20, 45);
      // The pond: a slow lap and a drop now and then.
      L.every(() => { const f = rnd(500, 900); chirp(L.bus, ctx.currentTime + 0.05, f, f * rnd(1.6, 2.2), 0.01); }, 2, 6);
      L.every(() => ghostSigh(L.bus, ctx.currentTime + 0.2, mtof(pick([62, 65, 69, 74, 77]))), 14, 28);
      L.every(() => L.phrase(FIGURES.act2, false), 14, 28);
    });
  }

  // ---- Mix: scene + progress -> layer weights, with long crossfades ----
  // Rooms of the hall: which ambience layers sound, and how loud. The pit sits under the audience's talk.
  const ROOM_MIX = {
    plan: { plan: 1, theatre: 0.4 }, theatre: { theatre: 1 }, hall: { theatre: 0.5, hall: 1 }, pit: { theatre: 0.5, hall: 0.4 },
    foyer: { theatre: 0.15, foyer: 1 }, backstage: { theatre: 0.2, backstage: 1 }, archive: { archive: 1 }, street: { theatre: 0.1, street: 1 },
  };
  // The theme bed as each room hears it: [level, low-pass Hz, dry, wet]. Open in the hall and the pit, through the doors
  // in the foyer and backstage, far off in the archive, out on the street only what leaks from the building.
  const BED_AT = {
    theatre: [0.85, 5000, 0.8, 0.3], hall: [0.9, 6000, 0.85, 0.3], pit: [1, 7000, 0.9, 0.25], foyer: [0.75, 1500, 0.55, 0.55],
    backstage: [0.8, 2200, 0.6, 0.5], archive: [0.5, 700, 0.4, 0.6], street: [0.5, 450, 0.35, 0.65],
  };
  const bed = {};
  function weights() {
    const R = ROOM_MIX[scene];
    if (R) return Object.assign({ plan: 0, theatre: 0, hall: 0, foyer: 0, backstage: 0, archive: 0, street: 0, act1: 0, act2: 0 }, R);
    const s = scene === 'act2' ? Math.max(smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress), 0.999) : smooth(ACT2_AT - 0.06, ACT2_AT + 0.06, progress);
    return { plan: 0, theatre: 0.04 * (1 - s), hall: 0, foyer: 0, backstage: 0, archive: 0, street: 0, act1: 1 - s, act2: s };
  }
  function applyMix(tc) {
    if (!ready) return;
    const w = weights(), t = ctx.currentTime, b = BED_AT[scene] || [0, 300, 0, 0];
    bed.out.gain.setTargetAtTime(b[0], t, tc); bed.lp.frequency.setTargetAtTime(b[1], t, tc); bed.dry.gain.setTargetAtTime(b[2], t, tc); bed.wet.gain.setTargetAtTime(b[3], t, tc);
    for (const k in layers) {
      const L = layers[k]; L.weight = w[k];
      if (w[k] > 0.002) { clearTimeout(L.offTimer); L.offTimer = 0; L.start(); }
      else if (L.on && !L.offTimer) L.offTimer = setTimeout(() => { L.offTimer = 0; if (layers[k].weight <= 0.002) L.stop(); }, 12000);
      L.out.gain.setTargetAtTime(w[k], t, tc);
    }
  }

  // ---- Swell and motif playback ----
  function ensBus(dryAmt, wetAmt) {
    const bus = ctx.createGain(), d = ctx.createGain(), w = ctx.createGain();
    d.gain.value = dryAmt; w.gain.value = wetAmt; bus.connect(d); d.connect(dry); bus.connect(w); w.connect(wetIn);
    return { bus, nodes: [bus, d, w] };
  }
  const canPlay = () => ready && !muted && !hidden && ctx.state === 'running';
  // About 3 s: strings on open fifths and a rising band of noise swell, a timpani note at the peak, then it lets go.
  function swell() {
    if (!canPlay()) return 0;
    const D = 3.2, t = ctx.currentTime + 0.05, E = ensBus(0.55, 0.7), bus = E.bus;
    bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(1, t + 2.5); bus.gain.setTargetAtTime(0, t + 2.6, 0.3);
    const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2);
    bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 2.5);
    ng.gain.value = 0.35; n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(t); n.stop(t + D + 1);
    reserve += 8;
    [50, 57, 62, 69, 74].forEach((m, i) => toneVoice(bus, p435(m), t + i * 0.05, D + 0.4, 0.028, Object.assign({}, TONE.bow, { att: 0.25, rel: 0.5, lp: 6 })));
    timpVoice(bus, p435(50), t + 2.45, 0.1);
    setTimeout(() => { reserve -= 8; E.nodes.concat([n, bp, ng]).forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); }, (D + 2.5) * 1000);
    return D;
  }
  // ---- Theme playback (the pit): a small orchestra after Adam's score ----
  // Melody, harmony, metre and tempo read from the 1841 piano reduction (sources at MOTIFS; harmony checked against the
  // left hand on the same pages). Pitches as written, A4 = 435 Hz. chords: [beat, semitones above tonic - 24, bass].
  //   love     Andante, common time, pickup of one beat: violins with a flute an octave up; cellos hold the bass,
  //            soft repeated chords in eighths as in the left hand (a D pedal under D7 and G, then G to close).
  //   giselle  Allegro moto di danza, 6/8: flute with violins an octave below, light and detached; 6/8 bass and two
  //            chords per half bar (G, D7, G, D7, G as written).
  //   wilis    Andante 3/4, melody 8va: high violins with a flute an octave below, harp arpeggios in eighths
  //            (the page marks "Harpes"); E-flat, A-flat, B-flat 7 under the held B-flat, E-flat.
  const THEMES = {
    // Harmony as in Adam's left hand. Love: a D pedal, D7 and G (6/4) a bar each, G at the close. Entrance: G, D7 for
    // bars 4-5, G, D7, G. Wilis: E-flat, A-flat over E-flat, B-flat 7 for four bars, E-flat.
    love: { q: 0.85, tonic: 79, bar: 4, off: 1, end: 2, leg: 1.02, lead: 'strings', dbl: ['flute', 12, 0.35], acc: 'pulse',
      chords: [[0, [7, 11, 17], -5], [5, [7, 12, 16], -5], [9, [7, 11, 17], -5], [13, [7, 12, 16], -5], [17, [7, 11, 17], -5],
        [21, [7, 12, 16], -5], [25, [7, 11, 17], -5], [31, [12, 16, 19], -12]] },
    giselle: { q: 0.4, tonic: 79, bar: 3, off: 0, end: 1.5, leg: 0.72, lead: 'flute', dbl: ['strings', -12, 0.5], acc: 'six8',
      chords: [[0, [12, 16, 19], -12], [9, [7, 11, 14, 17], -5], [15, [12, 16, 19], -12], [21, [7, 11, 14, 17], -5], [24, [12, 16, 19], -12]] },
    wilis: { q: 0.8, tonic: 87, bar: 3, off: 0, end: 2, leg: 1.0, lead: 'strings', dbl: ['flute', -12, 0.45], acc: 'arp',
      chords: [[0, [12, 16, 19], 0], [6, [17, 21, 24], 0], [9, [7, 11, 14, 17], -5], [21, [12, 16, 19], 0]] },
    // The scene numbers, read by the scene cues only. q: seconds per quarter before the cues' slow 1.6; acc:
    // the number's own left-hand figure (drone: held; oompah: bass and chord on the eighths listed in oom; trem: string
    // tremolo; none: the call alone). Harmony read from the left hand; see each motif's certainty.
    vendanges: { q: 0.32, tonic: 67, bar: 4, acc: 'drone',                   // G-D drone, D7 to G at the close
      chords: [[0, [12, 16, 19], 0], [28, [11, 14, 17], -5], [30, [12, 16, 19], 0]] },
    valse: { q: 0.3, tonic: 74, bar: 3, off: 2, acc: 'oompah', oom: [[0], [2, 4]],   // D pedal, E7, A7, D
      chords: [[0, [12, 16, 19], 0], [11, [12, 18, 21], 2], [17, [11, 14, 17], -5], [23, [12, 16, 19], 0]] },
    chasse: { q: 0.36, tonic: 62, bar: 3, acc: 'none', lead: 'horn',   // D major hunting call, half-close on A7 at bars 4 and 8
      chords: [[0, [12, 16, 19], 0], [9, [7, 11, 14, 16], -5], [12, [12, 16, 19], 0], [21, [7, 11, 14, 16], -5]] },
    berthe: { q: 0.3, tonic: 77, bar: 4, acc: 'oompah', oom: [[0, 4], [2, 6]],          // F, C7
      chords: [[0, [12, 16, 19], 0], [4, [11, 14, 17], -5], [12, [12, 16, 19], 0], [20, [11, 14, 17], -5], [30, [12, 16, 19], 0]] },
    wiliTale: { q: 0.3, tonic: 72, bar: 4, acc: 'trem', chords: [[0, [7, 11, 14, 17], -5]] },   // tremolo G, G7
    reveal: { q: 0.32, tonic: 59, bar: 4, acc: 'trem', lead: 'strings', chords: [[0, [12, 16, 19, 22], 0]] },   // B7
    marche: { q: 0.35, tonic: 69, bar: 4, acc: 'none', lead: 'horn', timp: true, chords: [] },
    halte: { q: 0.75, tonic: 74, bar: 4, acc: 'none', lead: 'horn', chords: [] },
    wdance: { q: 0.25, tonic: 82, bar: 1.5, acc: 'oompah', oom: [[0], [1, 2]],             // G minor, B-flat, F7, G7, C
      chords: [[0, [9, 12, 16], -3], [3, [12, 16, 19], 0], [6, [11, 14, 17], -5], [10.5, [13, 16, 19], -3], [11.5, [14, 18, 21], 2]] },
    albert: { q: 0.7, tonic: 74, bar: 4, off: 1.5, acc: 'arp',                       // A7, D minor
      chords: [[0, [13, 16, 19], -5], [5.5, [12, 15, 19], 0]] },
    adagio: { q: 0.7, tonic: 68, bar: 4, acc: 'pulse',                               // A-flat, D-flat, E-flat 7
      chords: [[0, [12, 16, 19], 0], [8, [17, 21, 24], 5], [12, [11, 14, 17], -5]] },
    finale: { q: 0.7, tonic: 77, bar: 4, acc: 'arp',                                 // F over its pedal, C7 at the closes
      chords: [[0, [12, 16, 19], 0], [12, [11, 14, 17], -5], [16, [12, 16, 19], 0], [26, [11, 14, 17], -5], [28, [12, 16, 19], 0]] },
  };
  // Section strings: five sawtooths spread a few cents apart, each slightly drifting, through a body resonance and two
  // gentle low-passes (no buzz); the filter opens with the bow, vibrato arrives after the attack.
  function stringVoice(bus, f, t, dur, vel, o = {}) {
    if (!room()) return;
    const att = Math.max(MIN_ATTACK, o.att || 0.16), n = o.n || 5, g = ctx.createGain(), body = ctx.createBiquadFilter(), lp1 = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter();
    const cut = Math.min(4200, f * (o.bright || 3.2));
    body.type = 'peaking'; body.frequency.value = 480; body.gain.value = 3; body.Q.value = 1;
    lp1.type = lp2.type = 'lowpass'; lp1.Q.value = lp2.Q.value = 0.5; lp2.frequency.value = Math.min(6000, cut * 1.5);
    lp1.frequency.setValueAtTime(cut * 0.45, t); lp1.frequency.linearRampToValueAtTime(cut, t + att * 1.5);
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = rnd(5.1, 5.7); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(o.vib === 0 ? 0 : f * 0.0032, t + att + Math.min(0.5, dur * 0.4)); vib.connect(vg);
    const oscs = [];
    for (let k = 0; k < n; k++) {
      const x = ctx.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f; x.detune.value = (n > 1 ? (k / (n - 1) - 0.5) * 22 : 0) + rnd(-2, 2);
      vg.connect(x.frequency); x.connect(body); oscs.push(x);
    }
    body.connect(lp1); lp1.connect(lp2); g.connect(bus);
    const extra = [];
    if (o.trem) {                                                       // bowed tremolo: the level flutters about 11 times a second
      const tg = ctx.createGain(), tl = ctx.createOscillator(), td = ctx.createGain();
      tg.gain.value = 0.6; tl.type = 'triangle'; tl.frequency.value = rnd(10.5, 12); td.gain.value = 0.4;
      tl.connect(td); td.connect(tg.gain); lp2.connect(tg); tg.connect(g); oscs.push(tl); extra.push(tg, td);
    } else lp2.connect(g);
    const end = env(g, t, att, vel / Math.sqrt(n), Math.max(0, dur - att), o.rel || 0.45);
    oscs.concat(vib).forEach((x) => { x.start(t); x.stop(end); }); claim(oscs.concat([vib, vg, body, lp1, lp2, g], extra), end);
  }
  // Orchestral flute: a sine with a little second harmonic and a breath of noise, late vibrato.
  function fluteLead(bus, f, t, dur, vel) {
    if (!room()) return;
    const a = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain(), g = ctx.createGain();
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    a.frequency.value = f; h.frequency.value = f * 2; hg.gain.value = 0.16;
    n.buffer = noiseBuf.pink; n.loop = true; n.loopStart = rnd(0, 2); bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = 6; ng.gain.value = 0.22;
    vib.frequency.value = 5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.004, t + Math.max(0.3, dur * 0.6));
    vib.connect(vg); vg.connect(a.frequency); vg.connect(h.frequency);
    a.connect(g); h.connect(hg); hg.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g); g.connect(bus);
    const end = env(g, t, 0.08, vel, Math.max(0, dur - 0.08), 0.25);
    [a, h, n, vib].forEach((x) => { x.start(t); x.stop(end); }); claim([a, h, hg, n, bp, ng, vib, vg, g], end);
  }
  // Harp: a pluck (15 ms onset, the one exception to MIN_ATTACK, low-passed so it does not click) whose brightness decays.
  function harpPluck(bus, f, t, vel) {
    if (!room()) return;
    const a = ctx.createOscillator(), b = ctx.createOscillator(), bg = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    a.type = 'triangle'; a.frequency.value = f; b.frequency.value = f * 2; bg.gain.value = 0.25;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(Math.min(7000, f * 6), t); lp.frequency.setTargetAtTime(f * 1.6, t + 0.02, 0.35);
    a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.015); g.gain.setTargetAtTime(0, t + 0.03, 0.55);
    const end = t + 2.2; a.start(t); b.start(t); a.stop(end); b.stop(end); claim([a, b, bg, lp, g], end);
  }
  // Celesta: struck steel bars over wooden resonators. A pure fundamental that rings, a second partial that fades
  // fast, a faint inharmonic shimmer; a 6 ms onset (with the harp, the exception to MIN_ATTACK); dampers at the note's end.
  function celesta(bus, f, t, dur, vel) {
    if (!room()) return;
    const g = ctx.createGain(), os = [], tc = Math.min(2.2, Math.max(0.45, 1.5 * Math.sqrt(440 / f))), off = t + Math.max(0.6, dur);
    [[1, 1, 1], [2, 0.3, 0.3], [3.01, 0.07, 0.15], [4.2, 0.05, 0.06]].forEach(([r, a, k]) => {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * r;
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a, t + 0.006); og.gain.setTargetAtTime(0, t + 0.007, tc * k);
      o.connect(og); og.connect(g); os.push(o, og);
    });
    g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, off, 0.4); g.connect(bus);
    const end = Math.min(t + tc * 5, off + 1.8);
    os.forEach((o) => { if (o.start) { o.start(t); o.stop(end); } }); claim(os.concat([g]), end);
  }
  const LEAD = {
    celesta: (bus, f, t, d, v) => celesta(bus, f, t, d, v * 1.2),
    pad: (bus, f, t, d, v) => padVoice(bus, f, t, d, v * 0.6),
    strings: (bus, f, t, d, v) => stringVoice(bus, f, t, d, v * 1.3),
    flute: (bus, f, t, d, v) => fluteLead(bus, f, t, d, v),
  };
  // A 78 rpm record: narrow band (300 Hz to 3 kHz), a slow wow from a wobbling delay, and surface crackle under the music.
  let crackleBuf = null;
  function crackle() {
    if (!crackleBuf) {
      const n = ctx.sampleRate * 3; crackleBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = crackleBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.6 : 0);
    }
    return crackleBuf;
  }
  function gramoBus() {
    crackle();
    const bus = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), dl = ctx.createDelay(0.05);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(), out = ctx.createGain(), cr = ctx.createBufferSource(), cf = ctx.createBiquadFilter(), cg = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 300; lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.9;
    pk.type = 'peaking'; pk.frequency.value = 1400; pk.gain.value = 5; dl.delayTime.value = 0.012;
    lfo.frequency.value = 0.55; lg.gain.value = 0.0016; lfo.connect(lg); lg.connect(dl.delayTime);
    cr.buffer = crackleBuf; cr.loop = true; cf.type = 'highpass'; cf.frequency.value = 900; cg.gain.value = 0.5;
    cr.connect(cf); cf.connect(cg); cg.connect(bus);
    bus.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(dl); dl.connect(out); out.gain.value = 1.6; out.connect(dry);
    const t = ctx.currentTime; lfo.start(t); cr.start(t);
    return { bus, nodes: [bus, hp, lp, pk, dl, lg, out, cf, cg, lfo, cr], srcs: [lfo, cr] };
  }
  // Section groups: every voice of a theme goes through one of five group gains, so the visitor can bring a section forward.
  const GROUPS = ['strings', 'winds', 'harp', 'low', 'timp'];
  let focusKey = null;
  const M = { timers: [], E: null }, B = { timers: [], E: null };   // the pit's theme, and the quiet theme bed under the rooms
  function applyFocus(E, quick) {
    if (!E || !E.groups) return;
    GROUPS.forEach((k) => E.groups[k].gain.setTargetAtTime(!focusKey ? 1 : k === focusKey ? 1.7 : 0.16, ctx.currentTime, quick ? 0.02 : 0.25));
  }
  function stopTheme(S) {                                                 // timers cleared, bus faded, its voice reserve given back; the promise settles on its own timer
    S.timers.forEach(clearTimeout); S.timers = [];
    if (S.hold && S.hold.on) { S.hold.on = false; reserve -= 14; }
    if (S.E && ctx) { const b = S.E.bus; b.gain.cancelScheduledValues(ctx.currentTime); b.gain.setTargetAtTime(0, ctx.currentTime, 0.15); }
  }
  // opts: gramo (78 rpm record), bed (the quiet theme under the rooms, never stops the pit's theme), level (bus gain).
  function playMotif(name, opts = {}) {
    const m = MOTIFS[name], T = THEMES[name], S = opts.bed ? B : M;
    if (!m || !m.notes || !T || T.leg == null || !canPlay()) return Promise.resolve(0);   // the pit plays the three themes; scene numbers are for the cues
    if (opts.bed) { if (M.E) return Promise.resolve(0); stopTheme(B); } else { stopTheme(M); stopTheme(B); }
    const E = opts.gramo ? gramoBus() : opts.bed ? bedBus() : ensBus(0.85, 0.3), bus = E.bus; S.E = E; bus.gain.value = opts.level || 1;   // light reverb, or the record
    E.groups = {}; GROUPS.forEach((k) => { const g = ctx.createGain(); g.connect(bus); E.groups[k] = g; E.nodes.push(g); });
    if (!opts.bed) applyFocus(E, true);
    const light = !!opts.bed;                                          // the bed leaves out the pulsing accompaniment and the harp rolls: fewer voices
    const GR = E.groups, grp = (v) => (v === 'strings' ? GR.strings : GR.winds);
    const q = T.q, ev = [], P = (s) => p435(T.tonic + s), A = (s) => p435(T.tonic - 24 + s);
    // Form: the phrase twice, as a ballet number repeats its tune. First the orchestra, the celesta glinting above;
    // then a harp glissando, the celesta takes the tune an octave up over harp arpeggios and high muted strings,
    // the second time grows to its height and fades, and the last bars broaden (ritardando) into a held close.
    // opts.short (the Find-the-Wilis game): only the transcribed bars, once.
    const PASS = opts.short ? 1 : 2, notes = opts.short ? m.notes : line(name), L1 = notes.reduce((a, n) => a + n[1], 0), TOT = PASS * L1 + T.end, RIT = Math.min(L1 * 0.25, 6), R0 = PASS * L1 - RIT;
    const sAt = (b) => { const x = Math.min(RIT, Math.max(0, b - R0)); return q * (b + 0.7 * RIT * Math.pow(x / RIT, 3) / 3 + 0.7 * Math.max(0, b - R0 - RIT)); };
    const dyn = (b) => { const p = b >= L1 ? 1 : 0, k = (b - p * L1) / L1;
      return p ? (k < 0.6 ? 0.9 + 0.45 * Math.pow(k / 0.6, 1.5) : 1.35 - 0.6 * (k - 0.6) / 0.4) : 0.85 + 0.15 * Math.sin(Math.PI * k); };
    const lead = (p) => (p ? { lead: 'celesta', up: 12, dbl: [T.lead, -12, 0.75], acc: 'arp' } : { lead: T.lead, up: 0, dbl: T.dbl, acc: light ? 'arp' : T.acc });
    for (let p = 0; p < PASS; p++) {
      const off = p * L1, X = lead(p);
      let beat = off;
      notes.forEach(([semi, beats], k) => {
        const last = p === PASS - 1 && k === notes.length - 1, at = beat, len = beats + (last ? T.end : 0);
        const down = Math.abs(((at - off - T.off) % T.bar + T.bar) % T.bar) < 0.01;    // a little weight on the downbeat
        beat += beats;
        if (semi === null) return;
        const d = (sAt(at + len) - sAt(at)) * (last ? 1 : (beats < 1 ? T.leg : Math.max(T.leg, 0.95))), v = 0.042 * (down ? 1.15 : 1) * dyn(at);
        ev.push([at, (t) => {
          prio = true; LEAD[X.lead](grp(X.lead), P(semi + X.up), t, d, v); LEAD[X.dbl[0]](grp(X.dbl[0]), P(semi + X.up + X.dbl[1]), t, d, v * X.dbl[2]); prio = false;
          if (!p && beats >= 0.5) celesta(GR.winds, P(semi + 12), t, d, v * 0.35);                  // the first time, the celesta glints above
        }]);
      });
      const CH = T.chords.filter(([cAt]) => cAt < L1);
      CH.forEach(([cAt, tones, bass], i) => {
        const c0 = off + cAt, cEnd = off + Math.min(L1, i + 1 < CH.length ? CH[i + 1][0] : L1) + (p === PASS - 1 && i === CH.length - 1 ? T.end : 0), span = sAt(cEnd) - sAt(c0);
        if (X.acc !== 'six8') ev.push([c0, (t) => stringVoice(GR.low, A(bass) / 2, t, span, 0.03 * dyn(c0), { n: 3, bright: 2.4, att: 0.25, rel: 0.6 })]);   // cellos and basses hold
        if (X.acc !== 'arp' && !light) tones.forEach((s2, j) => ev.push([c0 + j * 0.25, (t) => harpPluck(GR.harp, A(s2), t, 0.03)]));   // a light harp roll on each chord
        if (p) ev.push([c0, (t) => [tones[0], tones[2]].forEach((s2) => stringVoice(GR.strings, A(s2 + 24), t, span, 0.007, { n: 2, bright: 1.8, att: 0.9, rel: 1, vib: 0 }))]);   // high muted strings
        for (let e = c0; e < cEnd - 0.01; e += light && X.acc !== 'arp' ? 99 : 0.5) {
          const k = Math.round((e - c0) * 2);
          if (X.acc === 'pulse') ev.push([e, (t) => tones.slice(-3).forEach((s2) => stringVoice(GR.strings, A(s2), t, q * 0.42, 0.009, { n: 1, att: 0.08, rel: 0.2, vib: 0 }))]);
          else if (X.acc === 'six8') {
            if (k % 3 === 0) ev.push([e, (t) => stringVoice(GR.low, A(bass) / 2, t, q * 0.4, 0.03, { n: 3, bright: 2.4, att: 0.08, rel: 0.25, vib: 0 })]);
            else ev.push([e, (t) => tones.forEach((s2) => stringVoice(GR.strings, A(s2) / 2, t, q * 0.35, 0.011, { n: 2, att: 0.08, rel: 0.18, vib: 0 }))]);
          } else {
            const seq = [bass - 12, tones[0] - 12, tones[1] - 12, tones[2] - 12, tones[0], tones[1]];
            ev.push([e, (t) => { harpPluck(GR.harp, A(seq[k % 6]), t, 0.05); if (p && k % 2) harpPluck(GR.harp, A(seq[k % 6] + 24), t, 0.014); }]);   // harmonics, an octave up
          }
        }
      });
    }
    if (PASS > 1) { const [, tones, bass] = T.chords[0];               // the harp glissando into the second time
      const run = [bass, ...tones].map((x) => x - 12).concat([bass, ...tones], [bass + 12, ...tones.map((x) => x + 12)]);
      run.forEach((x, i) => ev.push([L1 - 0.9 + i * (0.9 / run.length), (t) => harpPluck(GR.harp, A(x), t, 0.03)])); }
    if (PASS > 1) { const [, tones] = T.chords[T.chords.length - 1], at = 2 * L1;   // coda: the celesta rises through the last chord
      [...tones, tones[0] + 12].forEach((x, i) => ev.push([at + 0.5 + i * 0.5, (t) => celesta(GR.winds, A(x + 24), t, 2, 0.028)])); }
    ev.push([0, (t) => timpVoice(GR.timp, A(T.chords[0][2]), t, 0.08)]);                                                    // a soft timpani note under the first and the last chord
    ev.push([PASS * L1, (t) => timpVoice(GR.timp, A(T.chords.filter(([c]) => c < L1).pop()[2]), t, 0.07)]);
    const total = TOT;
    reserve += 14; const hold = { on: true }; S.hold = hold;
    const t0 = ctx.currentTime + 0.3;
    ev.forEach(([bt, fn]) => S.timers.push(setTimeout(() => {          // created just ahead, so the voice count stays honest
      if (canPlay() && S.E === E) fn(Math.max(ctx.currentTime + 0.02, t0 + sAt(bt)));
    }, Math.max(0, (0.3 + sAt(bt) - 0.12) * 1000))));
    const sec = sAt(total) + 0.3;
    return new Promise((res) => {
      setTimeout(() => {
        if (hold.on) { hold.on = false; reserve -= 14; } (E.srcs || []).forEach((x) => { try { x.stop(); } catch (e) { /* stopped */ } }); E.nodes.forEach((x) => { try { x.disconnect(); } catch (e) { /* gone */ } }); if (S.E === E) S.E = null; res(sec);
      }, (sec + 1.8) * 1000);
    });
  }
  const stopMotif = () => stopTheme(M);
  function bedBus() { const bus = ctx.createGain(); bus.connect(bed.in); return { bus, nodes: [bus] }; }   // the room's filter and level apply

  // The theme bed: a theme is always somewhere under the rooms. In the theatre, Adam's three themes in turn, quietly,
  // with a short rest between; in the acts the scene cues carry the melody. It waits for the pit's theme and the record.
  let bedOn = false, bedTimer = 0, bedI = 0;
  function bedStep() {
    clearTimeout(bedTimer);
    if (!bedOn || !ready) return;
    const again = (s) => { bedTimer = setTimeout(bedStep, s * 1000); };
    if (!BED_AT[scene] || cueCur || M.E || recordOn || !canPlay()) { again(2.5); return; }
    playMotif(['love', 'giselle', 'wilis'][bedI++ % 3], { bed: true, level: BED_LEVEL }).then((sec) => again(sec ? rnd(2.5, 6) : 3));
  }
  // The pit's orchestra: the three themes in turn until stopped; the visitor picks the section that comes forward.
  let orchOn = false, orchGen = 0;
  async function orchestra(on) {
    if (on === orchOn) return orchOn;
    if (!on) { orchOn = false; ++orchGen; stopTheme(M); return false; }
    if (!canPlay()) return false;
    orchOn = true; const gen = ++orchGen;
    (async () => {
      for (let k = 0; orchOn && gen === orchGen; k++) {
        const sec = await playMotif(['giselle', 'love', 'wilis'][k % 3]);
        if (!orchOn || gen !== orchGen) break;
        if (!sec) { orchOn = false; break; }
        await new Promise((r) => setTimeout(r, 900));
      }
    })();
    return true;
  }
  function focus(k) { focusKey = GROUPS.includes(k) ? k : null; applyFocus(M.E); return focusKey; }

  // The gramophone in Lifar's claims: Adam's three motifs in turn as old records, a short silence between sides, until stopped.
  let recordOn = false, recordGen = 0;
  async function record(on) {
    if (on === recordOn) return;
    recordOn = on; const gen = ++recordGen;
    if (!on) { stopMotif(); return; }
    const sides = ['giselle', 'love', 'wilis'].filter((k) => MOTIFS[k] && MOTIFS[k].notes);
    for (let k = 0; recordOn && gen === recordGen && sides.length; k++) {
      const sec = await playMotif(sides[k % sides.length], { gramo: true });
      if (!recordOn || gen !== recordGen) break;
      await new Promise((r) => setTimeout(r, sec ? 2500 : 4000));
    }
  }

  // ---- Scene cues: one slow ambient variation per plot scene, laid over the act layers ----
  // Index = position on the scene bar (0-6 Act I, 7-10 Act II), -1 = none. A cue is a slot: a quiet drone (one
  // triangle per note, at most four) and a phrase on a timer that plays one of Adam's motifs above (or an original
  // figure, marked) through the shared transient voice pool, so the voice cap and the limiter still hold.
  // A change waits CUE_SETTLE ms (a fast glide skips the scenes it passes), then crosses over CUE_XF seconds with
  // equal-power curves. At most one slot fades in and one fades out; any older slot is cut within a second.
  // While a cue plays, the act layers keep their drones, birds and wind but leave the melodic phrases to the cue.
  const CUE_XF = 5, CUE_SETTLE = 600, CUE_LEVEL = 1, FLOW_REST = [1.2, 2.6];   // FLOW_REST: the breath between sections (s)
  const CUE_MUSIC = 1.5, CUE_VOICES = 6;          // the numbers' level in a slot; extra transient voices while a slot lives
  // Arrangement (her pick from the sound lab, 2026-11-25: "Vinyl and stardust, orchestra", lab/sound-lab.js VARI.orch):
  // a little slower than the pit (SLOW), the tune on the celesta with the violins an octave below and a flute above its
  // long notes, a ghost of it a beat late an octave up, a halo over the held notes; Adam's harmony spread over violas
  // and second violins, muted horns, cellos and basses, each number with its own left-hand figure (pizzicato, harp,
  // tremolo); celesta glints from the chord; soft record crackle under the slot. A call (acc 'none') is the horns alone.
  const SLOW = 1.6;
  // Pizzicato: one plucked triangle, low-passed, a 6 ms onset (with harp and celesta, the exception to MIN_ATTACK).
  function pizz(bus, f, t, vel) {
    if (!room()) return;
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = Math.min(3000, f * 5);
    o.connect(lp); lp.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.006); g.gain.setTargetAtTime(0, t + 0.01, 0.11);
    const end = t + 0.7; o.start(t); o.stop(end); claim([o, lp, g], end);
  }
  const hornV = (bus, f, t, d, v) => toneVoice(bus, f, t, d, v, Object.assign({}, TONE.horn, { lp: 1.8 }));
  // Play one number into a slot. sec: k (MOTIFS key), notes (override, e.g. the opening bars only), beat (s per quarter),
  // up (semitones), vel (scale), keep (chance a tune note sounds), cents (detune spread), light (tune and bass only).
  // Notes are created just in time on timers, so a slot that is freed leaves nothing queued.
  function cueSection(S, sec) {
    const m = MOTIFS[sec.k], T = THEMES[sec.k], notes = sec.notes || line(sec.k);
    const beat = sec.beat || T.q * SLOW, up = sec.up || 0, vs = sec.vel || 1, total = notes.reduce((a, n) => a + n[1], 0);
    const P = (x) => mtof(T.tonic + up + x), A = (x) => mtof(T.tonic + up - 24 + x);
    const at = (b, fn) => S.later(() => { if (S.alive && !hidden && !muted) fn(ctx.currentTime + 0.12); }, (0.3 + b * beat) * 1000);
    const det = () => (sec.cents ? Math.pow(2, rnd(-sec.cents, sec.cents) / 1200) : 1);
    const horns = T.lead === 'horn';
    // the tune
    let b = 0;
    notes.forEach(([x, n], i) => {
      const t0 = b; b += n;
      if (x === null || (sec.keep && Math.random() > sec.keep)) return;
      const d = n * beat, f = P(x) * det();
      at(t0, (t) => {
        prio = true;
        if (horns) { hornV(S.mus, f, t, d * 1.05, 0.03 * vs); if (m.oct) hornV(S.mus, f / 2, t, d * 1.05, 0.022 * vs); if (T.timp) timpVoice(S.mus, A(0), t, 0.05 * vs); }
        else if (T.lead === 'strings') { stringVoice(S.mus, f, t, d * 1.05, 0.03 * vs, { n: 3, att: 0.08, rel: 0.25 }); celesta(S.mus, f * 4, t, d, 0.012 * vs); }
        else {
          celesta(S.mus, f, t, d, 0.034 * vs);
          stringVoice(S.mus, f / 2, t, d * 1.05, 0.028 * vs, { n: 3, att: 0.3 });                          // violins an octave below
          if (m.oct) stringVoice(S.mus, f / 4, t, d * 1.05, 0.016 * vs, { n: 2, att: 0.3 });                // the written lower octave
        }
        prio = false;
        if (sec.light || horns) return;
        if (n >= 1.5) fluteLead(S.mus, f * 2, t, d, 0.006 * vs);                                           // a flute above the long notes
        if (n >= 1) celesta(S.mus, f * 2, t + beat, d, 0.012 * vs);                                          // the ghost, a beat late
        if (n >= 2) padVoice(S.mus, f * 2, t + 0.3, d, 0.006 * vs);                                         // a halo
      });
      if (i === notes.length - 1 && !horns && !sec.light) at(b + 0.5, (t) => celesta(S.mus, f * 2, t, 2, 0.012 * vs));
    });
    // the other voices of the right hand (or the second horn)
    (sec.notes ? [] : m.inner || []).forEach((L) => {
      let c = 0;
      L.forEach(([x, n]) => {
        const t0 = c; c += n;
        if (x === null || sec.light) return;
        at(t0, (t) => (horns ? hornV(S.mus, P(x), t, n * beat * 1.05, 0.022 * vs) : stringVoice(S.mus, P(x), t, n * beat * 1.05, 0.012 * vs, { n: 2, att: 0.25, vib: 0 })));
      });
    });
    // the harmony and the number's figure
    const CH = (T.chords || []).filter(([c]) => c < total);
    CH.forEach(([c0, tones, bass], i) => {
      const c1 = i + 1 < CH.length ? CH[i + 1][0] : total, span = (c1 - c0 + (i === CH.length - 1 ? 1 : 0)) * beat;
      const arp = [bass, tones[0], tones[1], tones[2], tones[0] + 12, tones[1] + 12];
      at(c0, (t) => {
        stringVoice(S.mus, A(bass) / 2, t, span, 0.022 * vs, { n: 3, bright: 2.4, att: 0.3, rel: 0.8, trem: T.acc === 'trem' });   // cellos and basses
        if (sec.light) return;
        tones.slice(1, 3).forEach((x) => stringVoice(S.mus, A(x + 12), t, span, 0.011 * vs, { n: 2, att: 0.4, rel: 0.8, vib: 0, trem: T.acc === 'trem' }));   // violas, second violins
        [tones[0], tones[2]].forEach((x) => hornV(S.mus, A(x), t + 0.2, span, 0.008 * vs));                // muted horns
      });
      if (sec.light) return;
      for (let e = c0, k = 0; e < c1 - 0.01; e += 0.5, k++) {
        const ek = Math.round(((e - (T.off || 0)) % T.bar + T.bar) % T.bar * 2);
        if (T.acc === 'pulse') at(e, (t) => tones.slice(0, 3).forEach((x) => pizz(S.mus, A(x + 12), t, (k % 2 ? 0.012 : 0.018) * vs)));
        else if (T.acc === 'oompah') {
          if (T.oom[0].includes(ek)) at(e, (t) => pizz(S.mus, A(bass), t, 0.03 * vs));
          else if (T.oom[1].includes(ek)) at(e, (t) => tones.slice(0, 3).forEach((x) => pizz(S.mus, A(x + 12), t, 0.011 * vs)));
        } else if (T.acc === 'six8') at(e, (t) => (k % 3 ? tones.forEach((x) => pizz(S.mus, A(x + 12), t, 0.011 * vs)) : pizz(S.mus, A(bass), t, 0.03 * vs)));
        else if (T.acc === 'arp') at(e, (t) => harpPluck(S.mus, A(arp[k % 6]), t, 0.026 * vs));
      }
      if (T.acc === 'pulse' || T.acc === 'oompah' || T.acc === 'six8' || T.acc === 'drone') for (let e = c0; e < c1 - 0.01; e += 2) at(e, (t) => harpPluck(S.mus, A(arp[0]), t, 0.02 * vs));
      for (let g = 0; g < Math.max(1, Math.round((c1 - c0) / 3)); g++) at(rnd(c0, c1), (t) => celesta(S.mus, A(pick(tones) + 24), t, 1, rnd(0.005, 0.01) * vs));   // glints
    });
    const len = 0.3 + total * beat;
    S.until = Math.max(S.until || 0, performance.now() / 1000 + len);
    return len;
  }
  // Each plot scene has an ARC: the numbers Adam wrote for that moment, in the order of the score, one after another
  // with a short breath, then a longer rest (breath, s) and round again. Drones sit on the numbers' own key (none where
  // the keys change).
  const CUES = [
    { name: 'Dawn on the hill: Les Vendanges (No. 1), the vintagers\' tune over its G-D drone, then again an octave up', wet: 0.6,
      drone: [[43, 0.02], [50, 0.014]],
      arc: [{ k: 'vendanges' }, { k: 'vendanges', up: 12, vel: 0.8 }] },
    { name: 'Two doors: Giselle\'s entrance (No. 3, All.o moto di danza), then again an octave up', wet: 0.55,
      drone: [[43, 0.018], [50, 0.012]],
      arc: [{ k: 'giselle' }, { k: 'giselle', up: 12, vel: 0.8 }] },
    { name: 'The petals: the Scène d\'amour (No. 3, Andante), its opening asked twice, then the whole theme', wet: 0.7,
      drone: [[43, 0.016], [50, 0.011]],
      arc: [{ k: 'love', notes: MOTIFS.love.notes }, { k: 'love', notes: MOTIFS.love.notes, vel: 0.85 }, { k: 'love' }] },
    { name: 'Berthe\'s warning: the Valse she interrupts, her entrance, and her tale "Tu seras changée en Wili"', wet: 0.75,
      drone: [],
      start: (S) => S.every(() => ghostSigh(S.bus, ctx.currentTime + 0.2, mtof(pick([67, 72]))), 26, 38, 30),
      arc: [{ k: 'valse' }, { k: 'berthe' }, { k: 'wiliTale' }] },
    { name: 'The hunt arrives: La Chasse (No. 5), the horn call in thirds, then its echo', wet: 0.95,
      drone: [[38, 0.016]],
      arc: [{ k: 'chasse' }, { k: 'chasse', vel: 0.45 }] },
    { name: 'Harvest and the reveal: the drum rhythm that opens the Marche des vignerons (No. 7), then the Final\'s agitato (No. 8)', wet: 0.6,
      drone: [],
      arc: [{ k: 'marche' }, { k: 'marche', vel: 0.7 }, { k: 'reveal' }] },
    { name: 'The sword and the mad scene: the love theme in pieces, as the Final remembers it, slowing to silence', wet: 0.8,
      drone: [[50, 0.02], [57, 0.013]],
      start: (S) => S.droneBus.gain.setTargetAtTime(0, ctx.currentTime + 20, 14),
      phrase: (S, n) => { if (n < 4) cueSection(S, { k: 'love', beat: THEMES.love.q * SLOW * Math.pow(1.2, n), vel: 1 - n * 0.18, keep: 0.8 - n * 0.12, cents: 20 + n * 12, light: n > 1 }); } },
    { name: 'The grave: La Halte des chasseurs (No. 9), the call that opens Act II, and its echo in the forest', wet: 0.9,
      drone: [[38, 0.026], [45, 0.014]],
      arc: [{ k: 'halte' }, { k: 'halte', vel: 0.4 }] },
    { name: 'Myrtha and the Wilis: Myrtha\'s Andante (No. 10), then the Wilis\' dance (All.o con moto)', wet: 0.75,
      drone: [[46, 0.02]],
      arc: [{ k: 'wilis' }, { k: 'wdance' }] },
    { name: 'Albrecht\'s entrance: the Andante "Albert reste seul", then the Andante of the Grand pas de deux (No. 15)', wet: 0.75,
      drone: [],
      arc: [{ k: 'albert' }, { k: 'adagio' }] },
    { name: 'Dawn and the ending: the last Andante moderato, "Giselle s\'affaisse peu à peu"', wet: 0.75,
      drone: [[41, 0.018], [48, 0.012]], breath: 12,
      arc: [{ k: 'finale' }] },
  ];
  // The next section of a scene: its arc in order, a longer rest after the last one.
  function cueNext(S) {
    const C = CUES[S.i];
    if (!C.arc) { C.phrase(S, S.n); S.n++; return; }
    const k = S.n % C.arc.length; cueSection(S, C.arc[k]); S.n++;
    if (k === C.arc.length - 1) S.until += C.breath || 7;
  }
  let cueWant = -1, cueTimer = 0, cueCur = null;
  const cueSlots = [];
  function epFade(p, to, dur) {                                     // equal-power: sine in, cosine out, from wherever it is now
    const t = ctx.currentTime, from = p.value, c = new Float32Array(48);
    for (let k = 0; k < 48; k++) { const x = (k / 47) * Math.PI / 2; c[k] = to > from ? from + (to - from) * Math.sin(x) : to + (from - to) * Math.cos(x); }
    p.cancelScheduledValues(t); p.setValueAtTime(from, t); p.setValueCurveAtTime(c, t + 0.02, dur);
  }
  function cueSlot(i) {
    const C = CUES[i], S = { i, alive: true, dying: false, timers: new Set(), ticks: new Set(), srcs: [], nodes: [], n: 0, end: 0 };
    S.later = (fn, ms) => { const id = setTimeout(() => { S.timers.delete(id); fn(); }, Math.max(0, ms)); S.timers.add(id); };
    S.every = (fn, min, max, first) => {                            // self-rescheduling, stops when the slot is released
      const tick = (id) => { S.ticks.delete(id); if (S.dying || !S.alive) return; if (!hidden && !muted) fn(); const n = setTimeout(() => tick(n), rnd(min, max) * 1000); S.ticks.add(n); };
      const id = setTimeout(() => tick(id), first * 1000); S.ticks.add(id);
    };
    // Phrases follow one another: the next starts a short breath (FLOW_REST s) after the last one ends.
    S.flow = (fn, first) => {
      const go = () => {
        if (S.dying || !S.alive) return;
        if (!hidden && !muted) fn();
        const left = Math.max(0, (S.until || 0) - performance.now() / 1000), id = setTimeout(() => { S.ticks.delete(id); go(); }, (left + rnd(FLOW_REST[0], FLOW_REST[1])) * 1000);
        S.ticks.add(id);
      };
      const id = setTimeout(() => { S.ticks.delete(id); go(); }, first * 1000); S.ticks.add(id);
    };
    S.out = ctx.createGain(); S.out.gain.value = 0;
    const d = ctx.createGain(), w = ctx.createGain(), breath = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    d.gain.value = 1 - C.wet * 0.5; w.gain.value = C.wet;
    S.out.connect(d); d.connect(dry); S.out.connect(w); w.connect(wetIn);
    S.bus = ctx.createGain(); S.bus.connect(S.out);
    S.mus = ctx.createGain(); S.mus.gain.value = CUE_MUSIC; S.mus.connect(S.bus); S.nodes.push(S.mus);   // the numbers, over drone and sighs
    reserve += CUE_VOICES; S.held = true;                                                                  // a small orchestra needs more voices
    S.droneBus = ctx.createGain(); S.droneBus.gain.value = DRONE_LEVEL; S.droneBus.connect(breath); breath.connect(S.bus);
    lfo.frequency.value = rnd(0.04, 0.07); depth.gain.value = 0.18; lfo.connect(depth); depth.connect(breath.gain); lfo.start();   // the drone breathes
    S.srcs.push(lfo); S.nodes.push(S.out, d, w, S.bus, S.droneBus, breath, lfo, depth);
    S.drone = (m, lv) => {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), f = mtof(m);
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = rnd(-4, 4); lp.type = 'lowpass'; lp.frequency.value = Math.min(1800, f * 3); g.gain.value = lv;
      o.connect(lp); lp.connect(g); g.connect(S.droneBus); o.start(); S.srcs.push(o); S.nodes.push(o, lp, g); return g;
    };
    C.drone.forEach(([m, lv]) => S.drone(m, lv));
    {                                                                 // the record's surface, very soft, under the slot
      const cr = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), cg = ctx.createGain();
      cr.buffer = crackle(); cr.loop = true; cr.loopStart = rnd(0, 2); hp.type = 'highpass'; hp.frequency.value = 1200; cg.gain.value = 0.09;
      cr.connect(hp); hp.connect(cg); cg.connect(S.out); cr.start(); S.srcs.push(cr); S.nodes.push(cr, hp, cg);
    }
    if (C.start) C.start(S);
    S.flow(() => cueNext(S), 1.5);
    cueSlots.push(S); return S;
  }
  function cueFree(S) {
    if (S.held) { S.held = false; reserve -= CUE_VOICES; }
    S.alive = false; S.timers.forEach(clearTimeout); S.ticks.forEach(clearTimeout); S.timers.clear(); S.ticks.clear();
    S.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* not started */ } });
    S.nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* gone */ } });
    const k = cueSlots.indexOf(S); if (k >= 0) cueSlots.splice(k, 1);
  }
  function cueRelease(S, dur) {
    S.dying = true; S.ticks.forEach(clearTimeout); S.ticks.clear();   // no new phrases; notes already queued play into the fade
    epFade(S.out.gain, 0, dur); clearTimeout(S.end); S.end = setTimeout(() => cueFree(S), (dur + 0.8) * 1000);
  }
  function cueCommit() {
    cueTimer = 0;
    if (!ready) return;
    const want = scene === 'act1' || scene === 'act2' ? cueWant : -1;
    if (cueCur && cueCur.i === want) return;
    const out = cueCur;
    if (out) cueRelease(out, CUE_XF);
    let S = null;
    if (want >= 0) {
      S = cueSlots.find((s) => s.i === want && s.alive && s !== out);
      if (S) {                                                       // moving back onto a cue still fading: bring it back
        clearTimeout(S.end); S.dying = false; S.flow(() => cueNext(S), 3);
      } else S = cueSlot(want);
      epFade(S.out.gain, CUE_LEVEL, CUE_XF);
    }
    cueCur = S;
    cueSlots.forEach((s) => { if (s !== S && s !== out && !s.quick) { s.quick = true; cueRelease(s, 0.8); } });   // cap: one in, one out
  }
  function cueQueue() { clearTimeout(cueTimer); cueTimer = setTimeout(cueCommit, CUE_SETTLE); }
  function setSceneCue(i) {
    cueWant = Number.isInteger(i) && CUES[i] ? i : -1;
    if (ready) cueQueue();
  }

  // ---- Behind the wall: the corridor round the boxes ----
  // While a page is read in the index's frame, the hall is heard from the corridor that runs round the tiers outside
  // the boxes: through the wall (low-passed, quiet), from a direction that turns round the listener as the page scrolls
  // (HRTF, so it is heard round the head in headphones), a little brighter each time a box door is passed.
  // Two paths from the limiter, crossfaded: straight out, or through the wall.
  const WALL = { level: 0.45, lp: 520, door: 650, doors: 9, dist: 3 };
  let wallOn = false, wallAt = 0, wDirect = null, wLp = null, wPan = null, wGain = null;
  function buildWall() {
    wDirect = ctx.createGain(); wLp = ctx.createBiquadFilter(); wGain = ctx.createGain();
    wLp.type = 'lowpass'; wLp.frequency.value = WALL.lp; wLp.Q.value = 0.6;
    wPan = ctx.createPanner(); wPan.panningModel = 'HRTF'; wPan.distanceModel = 'linear'; wPan.rolloffFactor = 0;   // level comes from wGain
    wDirect.gain.value = wallOn ? 0 : 1; wGain.gain.value = wallOn ? WALL.level : 0;
    limiter.connect(wDirect); wDirect.connect(ctx.destination);
    limiter.connect(wLp); wLp.connect(wPan); wPan.connect(wGain); wGain.connect(ctx.destination);
    placeWall(0.01);
  }
  function placeWall(tc) {
    const a = wallAt * Math.PI * 2, t = ctx.currentTime;                 // front at the top of the page, then right, behind, left
    const x = Math.sin(a) * WALL.dist, z = -Math.cos(a) * WALL.dist;
    if (wPan.positionX) { wPan.positionX.setTargetAtTime(x, t, tc); wPan.positionZ.setTargetAtTime(z, t, tc); wPan.positionY.value = 0.4; }
    else wPan.setPosition(x, 0.4, z);
    const door = Math.pow(Math.max(0, Math.cos(wallAt * Math.PI * 2 * WALL.doors)), 8);   // a box door opening onto the hall
    wLp.frequency.setTargetAtTime(WALL.lp + WALL.door * door, t, tc * 2);
  }
  function wall(on) {
    wallOn = !!on;
    if (!ctx || !wDirect) return;
    const t = ctx.currentTime;
    wDirect.gain.setTargetAtTime(wallOn ? 0 : 1, t, 0.6); wGain.gain.setTargetAtTime(wallOn ? WALL.level : 0, t, 0.6);
  }
  function wallPos(f) { wallAt = Math.min(1, Math.max(0, +f || 0)); if (ctx && wPan) placeWall(0.25); }

  // ---- Public ----
  function init() {
    if (ctx) { resumeIfAllowed(); return true; }
    let want = null;
    try { want = localStorage.getItem('wv-sound'); } catch (e) { /* storage unavailable */ }
    let shellAllows = false;
    try {
      const sh = window.WVShellAudio || (window.parent && window.parent !== window && window.parent.WVShellAudio);
      shellAllows = !!(sh && typeof sh.getMuted === 'function' && !sh.getMuted());
    } catch (e) { /* frame access unavailable */ }
    if (want !== 'on' && !shellAllows) return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC({ latencyHint: 'playback' });
      noiseBuf = { pink: makeNoise(7, 'pink'), brown: makeNoise(7, 'brown') };
      master = ctx.createGain(); master.gain.value = 0;
      limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -20; limiter.knee.value = 24; limiter.ratio.value = 4; limiter.attack.value = 0.05; limiter.release.value = 0.6;
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      dry = ctx.createGain(); wetIn = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0.9;
      reverb = ctx.createConvolver(); reverb.buffer = makeImpulse(6.5, 2.4);
      dry.connect(master); wetIn.connect(reverb); reverb.connect(wet); wet.connect(master);
      master.connect(limiter); limiter.connect(analyser); buildWall();
      bed.in = ctx.createGain(); bed.lp = ctx.createBiquadFilter(); bed.out = ctx.createGain(); bed.dry = ctx.createGain(); bed.wet = ctx.createGain();
      bed.lp.type = 'lowpass'; bed.lp.Q.value = 0.5; bed.out.gain.value = 0; bed.in.connect(bed.lp); bed.lp.connect(bed.out);
      bed.out.connect(bed.dry); bed.dry.connect(dry); bed.out.connect(bed.wet); bed.wet.connect(wetIn);
      buildLayers(); ready = true;
      applyMix(1.5); cueCommit(); bedOn = true; bedStep();
      master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL * vol, ctx.currentTime, 0.4);   // in within a second, no long wait
      document.addEventListener('visibilitychange', onVisibility);
      if (document.hidden) onVisibility();
      return true;
    } catch (e) { console.warn('Sound unavailable', e); ctx = null; ready = false; return false; }
  }
  function resumeIfAllowed() {
    if (!ctx || muted || hidden) return;
    ctx.resume().then(() => master.gain.setTargetAtTime(MASTER_LEVEL * vol, ctx.currentTime, 0.8)).catch(() => {});
  }
  function suspendSoon() {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    setTimeout(() => { if ((muted || hidden) && ctx.state === 'running') ctx.suspend(); }, 900);
  }
  function onVisibility() {
    hidden = document.hidden;
    if (!ctx) return;
    if (hidden) suspendSoon(); else resumeIfAllowed();
  }
  function setScene(name) {
    if (!ROOM_MIX[name] && name !== 'act1' && name !== 'act2') return;
    const was = scene; scene = name; applyMix(was === 'plan' ? 2.2 : 1.6);                                   // time constant 1.6 s: settles in about 5 s
    cueQueue();                                                                                               // cues play only in the acts
  }
  function setProgress(p) {
    const q = Math.min(1, Math.max(0, +p || 0));
    if (Math.abs(q - progress) < 0.004) return;
    progress = q; applyMix(1.6);
  }
  function mute(on) {
    muted = !!on;
    if (!ctx) return;
    if (muted) stopMotif();
    if (muted) suspendSoon(); else resumeIfAllowed();
  }

  return {
    init, wall, wallPos, setScene, setSceneCue, setProgress, mute, swell, playMotif, stopMotif, record, orchestra, focus, groups: GROUPS, playing: () => !!M.E,
    useMotifs: (b) => { useMotifs = !!b; },
    volume(v) { vol = Math.min(1, Math.max(0, +v || 0)); if (ctx && ready && !muted && !hidden) master.gain.setTargetAtTime(MASTER_LEVEL * vol, ctx.currentTime, 0.15); },
    MOTIFS,
    THEMES,                                     // read by the sound lab (lab/sound-lab.html)
    level() {                                   // RMS of the output in dBFS, for checking the master level
      if (!analyser) return -Infinity;
      const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      return 10 * Math.log10(s / d.length + 1e-12);
    },
    debug: () => ({ state: ctx && ctx.state, scene, wall: { on: wallOn, at: +wallAt.toFixed(3), direct: wDirect && +wDirect.gain.value.toFixed(3), through: wGain && +wGain.gain.value.toFixed(3), lp: wLp && Math.round(wLp.frequency.value), x: wPan && wPan.positionX && +wPan.positionX.value.toFixed(2), z: wPan && wPan.positionZ && +wPan.positionZ.value.toFixed(2) }, bed: { on: bedOn, playing: !!B.E }, orchestra: { on: orchOn, focus: focusKey, playing: !!M.E }, motifs: { on: useMotifs, chance: MOTIF_CHANCE, playable: Object.keys(MOTIFS).filter((k) => MOTIFS[k].notes), recent: motifLog.slice() }, progress, muted, transient: active, foley, cue: { want: cueWant, cur: cueCur ? cueCur.i : -1, slots: cueSlots.map((S) => ({ i: S.i, dying: S.dying, gain: +S.out.gain.value.toFixed(3), sources: S.srcs.length })) }, layers: Object.fromEntries(Object.entries(layers).map(([k, L]) => [k, { on: L.on, sources: L.srcs.length, weight: +L.weight.toFixed(3) }])) }),
  };
})();

/*! Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837 (La Comédie de la mort, 1838). Public domain. */

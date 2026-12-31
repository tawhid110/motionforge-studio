import { parsePseudocodeToProject } from '../codeEditor/pseudocodeParser';

const BRAIN_PAIN_COMEDY = `PROJECT "Brain Pain Comedy (2D)"
FORMAT 9:16
FPS 30
STYLE comic_explainer

SCENE "The Warning Twinge" DURATION 3.2
BACKGROUND "#111A16" TO "#1A2921" SPOTLIGHT "#D97777" PARTICLES 12
TRANSITION CUT
NARRATION "A tiny headache arrives with the confidence of a medical emergency."
ACTOR "Doc" POSE panicking FACE panicked AT 50,61 SCALE 1.15 COLOR "#8FBF9F" PROP exposed_brain
DIAGRAM brain_layers AT 50,38 SCALE 1.1 COLOR "#D97777"
FX STARBURST AT 50,39 COLOR "#F2C14E"
BADGE "TINY TINGLE. BIG DRAMA." AT 50,18 COLOR "#D97777" ANIM pop_spring
END

SCENE "The Nerve Report" DURATION 3.2
BACKGROUND "#111A16" TO "#1A2921" SPOTLIGHT "#8FBF9F" PARTICLES 10
TRANSITION CROSS_DISSOLVE DURATION 0.4
NARRATION "Your nerves deliver a very serious memo, then forget what it said."
ACTOR "Doc" POSE sitting_thumbs_up FACE smug AT 47,64 SCALE 1.05 COLOR "#8FBF9F" PROP probe DELAY 0.15
DIAGRAM nerve_pathway AT 52,37 SCALE 1.1 COLOR "#8FBF9F"
FX SIGNAL_FLOW AT 52,37 COLOR "#F2C14E"
BADGE "NERVOUS SYSTEM: ONLINE" AT 50,17 COLOR "#8FBF9F" ANIM slide_up
END

SCENE "Diagnosis: Dramatic" DURATION 3.2
BACKGROUND "#111A16" TO "#29241D" SPOTLIGHT "#F2C14E" PARTICLES 14
TRANSITION CROSS_DISSOLVE DURATION 0.4
NARRATION "Most headaches are not a brain catastrophe. Hydrate, rest, and ask a clinician when concerned."
ACTOR "Doc" POSE stub_toe FACE deadpan AT 50,75 SCALE 0.95 COLOR "#8FBF9F" PROP lightning
COMPARE "USUAL HEADACHE" "Uncomfortable. Often temporary." VS "RED FLAGS" "Sudden, severe, or unusual? Get medical care." AT 50,46
FX SCREEN_SHAKE AT 50,60 COLOR "#F2C14E"
FX PULSE_RINGS AT 50,60 COLOR "#D97777"
END
`;

export function buildBrainPainComedyShowcase() {
  const parsed = parsePseudocodeToProject(BRAIN_PAIN_COMEDY);
  if (!parsed.ok || !parsed.project) {
    throw new Error(`Could not build Brain Pain Comedy demo: ${parsed.diagnostics.map((item) => item.message).join(' ')}`);
  }
  parsed.project.projectId = `showcase_brain_pain_${Date.now()}`;
  parsed.project.thumbnailAccent = '#D97777';
  parsed.project.thumbnailLabel = '9:16 · Pure 2D Comedy';
  return parsed.project;
}

export const SAMPLE_PSEUDOCODE = `PROJECT "Eye Explainer"
FORMAT 9:16
FPS 30
STYLE scientific_explainer

SCENE "Introduction" DURATION 5
BACKGROUND "#FDF8EE"
NARRATION "Explore how the human eye captures and focuses light."
TEXT "THE HUMAN EYE" AT 50,42 SIZE 68 COLOR "#0F172A"
ANIMATE TEXT FADE_IN DURATION 2
CALLOUT "OPTICAL SYSTEM" "Cornea, iris, lens, and retina" AT 50,74
END

SCENE "Eyeball" DURATION 8
BACKGROUND "#0E131D" TO "#182438"
TRANSITION CROSS_DISSOLVE DURATION 0.6
NARRATION "Rotating the 3D eyeball reveals the cornea, iris, and optic nerve."
MODEL "assets/eyeball.glb" SCALE 1.0
ROTATE Y 360 DURATION 8
CAMERA ZOOM_IN DURATION 5
CALLOUT "ANATOMICAL 3D VIEW" "Interactive procedural or GLB mesh" AT 50,80
END

SCENE "Summary" DURATION 4
BACKGROUND "#0F131B"
TRANSITION FADE DURATION 0.5
NARRATION "Every frame is editable manually or through code."
TEXT "LIGHT TO VISION" AT 50,46 SIZE 64 COLOR "#38BDF8"
ANIMATE TEXT WORD_REVEAL DURATION 2
END
`;

export const SAMPLE_TS_SCRIPT = `// Runs inside an isolated opaque-origin iframe sandbox (no DOM, storage, or network access).
interface SceneSpec {
  title: string;
  duration: number;
}

const intro: SceneSpec = { title: 'OPTICS IN MOTION', duration: 4.5 };

studio.project({
  title: 'Sandboxed Optics Explainer',
  format: '16:9',
  fps: 30,
  style: 'scientific_explainer',
});

studio.scene('Title Card', intro.duration, (s) => {
  s.background('#0d121c', '#182438');
  s.narration('Built purely with deterministic TypeScript scene instructions.');
  s.text(intro.title, { x: 50, y: 44, fontSize: 66, color: '#f8fafc', animation: 'WORD_REVEAL' });
  s.shape('LINE', { x: 50, y: 56, color: '#38bdf8' });
});

studio.scene('3D Solar Orbit', 6, (s) => {
  s.background('#090d16', '#131d33');
  s.transition('CROSS_DISSOLVE', 0.6);
  s.narration('Orbital motion and camera choreography run deterministically on every frame.');
  s.model('procedural:solar_system', { scale: 1, rotateAxis: 'Y', rotateDegrees: 180, rotateDuration: 6 });
  s.camera('ORBIT_360', { fov: 44 });
  s.callout('SOLAR SYSTEM RIG', '100% offline procedural Three.js scene', { x: 50, y: 82 });
});
`;

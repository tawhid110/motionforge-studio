import type { Project } from '../../../shared/types/project';

/**
 * Serializes a MotionForge project into readable Pseudocode for round-tripping from the visual editor.
 */
export function serializeProjectToPseudocode(project: Project): string {
  const format =
    project.width === 1080 && project.height === 1920
      ? '9:16'
      : project.width === 1920 && project.height === 1080
        ? '16:9'
        : project.width === 1080 && project.height === 1080
          ? '1:1'
          : `${project.width}x${project.height}`;

  const lines: string[] = [
    `PROJECT "${project.name.replace(/"/g, "'")}"`,
    `FORMAT ${format}`,
    `FPS ${project.fps}`,
    `STYLE ${project.settings.stylePresetId}`,
    '',
  ];

  for (const scene of project.scenes) {
    lines.push(`SCENE "${scene.name.replace(/"/g, "'")}" DURATION ${scene.duration}`);
    const backgroundLine = scene.backgroundGradientTo
      ? `BACKGROUND "${scene.backgroundColor}" TO "${scene.backgroundGradientTo}"`
      : `BACKGROUND "${scene.backgroundColor}"`;
    lines.push(
      `${backgroundLine}${scene.backgroundSpotlight ? ` SPOTLIGHT "${scene.backgroundSpotlight}"` : ''}${scene.backgroundParticleCount !== undefined ? ` PARTICLES ${scene.backgroundParticleCount}` : ''}`,
    );
    if (scene.transitionIn.type !== 'cut') {
      lines.push(`TRANSITION ${scene.transitionIn.type.toUpperCase()} DURATION ${scene.transitionIn.duration}`);
    }
    if (scene.narration) {
      lines.push(`NARRATION "${scene.narration.replace(/"/g, "'")}"`);
    }
    for (const object of scene.objects) {
      if (object.kind === 'text') {
        lines.push(
          `TEXT "${object.text.replace(/"/g, "'")}" AT ${Math.round(object.x)},${Math.round(object.y)} SIZE ${Math.round(object.fontSize)} COLOR "${object.color}"`,
        );
        lines.push(`ANIMATE TEXT ${object.textAnimation.toUpperCase()} DURATION 1.5`);
      } else if (object.kind === 'model3d') {
        let reference = object.name;
        switch (object.modelKind) {
          case 'procedural_eyeball':
            reference = 'assets/eyeball.glb';
            break;
          case 'procedural_solar_system':
            reference = 'procedural:solar_system';
            break;
          case 'procedural_brain':
            reference = 'procedural:brain';
            break;
          case 'procedural_dna_helix':
            reference = 'procedural:dna_helix';
            break;
          case 'procedural_atom':
            reference = 'procedural:atom';
            break;
        }
        lines.push(`MODEL "${reference}" SCALE ${object.scaleX}`);
        const rotationY = object.keyframes.find((keyframe) => keyframe.property === 'rotationY' && keyframe.value !== 0);
        if (rotationY) {
          lines.push(`ROTATE Y ${rotationY.value} DURATION ${rotationY.time}`);
        }
      } else if (object.kind === 'shape') {
        lines.push(
          `SHAPE ${object.shapeKind.toUpperCase()}${object.labelText ? ` "${object.labelText.replace(/"/g, "'")}"` : ''} AT ${Math.round(object.x)},${Math.round(object.y)} COLOR "${object.color}"`,
        );
      } else if (object.kind === 'educational') {
        const command = object.educationalKind === 'lower_third' ? 'LOWER_THIRD' : 'CALLOUT';
        lines.push(
          `${command} "${object.title.replace(/"/g, "'")}"${object.subtitle ? ` "${object.subtitle.replace(/"/g, "'")}"` : ''} AT ${Math.round(object.x)},${Math.round(object.y)}`,
        );
      } else if (object.kind === 'actor') {
        lines.push(
          `ACTOR "${object.actorId.replace(/"/g, "'")}" POSE ${object.pose} FACE ${object.face} AT ${Math.round(object.x)},${Math.round(object.y)} SCALE ${object.scaleX}${object.color ? ` COLOR "${object.color}"` : ''}${object.prop ? ` PROP ${object.prop}` : ''}${object.start > 0 ? ` DELAY ${object.start}` : ''}`,
        );
      } else if (object.kind === 'fx') {
        lines.push(
          `FX ${object.fxType.toUpperCase()} AT ${Math.round(object.x)},${Math.round(object.y)} COLOR "${object.color}"${object.start > 0 ? ` DELAY ${object.start}` : ''}`,
        );
      } else if (object.kind === 'badge') {
        lines.push(
          `BADGE "${object.label.replace(/"/g, "'")}" AT ${Math.round(object.x)},${Math.round(object.y)} COLOR "${object.color}" ANIM ${object.animation}${object.start > 0 ? ` DELAY ${object.start}` : ''}`,
        );
      } else if (object.kind === 'diagram') {
        lines.push(
          `DIAGRAM ${object.diagramType} AT ${Math.round(object.x)},${Math.round(object.y)} SCALE ${object.scaleX} COLOR "${object.color}"`,
        );
      } else if (object.kind === 'compare') {
        lines.push(
          `COMPARE "${object.leftTitle.replace(/"/g, "'")}" "${object.leftDescription.replace(/"/g, "'")}" VS "${object.rightTitle.replace(/"/g, "'")}" "${object.rightDescription.replace(/"/g, "'")}" AT ${Math.round(object.x)},${Math.round(object.y)}${object.start > 0 ? ` DELAY ${object.start}` : ''}`,
        );
      }
    }
    if (scene.camera.movement !== 'static') {
      lines.push(`CAMERA ${scene.camera.movement.toUpperCase()} DURATION ${Math.max(2, Math.round(scene.duration * 0.7))}`);
    }
    lines.push('END', '');
  }

  return `${lines.join('\n').trim()}\n`;
}

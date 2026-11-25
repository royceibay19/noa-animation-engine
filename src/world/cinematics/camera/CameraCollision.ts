
import {
  Object3D,
  Mesh,
  Raycaster,
  Vector3,
} from 'three';

// NOA ENGINE V2.7.4
// CAMERA COLLISION AND OCCLUSION PROTECTION

export type CollisionSettings = {
  padding?: number;
  minimumDistance?: number;
};

export function resolveCameraCollision(
  environment: Object3D,
  desiredPosition: Vector3,
  targetPosition: Vector3,
  settings: CollisionSettings = {}
): Vector3 {

  const padding =
    settings.padding ?? 0.25;

  const minimumDistance =
    settings.minimumDistance ?? 0.4;

  const direction = new Vector3()
    .subVectors(
      desiredPosition,
      targetPosition
    );

  const desiredDistance =
    direction.length();

  if (desiredDistance < 0.001) {

    return desiredPosition.clone();

  }

  direction.normalize();

  // UPDATE ENVIRONMENT WORLD TRANSFORMS

  environment.updateWorldMatrix(
    true,
    true
  );

  // COLLECT SOLID ENVIRONMENT OBJECTS

  const obstacles: Object3D[] = [];

  environment.traverseVisible(object => {

    if (!(object instanceof Mesh)) {

      return;

    }

    if (
      object.userData.cameraCollision === false
    ) {

      return;

    }

    const materials = Array.isArray(
      object.material
    )
      ? object.material
      : [object.material];

    const solid = materials.some(
      material =>
        material.visible &&
        (
          !material.transparent ||
          material.opacity >= 0.95
        )
    );

    if (solid) {

      obstacles.push(object);

    }

  });

  // CAST FROM THE SUBJECT TO THE CAMERA

  const raycaster = new Raycaster(
    targetPosition,
    direction,
    0.05,
    desiredDistance
  );

  const intersections =
    raycaster.intersectObjects(
      obstacles,
      false
    );

  // NO OBSTACLE DETECTED

  if (intersections.length === 0) {

    return desiredPosition.clone();

  }

  // KEEP CAMERA IN FRONT OF OBSTACLE

  const nearest =
    intersections[0];

  const safeDistance = Math.max(
    0.05,
    Math.min(
      desiredDistance,
      nearest.distance - padding
    )
  );

  // NEVER FORCE THE CAMERA THROUGH AN OBSTACLE
  // TO SATISFY THE PREFERRED MINIMUM DISTANCE

  const preferredDistance = Math.max(
    minimumDistance,
    safeDistance
  );

  const finalDistance = Math.min(
    safeDistance,
    preferredDistance
  );

  return targetPosition
    .clone()
    .addScaledVector(
      direction,
      finalDistance
    );

}
